// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: leitura por edição sobre artefatos separados. Tudo é fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateRelease } from '../src/package-store.mjs';
import { convertEdition } from '../src/package-converter.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader, READER_VERSION } from '../src/data-reader.mjs';
import { createPortableReader } from '../src/portable-reader.mjs';
import { createWebReader } from '../src/web-entry.mjs';
import { LAYERS, openRights, writeDraft } from '../fixtures/pilot-ember.mjs';

const semanticOnly = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const validation = semanticOnly ? { checkSchemas: () => [] } : {};
const legacy = JSON.parse(readFileSync(new URL('../fixtures/packages/legacy.json', import.meta.url), 'utf8'));
const OFFERED = { 'piloto-a': [LAYERS['intensidade-carbono'], LAYERS.renovaveis], 'piloto-b': Object.values(LAYERS) };
const code = c => e => e.code === c;

async function editions(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-87-')), root = path.join(base, 'packages'), activeFile = path.join(base, 'active-release.json');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(root);
  writeFileSync(path.join(root, 'rights.json'), JSON.stringify(openRights(), null, 2) + '\n');
  for (const release_id of Object.keys(OFFERED)) {
    generateRelease({ root, activeFile, release_id, reason: 'Ensaio fictício', date: '2026-12-23', validation,
      drafts: [writeDraft(path.join(base, 'drafts', release_id), release_id)] });
  }
  const loaded = {};
  for (const id of Object.keys(OFFERED)) loaded[id] = await readRelease(root, id);
  return loaded;
}

const build = (loaded, extra = {}) => buildArtifacts({ releases: Object.entries(loaded).map(([id, r]) =>
  ({ ...r, offered: OFFERED[id] })), rights: openRights(), legacy, ...extra });
const readerOf = (files, log = []) => createReader({ fetchText: async p => {
  log.push(p);
  if (!files.has(p)) throw new Error('404');
  return files.get(p);
} });

test('a leitura dá o mesmo resultado do conversor, nas duas edições e em A → B → A', async t => {
  const loaded = await editions(t), reader = readerOf(build(loaded));
  const seen = [];
  for (const id of ['piloto-a', 'piloto-b', 'piloto-a']) {
    const answer = await reader.read(id, OFFERED[id]);
    assert.deepEqual(answer.data, convertEdition({ packages: loaded[id].packages, selection: OFFERED[id], legacy }));
    assert.equal(answer.data.stages.length, OFFERED[id].length);
    assert.deepEqual([answer.release_id, answer.reader_version, answer.contract_version, answer.converter_version],
      [id, READER_VERSION, '0.2.0', '0.1.0']);
    assert.deepEqual(answer.packages, loaded[id].index.packages);
    seen.push(answer);
  }
  assert.deepEqual(seen[0], seen[2]);
});

test('o catálogo relaciona tema e etapa à seleção sem pedir nem trazer observações', async t => {
  const loaded = await editions(t), log = [], reader = readerOf(build(loaded), log);
  const { data } = await reader.catalog('piloto-b');
  assert.deepEqual(data.selections.map(s => [s.id, s.resource_id, s.stage_id, s.unit, s.as]), [
    ['intensidade', 'eletricidade', 'intensidade-carbono', 'gCO₂e/kWh', 'layer'],
    ['renovaveis', 'eletricidade', 'renovaveis', '%', 'layer'],
    ['geracao', 'eletricidade', 'geracao', 'TWh', 'layer']]);
  // 2024 só tem território sem polígono: a camada não o aceita.
  assert.deepEqual(data.selections[0].periods, [{ start: '2025-01-01', end: '2025-12-31' }]);
  assert.ok(log.every(p => !p.includes('observations')), log.join());
  assert.ok(!JSON.stringify(data).includes('original_value'));
});

test('a leitura só baixa as observações das séries pedidas', async t => {
  const loaded = await editions(t), log = [], reader = readerOf(build(loaded), log);
  await reader.read('piloto-b', [LAYERS.geracao]);
  assert.deepEqual(log.filter(p => p.includes('observations')), ['piloto-b/observations/demo-geracao--demo-rede--ed-2026.json']);
});

test('metadata traz definição, unidade, método e proveniência, sem observações', async t => {
  const loaded = await editions(t), { data } = await readerOf(build(loaded)).metadata('piloto-a', 'demo-renovaveis', 'demo-rede', 'ed-2026');
  assert.equal(data.series.unit, '%');
  assert.equal(data.source.publisher, 'Observatório elétrico fictício');
  assert.equal(data.rights[0].license_id, 'demo');
  assert.equal(data.methods[0].method_id, 'demo-razao');
  assert.ok(!('observations' in data));
});

test('componente bloqueado impede gerar qualquer artefato', async t => {
  const loaded = await editions(t);
  for (const change of [{ derivatives_allowed: false }, { commercial_use_allowed: false }, { estado: 'restricted', redistribution_allowed: false }]) {
    assert.throws(() => build(loaded, { rights: openRights(change) }), code('BLOCKED'));
  }
});

test('pacote que não é fictício não sai, enquanto a barreira não autorizar a web', async t => {
  const loaded = await editions(t);
  loaded['piloto-a'].packages[0].state = 'approved';
  assert.throws(() => build(loaded), code('BLOCKED'));
});

test('erros: edição desconhecida, retirada, falha de acesso e resumo divergente', async t => {
  const loaded = await editions(t), files = build(loaded);
  await assert.rejects(readerOf(files).catalog('piloto-z'), code('RELEASE_UNKNOWN'));
  const gone = build(loaded, { withdrawn: { 'piloto-a': '2027-01-10' } });
  await assert.rejects(readerOf(gone).read('piloto-a', OFFERED['piloto-a']), e => e.code === 'WITHDRAWN' && e.date === '2027-01-10');
  assert.ok([...gone.keys()].every(p => !p.startsWith('piloto-a/')));
  await assert.rejects(readerOf(new Map()).catalog('piloto-a'), code('UNAVAILABLE'));
  const broken = new Map(files), target = 'piloto-a/observations/demo-renovaveis--demo-rede--ed-2026.json';
  broken.set(target, files.get(target).replace('38.5', '39.5'));
  await assert.rejects(readerOf(broken).read('piloto-a', [LAYERS.renovaveis]), code('INTEGRITY'));
  const cat = new Map(files);
  cat.set('piloto-a/catalog.json', files.get('piloto-a/catalog.json') + ' ');
  await assert.rejects(readerOf(cat).catalog('piloto-a'), code('INTEGRITY'));
  broken.delete(target);
  await assert.rejects(readerOf(broken).read('piloto-a', [LAYERS.renovaveis]), code('UNAVAILABLE'));
});

test('erros do recorte são propagados e destino não oferecido é recusado', async t => {
  const loaded = await editions(t), reader = readerOf(build(loaded));
  const layer = LAYERS.renovaveis;
  await assert.rejects(reader.read('piloto-a', [{ ...layer, period: { mode: 'common', start: '1990-01-01', end: '1990-12-31' } }]), code('PERIOD_CHOICE'));
  await assert.rejects(reader.read('piloto-a', [LAYERS.geracao]), code('SERIES'));
  await assert.rejects(reader.read('piloto-a', [{ ...layer, as: 'context' }]), code('SELECTION'));
  assert.equal((await reader.read('piloto-a', [{ ...layer, as: 'table' }])).data.tables.length, 1);
});

test('#92: transporte portátil dá a mesma leitura da web com a mesma edição sintética', async t => {
  const loaded = await editions(t);
  const files = build(loaded, { active: 'piloto-b' });
  const portable = createPortableReader(files);
  const web = createWebReader({ state: 'synthetic', fetch: async url => {
    const key = url.split('?')[0].slice('data/'.length);
    return { ok: files.has(key), text: async () => files.get(key) };
  } });
  const selection = OFFERED['piloto-b'];
  assert.deepEqual(await portable.releases(), await web.releases());
  assert.deepEqual(await portable.catalog('piloto-b'), await web.catalog('piloto-b'));
  assert.deepEqual(await portable.read('piloto-b', selection), await web.read('piloto-b', selection));
  const missing = [{ ...selection[0], series_id: 'demo-nao-oferecida' }];
  await assert.rejects(portable.read('piloto-b', missing), code('SERIES'));
  await assert.rejects(web.read('piloto-b', missing), code('SERIES'));
  const catalog = files.get('piloto-b/catalog.json');
  files.delete('piloto-b/catalog.json');
  assert.deepEqual(await portable.read('piloto-b', selection), await readerOf(new Map([
    ...files, ['piloto-b/catalog.json', catalog],
  ])).read('piloto-b', selection));
  await assert.rejects(createPortableReader(files).catalog('piloto-b'), code('UNAVAILABLE'));
});
