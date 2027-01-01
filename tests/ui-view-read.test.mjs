// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { pilotPackage } from './support/pilot-releases.mjs';
import { LAYERS, openRights, writeDraft } from '../fixtures/pilot-ember.mjs';
import { createReader } from '../src/data-reader.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { CONVERTER_VERSION } from '../src/package-converter.mjs';
import { createViewRead } from '../src/ui/view-read.mjs';

// Somente em memória, com o piloto fictício de D e os artefatos de E.
function pilot(t) {
  const pkg = { ...pilotPackage(t, 'piloto-b', writeDraft), state: 'synthetic',
    package_id: 'demo-eletricidade', version: '1.1.0', contract_version: '0.2.0' };
  const index = { release_id: 'piloto-b', converter_version: CONVERTER_VERSION, contract_version: pkg.contract_version,
    packages: [{ package_id: pkg.package_id, version: pkg.version }] };
  const legacy = JSON.parse(readFileSync(new URL('../fixtures/packages/legacy.json', import.meta.url)));
  const files = buildArtifacts({ releases: [{ index, packages: [pkg], offered: Object.values(LAYERS) }],
    rights: openRights(), legacy });
  const requests = [];
  const reader = createReader({ legacy, fetchText: async path => {
    requests.push(path);
    if (!files.has(path)) throw new Error('404');
    return files.get(path);
  } });
  return { reader, requests, files, legacy };
}

test('entrada neutra sem observações e duas camadas em uma leitura, sem repetir o catálogo', async t => {
  const { reader, requests, files } = pilot(t);
  const states = [];
  const view = createViewRead(reader, state => states.push(state));
  await view.load('piloto-b');
  assert.deepEqual(requests, ['releases.json', 'piloto-b/catalog.json']);
  assert.equal(states.at(-1).status, 'catalog');
  requests.length = 0;
  const selection = [LAYERS.renovaveis, LAYERS.geracao];
  await view.load('piloto-b', selection);
  assert.deepEqual(requests.slice(0, 2), ['releases.json', 'piloto-b/catalog.json']);
  assert.equal(requests.length, 4);
  assert.ok(requests.slice(2).every(p => p.startsWith('piloto-b/observations/')));
  assert.deepEqual(states.map(s => s.status), ['loading', 'catalog', 'loading', 'ready']);
  assert.deepEqual(states.at(-1).response.data.stages.map(s => s.stage.selection_id), ['renovaveis', 'geracao']);
  const last = requests.at(-1);
  files.set(last, 'alterado');
  await view.load('piloto-b', selection);
  assert.equal(states.at(-1).code, 'INTEGRITY');
  files.delete(last);
  await view.load('piloto-b', selection);
  assert.equal(states.at(-1).code, 'UNAVAILABLE');
  await view.load('desconhecida');
  assert.equal(states.at(-1).code, 'RELEASE_UNKNOWN');
  files.set('releases.json', JSON.stringify({ active: null, releases: { retirada: { withdrawn: '2026-12-23' } } }));
  await view.load('retirada');
  assert.equal(states.at(-1).code, 'WITHDRAWN');
  assert.ok(states.slice(4).every(s => !('response' in s)));
});

test('restauração no mesmo turno inicia apenas a consulta final e fixa os filtros', async () => {
  const calls = [];
  const view = createViewRead({
    catalog: () => calls.push('catalog'),
    read: (release_id, data) => { calls.push(data); return { release_id, data }; }
  }, () => {});
  const selected = structuredClone(LAYERS.geracao);
  const first = view.load('a');
  const last = view.load('a', [selected]);
  selected.period.start = 'outro';
  selected.dimensions.form = 'outra';
  await Promise.all([first, last]);
  assert.deepEqual(calls, [[LAYERS.geracao]]);
});

test('A → B → A e limpar descartam respostas e erros tardios, mesmo para a mesma edição', async () => {
  const pending = [], states = [];
  const view = createViewRead({ catalog: () => new Promise((resolve, reject) => pending.push({ resolve, reject })) },
    state => states.push(state));
  const tasks = [];
  for (const id of ['a', 'b', 'a']) {
    tasks.push(view.load(id));
    await Promise.resolve();
  }
  pending[2].resolve({ release_id: 'a', data: { current: true } });
  await tasks[2];
  pending[0].resolve({ release_id: 'a', data: { current: false } });
  pending[1].reject(new Error('falha antiga'));
  await Promise.all(tasks);
  assert.equal(states.length, 4);
  assert.equal(states.at(-1).response.data.current, true);
  const late = view.load('a');
  await Promise.resolve();
  view.clear();
  pending[3].resolve({ release_id: 'a', data: {} });
  await late;
  assert.equal(states.at(-1).status, 'idle');
});

test('recusa edição divergente, erro interno e terceira camada sem mostrar conteúdo parcial', async () => {
  const states = [];
  const view = createViewRead({
    catalog: () => ({ release_id: 'outra', data: {} }),
    read: () => { throw new Error('caminho interno'); }
  }, state => states.push(state));
  await view.load('a');
  await view.load('a', [LAYERS.geracao]);
  await view.load('a', Object.values(LAYERS));
  assert.deepEqual(states.filter(s => s.code).map(s => s.code), ['INTEGRITY', 'FAILED', 'SELECTION']);
  assert.ok(states.every(s => !('response' in s) && !s.message.includes('interno')));
});

test('HTTP local sem cache: a abertura, a seleção e a repetição pedem só os artefatos esperados', async t => {
  const { files, legacy } = pilot(t);
  const log = [];
  const server = createServer((req, res) => {
    const path = req.url.slice(1);
    log.push(path);
    if (!files.has(path)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(files.get(path));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port + '/';
  const reader = createReader({ legacy, fetchText: async path => {
    const response = await fetch(root + path);
    if (!response.ok) throw new Error('HTTP');
    return response.text();
  } });
  let current;
  const view = createViewRead(reader, state => { current = state; });
  await view.load('piloto-b');
  const initial = ['releases.json', 'piloto-b/catalog.json'];
  assert.deepEqual(log.splice(0), initial);
  for (let i = 0; i < 2; i++) {
    await view.load('piloto-b', [LAYERS.geracao]);
    assert.equal(current.status, 'ready');
    assert.deepEqual(log.splice(0), [...initial, 'piloto-b/observations/demo-geracao--demo-rede--ed-2026.json']);
  }
  await view.load('inexistente', [LAYERS.geracao]);
  assert.equal(current.code, 'RELEASE_UNKNOWN');
  assert.deepEqual(log, ['releases.json']);
});

test('limpar ou pedir outra vista cancela a transferência anterior, sem aviso de falha', async () => {
  const signals = [], states = [];
  const wait = (...args) => new Promise((resolve, reject) => {
    const { signal } = args.at(-1);
    signals.push(signal);
    signal.addEventListener('abort', () => reject(Object.assign(new Error('cancelada'), { code: 'UNAVAILABLE' })));
  });
  const view = createViewRead({ catalog: wait, read: wait }, state => states.push(state));
  const first = view.load('a');
  await Promise.resolve();
  const second = view.load('a', [LAYERS.geracao]);
  await first;
  assert.deepEqual(signals.map(s => s.aborted), [true, false]);
  view.clear();
  await second;
  assert.deepEqual(signals.map(s => s.aborted), [true, true]);
  assert.deepEqual(states.map(s => s.status), ['loading', 'loading', 'idle']);
  const invalid = view.load('a');
  await Promise.resolve();
  await view.load('a', Object.values(LAYERS));
  await invalid;
  assert.equal(signals[2].aborted, true, 'um pedido inválido também substitui o anterior');
  assert.equal(states.at(-1).code, 'SELECTION');
});
