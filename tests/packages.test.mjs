// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DATA_STATUSES } from '../src/logic.mjs';
import { SOURCE_ROLES, VALUE_ORIGINS } from '../src/provenance.mjs';
import { observationKey, assertUniqueObservations, assertStableSeries, assertTracedCorrections,
  legacyLayer } from '../src/package-identity.mjs';
import { registryConflicts, blockedComponents } from '../src/package-release.mjs';

const root = new URL('../fixtures/packages/', import.meta.url);
const bytes = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(bytes(path));
const hash = path => createHash('sha256').update(bytes(path)).digest('hex');
const schema = name => json('../../schemas/packages/0.1.0/' + name + '.schema.json');
const base = version => 'demo-celulose/' + version + '/';
const rows = v => json(base(v) + 'observations.json');

test('D01 preserva os 27 pares, métricas e tipos legados', () => {
  const expected = json('legacy.json');
  const actual = json('../resource-schema.json').flatMap(r =>
    r.stages.map(s => [r.id, s.id, s.metric, s.stage_type]));
  assert.equal(new Set(expected.map(([r,s]) => r + '/' + s)).size, 27);
  for (const [r,s,...rest] of expected)
    assert.deepEqual(actual.filter(a => a[0] === r && a[1] === s), [[r,s,...rest]]);
});

test('D01 liga as séries do contrato às 27 camadas legadas', () => {
  const legacy = json('legacy.json');
  const theme = new RegExp(schema('series').items.properties.theme_id.pattern);
  const indicator = new RegExp(schema('series').items.properties.indicator_id.pattern);
  assert.equal(new Set(legacy.map(([,,metric]) => metric)).size, 27);
  for (const [r,s,metric,type] of legacy) {
    assert.ok(theme.test(r) && indicator.test(metric), metric);
    assert.deepEqual(legacyLayer({series_id:'x', theme_id:r, indicator_id:metric}, legacy), [r,s,metric,type]);
  }
  const [demo] = json(base('1.1.0') + 'series.json');
  assert.deepEqual(legacyLayer(demo, legacy).slice(0,2), ['celulose-dissolvente','producao']);
  assert.throws(() => legacyLayer({...demo, theme_id:'algodao'}, legacy), /não corresponde/);
});

test('D01 mantém estados, papéis e origens compatíveis', () => {
  const fields = schema('observations').items.properties;
  assert.deepEqual(fields.status.enum, DATA_STATUSES);
  assert.deepEqual(schema('sources').items.properties.role.enum, SOURCE_ROLES);
  const mapped = [...fields.origin.enum, 'atlas_converted', 'atlas_derived',
    ...fields.revision_state.enum.filter(x => x !== 'unspecified')];
  assert.deepEqual(mapped.sort(), [...VALUE_ORIGINS].sort());
});

for (const [release, version] of [['demo-a','1.0.0'], ['demo-b','1.1.0']]) {
  test('D01 confere inventário e referências de ' + release, () => {
    const r = 'releases/' + release + '/';
    const index = json(r + 'index.json');
    const p = base(version);
    const manifest = json(p + 'manifest.json');
    assert.equal(index.release_id, release);
    assert.equal(index.contract_version, '0.1.0');
    assert.equal(manifest.contract_version, index.contract_version);
    assert.equal(manifest.state, 'synthetic');
    assert.equal(manifest.version, version);
    assert.deepEqual(index.packages, [{package_id: manifest.package_id, version,
      manifest_sha256: hash(p + 'manifest.json')}]);
    assert.equal(index.registry_sha256, hash(r + 'registry.json'));
    assert.equal(index.rights_sha256, hash(r + 'rights.json'));
    assert.deepEqual(manifest.files.map(f => f.path).sort(),
      readdirSync(new URL(p, root)).filter(x => x !== 'manifest.json').sort());
    for (const f of manifest.files) {
      assert.equal(bytes(p + f.path).length, f.bytes, f.path);
      assert.equal(hash(p + f.path), f.sha256, f.path);
      assert.equal(f.path.endsWith('.json') ? json(p + f.path).length : null, f.records);
    }
    const series = json(p + 'series.json');
    const snapshot = json(r + 'registry.json'), current = json('registry.json');
    assert.deepEqual(snapshot, series.map(({series_id,indicator_id,definition_version}) =>
      ({series_id, package_id:manifest.package_id, indicator_id, definition_version})));
    assert.deepEqual(registryConflicts(snapshot, current), []);
    assert.equal(new Set(current.map(x => x.series_id)).size, current.length);
    const sources = json(p + 'sources.json');
    const rights = json(r + 'rights.json');
    for (const s of sources) for (const link of s.rights) {
      const matches = rights.filter(x => x.id === link.rights_id && x.component === link.component &&
        x.source_id === s.source_id && x.edition_id === s.edition_id);
      assert.equal(matches.length, 1);
      assert.equal(matches[0].estado, 'pending_review');
      assert.equal(matches[0].redistribution_allowed, null);
    }
    assert.equal(blockedComponents(sources, json('rights.json')).length, sources.length);
    const entities = json(p + 'entities.json');
    assert.equal(new Set(entities.map(x => x.kind + '/' + x.id)).size, entities.length);
    for (const {entity: e} of rows(version)) {
      const used = e.kind === 'flow' ? [['territory', e.origin], ['territory', e.destination]] : [[e.kind, e.id]];
      for (const [kind, id] of used)
        assert.equal(entities.filter(x => x.kind === kind && x.id === id).length, 1, id);
    }
    const methods = json(p + 'methods.json');
    assertUniqueObservations(rows(version));
    for (const row of [...rows(version), ...json(p + 'evidence.json')]) {
      assert.equal(sources.filter(s => s.source_id === row.source_id &&
        s.edition_id === row.edition_id).length, 1);
      assert.equal(series.filter(s => s.series_id === row.series_id).length, 1);
      if (!row.transformation) continue;
      const t = row.transformation;
      const m = methods.find(x => x.method_id === t.method_id && x.version === t.version);
      assert.equal(m.input_unit, row.original_unit);
      assert.equal(m.output_unit, series[0].unit);
      assert.equal(m.operation, 'divide');
      assert.equal(t.value, row.original_value / m.factor);
    }
  });
}

test('D01 mantém o recorte anterior, estimativa, zero e ausência', () => {
  const a = rows('1.0.0'), b = rows('1.1.0');
  assert.equal(json(base('1.1.0') + 'manifest.json').history.previous, '1.0.0');
  assert.equal(a.length, 4);
  assert.equal(b.length, 5);
  assert.deepEqual(b.slice(0,4), a);
  assert.ok(b[4].start > a[0].end);
  assert.equal(a[0].flag, 'E');
  assert.equal(a[0].origin, 'estimated_by_source');
  assert.equal(a[2].original_value, 0);
  assert.equal(a[2].status, 'reported_zero');
  assert.equal(a[3].original_value, null);
  assert.equal(a[3].status, 'not_available');
  assert.equal(a[3].transformation, null);
  const without = json(base('1.0.0') + 'entities.json').find(x => x.id === a[2].entity.id);
  assert.equal(without.mappable, false);
  assert.ok(without.name);
});

test('D01 distingue fontes e rejeita duplicata mesmo com outro valor e ordem das dimensões', () => {
  const [a,b] = rows('1.0.0');
  assert.equal(observationKey(a), observationKey({...b, source_id:a.source_id}));
  assert.notEqual(observationKey(a), observationKey(b));
  const copy = {...a, original_value: 900, transformation: {...a.transformation, value:0.9},
    dimensions: {form:'fibra', grade:'demo'}};
  assert.throws(() => assertUniqueObservations([a,b,copy]), /chave repetida.*1 e 3/);
});

test('D01 não deixa poliéster e silício incompatíveis na mesma série', () => {
  const {cases} = json('incompatibilities.json');
  for (const {name, differs, series: [a, b]} of cases) {
    assert.notEqual(a.series_id, b.series_id, name);
    for (const field of differs) assert.notEqual(a[field], b[field], name);
    assert.doesNotThrow(() => assertStableSeries([a, b]), name);
    assert.throws(() => assertStableSeries([a, {...b, series_id: a.series_id}]), /mudou de significado/, name);
    for (const s of [a, b])
      assert.ok(!s.operations.some(o => ['sum','compare','share','rank'].includes(o.operation) && o.allowed), name);
  }
  assertStableSeries([...json(base('1.0.0') + 'series.json'), ...json(base('1.1.0') + 'series.json')]);
});

test('D01 mantém o ID da instalação quando mudam operador e precisão', () => {
  const [site] = json('incompatibilities.json').sites;
  const [first, second] = site.history;
  assert.notEqual(first.operator, second.operator);
  assert.notEqual(first.precision, second.precision);
  assert.ok(first.to < second.from);
});

test('D01 exige referência ao valor substituído numa correção', () => {
  const before = rows('1.0.0');
  assertTracedCorrections(before, '1.0.0', rows('1.1.0'));
  const changed = {...before[0], original_value: 1400, revision_state: 'revised'};
  const next = [changed, ...before.slice(1)];
  assert.throws(() => assertTracedCorrections(before, '1.0.0', next), /sem referência/);
  changed.correction = {previous_version: '1.0.0', previous_value: 1250,
    previous_status: 'reported', reason: 'Revisão fictícia da fonte'};
  assertTracedCorrections(before, '1.0.0', next);
  assert.throws(() => assertTracedCorrections(before, '1.0.0', before.slice(1)), /retirado/);
});

test('D01 reproduz a edição antiga e aplica a permissão atual', () => {
  const snapshot = json('releases/demo-a/registry.json');
  const current = [...json('registry.json'), {series_id:'demo-outra', package_id:'demo-outro',
    indicator_id:'demo_outro', definition_version:'1.0.0'}];
  assert.deepEqual(registryConflicts(snapshot, current), []);
  assert.deepEqual(registryConflicts(snapshot, current.slice(1)), ['demo-polpa']);
  const sources = json(base('1.0.0') + 'sources.json');
  const granted = json('releases/demo-a/rights.json').map(x =>
    ({...x, estado:'verified_open', redistribution_allowed:true, commercial_use_allowed:true, derivatives_allowed:true}));
  assert.deepEqual(blockedComponents(sources, granted), []);
  const revoked = granted.map((x, i) => i ? x : {...x, estado:'restricted', redistribution_allowed:false});
  assert.deepEqual(blockedComponents(sources, revoked), ['alfa/ed-a/values']);
  assert.deepEqual(blockedComponents(sources, []), ['alfa/ed-a/values', 'beta/ed-a/values']);
});

test('D01 aceita no contrato os identificadores e valores do inventário oficial', () => {
  const inventory = json('../../docs/licensing/source-rights.json');
  const fields = schema('rights').items.properties;
  const id = new RegExp(fields.id.pattern);
  for (const record of inventory) {
    assert.ok(id.test(record.id), record.id);
    assert.ok(fields.estado.enum.includes(record.estado), record.id);
    for (const key of ['redistribution_allowed','commercial_use_allowed','derivatives_allowed','attribution_required'])
      assert.ok([true, false, 'conditional', null].includes(record[key]), record.id + ' ' + key);
    for (const key of ['license_id','license_url','verified_at','evidence_url'])
      assert.ok(key in record && key in fields, record.id + ' ' + key);
  }
});

test('D01 bloqueia condições pendentes, permissões conflitantes e vínculos ambíguos', () => {
  const [source] = json(base('1.0.0') + 'sources.json');
  const [sample] = json('rights.json');
  const open = {...sample, estado:'verified_open', redistribution_allowed:true, commercial_use_allowed:true, derivatives_allowed:true};
  const denied = ['alfa/ed-a/values'];
  for (const change of [
    {estado:'verified_conditional'}, {estado:'restricted'}, {estado:'pending_review'},
    {redistribution_allowed:'conditional'}, {redistribution_allowed:null},
    {redistribution_allowed:false}, {commercial_use_allowed:false}, {commercial_use_allowed:'conditional'}, {commercial_use_allowed:null},
    {derivatives_allowed:false}, {derivatives_allowed:'conditional'}, {derivatives_allowed:null}, {id:'outro'}, {component:'notes'},
    {source_id:'outra'}, {edition_id:'ed-b'}
  ]) {
    assert.deepEqual(blockedComponents([source], [{...open, ...change}]), denied);
  }
  for (const conflict of [open, {...open, edition_id:'ed-b'}, {...sample, id:'outro'}])
    assert.deepEqual(blockedComponents([source], [open, conflict]), denied);
  assert.deepEqual(blockedComponents([source], [open, {...sample, id:'outro', component:'notes'}]), []);
});
