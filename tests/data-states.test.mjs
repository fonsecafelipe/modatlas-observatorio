// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA_STATUSES, reportedEntries, rankLayer, concentration, layerValue, rankingLabel, overlayBin, normalizeAbsolute, formatNumber } from '../src/logic.mjs';
import { statusCounts } from '../src/legend-scale.mjs';
import { statesLayerCase, STATES_COUNTRIES } from '../fixtures/scientific-cases.mjs';

const layer = statesLayerCase();
const withCoverage = changes => ({ ...layer, coverage: { ...layer.coverage, ...changes } });

test('os seis estados do dado são contados separadamente', () => {
  assert.deepEqual(statusCounts(layer, STATES_COUNTRIES), {
    reported: 1, reported_zero: 1, below_reporting_threshold: 1, not_separately_reported: 1, not_available: 2, not_applicable: 1
  });
  assert.deepEqual(Object.keys(statusCounts(layer, [])), DATA_STATUSES);
});

test('cada estado é lido como foi registrado e país omitido fica não disponível', () => {
  assert.deepEqual(STATES_COUNTRIES.map(iso => layerValue(layer, iso).status), [
    'reported', 'reported_zero', 'below_reporting_threshold', 'not_separately_reported', 'not_available', 'not_available', 'not_applicable'
  ]);
  assert.equal('value' in layerValue(layer, 'FFF'), false);
});

test('só valor reportado e zero reportado entram no ranking', () => {
  assert.deepEqual(rankLayer(layer).map(([iso]) => iso), ['AAA', 'BBB']);
});

test('limite numérico em estado de ausência não vira valor reportado', () => {
  for (const status of DATA_STATUSES.slice(2)) {
    assert.deepEqual(reportedEntries({ values: { AAA: { status, value: 5 } } }), [], status);
  }
});

test('estado reportado sem número não vira zero', () => {
  assert.deepEqual(reportedEntries({ values: { AAA: { status: 'reported' }, BBB: { status: 'reported', value: null } } }), []);
});

test('zero recebe classe própria e ausência não recebe classe nem número', () => {
  assert.equal(overlayBin(layerValue(layer, 'BBB').value, layer), 0);
  assert.equal(formatNumber(layerValue(layer, 'BBB').value), '0');
  for (const iso of ['CCC', 'DDD', 'EEE', 'FFF', 'GGG']) {
    const { value } = layerValue(layer, iso);
    assert.equal(overlayBin(value, layer), null, iso);
    assert.equal(normalizeAbsolute(value, layer, [100, 0]), null, iso);
    assert.equal(formatNumber(value), '—', iso);
  }
});

test('concentração usa o total mundial, não a soma dos países reportados', () => {
  assert.deepEqual(concentration(layer), { top1: 50, top3: 50, leader: 'AAA', proven1: true, proven3: false });
});

test('sem total mundial utilizável não há concentração', () => {
  for (const world_total of [undefined, null, 0, -1, NaN, 'desconhecido']) {
    assert.equal(concentration(withCoverage({ world_total })), null, String(world_total));
  }
  assert.equal(concentration({ values: layer.values }), null);
});

test('camada só com ausências não tem líder nem concentração', () => {
  const { CCC, DDD, EEE, GGG } = layer.values;
  const absent = { ...layer, values: { CCC, DDD, EEE, GGG } };
  assert.deepEqual(rankLayer(absent), []);
  assert.equal(concentration(absent), null);
});

test('rótulo do ranking separa cobertura global de parcial', () => {
  assert.equal(rankingLabel(withCoverage({ complete: true })), 'Maiores países — cobertura global');
  assert.equal(rankingLabel(layer), 'Maiores países com valor próprio — 2 países');
  assert.equal(rankingLabel(withCoverage({ reported_country_count: undefined })), 'Maiores países com valor próprio — 2 países');
});
