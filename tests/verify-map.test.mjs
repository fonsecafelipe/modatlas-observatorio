// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMap } from '../scripts/verify-map.mjs';

// Quadrados fictícios. O arquivo do Natural Earth não entra no repositório.
const square = [[0, 0], [36, 0], [36, 14.1], [0, 14.1], [0, 0]];
const geojson = { features: [
  { properties: { ISO_A3: 'AAA', ADM0_A3: 'AAA' }, geometry: { type: 'Polygon', coordinates: [square] } },
  { properties: { ISO_A3: '-99', ADM0_A3: 'BBB' }, geometry: { type: 'MultiPolygon', coordinates: [[square], [square]] } }
] };
const ring = 'M500.00,306.10 L600.00,306.10 L600.00,254.10 L500.00,254.10 L500.00,306.10 Z';
const svg = (a = ring, id = 'BBB') => `<svg><path id="AAA" class="country" d="${a}"/><path id="${id}" class="country" d="${ring} ${ring}"/></svg>`;

test('mapa igual à base passa, com código alternativo quando falta o ISO', () => {
  assert.deepEqual(compareMap(svg(), geojson), { countries: 2, points: 15, problems: [] });
});

test('ponto deslocado, identificador trocado e país ausente são acusados', () => {
  assert.deepEqual(compareMap(svg(ring.replace('600.00,254.10', '600.02,254.10')), geojson).problems, ['AAA: contorno']);
  assert.deepEqual(compareMap(svg(ring, 'CCC'), geojson).problems, ['BBB: identificador CCC']);
  assert.ok(compareMap('<svg></svg>', geojson).problems.includes('número de países'));
});
