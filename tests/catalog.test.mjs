// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { neutral, restoreView, chooseLayer, topicMatches, renderTopics, bindTopics } from '../src/ui/catalog.mjs';
import { dom } from '../src/ui/dom.mjs';
import { initStore } from '../src/ui/store.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
const list = data.resources;
const ids = state => state.activeLayers.map(l => `${l.role}:${l.resourceId}:${l.stageId}`);
const one = chooseLayer(neutral(), list, 'primary', 'litio', 'mineracao');

test('sem camada no endereço, a entrada é neutra e sem aviso', () => {
  assert.deepEqual(restoreView('', data), { state: neutral(), partial: false });
});
test('link sem nenhuma camada válida abre neutro, com aviso, e não escolhe um tema', () => {
  for (const search of ['?layers=inexistente:x:absolute', '?layers=%25:%25', '?country=BRA', '?mode=stages'])
    assert.deepEqual(restoreView(search, data), { state: neutral(), partial: true }, search);
});
test('link em parte válido recupera só o que identifica e avisa', () => {
  for (const search of ['?layers=litio:mineracao:absolute,inexistente:x:absolute', '?layers=litio:mineracao:errada',
    '?layers=litio:mineracao:absolute&country=ZZZ', '?layers=litio:mineracao:absolute&mode=stages&compare=mineracao,x',
    '?layers=litio:mineracao:absolute,litio:mineracao:absolute']) {
    const { state, partial } = restoreView(search, data);
    assert.deepEqual(ids(state), ['primary:litio:mineracao'], search);
    assert.equal(partial, true, search);
    assert.equal(state.selectedCountry, null);
    assert.equal(state.compareMode, null);
  }
});
test('trocar um tema preserva o outro, e a escolha recusada não altera a vista', () => {
  const two = chooseLayer(one, list, 'secondary', 'eletricidade', 'intensidade-carbono');
  assert.deepEqual(ids(chooseLayer(two, list, 'primary', 'carvao', 'producao')), ['primary:carvao:producao', 'secondary:eletricidade:intensidade-carbono']);
  const before = structuredClone(two);
  assert.throws(() => chooseLayer(two, list, 'secondary', 'litio', 'mineracao'), /já ativo/);
  assert.throws(() => chooseLayer(two, list, 'primary', 'fibras-celulosicas-manufaturadas', 'industrial-sites'), /não cruzam/);
  assert.throws(() => chooseLayer(neutral(), list, 'secondary', 'litio', 'mineracao'), /primeiro tema/);
  assert.deepEqual(two, before);
});
test('a busca encontra por nome sem acento, sinônimo e indicador, dentro do eixo escolhido', () => {
  const found = (query, axis = 'all') => list.filter(r => topicMatches(r, query, axis)).map(r => r.id);
  assert.deepEqual(found('litio'), ['litio']);
  assert.ok(found('viscose').includes('fibras-celulosicas-manufaturadas'));
  assert.ok(found('refino').includes('cobalto'));
  assert.deepEqual(found('litio', 'energia'), []);
  assert.deepEqual(found('xyz'), []);
});
test('sem o primeiro tema do link, o segundo não herda a comparação', () => {
  const search = '?layers=inexistente:mineracao:absolute,litio:mineracao:absolute&mode=stages&compare=mineracao,refino';
  const { state, partial } = restoreView(search, data);
  assert.deepEqual([ids(state), state.compareMode, partial], [['primary:litio:mineracao'], null, true]);
  assert.ok(restoreView(search.replace('inexistente:mineracao:absolute,', ''), data).state.compareMode);
});
test('o menu só oferece os grupos que têm tema na edição', () => {
  Object.assign(dom, { query: { value: '' }, axes: {}, preview: {}, resourceRail: { classList: { remove() {} } }, resourceGroups: { querySelectorAll: () => [] } });
  let click;
  dom.query.addEventListener = dom.resourceGroups.addEventListener = () => {};
  dom.query.focus = () => {};
  dom.resourceRail.addEventListener = (type, listener) => { if (type === 'click') click = listener; };
  bindTopics(() => {}, () => {});
  const offered = (resources, reset = true) => {
    initStore({ ...data, resources }, '', () => {});
    renderTopics(reset);
    return [...dom.axes.innerHTML.matchAll(/data-axis="(\w+)"/g)].map(m => m[1]);
  };
  assert.deepEqual(offered(list), ['all', 'materiais', 'infraestrutura', 'energia']);
  assert.deepEqual(offered(list.filter(r => ['algodao', 'eletricidade'].includes(r.id))), ['all', 'materiais', 'energia']);
  assert.match(dom.resourceGroups.innerHTML, /<h3>Produção têxtil<\/h3>/);
  assert.deepEqual(offered([{ ...list.find(r => r.id === 'eletricidade'), axes: ['infraestrutura'] }]), ['all', 'infraestrutura', 'energia']);
  // O grupo escolhido some com a edição: o menu volta a Todos, em vez de ficar vazio.
  offered(list);
  click({ target: { closest: () => ({ dataset: { axis: 'infraestrutura' }, hasAttribute: () => false }) } });
  assert.match(dom.axes.innerHTML, /data-axis="infraestrutura" aria-pressed="true"/);
  offered(list.filter(r => r.id === 'eletricidade'), false);
  assert.match(dom.axes.innerHTML, /data-axis="all" aria-pressed="true"/);
  assert.match(dom.resourceGroups.innerHTML, /data-resource="eletricidade"/);
});
