// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { setPrimaryResource, setSelectedCountry } from '../src/state.mjs';
import { initStore, resources, getState, commitState, replaceState, subscribe, primaryContext, secondaryContext,
  visibleContexts } from '../src/ui/store.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
const start = search => { const urls = []; initStore(data, search, url => urls.push(url)); return urls; };

test('estado inicial e link com parte inválida abrem o tema padrão', () => {
  for (const search of ['', '?layers=%25']) {
    start(search);
    assert.equal(primaryContext().resource.id, 'algodao');
    assert.equal(secondaryContext(), null);
    assert.equal(visibleContexts().length, 1);
  }
});
test('commitState avisa uma vez e grava o endereço; replaceState não avisa', () => {
  const urls = start('');
  let calls = 0;
  const stop = subscribe(() => { calls++; assert.equal(primaryContext().resource.id, 'litio'); });
  commitState(setPrimaryResource(getState(), resources, 'litio'));
  assert.equal(calls, 1);
  assert.match(urls[0], /layers=litio/);
  replaceState(setSelectedCountry(getState(), 'BRA'));
  assert.equal(calls, 1);
  assert.equal(getState().selectedCountry, 'BRA');
  stop();
});
