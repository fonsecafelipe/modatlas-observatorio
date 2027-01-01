// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: o que só uma edição traz na interface. Dados fictícios, sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { initStore, primaryContext } from '../src/ui/store.mjs';
import { currentSection, markSection, placeLicenses, readingLine } from '../src/ui/pages.mjs';
import { dom } from '../src/ui/dom.mjs';
import { switchLayerInfo } from '../src/ui/inspect.mjs';
import { navigate } from '../src/ui/main.mjs';
import { renderTable } from '../src/ui/reading.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
initStore(structuredClone(data), '', () => {});
const row = iso => new RegExp(`data-country="${iso}"[\\s\\S]*?</tr>`).exec(dom.rows.innerHTML)[0];

test('a tabela traz o número da fonte ao lado da razão, e a ficha diz o cálculo', t => {
  // refocus lê o foco atual ao trocar a ficha.
  globalThis.document = { activeElement: null, body: null, querySelector: () => null };
  t.after(() => delete globalThis.document);
  const { stage } = primaryContext();
  stage.unit = '%';
  stage.values.ALB = { status: 'reported', value: 100, published_value: 100.004, value_origin: 'atlas_derived' };
  stage.values.ARM = { status: 'reported', value: 25, value_origin: 'reported' };
  dom.mapIsoList = ['ALB', 'ARM'];
  dom.countrySearch = { value: '' };
  dom.rows = {};
  renderTable();
  assert.match(row('ALB'), /100 %[\s\S]*<br>100,004 % publicado pela fonte/);
  assert.doesNotMatch(row('ARM'), /publicado pela fonte/);

  dom.layerInfoSwitch = { replaceChildren() {} };
  dom.metaPanel = {};
  switchLayerInfo('primary');
  assert.doesNotMatch(dom.metaPanel.innerHTML, /<dt>Cálculo<\/dt>/);
  stage.methodology = { ...stage.methodology, derivation: 'Razão fictícia <de teste>' };
  switchLayerInfo('primary');
  assert.match(dom.metaPanel.innerHTML, /<dt>Cálculo<\/dt><dd>Razão fictícia &lt;de teste&gt;<\/dd>/);
});

test('sem o link de Aprender, o endereço dele volta ao Explorar', t => {
  globalThis.window = { scrollTo() {} };
  globalThis.document = { title: 'ModAtlas', getElementById: () => null };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  let opened = 0;
  const page = () => ({ hidden: true, focus() {} });
  const link = hash => ({ hash, current: false, setAttribute() { this.current = true; }, removeAttribute() { this.current = false; } });
  Object.assign(dom, { workspace: page(), learn: page(), lessons: { querySelector: () => { opened++; return {}; } }, about: page(), legal: page(), countryPanel: { classList: { contains: () => false } } });
  for (const [links, shown] of [[['#explorar', '#aprender', '#sobre'], 'learn'], [['#explorar', '#sobre'], 'workspace']]) {
    dom.spaces = { children: links.map(link) };
    navigate('aprender');
    assert.equal(opened, 1, 'as gravuras só são pedidas quando Aprender abre');
    assert.deepEqual(['workspace', 'learn', 'about'].filter(name => !dom[name].hidden), [shown]);
    assert.deepEqual(dom.spaces.children.filter(item => item.current).map(item => item.hash), [shown === 'learn' ? '#aprender' : '#explorar']);
  }
});

test('Licenças e privacidade abre por endereço, com foco, título próprio e Sobre marcado na navegação', t => {
  const seen = [], section = { focus: () => seen.push('seção'), scrollIntoView: () => seen.push('rolagem') };
  globalThis.window = { scrollTo() {} };
  globalThis.document = { title: 'Página', getElementById: id => (id === 'licencas-privacidade' ? section : null) };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const page = name => ({ hidden: true, scrollTop: 50, focus: () => seen.push(name), scrollHeight: 900, clientHeight: 500, getBoundingClientRect: () => ({ top: 0 }),
    querySelector: () => ({ querySelector: () => ({}) }), querySelectorAll: () => [] });
  const link = hash => ({ hash, current: null, setAttribute(_, value) { this.current = value; }, removeAttribute() { this.current = null; } });
  Object.assign(dom, { workspace: page('explorar'), learn: page('aprender'), about: page('sobre'), legal: page('licencas'),
    spaces: { children: ['#explorar', '#aprender', '#sobre'].map(link) }, countryPanel: { classList: { contains: () => false } } });
  const state = () => [['workspace', 'learn', 'about', 'legal'].filter(name => !dom[name].hidden).join(), dom.spaces.children.filter(item => item.current).map(item => item.hash).join(), document.title.split(' · ')[0], seen.splice(0).join()];
  navigate('licencas');
  assert.deepEqual(state(), ['legal', '#sobre', 'Licenças e privacidade', 'licencas']);
  assert.equal(dom.legal.scrollTop, 0);
  navigate('licencas-privacidade');
  assert.deepEqual(state(), ['legal', '#sobre', 'Licenças e privacidade', 'seção,rolagem']);
  navigate('sobre');
  assert.deepEqual(state(), ['about', '#sobre', 'Sobre', 'sobre']);
  // Quem volta de Licenças encontra Sobre onde parou; pela navegação, no alto.
  dom.about.scrollTop = 420;
  markSection();
  navigate('licencas');
  dom.about.scrollTop = 0;
  navigate('sobre');
  assert.equal(dom.about.scrollTop, 420);
  navigate('explorar');
  navigate('sobre');
  assert.equal(dom.about.scrollTop, 0);
  state();
  navigate('licencas-inexistente');
  assert.deepEqual(state().slice(0, 2), ['workspace', '#explorar']);
  assert.notEqual(document.title.split(' · ')[0], 'Sobre');
});

test('o índice marca a seção em leitura, e as últimas também têm a sua vez', () => {
  // Página de 2000 px em área de 800: as duas últimas seções nunca chegam ao alto.
  const sections = [100, 600, 1300, 1600], max = 1200, seen = [];
  for (let scroll = 0; scroll <= max; scroll += 20) seen.push(currentSection(sections.map(top => top - scroll), readingLine({ top: 0, bottom: 800, scroll, max })));
  assert.equal(seen[0], 0);
  assert.equal(seen.at(-1), 3);
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3]);
  assert.deepEqual(seen, seen.toSorted((a, b) => a - b), 'descer nunca volta o índice');
  assert.equal(readingLine({ top: 50, bottom: 850, scroll: 0, max: 0 }), 210, 'página que não rola');
});

test('os textos de licença vão do fim do arquivo para o quadro de cada um', t => {
  const boxes = { a: [], b: [] }, gone = [];
  const source = (license, ...children) => ({ dataset: { license }, children, remove: () => gone.push(license) });
  globalThis.document = { querySelectorAll: () => [source('a', 'texto a'), source('b', 'texto b')], getElementById: id => ({ append: (...items) => boxes[id].push(...items) }) };
  t.after(() => delete globalThis.document);
  placeLicenses();
  assert.deepEqual(boxes, { a: ['texto a'], b: ['texto b'] });
  assert.deepEqual(gone, ['a', 'b']);
});
