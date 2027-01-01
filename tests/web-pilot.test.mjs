// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87, segunda parte: piloto com países reais, estrutura sem observações e entrada web. Tudo é fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EDITIONS, LAYERS, openRights, writeDraft } from '../fixtures/pilot-ember.mjs';
import { writeWebDraft } from '../fixtures/web-pilot.mjs';
import { convertEdition, CONVERTER_VERSION } from '../src/package-converter.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { buildShell } from '../src/web-shell.mjs';
import { createWebReader } from '../src/web-entry.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { pilotPackage } from './support/pilot-releases.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const legacy = JSON.parse(readFileSync(root + 'fixtures/packages/legacy.json', 'utf8'));
const mapCodes = new Set([...readFileSync(root + 'src/map.svg', 'utf8').matchAll(/<path\s+id=["']([A-Z]{3})["'][^>]*class=["'][^"']*country/g)].map(m => m[1]));
const owned = p => ({ ...p, package_id: 'demo-eletricidade', state: 'synthetic' });
const offered = Object.values(LAYERS);

test('o piloto web usa países do mapa e mantém os valores do ensaio', t => {
  const original = pilotPackage(t, 'piloto-b', writeDraft), web = pilotPackage(t, 'piloto-b', writeWebDraft);
  assert.deepEqual(web.observations.map(r => r.original_value), original.observations.map(r => r.original_value));
  const known = new Map(web.entities.map(e => [e.id, e]));
  for (const row of web.observations) assert.ok(known.has(row.entity.id), row.entity.id);
  for (const entity of web.entities.filter(e => e.mappable)) assert.ok(mapCodes.has(entity.id), entity.id);
  assert.equal(web.entities.filter(e => !e.mappable).length, 1);
  assert.ok(web.entities.every(e => /fictíci/i.test(e.name)));
  assert.equal(Object.keys(EDITIONS).length, 2);
  const { stages } = convertEdition({ packages: [owned(web)], selection: offered, legacy });
  assert.equal(stages.length, 3);
  assert.ok(stages.every(s => Object.keys(s.stage.values).every(iso => mapCodes.has(iso))));
});

test('a estrutura web traz só as etapas oferecidas e nenhuma observação', async () => {
  const demo = buildPayload(await loadDemoData(root));
  const before = JSON.stringify(demo);
  const shell = buildShell(demo, [{ resource_id: 'eletricidade', stage_id: 'geracao' }, { resource_id: 'eletricidade', stage_id: 'renovaveis' }]);
  assert.deepEqual(shell.resources.map(r => [r.id, r.stages.map(s => s.id)]), [['eletricidade', ['geracao', 'renovaveis']]]);
  assert.deepEqual(Object.keys(shell.resources[0].stages[0]).sort(), ['id', 'label', 'metric', 'stage_type']);
  assert.deepEqual([shell.sourceRegistry, shell.nationalDetails, shell.auditFindings, shell.comparabilityAudits, shell.photos], [[], {}, [], [], []]);
  assert.deepEqual([shell.globalContext.entries, shell.industrialEvidence.entries], [[], []]);
  assert.equal(shell.catalog.default_resource, 'eletricidade');
  assert.deepEqual(shell.catalog.families.map(f => f.id), [shell.resources[0].family]);
  assert.equal(shell.catalog.demo_only, true);
  assert.doesNotMatch(JSON.stringify(shell), /"values"|"value"|coverage|world_total|latitude/);
  assert.equal(JSON.stringify(demo), before);
  assert.throws(() => buildShell(demo, [{ resource_id: 'eletricidade', stage_id: 'inexistente' }]), /inexistente/);
  assert.throws(() => buildShell(demo, []), /etapa/);
});

test('a entrada web busca os artefatos abaixo do endereço base e devolve código na falha', async t => {
  const pkg = owned(pilotPackage(t, 'piloto-b', writeWebDraft));
  const index = { release_id: 'piloto-b', contract_version: '0.2.0', converter_version: CONVERTER_VERSION,
    packages: [{ package_id: pkg.package_id, version: '1.1.0', manifest_sha256: 'x' }] };
  const files = buildArtifacts({ releases: [{ index, packages: [pkg], offered }], rights: openRights(), legacy });
  const asked = [];
  const fetch = async url => {
    asked.push(url);
    const file = url.startsWith('dados/') ? url.slice('dados/'.length).split('?')[0] : '';
    return files.has(file) ? { ok: true, text: async () => files.get(file) } : { ok: false, status: 404, text: async () => 'não' };
  };
  const reader = createWebReader({ fetch, base: 'dados', legacy });
  const { data } = await reader.read('piloto-b', [LAYERS.geracao]);
  assert.equal(data.stages[0].stage.id, 'geracao');
  assert.ok(asked.length && asked.every(url => url.startsWith('dados/')), asked.join());
  await assert.rejects(createWebReader({ fetch, base: 'outro/', legacy }).catalog('piloto-b'), e => e.code === 'UNAVAILABLE');
});

test('campo novo da demonstração não chega à estrutura, em nível algum', async () => {
  const demo = buildPayload(await loadDemoData(root));
  const marked = x => ({ ...x, novo: 'NAO-COPIAR' });
  demo.catalog = marked({ ...demo.catalog, families: demo.catalog.families.map(marked) });
  demo.resources = demo.resources.map(r => marked({ ...r, context: ['NAO-COPIAR'], stages: r.stages.map(marked) }));
  const shell = buildShell(demo, [{ resource_id: 'eletricidade', stage_id: 'geracao' }]);
  assert.doesNotMatch(JSON.stringify(shell), /NAO-COPIAR/);
  assert.deepEqual(shell.countries, demo.countries);
});

test('a entrada web usa data/ por padrão e a pasta da página quando a base é vazia', async () => {
  const asked = [];
  const fetch = async url => { asked.push(url); return { ok: false, status: 404 }; };
  for (const options of [{}, { base: '' }]) await assert.rejects(createWebReader({ fetch, ...options }).catalog('x'), e => e.code === 'UNAVAILABLE');
  assert.deepEqual(asked, ['data/releases.json', 'releases.json']);
});
