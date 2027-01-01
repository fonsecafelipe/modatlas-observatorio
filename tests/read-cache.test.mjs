// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #88: cache por edição e resumo, vigência consultada a cada leitura e cancelamento. Só o piloto fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createStore, createWebReader } from '../src/web-entry.mjs';

const pilot = await loadWebPilot();
const code = c => e => e.code === c;
const build = (change = () => {}, options = {}) => { const input = structuredClone(pilot); change(input); return buildArtifacts({ ...input, ...options }); };
const plusOne = id => ({ releases }) => releases.find(r => r.index.release_id === id).packages[0].observations
  .forEach(r => { if (r.original_value !== null) r.original_value += 1; });

// Rede simulada: registra cada pedido e deixa trocar os arquivos no ar.
function network(files) {
  const net = { files, log: [], options: [], stale: new Map(), gate: null, async fetch(url, options = {}) {
    const name = url.replace(/^data\//, '').split('?')[0];
    net.log.push(name); net.options.push({ url, ...options });
    if (net.gate) await Promise.race([net.gate, new Promise((_, reject) => options.signal?.addEventListener('abort', () => reject(options.signal.reason)))]);
    const text = net.stale.has(name) && options.cache !== 'reload' ? net.stale.get(name) : net.files.get(name);
    return { ok: text !== undefined, status: text === undefined ? 404 : 200, text: async () => text };
  } };
  net.reader = createWebReader({ fetch: net.fetch });
  net.take = () => { net.options.length = 0; return net.log.splice(0); };
  return net;
}
const layers = async (net, id) => { const { data } = await net.reader.catalog(id); net.take(); return data.selections; };

test('a abertura neutra dispensa observações, e a seleção baixa só o recorte pedido', async () => {
  const net = network(build());
  const { data: { active } } = await net.reader.releases(), { data: { selections } } = await net.reader.catalog(active);
  assert.deepEqual(net.take(), ['releases.json', 'releases.json', 'piloto-b/catalog.json']);
  await net.reader.read(active, selections.slice(0, 1));
  const [index, file, ...rest] = net.take();
  assert.deepEqual([index, file.startsWith('piloto-b/observations/'), rest], ['releases.json', true, []]);
});

test('a repetição só consulta o índice e devolve o mesmo, sem expor a cópia guardada', async () => {
  const net = network(build()), selections = await layers(net, 'piloto-b');
  const first = await net.reader.read('piloto-b', selections.slice(0, 2));
  const copy = structuredClone(first);
  first.data.stages[0].stage.values = 'estragado';
  net.take();
  assert.deepEqual(await net.reader.read('piloto-b', selections.slice(0, 2)), copy);
  assert.deepEqual(net.take(), ['releases.json']);
});

test('A → B → A não mistura edições', async () => {
  const net = network(build(plusOne('piloto-b'))), clean = network(build(plusOne('piloto-b')));
  for (const id of ['piloto-a', 'piloto-b', 'piloto-a', 'piloto-b']) {
    const pick = (await layers(net, id)).slice(0, 1), alone = createWebReader({ fetch: clean.fetch });
    assert.deepEqual(await net.reader.read(id, pick), await alone.read(id, pick));
  }
});

test('conteúdo novo na mesma edição substitui o guardado, e a volta também', async () => {
  const before = build(), after = build(plusOne('piloto-b')), net = network(before), pick = (await layers(net, 'piloto-b')).slice(0, 1);
  const old = await net.reader.read('piloto-b', pick);
  net.files = after;
  const now = await net.reader.read('piloto-b', pick);
  assert.notDeepEqual(now.data, old.data);
  net.files = before;
  assert.deepEqual(await net.reader.read('piloto-b', pick), old);
});

test('edição retirada ou fora do índice é recusada e perde o que estava guardado', async () => {
  const files = build(), net = network(files), pick = (await layers(net, 'piloto-a')).slice(0, 1);
  const put = change => { const list = JSON.parse(files.get('releases.json')); change(list.releases); net.files = new Map([...files, ['releases.json', JSON.stringify(list)]]); };
  for (const [change, expected] of [[r => { r['piloto-a'] = { withdrawn: '2027-01-10' }; }, 'WITHDRAWN'], [r => { delete r['piloto-a']; }, 'RELEASE_UNKNOWN']]) {
    net.files = files;
    await net.reader.read('piloto-a', pick);
    put(change);
    await assert.rejects(net.reader.read('piloto-a', pick), code(expected));
    net.files = files;
    net.take();
    await net.reader.read('piloto-a', pick);
    assert.equal(net.take().length, 3, 'baixa de novo o catálogo e as observações');
  }
});

test('sem o índice não há leitura, mesmo com tudo guardado', async () => {
  const files = build(), net = network(files), pick = (await layers(net, 'piloto-b')).slice(0, 1);
  await net.reader.read('piloto-b', pick);
  net.files = new Map();
  await assert.rejects(net.reader.read('piloto-b', pick), code('UNAVAILABLE'));
  net.files = files;
  await net.reader.read('piloto-b', pick);
});

test('o endereço leva o resumo, o índice é sempre conferido na rede, e cópia velha é baixada de novo uma vez', async () => {
  const net = network(build());
  await net.reader.catalog('piloto-b');
  const [index, catalog] = net.options, sha = JSON.parse(net.files.get('releases.json')).releases['piloto-b'].catalog_sha256;
  assert.deepEqual([index.url, index.cache], ['data/releases.json', 'no-cache']);
  assert.deepEqual([catalog.url, catalog.cache], [`data/piloto-b/catalog.json?v=${sha}`, 'default']);

  const late = network(build());
  late.stale.set('piloto-b/catalog.json', '{}\n');
  await late.reader.catalog('piloto-b');
  assert.deepEqual(late.options.map(o => o.cache), ['no-cache', 'default', 'reload']);

  const broken = network(new Map([...build(), ['piloto-b/catalog.json', '{}\n']]));
  await assert.rejects(broken.reader.catalog('piloto-b'), code('INTEGRITY'));
  await assert.rejects(broken.reader.catalog('piloto-b'), code('INTEGRITY'), 'conteúdo recusado não é guardado');
  assert.equal(broken.log.length, 6);
});

test('cancelar interrompe a transferência, não guarda nada, e a leitura seguinte funciona', async () => {
  const net = network(build()), pick = (await layers(net, 'piloto-b')).slice(0, 1), abort = new AbortController();
  let open;
  net.gate = new Promise(resolve => { open = resolve; });
  const reading = net.reader.read('piloto-b', pick, { signal: abort.signal });
  abort.abort();
  await assert.rejects(reading, code('ABORTED'));
  assert.deepEqual(net.take(), ['releases.json']);
  net.gate = null; open();
  assert.equal((await net.reader.read('piloto-b', pick)).data.stages.length, 1);
  await assert.rejects(net.reader.catalog('piloto-b', { signal: abort.signal }), code('ABORTED'));
  await assert.rejects(net.reader.releases({ signal: abort.signal }), code('ABORTED'));
});

test('o cancelamento alcança cada transferência: índice, catálogo, valores e nova tentativa', async () => {
  const files = build(), { data: { selections } } = await network(files).reader.catalog('piloto-b');
  const stages = [['releases.json', 1], ['catalog.json', 1], ['/observations/', 2]];
  for (const [part, count] of stages) for (const stale of [false, true]) {
    if (stale && part === 'releases.json') continue;
    const abort = new AbortController(), held = [];
    const reader = createWebReader({ fetch: (url, { signal, cache }) => {
      const name = url.replace('data/', '').split('?')[0], ok = async text => ({ ok: true, text: async () => text });
      if (!url.includes(part)) return ok(files.get(name));
      if (stale && cache !== 'reload') return ok('{}');
      return new Promise((_, reject) => {
        held.push(signal);
        signal.addEventListener('abort', () => reject(signal.reason));
        if (held.length === count) setImmediate(() => abort.abort());
      });
    } });
    await assert.rejects(reader.read('piloto-b', selections.slice(0, 2), { signal: abort.signal }), code('ABORTED'));
    assert.deepEqual(held.map(s => s.aborted), Array(count).fill(true), part);
  }
});

test('cancelar durante a conferência do resumo também rejeita', async t => {
  const net = network(build()), pick = (await layers(net, 'piloto-b')).slice(0, 1), abort = new AbortController();
  const digest = crypto.subtle.digest;
  t.after(() => { crypto.subtle.digest = digest; });
  crypto.subtle.digest = function (...args) { abort.abort(); return digest.apply(this, args); };
  await assert.rejects(net.reader.read('piloto-b', pick, { signal: abort.signal }), code('ABORTED'));
});

test('a memória respeita o limite e descarta primeiro o que está há mais tempo sem uso', () => {
  const store = createStore(20); // dois bytes por caractere
  store.set('x', 'a', '1234'); store.set('x', 'b', '1234');
  assert.equal(store.get('x', 'a'), '1234');
  store.set('x', 'c', '1234');
  assert.deepEqual(['a', 'b', 'c'].map(k => store.get('x', k)), ['1234', undefined, '1234']);
  store.set('x', 'grande', '12345678901');
  assert.equal(store.get('x', 'grande'), undefined);
  assert.equal(store.get('x', 'a'), '1234', 'um arquivo maior que o limite não expulsa os outros');
  store.set('x', 'a', '1234'); store.set('y', 'a', '12');
  assert.deepEqual([store.get('x', 'a'), store.get('x', 'c'), store.get('y', 'a')], ['1234', '1234', '12'], 'repetir não conta duas vezes');
  store.keep(['y']);
  assert.deepEqual([store.get('x', 'a'), store.get('y', 'a')], [undefined, '12']);
  store.set('y', 'b', '12345678');
  assert.deepEqual([store.get('y', 'a'), store.get('y', 'b')], ['12', '12345678'], 'o espaço descartado volta a valer');
});

test('o servidor local só dá validade ao endereço com resumo', { timeout: 20000 }, async t => {
  const out = mkdtempSync(path.join(tmpdir(), 'modatlas-cache-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  mkdirSync(path.join(out, 'data/piloto-b'), { recursive: true });
  for (const name of ['releases.json', 'piloto-b/catalog.json']) writeFileSync(path.join(out, 'data', name), pilotFiles.get(name));
  writeFileSync(path.join(out, 'index.html'), 'fictício');
  const child = spawn(process.execPath, [fileURLToPath(new URL('../scripts/serve.mjs', import.meta.url)), '--web', out], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => child.kill());
  const base = String((await once(child.stdout, 'data'))[0]).match(/http:\/\/\S+/)[0];
  const policy = async p => { const r = await fetch(base + p); await r.text(); return r.headers.get('cache-control'); };
  const v = '?v=' + 'a'.repeat(64);
  assert.deepEqual(await Promise.all(['/data/piloto-b/catalog.json' + v, '/data/piloto-b/catalog.json', '/data/releases.json' + v, '/data/piloto-b/catalog.json?v=1', '/' + v].map(policy)),
    ['private, max-age=86400', 'no-store', 'no-store', 'no-store', 'no-store']);
});
const pilotFiles = build();
