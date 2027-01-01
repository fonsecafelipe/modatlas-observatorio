// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvLine, normalizeHs6, numericOrNull, addToCountry, mapToSortedArray } from '../src/baci.mjs';

test('parser CSV preserva vírgulas entre aspas',()=>{
  assert.deepEqual(parseCsvLine('156,"Korea, Rep.",KOR'),['156','Korea, Rep.','KOR']);
});
test('normalização HS preserva código de seis dígitos',()=>{
  assert.equal(normalizeHs6('5503.20'),'550320');
  assert.equal(normalizeHs6(540220),'540220');
});
test('agregação BACI mantém valor e quantidade separadamente',()=>{
  const m=new Map();
  addToCountry(m,156,10.5,2);
  addToCountry(m,156,4.5,null);
  const countries=new Map([[156,{iso3:'CHN',name:'China'}]]);
  const [x]=mapToSortedArray(m,countries);
  assert.equal(x.value_kusd,15);
  assert.equal(x.quantity_t,2);
  assert.equal(x.value_rows,2);
  assert.equal(x.quantity_rows,1);
  assert.equal(numericOrNull('NA'),null);
});
