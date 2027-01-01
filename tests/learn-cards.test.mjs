// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { restoreView } from '../src/ui/catalog.mjs';
import { initStore } from '../src/ui/store.mjs';
import { dom } from '../src/ui/dom.mjs';
import { setEdition } from '../src/ui/edition.mjs';
import { drawLessons, ENGRAVINGS, lessonsNote, renderLessons, toggleLesson } from '../src/ui/lessons.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const plain = text => text.replace(/<[^>]+>/g, '').replaceAll('&quot;', '"').replaceAll('&amp;', '&').replace(/\*/g, '').trim();
const page = read('src/index.template.html').match(/<div id="lessons">([\s\S]*?)\n<\/div><\/section>/)[1];
const articles = page.split('<article>').slice(1);
const source = read('docs/LEARN-CARDS.md');
const cards = [...source.matchAll(/^## \d\. (.+)\n([\s\S]*?)(?=^## )/gm)];
const references = [...source.matchAll(/^\| ([^|]+) \| (Cards? [^|]+) \|/gm)];
const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));

test('os cinco cards trazem os textos de LEARN-CARDS.md, com início em maiúscula', () => {
  assert.equal(cards.length, 5);
  assert.equal(articles.length, 5);
  cards.forEach(([, question, body], i) => {
    const text = plain(articles[i]);
    assert.ok(text.includes(plain(question)));
    for (const paragraph of body.split('**Para conduzir em aula:**')[0].trim().split('\n\n'))
      assert.ok(text.includes(plain(paragraph)), `card ${i + 1}: ${paragraph.slice(0, 30)}`);
    for (const field of ['Para conduzir em aula', 'Outra vista', 'Ao ler']) {
      const value = plain(body.match(new RegExp(`\\*\\*${field}:\\*\\* (.+)`))[1]);
      assert.ok(text.includes(value[0].toUpperCase() + value.slice(1)), `card ${i + 1}: ${field}`);
    }
    for (const [, work, used] of references)
      assert.equal(text.includes(plain(work)), used.includes(String(i + 1)), `card ${i + 1}: ${work.slice(0, 20)}`);
    assert.doesNotMatch(articles[i], /\*/);
  });
});
test('cada card abre por inteiro a vista prevista', () => {
  cards.forEach(([, , body], i) => {
    const view = articles[i].match(/data-view="([^"]+)"/)[1].replaceAll('&amp;', '&');
    assert.equal(view, body.match(/`(\?.+?)`/)[1]);
    const { state, partial } = restoreView(view, data);
    assert.equal(partial, false, `card ${i + 1}`);
    assert.ok(state.compareMode || state.activeLayers.length === 2);
  });
});

// Página simulada, só com o que o estado dos cards e as gravuras usam.
const fakeCards = () => articles.map((article, i) => {
  const names = new Set(), question = article.match(/<h2[^>]*>([^<]*)</)[1];
  const title = { id: `lesson${i + 1}`, toggle: null, text: question, get textContent() { return this.toggle?.textContent ?? this.text; },
    set textContent(value) { this.text = value; this.toggle = null; }, replaceChildren(button) { this.toggle = button; } };
  const parts = { '[data-view]': { dataset: { view: article.match(/data-view="([^"]+)"/)[1].replaceAll('&amp;', '&') } }, '.lesson-body': { hidden: false, style: {} }, '.lesson-soon': { hidden: true }, h2: title };
  const card = { parts, names, question, classList: { toggle: (name, on) => (on ? names.add(name) : names.delete(name)), remove: name => names.delete(name), contains: name => names.has(name) },
    querySelector: selector => (selector === '.lesson-toggle' ? title.toggle : parts[selector]) };
  return card;
});
function fakeDocument(t, cardsShown) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document');
  t.after(() => { if (saved) Object.defineProperty(globalThis, 'document', saved); else delete globalThis.document; });
  globalThis.document = { createElement: () => ({ attrs: {}, setAttribute(name, value) { this.attrs[name] = value; }, getAttribute(name) { return this.attrs[name]; },
    closest(selector) { return selector === '.lesson-toggle' ? this : cardsShown.find(card => card.querySelector('.lesson-toggle') === this); } }) };
}
const only = (...ids) => ({ ...data, resources: data.resources.filter(r => ids.includes(r.id)) });
const COTTON_NOTE = 'A pergunta do algodão já pode ser aberta. As outras quatro esperam os dados de cada tema.';

test('o card abre quando a edição tem toda a vista dele, e volta a abrir em outra edição', t => {
  const saved = { ...dom }, cardsShown = fakeCards();
  fakeDocument(t, cardsShown);
  t.after(() => setEdition(null));
  t.after(() => { for (const key of ['lessons', 'lessonsNote']) if (key in saved) dom[key] = saved[key]; else delete dom[key]; });
  dom.lessons = { querySelectorAll: () => cardsShown };
  dom.lessonsNote = { textContent: 'texto da página', hidden: false };
  const state = (payload, edition = { release_id: 'ensaio', date: null }) => {
    initStore(payload, '', () => {});
    setEdition(edition);
    renderLessons();
    for (const { parts, names, question } of cardsShown) {
      const soon = names.has('is-soon'), toggle = parts.h2.toggle;
      assert.deepEqual([parts['.lesson-body'].hidden, parts['.lesson-soon'].hidden, !toggle], [soon, !soon, soon]);
      assert.equal(parts.h2.textContent, question);
      assert.equal(names.has('is-open'), false, 'começa fechado');
      if (toggle) assert.deepEqual(toggle.attrs, { 'aria-controls': parts['.lesson-body'].id, 'aria-expanded': 'false' });
    }
    return [cardsShown.map(card => !card.names.has('is-soon')), dom.lessonsNote.hidden ? null : dom.lessonsNote.textContent];
  };
  const [yes, no] = [true, false];
  assert.deepEqual(state(data), [[yes, yes, yes, yes, yes], 'texto da página']);
  // Como na abertura: eletricidade, sem o carvão, não basta para o card 5.
  assert.deepEqual(state(only('algodao', 'eletricidade')), [[yes, no, no, no, no], COTTON_NOTE]);
  assert.deepEqual(state(only('eletricidade')), [[no, no, no, no, no], null]);
  assert.deepEqual(state(only('algodao', 'cobalto')), [[yes, yes, no, no, no], null], 'a frase fala de quatro cards à espera');
  // Na saída web, as etapas já são conhecidas antes de a edição ser lida, e continuam se a leitura falhar.
  assert.deepEqual(state(only('algodao', 'eletricidade'), null), [[no, no, no, no, no], null]);
  const partial = only('algodao');
  partial.resources = partial.resources.map(r => ({ ...r, stages: r.stages.filter(s => s.id !== 'mill-use') }));
  assert.deepEqual(state(partial)[0], [no, no, no, no, no]);
  assert.deepEqual(state(data), [[yes, yes, yes, yes, yes], 'texto da página']);
});

test('abrir um card fecha o outro, e o clicado fica na mesma coluna e na mesma altura', t => {
  const saved = { ...dom }, cardsShown = fakeCards(), style = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle');
  fakeDocument(t, cardsShown);
  t.after(() => {
    setEdition(null);
    for (const key of ['lessons', 'lessonsNote', 'learn']) if (key in saved) dom[key] = saved[key]; else delete dom[key];
    if (style) Object.defineProperty(globalThis, 'getComputedStyle', style); else delete globalThis.getComputedStyle;
  });
  dom.lessons = { querySelectorAll: () => cardsShown };
  dom.lessonsNote = { textContent: '', hidden: false };
  dom.learn = { scrollHeight: 3000, clientHeight: 800, scrollTop: 900 };
  initStore(data, '', () => {});
  setEdition({ release_id: 'ensaio', date: null });
  renderLessons();
  const crossed = new Set();
  globalThis.getComputedStyle = card => { const i = cardsShown.indexOf(card); return { float: (i % 2 === 0) !== crossed.has(i) ? 'right' : 'left' }; };
  const toggles = cardsShown.map(card => card.parts.h2.toggle);
  // O primeiro card, aberto, ocupa 600 px acima dos demais.
  toggles.forEach((toggle, i) => { toggle.getBoundingClientRect = () => ({ top: 100 * i + (i && cardsShown[0].names.has('is-open') ? 600 : 0) }); });
  const open = () => cardsShown.map(card => [card.names.has('is-open'), card.parts.h2.toggle?.attrs['aria-expanded']].join());
  const only = n => cardsShown.map((_, i) => (i === n ? 'true,true' : 'false,false'));
  assert.equal(toggleLesson(toggles[0]), true);
  assert.deepEqual(open(), only(0));
  assert.equal(dom.learn.scrollTop, 900, 'sem outro aberto, a rolagem não muda');
  crossed.add(2);
  assert.equal(toggleLesson(toggles[2]), true);
  assert.deepEqual(open(), only(2));
  assert.equal(dom.learn.scrollTop, 300, 'a rolagem acompanha o que fechou acima');
  assert.ok(cardsShown[2].names.has('is-crossed'), 'fica na coluna em que foi clicado');
  assert.ok(cardsShown.every(card => !card.parts['.lesson-body'].style.transition), 'a animação volta depois da troca');
  renderLessons();
  assert.deepEqual(open(), only(2), 'continua aberto quando a edição é relida');
  toggleLesson(toggles[2]);
  assert.deepEqual(open(), only(-1));
  assert.ok(cardsShown[2].names.has('is-crossed'), 'fechar também não muda a coluna');
  toggleLesson(toggles[3]);
  assert.ok(!cardsShown[2].names.has('is-crossed') && !cardsShown[3].names.has('is-crossed'));
  assert.equal(toggleLesson({ closest: () => null }), false, 'clique fora da pergunta');
});
test('"Abrir vista" e as quatro seções ficam na parte que se abre, depois dos dois parágrafos', () => {
  const css = read('src/app.css');
  articles.forEach((article, i) => {
    const [head, body] = article.split('<div class="lesson-body">');
    assert.doesNotMatch(head, /<button|<details/, `card ${i + 1}`);
    assert.match(body, /^<div><p>[\s\S]*?<\/p><p>[\s\S]*?<\/p>\s*<button data-view=[^>]*>Abrir vista →<\/button>\s*<details>/);
    assert.equal(body.match(/<details>/g).length, 4);
  });
  // O texto só fecha quando a pergunta já virou botão.
  assert.match(css, /#lessons article:has\(\.lesson-toggle\):not\(\.is-open\) \.lesson-body \{[^}]*visibility: hidden/);
  assert.doesNotMatch(css, /^\.lesson-body \{[^}]*(0fr|hidden)/m);
});

// Sem navegador nos testes, a ligação do clique e a área dele são conferidas no código.
test('o clique na pergunta abre o card antes de procurar a vista, e a área é o cabeçalho inteiro', () => {
  const click = read('src/ui/main.mjs').split('dom.lessons.onclick = event => {')[1].split('\n  };')[0];
  assert.match(click, /^\s*if \(toggleLesson\(event\.target\)\) return;\s*const button = event\.target\.closest\('\[data-view\]'\);/);
  const css = read('src/app.css');
  assert.match(css, /^\.lesson-head \{[^}]*position: relative/m);
  assert.match(css, /^\.lesson-toggle::after \{ content: ""; position: absolute; inset: 0;/m);
  assert.match(css, /^\.lesson-toggle:focus-visible::after \{ outline: 3px solid/m);
  assert.match(css, /:not\(\.is-open\) \.lesson-body \{ grid-template-rows: 0fr;/);
  assert.match(css.split('@media (prefers-reduced-motion: no-preference) {')[1].split('\n}')[0], /\.lesson-body \{ transition:/);
  assert.equal(css.match(/\.lesson-body \{ transition:/g).length, 1);
});

test('ao lado de um card aberto, o seguinte da coluna passa para a outra', () => {
  const css = read('src/app.css'), cases = ':is(.is-crossed, .is-open:not(.is-crossed) + article + article, .is-crossed + article)';
  assert.ok(css.includes('\n#lessons article:nth-of-type(odd) { float: right; clear: right; }\n'));
  assert.ok(css.includes(`\n#lessons article:nth-of-type(odd)${cases} { float: left; clear: left; }\n`));
  assert.ok(css.includes(`\n#lessons article:nth-of-type(even)${cases} { float: right; clear: right; }\n`));
  assert.equal(css.match(/^#lessons article:nth-of-type.*float/gm).length, 3);
  assert.match(css, /^#learn, html:has\(#learn:not\(\[hidden\]\)\) \{ overflow-anchor: none; \}/m);
});

// Cada texto no seu lugar: a apresentação, ou o cabeçalho dos cards que a linha nomeia.
const CARD_OF = { 'Algodão, sob a pergunta': [0], 'Cobalto e terras-raras': [1, 3], Poliéster: [2], Eletricidade: [4], 'Etiqueta dos quatro cards': [0, 1, 2, 3, 4] };
function partOf(learn, where) {
  if (!CARD_OF[where]) return learn.split('</header>')[0];
  const heads = CARD_OF[where].map(i => articles[i].split('lesson-body')[0]);
  const lines = heads.map(head => head.match(where.startsWith('Etiqueta') ? /<p class="lesson-soon"[^>]*>([^<]*)</ : /<\/h2><p>([^<]*)</)[1]);
  assert.equal(new Set(lines).size, 1, where);
  return lines[0];
}

test('os textos novos são os aprovados em 30/12/2026', () => {
  const approved = read('docs/superpowers/specs/2026-12-30-cards-abertura-design.md'), learn = read('src/index.template.html').split('id="learn"')[1].split('</section>')[0];
  const rows = [...approved.split('## Textos novos')[1].split('\n## ')[0].matchAll(/^\| (?!Onde|---)([^|]+) \| ([^|]+) \|$/gm)].map(match => [match[1], match[2]]);
  assert.equal(rows.length, 8);
  for (const [where, text] of rows) {
    if (where === 'Apoio 2') assert.equal(lessonsNote([true, false, false, false, false], ''), text);
    else assert.ok(plain(partOf(learn, where)).includes(text), where);
  }
  assert.equal(learn.match(/Em preparação/g).length, 5);
});

test('a gravura é desenhada uma vez, oculta ao leitor de tela, com pontos dentro da área', t => {
  const drawn = [], saved = Object.getOwnPropertyDescriptor(globalThis, 'document'), before = dom.lessons;
  t.after(() => { dom.lessons = before; if (saved) Object.defineProperty(globalThis, 'document', saved); else delete globalThis.document; });
  const context = { scale() {}, translate() {}, rotate() {}, beginPath() {}, stroke() {}, lineTo() {}, createLinearGradient: () => ({ addColorStop() {} }) };
  globalThis.document = { createElement: () => ({ attrs: {}, getContext: () => context, setAttribute(name, value) { this.attrs[name] = value; } }) };
  const heads = articles.map(() => ({ append: canvas => drawn.push(canvas) }));
  dom.lessons = { querySelector: () => drawn[0] ?? null, querySelectorAll: () => heads };
  drawLessons();
  drawLessons();
  assert.equal(drawn.length, 5);
  assert.ok(drawn.every(canvas => canvas.attrs['aria-hidden'] === 'true'));
  for (const { point, count, steps } of ENGRAVINGS) for (let i = 0; i < count; i += 7) for (let j = 0; j <= steps; j += 2)
    assert.ok(point(i, j / steps).every(value => Math.abs(value) < 255), 'fora da área');
});

// Sem navegador nos testes, as ligações são conferidas no código, como a limpeza da página em ui-web-view.
test('a página refaz os cards ao abrir, ao ler e ao perder a edição, depois de a registrar', () => {
  const main = read('src/ui/main.mjs');
  const parts = { start: main.split('\nfunction start() {')[1], leitura: main.split('onEdition: (layers, edition) => {')[1], retirada: main.split('function clearWithdrawn() {')[1] };
  for (const [name, body] of Object.entries(parts)) {
    const known = body.indexOf('setEdition('), cards = body.indexOf('renderLessons();'), end = body.search(name === 'leitura' ? /\n  \} \}\);/ : /\n\}\n/);
    assert.ok(known > 0 && known < cards && cards < end, name);
  }
});
