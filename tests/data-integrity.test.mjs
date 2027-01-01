// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAtlasData } from '../scripts/load-data.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { DATA_STATUSES } from '../src/logic.mjs';
import { VALUE_ORIGINS } from '../src/provenance.mjs';
import { INDUSTRIAL_POINT_COORDINATE_BASES, INDUSTRIAL_POINT_COORDINATE_PRECISIONS } from '../src/industrial-points.mjs';
import { resourcesCase, nationalDetailsCase, globalContextCase, sourceRegistryCase, comparabilityAuditsCase, PERIOD } from '../fixtures/scientific-cases.mjs';

const demo = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
const demoLayers = demo.resources.flatMap(resource => resource.stages.map(layer => ({ id: `${resource.id}/${layer.id}`, layer })));

// O carregador lê arquivos: os casos sintéticos são gravados numa pasta temporária, apagada ao fim do teste.
async function loadCase(t, files) {
  const root = await mkdtemp(path.join(tmpdir(), 'modatlas-teste-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'data'));
  for (const [name, content] of Object.entries(files)) await writeFile(path.join(root, 'data', name), JSON.stringify(content));
  return loadAtlasData(root);
}

test('recursos da demonstração têm identificador único e família registrada', () => {
  const ids = demo.resources.map(resource => resource.id);
  assert.equal(new Set(ids).size, ids.length);
  const families = new Set(demo.catalog.families.map(family => family.id));
  for (const resource of demo.resources) assert.ok(families.has(resource.family), resource.id);
});

test('camadas da demonstração têm rastreabilidade mínima e fonte registrada', () => {
  const sources = new Set(demo.sourceRegistry.map(source => source.id));
  for (const { id, layer } of demoLayers) {
    assert.ok(sources.has(layer.source.source_id), id);
    for (const text of [layer.source.publisher, layer.source.title, layer.reference_period, layer.unit, layer.methodology.notes, layer.data_quality.notes]) assert.ok(text, id);
  }
});

test('valores da demonstração usam estados e origens formalizados', () => {
  for (const { id, layer } of demoLayers) {
    for (const entry of Object.values(layer.values)) {
      assert.ok(DATA_STATUSES.includes(entry.status), id);
      assert.ok(VALUE_ORIGINS.includes(entry.value_origin), id);
    }
    assert.equal(layer.coverage.reported_country_count, Object.keys(layer.values).length, id);
  }
});

test('contexto e pontos da demonstração ficam fora dos valores por país', () => {
  const sources = new Set(demo.sourceRegistry.map(source => source.id));
  for (const entry of demo.globalContext.entries) {
    assert.equal(entry.scope, 'global');
    assert.equal(entry.cartographic, false);
    for (const field of ['values', 'iso', 'country']) assert.equal(entry[field], undefined);
    assert.ok(sources.has(entry.source_id));
  }
  for (const entry of demo.industrialEvidence.entries) {
    assert.equal(entry.cartographic, false);
    assert.equal(entry.national_total, false);
    assert.ok(INDUSTRIAL_POINT_COORDINATE_BASES.has(entry.coordinate_basis));
    assert.ok(INDUSTRIAL_POINT_COORDINATE_PRECISIONS.has(entry.coordinate_precision));
    assert.ok(sources.has(entry.source_id) && sources.has(entry.coordinate_source_id));
  }
  for (const { id, layer } of demoLayers.filter(item => item.layer.stage_type === 'industrial_points')) {
    assert.deepEqual(layer.values, {}, id);
    assert.equal(layer.coverage.reported_country_count, 0, id);
  }
});

test('carregador aplica proveniência sem misturar detalhe nacional e valor da camada', async t => {
  const atlas = await loadCase(t, {
    'catalog.json': { data_files: ['data/recursos.json'], comparability_audit_files: ['data/auditoria.json'] },
    'recursos.json': resourcesCase(),
    'auditoria.json': comparabilityAuditsCase()[0],
    'provenance.json': { layers: { 'algodao/producao': { default_value_origin: 'estimated_by_source' } } },
    'national-details.json': nationalDetailsCase()
  });
  const { AAA } = atlas.resources[0].stages[0].values;
  assert.equal(AAA.value, 100);
  assert.equal(AAA.value_origin, 'estimated_by_source');
  assert.equal(AAA.source_override, null);
  assert.equal(atlas.nationalDetails.AAA.find(detail => detail.resource_id === 'algodao').value, 111);
  assert.deepEqual(atlas.comparabilityAudits.map(audit => audit.topic), ['auditoria-escopo']);
});

test('contexto global chega só aos recursos citados e número ausente não vira zero', async t => {
  const dissolving = { id: 'celulose-dissolvente', stages: [] };
  const atlas = await loadCase(t, {
    'catalog.json': { data_files: ['data/recursos.json'] },
    'recursos.json': [...resourcesCase(), dissolving],
    'global-context.json': globalContextCase(),
    'source-registry.json': sourceRegistryCase()
  });
  const [cotton, polyester, pulp] = atlas.resources;
  assert.equal(cotton.context, undefined);
  assert.deepEqual(pulp.context.map(item => item.label), ['Contexto global · Contexto compartilhado']);
  assert.deepEqual(polyester.context.map(item => [item.value, item.reference_period]), [['1.000 u. teste', PERIOD], ['—', PERIOD]]);
  assert.equal(polyester.context[0].source, 'Instituto Imaginário — Tabela inventada. Nota inventada');
  assert.deepEqual(polyester.stages, []);
});

test('carregador sem arquivos devolve coleções vazias', async t => {
  const atlas = await loadCase(t, {});
  assert.deepEqual(atlas.resources, []);
  assert.deepEqual(atlas.sourceRegistry, []);
  assert.deepEqual(atlas.globalContext.entries, []);
  assert.deepEqual(atlas.industrialEvidence.entries, []);
  assert.deepEqual(atlas.comparabilityAudits, []);
});
