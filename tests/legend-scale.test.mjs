// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { binLimits, rampColor, legendTicks, statusCounts, RAMP_STOPS } from '../src/legend-scale.mjs';
import { normalizeAbsolute, overlayBin } from '../src/logic.mjs';

test('rampa reproduz os pontos de controle e limita extremos', () => {
  for (const [t, color] of RAMP_STOPS) assert.equal(rampColor(t), color);
  assert.equal(rampColor(-2), RAMP_STOPS[0][1]);
  assert.equal(rampColor(9), RAMP_STOPS.at(-1)[1]);
});
test('marcas log seguem a normalização do mapa', () => {
  const layer = { scale: { type: 'log1p' } };
  const values = [5, 7777];
  const ticks = legendTicks(layer, values);
  assert.deepEqual(ticks.map(tick => tick.value), [0, 10, 100, 1000, 7777]);
  for (const tick of ticks) assert.ok(Math.abs(tick.t - normalizeAbsolute(tick.value, layer, values)) < 1e-9);
});
test('marcas lineares dividem o domínio em quartos', () => {
  const ticks = legendTicks({ scale: { type: 'linear', domain: [0, 100] } }, [3, 80]);
  assert.deepEqual(ticks.map(tick => tick.value), [0, 25, 50, 75, 100]);
});
test('marcas respeitam espaçamento e terminam no máximo', () => {
  for (const max of [1, 3, 12, 999, 1000, 25555, 1234567]) {
    const ticks = legendTicks({}, [1, max]);
    for (let i = 1; i < ticks.length; i++) assert.ok(ticks[i].t - ticks[i - 1].t >= 0.09 - 1e-9);
    assert.equal(ticks.at(-1).t, 1);
    assert.equal(ticks.at(-1).value, max);
  }
});
test('sem valores, nenhuma marca', () => {
  assert.deepEqual(legendTicks({}, []), []);
});
test('zero reportado é distinto de ausência de dado', () => {
  const counts = statusCounts({ values: { BRA: { status: 'reported', value: 1 }, ARG: { status: 'reported_zero', value: 0 } } }, ['BRA', 'ARG', 'CHL']);
  assert.deepEqual(counts, {reported:1, reported_zero:1, below_reporting_threshold:0, not_separately_reported:0, not_available:1, not_applicable:0});
});
test('os limites das faixas são os que o mapa usa nas linhas', () => {
  const numbers = [0, 2.3, 9, 24.9, 25, 31, 50, 74, 75, 88, 100], values = Object.fromEntries(numbers.map((value, i) => ['A' + i, { value, status: value ? 'reported' : 'reported_zero' }]));
  const linear = { scale: { type: 'linear', domain: [0, 100] }, values }, log = { scale: { type: 'log1p' }, values };
  assert.deepEqual(binLimits(linear, numbers), [0, 25, 50, 75, 100]);
  assert.deepEqual(binLimits(log, numbers).map(v => Number(v.toFixed(1))), [0, 2.2, 9, 30.9, 100]);
  for (const scaleMode of ['absolute', 'relative']) for (const layer of [linear, log, { ...linear, scale: { type: 'linear', domain: [0, 120] } }]) {
    const limits = binLimits(layer, numbers, scaleMode);
    assert.equal(limits.length, 5);
    for (const value of numbers.slice(1)) {
      const expected = Math.max(1, limits.slice(0, 4).filter(limit => value >= limit - 1e-9).length);
      assert.equal(overlayBin(value, layer, scaleMode), expected, `${scaleMode} ${layer.scale.type} ${value}`);
    }
  }
});
test('com poucos ou nenhum valor, os limites não inventam números', () => {
  assert.deepEqual(binLimits({}, []), []);
  const one = { values: { A: { value: 7, status: 'reported' } } };
  assert.deepEqual(binLimits(one, [7], 'relative'), [null, null, null, 7, 7]);
  // Empates no topo: o mapa põe os quatro 100 na segunda faixa, e as duas últimas ficam sem país.
  const tied = [20, 50, 100, 100, 100, 100], layer = { values: Object.fromEntries(tied.map((value, i) => ['A' + i, { value, status: 'reported' }])) };
  assert.deepEqual(tied.map(value => overlayBin(value, layer, 'relative')), [1, 1, 2, 2, 2, 2]);
  assert.deepEqual(binLimits(layer, tied, 'relative'), [20, 100, null, null, 100]);
  assert.deepEqual(binLimits({ values: { A: { value: 0, status: 'reported_zero' } } }, [0]), [0, 0, 0, 0, 0]);
});
