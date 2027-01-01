// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import test from 'node:test';
import { demoParts, measure, scenario } from '../scripts/measure-data.mjs';

test('ARCH-01: separação preserva bytes e observações da demonstração sintética', async () => {
  const { html, code, map, embedded, catalog, observations } = await demoParts();
  assert.equal(Buffer.byteLength(html),
    Buffer.byteLength(code) + Buffer.byteLength(map) + Buffer.byteLength(embedded));
  const metadata = JSON.parse(catalog);
  assert.equal(metadata.catalog.demo_only, true);
  const { layers, ...extra } = JSON.parse(observations);
  let index = 0;
  for (const resource of metadata.resources) {
    for (const stage of resource.stages) {
      assert.ok(!Object.hasOwn(stage, 'values'));
      const entry = layers[index++];
      assert.deepEqual([entry.resource, entry.stage], [resource.id, stage.id]);
      stage.values = entry.values;
    }
  }
  assert.equal(index, layers.length);
  assert.deepEqual({ ...metadata, ...extra }, JSON.parse(embedded));
});

test('ARCH-01: cardinalidade, pares sem autorrelações e recortes', () => {
  for (const [kind, count, size] of [
    ['pilot', 3 * 177, 177], ['flows', 177 * 176, 176], ['series', 20 * 3 * 177, 177]
  ]) {
    const { rows, slice } = scenario(kind);
    assert.equal(rows.length, count);
    assert.equal(slice.length, size);
    assert.equal(new Set(rows.map(r => [r.indicator, r.period, r.region, r.destination].join('/'))).size, count);
    assert.ok(rows.every(r => r.region !== r.destination));
    assert.ok(slice.every(r => r.period === 1 && r.indicator === rows[0].indicator &&
      (kind !== 'flows' || r.region === rows[0].region)));
  }
});

test('ARCH-01: mede bytes UTF-8 e descomprime JSON antes da análise', () => {
  const result = measure('["ã"]', true, 1);
  assert.equal(result.bytes, 6);
  assert.ok(result.gzip > 0 && result.ms >= 0 && Number.isFinite(result.heapBytes));
  assert.throws(() => measure('{', true, 1), SyntaxError);
});
