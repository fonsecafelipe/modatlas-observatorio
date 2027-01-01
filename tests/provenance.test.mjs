// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { VALUE_ORIGINS, originLabel, originFromSourceFlag, applyProvenance, validateCompatibility } from '../src/provenance.mjs';
import { reportedEntries, concentration } from '../src/logic.mjs';
import { resourcesCase, equivalentOverrideCase } from '../fixtures/scientific-cases.mjs';

const KEY = 'algodao/producao';
const layerWith = (rule, prepare = () => {}) => {
  const resources = resourcesCase();
  prepare(resources[0].stages[0]);
  return applyProvenance(resources, { layers: { [KEY]: rule } })[0].stages[0];
};

test('cada origem de valor tem rótulo próprio', () => {
  const labels = VALUE_ORIGINS.map(originLabel);
  assert.equal(new Set(labels).size, VALUE_ORIGINS.length);
  for (const [index, label] of labels.entries()) assert.notEqual(label, VALUE_ORIGINS[index]);
  assert.equal(originLabel(undefined), 'origem não informada');
});

test('sinalizador ausente não vira valor reportado', () => {
  for (const flag of [undefined, null, '', '   ']) assert.equal(originFromSourceFlag(flag), 'unknown_origin');
  assert.equal(originFromSourceFlag('Provisional'), 'provisional');
  assert.equal(originFromSourceFlag('Revised'), 'revised');
  assert.equal(originFromSourceFlag('Carried forward'), 'carried_forward_source');
});

test('camada sem regra declara origem desconhecida e proveniência incompleta', () => {
  const layer = applyProvenance(resourcesCase())[0].stages[0];
  assert.equal(layer.values.AAA.value_origin, 'unknown_origin');
  assert.equal(layer.values.AAA.source_flag_original, null);
  assert.equal(layer.values.AAA.source_override, null);
  assert.equal(layer.data_quality.provenance_complete, false);
  assert.equal(layer.data_quality.coverage, 'partial');
  assert.deepEqual(layer.audit_sources, []);
});

test('aplicar proveniência não altera os dados de entrada', () => {
  const resources = resourcesCase();
  applyProvenance(resources, { layers: { [KEY]: { withdraw_values: true, methodology_append: 'Nota.' } } });
  assert.deepEqual(resources, resourcesCase());
});

test('proveniência preserva valor e estado, inclusive zero e ausências', () => {
  const pick = values => Object.fromEntries(Object.entries(values).map(([iso, entry]) => [iso, [entry.status, entry.value]]));
  const layer = layerWith({ default_value_origin: 'reported' });
  assert.deepEqual(pick(layer.values), pick(resourcesCase()[0].stages[0].values));
});

test('regra por país prevalece sobre a origem da camada', () => {
  const layer = layerWith({
    default_value_origin: 'estimated_by_source',
    values: { AAA: { value_origin: 'revised', source_flag_original: 'R', source_flag_meaning: 'revisão inventada' } }
  });
  assert.equal(layer.values.AAA.value_origin, 'revised');
  assert.equal(layer.values.AAA.source_flag_original, 'R');
  assert.equal(layer.values.AAA.source_flag_meaning, 'revisão inventada');
  assert.equal(layer.values.BBB.value_origin, 'estimated_by_source');
});

test('conversão com método mantém a origem anterior do valor', () => {
  const layer = layerWith(
    { default_value_origin: 'atlas_converted', upstream_value_origin: 'estimated_by_source' },
    stage => { stage.methodology.conversion = 'u. teste = u. original × 2'; }
  );
  assert.equal(layer.values.AAA.value_origin, 'atlas_converted');
  assert.equal(layer.values.AAA.upstream_value_origin, 'estimated_by_source');
});

test('conversão sem método nem origem anterior permanece desconhecida', () => {
  assert.equal(layerWith({ default_value_origin: 'atlas_converted' }).values.AAA.value_origin, 'unknown_origin');
});

test('derivação do atlas exige método de derivação', () => {
  const rule = { default_value_origin: 'atlas_derived' };
  assert.notEqual(layerWith(rule).values.AAA.value_origin, 'atlas_derived');
  assert.equal(layerWith(rule, stage => { stage.methodology.derivation = 'A ÷ B'; }).values.AAA.value_origin, 'atlas_derived');
});

test('fonte auditora não substitui a fonte canônica', () => {
  const layer = layerWith({ audit_sources: ['fonte-paga'] });
  assert.deepEqual(layer.audit_sources, ['fonte-paga']);
  assert.equal(layer.source.source_id, 'fonte-aberta');
});

test('retirada de valores apaga totais e não deixa zeros no lugar', () => {
  const layer = layerWith({ withdraw_values: true, canonical_source_status: 'pending' });
  assert.equal(layer.withdrawn_values_count, 2);
  assert.deepEqual(layer.values, {});
  assert.equal(layer.coverage.complete, false);
  assert.equal(layer.coverage.reported_country_count, 0);
  assert.equal(layer.coverage.has_other_aggregate, false);
  assert.equal('world_total' in layer.coverage, false);
  assert.equal('other_value' in layer.coverage, false);
  assert.equal(layer.canonical_source_status, 'pending');
  assert.deepEqual(reportedEntries(layer), []);
  assert.equal(concentration(layer), null);
});

test('substituição de fonte só é aceita com equivalência completa', () => {
  assert.equal(validateCompatibility(equivalentOverrideCase()), true);
  assert.equal(validateCompatibility(null), true);
  assert.equal(validateCompatibility({ source_id: 'fonte-paga' }), false);
});

for (const [field, name] of [['definition_match', 'definição'], ['unit_match', 'unidade'], ['period_match', 'período'], ['scope_match', 'universo']]) {
  test(`incompatibilidade de ${name} impede a substituição de fonte`, () => {
    for (const value of [false, null, undefined, 'true']) {
      const override = equivalentOverrideCase();
      override.compatibility[field] = value;
      assert.equal(validateCompatibility(override), false, String(value));
    }
  });
}

test('equivalência pendente ou negada impede a substituição de fonte', () => {
  for (const status of ['non_equivalent', 'pending', 'not_applicable', undefined]) {
    const override = equivalentOverrideCase();
    override.compatibility.status = status;
    assert.equal(validateCompatibility(override), false, String(status));
  }
});

test('sinalizador negado não ganha a classificação que ele nega', () => {
  for (const flag of ['Unofficial value', 'Non-official value', 'Not official value', 'Not revised', 'Unrevised', 'Not imputed']) {
    assert.equal(originFromSourceFlag(flag), 'unknown_origin', flag);
  }
  assert.equal(originFromSourceFlag('Official value'), 'reported');
  assert.equal(originFromSourceFlag('Estimated value, not revised'), 'estimated_by_source');
});

test('aplicar proveniência recusa substituição de fonte sem equivalência', () => {
  const accepted = equivalentOverrideCase();
  assert.deepEqual(layerWith({ values: { AAA: { source_override: accepted } } }).values.AAA.source_override, accepted);
  const { compatibility, ...source } = equivalentOverrideCase();
  assert.equal(layerWith({ values: { AAA: { source_override: source, compatibility } } }).values.AAA.source_override.source_id, 'fonte-paga');

  const rejected = equivalentOverrideCase();
  rejected.compatibility.status = 'non_equivalent';
  assert.throws(() => layerWith({ values: { AAA: { source_override: rejected } } }), /algodao\/producao\/AAA/);
  assert.throws(() => layerWith({ values: { AAA: { source_override: source } } }), /equivalência/);
  assert.throws(() => layerWith({}, stage => { stage.values.AAA.source_override = rejected; }), /equivalência/);
  assert.throws(() => layerWith({ source_override: rejected }), /algodao\/producao/);
});
