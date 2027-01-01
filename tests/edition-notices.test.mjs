// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #120: cada saída leva só os avisos da sua edição. A científica é simulada, com dados inventados, e não sai do teste.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific } from '../fixtures/scientific-copy.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { assembleAtlas, buildPayload } from '../scripts/render.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { assertEditionTexts, editionTemplate, isScientific } from '../src/edition-notices.mjs';
import { buildShell, offeredStages } from '../src/web-shell.mjs';
import { dom } from '../src/ui/dom.mjs';
import { editionText, renderEdition, setEdition, tableNote } from '../src/ui/edition.mjs';
import { renderTable } from '../src/ui/reading.mjs';
import { initStore } from '../src/ui/store.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = readFileSync(root + 'src/index.template.html', 'utf8');
const FICTIONAL = /fict[íi]ci|demonstração:|demo-notice|não usar em pesquisa|não deve ser citada/i;
const demo = buildPayload(await loadDemoData(root));
const shell = buildShell(demo, offeredStages(buildArtifacts(await loadWebPilot())));
// O que a pessoa lê na página, sem os programas nem os dados.
const visible = html => html.replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<style\b[\s\S]*?<\/style>/g, '');
const scientific = payload => asScientific(structuredClone(payload));

test('a página fictícia mostra todos os avisos, completa e na web', async () => {
  for (const [payload, web] of [[demo, false], [shell, true]]) {
    const html = visible((await assembleAtlas(root, payload, web)).html);
    for (const text of ['Demonstração com dados fictícios.">', 'Demonstração: dados fictícios, não usar em pesquisa</div>',
      'Com dados fictícios, as vistas mostram', 'Todos os números desta versão são fictícios', 'esta versão não deve ser citada como fonte']) {
      assert.ok(html.includes(text), text);
    }
    assert.doesNotMatch(html, /editionLine/);
  }
});

test('a página científica não traz nenhum aviso e abre a faixa da edição', async () => {
  const html = visible((await assembleAtlas(root, scientific(shell), true)).html);
  assert.doesNotMatch(html, FICTIONAL);
  assert.match(html, /<p class="edition-line" id="editionLine"><\/p>\s*<header class="atlas-head">/);
  for (const text of ['As vistas ajudam a investigar cada uma, sem esgotar a resposta.', 'Só entram no atlas fontes com direitos conferidos.',
    'Ao usar um valor do mapa, cite a fonte dele, além da edição do ModAtlas.']) assert.ok(html.includes(text), text);
});

test('sem a marca expressa de edição científica, os avisos ficam', () => {
  for (const catalog of [undefined, null, {}, { demo_only: true }, { demo_only: null }, { demo_only: 0 }, { demo_only: 'false' }]) {
    assert.equal(isScientific(catalog), false);
    assert.equal(editionTemplate(template, catalog), template);
  }
});

test('aviso mudado ou repetido no modelo interrompe a montagem nas duas edições', () => {
  for (const demo_only of [true, false]) {
    assert.throws(() => editionTemplate(template.replace('não usar em pesquisa', 'teste'), { demo_only }), /Aviso de dados fictícios/);
    assert.throws(() => editionTemplate(template + 'Por trazer números fictícios, esta versão não deve ser citada como fonte.', { demo_only }), /repetido/);
  }
  // Um aviso novo no modelo, fora da lista, apareceria na página científica.
  assert.doesNotMatch(editionTemplate(template, { demo_only: false }), FICTIONAL);
});

test('a faixa informa edição, data e fontes, sem repetir', () => {
  const open = { release_id: 'piloto-b', date: '2027-01-01' };
  assert.equal(editionText(null, ['Fonte A']), '');
  assert.equal(editionText(open, []), 'Edição piloto-b, de 1º de janeiro de 2027');
  assert.equal(editionText({ ...open, date: null }, ['Fonte A', undefined, 'Fonte A']), 'Edição piloto-b · Fonte: Fonte A');
  assert.equal(editionText(open, ['Fonte A', 'Fonte B']), 'Edição piloto-b, de 1º de janeiro de 2027 · Fontes: Fonte A e Fonte B');
});

test('faixa e tabela seguem a edição aberta, e a demonstração mantém o aviso', t => {
  t.after(() => { setEdition(null); delete dom.editionLine; });
  const query = '?layers=eletricidade:geracao:absolute';
  setEdition({ release_id: 'piloto-b', date: '2026-12-23' });
  initStore(demo, query, () => {});
  assert.equal(tableNote(), 'dados fictícios');
  dom.editionLine = undefined;
  renderEdition(); // a demonstração não tem a faixa
  dom.editionLine = { textContent: '' };
  initStore(scientific(demo), query, () => {});
  assert.equal(tableNote(), 'edição piloto-b');
  renderEdition();
  assert.equal(dom.editionLine.textContent, 'Edição piloto-b, de 23 de dezembro de 2026 · Fonte: ModAtlas — dados fictícios');
  // Carregando ou com falha: nem edição, nem aviso de dados fictícios.
  setEdition(null);
  renderEdition();
  assert.equal(dom.editionLine.textContent, '');
  assert.equal(tableNote(), '');
});

test('a montagem recusa texto de demonstração em edição científica', async () => {
  const changes = { titulo: p => { p.catalog.title = 'ModAtlas (DEMO)'; }, subtitulo: p => { p.catalog.subtitle = 'Ambiente com demonstrações.'; },
    familia: p => { p.catalog.families[0].description = 'Grupo para demonstração.'; }, nome_familia: p => { p.catalog.families[0].label = 'DEMO_energia'; },
    tema: p => { p.resources[0].label = 'Tema ' + 'fictício'.normalize('NFD'); }, nota: p => { p.resources[0].availability_note = 'Dados fictícios.'; },
    descricao: p => { p.resources[0].description = 'Os valores são fictícios.'; }, etapa: p => { p.resources[0].stages[0].label = 'Geração fictícia'; } };
  assert.doesNotThrow(() => assertEditionTexts(scientific(shell)));
  assert.doesNotThrow(() => assertEditionTexts(shell));
  for (const [name, change] of Object.entries(changes)) {
    const payload = structuredClone(scientific(shell));
    change(payload);
    for (const web of [true, false]) await assert.rejects(assembleAtlas(root, payload, web), /Texto de demonstração/, name);
  }
  const plain = scientific(shell);
  plain.resources[0].description = 'Demografia, fibras sintéticas e projeto demonstrativo.';
  assert.doesNotThrow(() => assertEditionTexts(plain));
});

test('a tabela traz a nota da edição certa, e sem a marca mantém o aviso', t => {
  const before = { ...dom };
  t.after(() => { setEdition(null); for (const key of Object.keys(dom)) delete dom[key]; Object.assign(dom, before); });
  Object.assign(dom, { rows: { innerHTML: '' }, countrySearch: { value: '' }, mapIsoList: ['BRA'] });
  const caption = catalog => {
    setEdition({ release_id: 'piloto-b', date: null });
    initStore({ ...scientific(demo), catalog: { ...scientific(demo).catalog, ...catalog } }, '?layers=eletricidade:geracao:absolute', () => {});
    renderTable();
    return /<caption>(.*?)<\/caption>/.exec(dom.rows.innerHTML)[1];
  };
  assert.match(caption({ demo_only: false }), /^\d+ territórios · edição piloto-b$/);
  for (const demo_only of [true, undefined, null]) assert.match(caption({ demo_only }), /^\d+ territórios · dados fictícios$/);
});

// Sem navegador nos testes, a ligação com a página é conferida no código.
test('na interface, só edition.mjs menciona dados fictícios, e a página liga a edição à faixa', () => {
  const code = Object.fromEntries(readdirSync(root + 'src/ui').map(f => [f, readFileSync(root + 'src/ui/' + f, 'utf8').replace(/^\s*\/\/.*$/gm, '')]));
  assert.deepEqual(Object.keys(code).filter(f => FICTIONAL.test(code[f])), ['edition.mjs']);
  assert.match(code['dom.mjs'], /dom\.editionLine = document\.getElementById\('editionLine'\);/);
  const main = code['main.mjs'];
  assert.match(main, /onEdition: \(layers, edition\) => \{\s*if \(release\) \{[^}]+\}[^}]+clearWithdrawn\(\);[^}]+\}\s*applyOffer\(layers\);\s*setEdition\(edition\);\s*renderEdition\(\);/);
  assert.match(main, /function renderAll\(\) \{[^]*?\n  renderEdition\(\);[^]*?\n\}/);
  assert.match(main, /if \(!shell\) setEdition\(\{ release_id: atlas\.catalog\.version, date: null \}\);/);
});

test('fechar uma ficha não desloca a vista, e o deslocamento volta a valer depois', () => {
  const zoom = readFileSync(root + 'src/ui/map-zoom.mjs', 'utf8'), inspect = readFileSync(root + 'src/ui/inspect.mjs', 'utf8');
  assert.match(zoom, /holdView = true;\s*try \{ action\(\); \} finally \{ holdView = false; \}/);
  assert.match(zoom, /if \(holdView \|\| scale===1/);
  for (const name of ['closeCountry', 'closeDialog']) {
    const body = inspect.replaceAll('\r\n', '\n').split(`export function ${name}(`)[1].split('\n}')[0];
    assert.match(body, /keepView\(/, name);
    assert.doesNotMatch(body.replace(/keepView\([^]*$/, ''), /\.focus\(/, name);
  }
});
test('a marca da versão da abertura passa dos textos da edição para a página, e só aparece quando é declarada', async () => {
  const stages = offeredStages(buildArtifacts(await loadWebPilot())), marked = structuredClone(demo);
  marked.catalog.opening = true;
  assert.equal(buildShell(marked, stages).catalog.opening, true);
  assert.equal('opening' in shell.catalog, false);
});
