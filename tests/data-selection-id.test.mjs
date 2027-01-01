// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { convertEdition } from '../src/package-converter.mjs';
import { checkPayload } from '../src/publication-gate.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { LAYERS, writeDraft } from '../fixtures/pilot-ember.mjs';
import { pilotPackage } from './support/pilot-releases.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const legacy = JSON.parse(readFileSync(new URL('../fixtures/packages/legacy.json', import.meta.url), 'utf8'));

test('cada camada convertida leva o id da seleção que a pediu', t => {
  const out = convertEdition({ packages: [pilotPackage(t, 'piloto-a', writeDraft)], selection: [LAYERS.renovaveis], legacy });
  assert.equal(out.stages[0].stage.selection_id, 'renovaveis');
  assert.equal(out.tables[0].id, 'renovaveis');
});

test('a barreira aceita selection_id na camada e continua recusando campo desconhecido', async () => {
  const payload = buildPayload(await loadDemoData(root));
  const stage = payload.resources.flatMap(r => r.stages)[0];
  stage.selection_id = 'renovaveis';
  assert.deepEqual(checkPayload(payload), []);
  stage.inventado = 'x';
  assert.equal(checkPayload(payload)[0].rule, 'UNDECLARED');
});
