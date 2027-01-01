// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emberCoverage } from '../src/ember-coverage.mjs';

const row = (share, intensity = 123, generation = 10) => ({
  renewable_share_pct: share, emissions_intensity_gco2e_per_kwh: intensity, generation_twh: generation
});

test('D07 preserva 95 linhas sintéticas por medida e três sem geometria', () => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ids = Array.from({ length: 95 }, (_, i) =>
    'X' + alphabet[Math.floor(i / 26)] + alphabet[i % 26]);
  const data = Object.fromEntries(ids.map(id => [id, row(40)]));
  const result = emberCoverage(data, ids.slice(0, 92));
  assert.deepEqual(Object.keys(result), ['emissions_intensity_gco2e_per_kwh', 'renewable_share_pct', 'generation_twh']);
  for (const series of Object.values(result)) {
    assert.equal(series.table.length, 95);
    assert.equal(series.map.length, 92);
    assert.deepEqual(series.withoutGeometry, ids.slice(92));
    assert.deepEqual(series.review, []);
  }
});

test('D07 separa ausência, zero e revisão de participação sem truncar o original', () => {
  const data = { XAA: row(0, null), XAB: row(null, 0), XAC: row(100.1), XAD: row(-1), XAE: row(100) };
  const result = emberCoverage(data, Object.keys(data));
  const share = result.renewable_share_pct;
  assert.deepEqual(share.map.map(x => x.value), [0, 100]);
  assert.deepEqual(share.table.map(x => x.value), [0, 100.1, -1, 100]);
  assert.deepEqual(share.review, ['XAC', 'XAD']);
  assert.deepEqual(share.missing, ['XAB']);
  assert.deepEqual(result.emissions_intensity_gco2e_per_kwh.missing, ['XAA']);
  assert.equal(result.emissions_intensity_gco2e_per_kwh.map[0].value, 0);
});

test('D07 recusa recorte vazio, identificador inválido e medida não numérica', () => {
  for (const values of [{}, { xx: row(2) }, { XAA: row('0') }, { XAA: row(Infinity) }]) {
    assert.throws(() => emberCoverage(values, []), /inválid/);
  }
});

test('D07 aceita geração acima de 100 TWh, distingue zero de ausência e manda valor negativo para revisão', () => {
  const data = { XAA: row(1, 1, 5000), XAB: row(1, 1, 0), XAC: row(1, 1, null), XAD: row(1, 1, -1) };
  const generation = emberCoverage(data, Object.keys(data)).generation_twh;
  assert.deepEqual(generation.map.map(x => x.value), [5000, 0]);
  assert.deepEqual(generation.table.map(x => x.value), [5000, 0, -1]);
  assert.deepEqual(generation.missing, ['XAC']);
  assert.deepEqual(generation.review, ['XAD']);
});

const evidence = {
  year: 2025,
  sha256: '130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81',
  generation: Object.fromEntries(['ETH', 'ISL', 'XAA'].map(id => [id, {
    renewableShare: 100.004, totalShare: 100.004, renewableTWh: 42, totalTWh: 42
  }]))
};

test('D07 calcula a razão só nos dois casos aprovados e conserva a tabela original', () => {
  const ids = ['ETH', 'ISL', 'XAA'];
  const data = Object.fromEntries(ids.map(id => [id, row(100.004)]));
  const result = emberCoverage(data, ids, evidence).renewable_share_pct;
  assert.deepEqual(result.map.map(x => [x.id, x.value]), [['ETH', 100], ['ISL', 100]]);
  for (const entry of result.map) assert.match(entry.note, /TWh/);
  assert.deepEqual(result.table.map(x => x.value), [100.004, 100.004, 100.004]);
  assert.deepEqual(result.review, ['XAA']);
});

test('D07 exige mesma edição, período e evidências completas e coerentes', () => {
  const change = patch => ({ generation: { ETH: { ...evidence.generation.ETH, ...patch } } });
  for (const patch of [{ year: 2024 }, { sha256: 'outra' }, { generation: {} },
    change({ totalShare: 100 }), change({ renewableShare: 100 }), change({ totalTWh: 43 }),
    change({ renewableTWh: 0, totalTWh: 0 }), change({ renewableTWh: Infinity, totalTWh: Infinity })]) {
    const result = emberCoverage({ ETH: row(100.004) }, ['ETH'], { ...evidence, ...patch });
    assert.deepEqual(result.renewable_share_pct.review, ['ETH']);
    assert.deepEqual(result.renewable_share_pct.map, []);
  }
});

test('decisão 34: Kosovo passa de XKX a KOS só na edição conferida, com o código da fonte guardado', () => {
  const data = { XKX: row(5), SRB: row(30) }, ids = ['KOS', 'SRB'];
  for (const series of Object.values(emberCoverage(data, ids, evidence))) {
    for (const list of [series.map, series.table]) assert.deepEqual(list.map(x => [x.id, x.source_code]), [['KOS', 'XKX'], ['SRB', undefined]]);
    assert.deepEqual(series.withoutGeometry, []);
  }
  for (const other of [undefined, { ...evidence, sha256: 'outra' }]) {
    const { map, table, withoutGeometry } = emberCoverage(data, ids, other).generation_twh;
    assert.deepEqual([map.map(x => x.id), table.map(x => x.id), withoutGeometry], [['SRB'], ['XKX', 'SRB'], ['XKX']]);
  }
  assert.deepEqual(emberCoverage({ XKX: row(null) }, ids, evidence).renewable_share_pct.missing, ['KOS']);
  assert.deepEqual(emberCoverage({ XKX: row(101) }, ids, evidence).renewable_share_pct.review, ['KOS']);
  assert.deepEqual(emberCoverage({ XKX: row(5) }, ['SRB'], evidence).generation_twh.withoutGeometry, ['KOS']);
  assert.throws(() => emberCoverage({ XKX: row(5), KOS: row(6) }, ids, evidence), /mesmo território/);
});

test('o mapa identifica Kosovo por KOS e não tem XKX', () => {
  const map = readFileSync(new URL('../src/map.svg', import.meta.url), 'utf8');
  assert.match(map, /id="KOS"/);
  assert.doesNotMatch(map, /id="XKX"/);
});
