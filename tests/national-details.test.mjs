// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { concentration, hasMixedPeriods } from '../src/logic.mjs';
import { groupIndustrialSites } from '../src/industrial-points.mjs';
import { PUBLISHER_TYPES, isOfficialNational, publisherLabel } from '../src/visibility.mjs';
import { comparabilityProfile, unreadableAudits } from '../src/comparability.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const layer = (values, world_total, reference_period = '2025') => ({ reference_period, coverage: { world_total }, values: Object.fromEntries(
  Object.entries(values).map(([k, v]) => [k, Array.isArray(v) ? { value: v[0], status: 'reported', reference_period: v[1] } : { value: v, status: 'reported' }])) });

test('concentração recusa partes maiores que o total e períodos misturados', () => {
  assert.equal(concentration(layer({ AAA: 200 }, 100)), null);
  assert.equal(concentration(layer({ AAA: 60, BBB: [20, '2024'] }, 100)), null);
  assert.equal(hasMixedPeriods(layer({ AAA: 60, BBB: [20, '2025'] }, 100)), false);
  const partial = concentration(layer({ AAA: 50, BBB: 10, CCC: 5 }, 100));
  assert.deepEqual([partial.proven1, partial.proven3], [true, false]);
});

test('só órgão estatal do próprio território é oficial', () => {
  const by = (publisher_type, publisher_territory) => ({ publisher_type, publisher_territory });
  assert.equal(isOfficialNational(by('state', 'BRA'), 'BRA'), true);
  assert.equal(isOfficialNational(by('sector_association', 'JPN'), 'JPN'), false);
  assert.equal(isOfficialNational(by('state', 'JPN'), 'KOR'), false);
  assert.equal(publisherLabel(by('sector_association', 'JPN'), 'KOR'), 'entidade setorial de outro território');
  assert.equal(publisherLabel({}, 'KOR'), 'tipo de publicador não informado');
  for (const f of readdirSync(new URL('../src/ui/', import.meta.url)))
    assert.doesNotMatch(read('src/ui/' + f), /Detalhes nacionais oficiais|Estatísticas oficiais de maior/, f);
});

test('cada fonte do inventário tem um tipo de publicador', () => {
  const publishers = JSON.parse(read('docs/curation/source-publishers.json'));
  const editions = JSON.parse(read('docs/licensing/source-editions.json'));
  assert.deepEqual(new Set(publishers.map(p => p.source_id)), new Set(editions.map(e => e.source_id)));
  assert.equal(new Set(publishers.map(p => p.source_id)).size, publishers.length);
  for (const p of publishers) {
    assert.ok(Object.hasOwn(PUBLISHER_TYPES, p.publisher_type), p.source_id);
    assert.ok(p.publisher_territory === null || /^[A-Z]{3}$/.test(p.publisher_territory));
    if (p.publisher_type === 'state') assert.ok(p.publisher_territory, p.source_id);
  }
  const type = new Map(publishers.map(p => [p.source_id, p.publisher_type])), count = {};
  for (const e of editions) for (const u of e.uses) if (u.where === 'detalhes-nacionais') count[type.get(e.source_id)] = (count[type.get(e.source_id)] || 0) + u.records;
  assert.deepEqual(count, { state: 48, sector_association: 34, intergovernmental: 9 });
});

test('mesma planta com novo operador ou coordenada refinada continua uma só', () => {
  const entry = extra => ({ resource_id: 'r', site_id: 'planta', country: 'AAA', site: 'Planta', producer: 'Um', latitude: 1, longitude: 2, coordinate_precision: 'locality', ...extra });
  const [site, ...rest] = groupIndustrialSites([entry(), entry({ producer: 'Dois', latitude: 1.01, longitude: 2.01, coordinate_precision: 'facility' })]);
  assert.equal(rest.length, 0);
  assert.deepEqual([site.entries.length, site.latitude, site.coordinate_precision], [2, 1.01, 'facility']);
  const old = [entry({ site_id: undefined }), entry({ site_id: undefined, producer: 'Dois' })];
  assert.equal(groupIndustrialSites(old).length, 2);
});

test('auditoria só com escopo gera linha e formato não lido é apontado', () => {
  const scope = { topic: 'escopo', editorial_decision: 'Não mapear.', matrix: [{ country: 'AAA', period: '2025', recycled_scope_status: 'explicitly_includes_recycled', evidence: 'Nota inventada.', metric_ids: ['polyester_staple_kt'] }] };
  const profile = comparabilityProfile([scope], 'poliester');
  assert.deepEqual(profile.rows[0].metrics.map(m => [m.metric, m.value]), [['polyester_staple_kt', null]]);
  assert.equal(profile.rows[0].recycled_scope_label, 'inclui reciclado explicitamente');
  assert.equal(profile.rows[0].comparability_note, 'Nota inventada.');
  assert.deepEqual(profile.editorialDecisions, ['Não mapear.']);
  assert.deepEqual(unreadableAudits([scope, { topic: 'linhagem' }, { topic: 'vazia', matrix: [{ country: 'AAA' }] }]), ['linhagem', 'vazia']);
});

test('contexto do recurso só é substituído quando o item global declara', async t => {
  const { mkdtemp, mkdir, writeFile, rm } = await import('node:fs/promises');
  const { loadAtlasData } = await import('../scripts/load-data.mjs');
  const path = (await import('node:path')).default, os = await import('node:os');
  const root = await mkdtemp(path.join(os.tmpdir(), 'modatlas-contexto-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'data'));
  const put = (name, value) => writeFile(path.join(root, 'data', name), JSON.stringify(value));
  const entry = { id: 'g', resource_ids: ['r'], label: 'Global', value: 2, unit: 'u', reference_period: 'B', source_id: 'fonte' };
  await put('recursos.json', [{ id: 'r', stages: [], context: [{ label: 'Local', value: '1', reference_period: 'A' }] }]);
  await put('catalog.json', { data_files: ['data/recursos.json'] });
  await put('global-context.json', { entries: [entry] });
  assert.deepEqual((await loadAtlasData(root)).resources[0].context.map(c => c.label), ['Local', 'Contexto global · Global']);
  await put('global-context.json', { entries: [{ ...entry, replaces_local_context: true }] });
  assert.deepEqual((await loadAtlasData(root)).resources[0].context.map(c => c.label), ['Contexto global · Global']);
  await put('auditoria.json', { topic: 'linhagem' });
  await put('catalog.json', { data_files: ['data/recursos.json'], comparability_audit_files: ['data/auditoria.json'] });
  await assert.rejects(loadAtlasData(root), /formato não lido: linhagem/);
});
