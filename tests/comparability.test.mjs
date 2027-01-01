// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECYCLED_SCOPE_STATUSES, recycledScopeLabel, metricBelongsToResource, metricLabel, periodTypeLabel, seriesScopeLabel,
  comparabilityRowsForResource, layerAssessmentsForResource, comparabilityProfile
} from '../src/comparability.mjs';
import { comparabilityAuditsCase, PERIOD, FISCAL_PERIOD } from '../fixtures/scientific-cases.mjs';

const audits = comparabilityAuditsCase();
const rowsFor = resourceId => comparabilityRowsForResource(audits, resourceId);
const metricIds = row => row.metrics.map(metric => metric.metric);

test('estados de escopo reciclado são formalizados e têm rótulos distintos', () => {
  const statuses = [...RECYCLED_SCOPE_STATUSES];
  assert.deepEqual(statuses, ['explicitly_includes_recycled', 'recycled_scope_not_separately_reported', 'upstream_scope_not_documented_publicly', 'not_applicable']);
  const labels = statuses.map(recycledScopeLabel);
  assert.equal(new Set(labels).size, statuses.length);
  for (const [index, label] of labels.entries()) assert.notEqual(label, statuses[index].replaceAll('_', ' '));
  assert.match(recycledScopeLabel('recycled_scope_not_separately_reported'), /não separado/);
  assert.equal(recycledScopeLabel(undefined), null);
});

test('cada recurso recebe só as próprias métricas', () => {
  assert.deepEqual(metricIds(rowsFor('poliester')[0]), ['polyester_total_kt', 'polyester_filament_kt', 'polyester_staple_kt']);
  assert.deepEqual(metricIds(rowsFor('poliamida-nylon')[0]), ['nylon_total_kt']);
  assert.deepEqual(metricIds(rowsFor('fibras-manufaturadas')[0]), ['chemical_fibres_total_kt']);
  assert.deepEqual(rowsFor('algodao'), []);
  assert.equal(metricBelongsToResource('polyester_total_kt', 'fibras-manufaturadas'), false);
});

test('total ausente não é derivado das formas publicadas', () => {
  const row = rowsFor('poliester').find(item => item.country === 'BBB');
  assert.deepEqual(metricIds(row), ['polyester_filament_kt', 'polyester_staple_kt']);
});

test('total publicado é mantido mesmo quando difere da soma das formas', () => {
  const values = Object.fromEntries(rowsFor('poliester')[0].metrics.map(metric => [metric.metric, metric.value]));
  assert.deepEqual(values, { polyester_total_kt: 100, polyester_filament_kt: 70, polyester_staple_kt: 20 });
});

test('zero e ausência de valor continuam distintos na matriz comparativa', () => {
  const row = rowsFor('poliester').find(item => item.country === 'BBB');
  assert.deepEqual(row.metrics.map(metric => metric.value), [0, null]);
});

test('viscose fica no recurso celulósico sem gerar total', () => {
  const rows = rowsFor('fibras-celulosicas-manufaturadas');
  assert.deepEqual(rows.map(row => [row.country, metricIds(row)]), [
    ['AAA', ['cellulosic_fibres_kt']],
    ['CCC', ['viscose_staple_fibre_kt', 'viscose_filament_yarn_kt']]
  ]);
});

test('nota de escopo acompanha só a métrica anotada', () => {
  const notes = rowsFor('poliester')[0].metrics.map(metric => metric.scope_note);
  assert.deepEqual(notes, [null, 'Escopo inventado A.', null]);
});

test('origem estatística não documentada permanece nula com a nota de linhagem', () => {
  const [documented, undocumented] = rowsFor('poliester');
  assert.equal(documented.statistical_origin, 'Levantamento inventado');
  assert.equal(documented.source_lineage_note, null);
  assert.equal(undocumented.statistical_origin, null);
  assert.equal(undocumented.source_lineage_note, 'Linhagem inventada não confirmada.');
});

test('séries do mesmo país com universos distintos não são fundidas', () => {
  const rows = rowsFor('poliester').filter(row => row.country === 'CCC');
  assert.deepEqual(rows.map(row => [row.publisher, row.series_scope_label, row.provisional, row.metrics[0].value]), [
    ['Associação Imaginária', 'série setorial composta', false, 90],
    ['Escritório Imaginário', 'entidades registradas', true, 30]
  ]);
});

test('ano civil e exercício fiscal permanecem identificados em cada linha', () => {
  assert.deepEqual(rowsFor('poliester').map(row => [row.country, row.period, row.period_type_label]), [
    ['AAA', PERIOD, 'ano civil'], ['BBB', PERIOD, 'ano civil'],
    ['CCC', FISCAL_PERIOD, 'exercício fiscal'], ['CCC', FISCAL_PERIOD, 'exercício fiscal']
  ]);
  assert.equal(periodTypeLabel(undefined), 'período não classificado');
});

test('rótulos desconhecidos continuam legíveis sem ganhar classificação', () => {
  assert.equal(metricLabel('polyester_staple_kt'), 'Poliéster · staple');
  assert.equal(metricLabel('fibra_imaginaria_kt'), 'fibra imaginaria');
  assert.equal(seriesScopeLabel('universo_imaginario'), 'universo imaginario');
  assert.equal(seriesScopeLabel(undefined), null);
});

test('avaliação de camada mantém bloqueio, motivo e auditoria de origem', () => {
  for (const [resourceId, layer] of [
    ['poliester', 'polyester_filament_production'],
    ['poliamida-nylon', 'nylon_total_production'],
    ['fibras-celulosicas-manufaturadas', 'cellulosic_total_production']
  ]) {
    const original = audits[0].layer_assessment.find(item => item.proposed_layer === layer);
    assert.deepEqual(layerAssessmentsForResource(audits, resourceId), [{ ...original, audit_topic: 'auditoria-escopo' }]);
  }
  assert.deepEqual(layerAssessmentsForResource(audits, 'algodao'), []);
});

test('perfil comparativo reúne só decisões do recurso, sem ranking, média ou soma', () => {
  const profile = comparabilityProfile(audits, 'poliester');
  assert.deepEqual(Object.keys(profile).sort(), ['assessments', 'editorialDecisions', 'rows']);
  assert.deepEqual(profile.editorialDecisions, ['Decisão inventada: não mapear.', 'Decisão inventada: manter as duas séries.']);
  assert.deepEqual(profile.rows.map(row => row.country), ['AAA', 'BBB', 'CCC', 'CCC']);
});

test('decisão editorial repetida aparece uma vez', () => {
  assert.equal(comparabilityProfile([audits[0], audits[0]], 'poliester').editorialDecisions.length, 1);
});

test('sem auditoria o perfil comparativo fica vazio', () => {
  for (const empty of [undefined, null, [], [{}]]) {
    assert.deepEqual(comparabilityProfile(empty, 'poliester'), { rows: [], assessments: [], editorialDecisions: [] });
  }
});

test('avaliação de camada segue os mesmos recursos das métricas', () => {
  const layer_assessment = ['viscose_staple_production', 'chemical_fibres_production', 'synthetic_fibres_production', 'polyester_total_production']
    .map(proposed_layer => ({ proposed_layer, status: 'blocked_for_map', reason: 'Motivo inventado.' }));
  const layersFor = resourceId => layerAssessmentsForResource([{ topic: 'auditoria-inventada', layer_assessment }], resourceId).map(item => item.proposed_layer);
  assert.deepEqual(layersFor('fibras-celulosicas-manufaturadas'), ['viscose_staple_production']);
  assert.deepEqual(layersFor('fibras-manufaturadas'), ['chemical_fibres_production', 'synthetic_fibres_production']);
  assert.deepEqual(layersFor('poliester'), ['polyester_total_production']);
});

test('unidade da métrica vem do próprio identificador', () => {
  const metrics = { polyester_total_kt: 100, polyester_share_pct: 5, polyester_indice: 7 };
  const [row] = comparabilityRowsForResource([{ topic: 'auditoria-inventada', matrix: [{ country: 'AAA', metrics }] }], 'poliester');
  assert.deepEqual(row.metrics.map(metric => metric.unit), ['mil t', '%', '(unidade não informada)']);
  assert.equal(metricLabel('polyester_share_pct'), 'polyester share');
});
