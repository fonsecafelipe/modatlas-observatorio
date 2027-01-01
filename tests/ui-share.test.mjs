// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { citations, citationLayer } from '../src/citation.mjs';
import { dom } from '../src/ui/dom.mjs';
import { pageAddress, copyOf, sharePanel, bindShare } from '../src/ui/share.mjs';
import { asScientific } from '../fixtures/scientific-copy.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { fileURLToPath } from 'node:url';
import { applyOffer, applyStages, initStore, replaceState } from '../src/ui/store.mjs';
import { citationNote, setEdition } from '../src/ui/edition.mjs';
import { createWebView } from '../src/ui/web-view.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { simulate } from '../fixtures/scientific-copy.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { buildShell, offeredStages } from '../src/web-shell.mjs';
import { appInfo, assembleAtlas, buildPayload } from '../scripts/render.mjs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const app = { version: '0.1.0', year: '2026', released: false, url: 'https://atlas.example/' };
const url = app.url + '?release=ensaio-b&layers=eletricidade%3Ageracao%3Aabsolute';
const layer = credit => citationLayer({ theme: 'Eletricidade', selection: { label: 'Geração', unit: 'TWh', periods: [{ start: '2025-01-01', end: '2025-12-31' }] },
  credits: [{ component: 'values', text: credit }], scaleMode: 'absolute' });
const cite = (change = {}) => citations({ app, edition: { release_id: 'ensaio-b', date: '2026-12-20' }, view: { layers: [layer('Rede inventada.')], url },
  accessed: '2026-12-24', scientific: false, ...change });
const panel = (change = {}) => String(sharePanel({ link: url, local: false, neutral: false, notice: citationNote(), cites: cite(), ...change }));
const keys = text => [...text.matchAll(/data-copy="(\w+)"/g)].map(m => m[1]);

test('com dados fictícios, só o link e o software podem ser copiados', () => {
  const text = panel();
  assert.deepEqual(keys(text), ['link', 'software']);
  assert.match(text, /Os dados desta edição são fictícios e não devem ser citados\./);
  assert.match(text, /Abre a mesma edição e a mesma vista\./);
  assert.match(text, /Formato ABNT, com a data de acesso de hoje\./);
  assert.doesNotMatch(text, /Este link só abre|Esta vista|Fontes dos dados|Edição dos dados/);
});

test('edição científica traz vista, fontes, dados e software, nessa ordem', () => {
  const text = panel({ notice: '', cites: cite({ scientific: true }) });
  assert.deepEqual(keys(text), ['link', 'view', 'sources', 'data', 'software']);
  assert.match(text, /Cite também as fontes\. A citação do ModAtlas não as substitui\./);
  assert.doesNotMatch(text, /fictícios/);
  const neutral = panel({ notice: '', neutral: true, cites: cite({ scientific: true, view: {} }) });
  assert.deepEqual(keys(neutral), ['link', 'data', 'software']);
  assert.match(neutral, /Escolha um tema para citar a vista e as fontes\./);
  assert.doesNotMatch(neutral, /mesma vista|indisponível/);
});

test('o que falta aparece no lugar da citação, sem botão de copiar', () => {
  const none = panel({ cites: cite({ app: { ...app, url: null } }) });
  assert.deepEqual(keys(none), ['link']);
  assert.match(none, /A citação do ModAtlas só aparece na versão publicada\./);
  assert.doesNotMatch(none, /Formato ABNT|indisponível/);
  assert.match(panel({ cites: cite({ app: { ...app, version: '' } }) }), /Citação indisponível\. Falta: versão do software\./);
  assert.match(panel({ cites: cite({ app: { ...app, url: null, version: '' } }) }), /Faltam: versão do software, endereço do ModAtlas\./);
});

test('o endereço só entra na citação quando a página está publicada em https', () => {
  const at = href => pageAddress(new URL(href));
  assert.deepEqual(at('https://atlas.example/m/?release=a#aprender'), { address: 'https://atlas.example/m/', local: false, citable: true });
  for (const href of ['http://localhost:4173/', 'http://127.0.0.1:4173/', 'http://[::1]:4173/', 'https://localhost/', 'file:///C:/atlas/index.html?x#y']) {
    const { local, citable, address } = at(href);
    assert.deepEqual([local, citable, /[?#]/.test(address)], [true, false, false], href);
  }
  assert.deepEqual([at('http://atlas.example/').local, at('http://atlas.example/').citable], [false, false]);
  assert.match(panel({ local: true }), /Abre a mesma edição e a mesma vista\. Este link só abre neste computador\./);
});

test('a cópia leva o texto simples e o destaque, sem criar marcação', () => {
  const { software, view } = cite({ scientific: true, view: { layers: [layer('<img src=x onerror=alert(1)>')], url } });
  assert.deepEqual([copyOf(software).plain, String(copyOf(software).rich).split('<strong>').length], [software.text, 2]);
  assert.ok(String(copyOf(software).rich).includes(`<strong>${software.title}</strong>`));
  assert.doesNotMatch(String(copyOf(view).rich), /<img/);
  assert.match(copyOf(view).plain, /<img/);
  const two = copyOf({ texts: ['Fonte A.', 'Fonte B.'] });
  assert.deepEqual([two.plain, String(two.rich)], ['Fonte A.\nFonte B.', '<p>Fonte A.</p><p>Fonte B.</p>']);
  assert.doesNotMatch(panel({ link: '"><img src=x>' }), /<img/);
});

test('versão e ano vêm do CITATION.cff', () => {
  const now = appInfo(read('CITATION.cff'));
  assert.equal(now.version, JSON.parse(read('package.json')).version);
  assert.match(now.year, /^\d{4}$/);
  assert.deepEqual(appInfo('version: "1.0.0"\r\ndate-released: 2027-03-01\r\ndoi: \'10.1234/x\'\r\n'), { version: '1.0.0', year: '2027', released: true, doi: '10.1234/x' });
  assert.deepEqual([appInfo('version: 0.2.0').released, appInfo('version: 0.2.0').doi], [false, null]);
  assert.throws(() => appInfo('title: x'), /sem a versão/);
  for (const bad of ['version: 1.0.0 # nota', 'version: "1.0.0', 'version: 1.0.0\ndate-released: 2027', 'version: 1.0.0\ndoi: https://doi.org/10.1234/x']) {
    assert.throws(() => appInfo(bad), /formato inesperado/, bad);
  }
});

// Sem navegador nos testes, a ligação à página é conferida no código.
test('o painel segue a vista na tela e fecha com Voltar', () => {
  const main = read('src/ui/main.mjs'), share = read('src/ui/share.mjs'), template = read('src/index.template.html');
  assert.match(main, /renderAll\(\);\n    if \(dom\.shareDialog\.open\) renderShare\(\);/);
  assert.match(main.split('function followHistory() {')[1].split('\n}\n')[0], /^\s*if \(dom\.shareDialog\.open\) closeDialog\(dom\.shareDialog, \{ restoreFocus: false \}\);[^\n]*\n\s*if \(location\.search === shownSearch\) return;/);
  assert.match(main, /\n  bindShare\(items => web\?\.facts\(items\)\);/);
  assert.match(main, /dom\.helpDialog, dom\.shareDialog, dom\.layerInfoDialog, dom\.industrialSiteDialog\]\.forEach/);
  assert.match(read('src/app.css'), /@media \(max-width: 980px\) \{ \.share-more \{ display: none; \} \}/);
  assert.match(share, /address \+ serializeAtlasState\(state, release\)/);
  assert.match(share, /url: citable \? address : null/);
  assert.match(template, /id="shareButton" aria-haspopup="dialog"/);
  assert.match(template, /<p id="shareStatus" class="visually-hidden" role="status"><\/p>/);
});

test('o aviso de dados fictícios some na edição científica', async () => {
  const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
  assert.match(citationNote(), /fictícios/);
  initStore(asScientific(data), '', () => {});
  assert.equal(citationNote(), '');
});

const root = fileURLToPath(new URL('../', import.meta.url));
test('a página montada traz versão e ano legíveis pelo painel', async () => {
  const { html } = await assembleAtlas(root, buildPayload(await loadDemoData(root)));
  const attribute = html.match(/id="shareDialog"[^>]* data-app="([^"]*)"/)[1];
  assert.deepEqual(JSON.parse(attribute.replaceAll('&quot;', '"')), appInfo(read('CITATION.cff')));
});

// Página mínima: só o que o painel usa.
test('copia o item pedido, recua para texto simples e, na recusa, avisa e seleciona o texto de agora', async t => {
  const data = await loadDemoData(root);
  initStore(data, '?layers=eletricidade:geracao:absolute', () => {});
  const saved = ['navigator', 'location', 'document', 'window'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => saved.forEach(([key, own]) => (own ? Object.defineProperty(globalThis, key, own) : delete globalThis[key])));
  t.after(() => ['shareDialog', 'shareContent', 'shareStatus', 'shareButton'].forEach(key => delete dom[key]));
  const set = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  const listeners = {}, on = name => (type, listener) => { listeners[name] = listener; };
  const button = key => ({ dataset: { copy: key }, firstChild: { textContent: '' } }), buttons = [button('link'), button('software')];
  const fixed = { selected: null }, refuse = () => Promise.reject(new Error('recusado'));
  let written = [];
  Object.assign(dom, {
    shareButton: { addEventListener: on('open') },
    shareDialog: { open: false, dataset: { app: JSON.stringify({ version: '0.1.0', year: '2026', released: false, doi: null }) }, showModal() { this.open = true; } },
    shareStatus: { textContent: '', classList: { hidden: true, toggle(name, value) { this.hidden = value; } } },
    shareContent: { innerHTML: '', addEventListener: on('copy'), contains: () => false, querySelectorAll: () => buttons,
      querySelector: selector => ({ selector, select() { fixed.selected = 'link'; } }) }
  });
  set('document', { activeElement: null });
  set('location', new URL('https://atlas.example/?layers=eletricidade:geracao:absolute#explorar'));
  set('window', { Blob, ClipboardItem: class { constructor(parts) { this.parts = parts; } }, getSelection: () => ({ selectAllChildren: node => { fixed.selected = node.selector; } }) });
  const clipboard = { write: async ([item]) => { written = await Promise.all(Object.values(item.parts).map(part => part.text())); }, writeText: async text => { written = [text]; } };
  set('navigator', { clipboard });
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: new Date(2026, 11, 31, 23, 59) });
  bindShare();
  listeners.open({ currentTarget: null });
  assert.equal(dom.shareDialog.open, true);
  assert.match(dom.shareContent.innerHTML, /Acesso em: 31 dez\. 2026\./);
  assert.match(dom.shareContent.innerHTML, /fictícios/);
  assert.doesNotMatch(dom.shareContent.innerHTML, /data-copy="(view|sources|data)"/);
  const copy = async key => { written = []; listeners.copy({ target: { closest: () => button(key) } }); for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise(setImmediate); };
  await copy('link');
  assert.deepEqual([written.length, new URL(written[0]).hash, new URL(written[0]).searchParams.get('layers')], [1, '', 'eletricidade:geracao:absolute']);
  assert.deepEqual([dom.shareStatus.textContent, dom.shareStatus.classList.hidden, ...buttons.map(b => b.firstChild.textContent)], ['Copiado', true, 'Copiado', 'Copiar']);
  await copy('software');
  assert.match(written[0], /^FONSECA, Felipe\. ModAtlas: .*https:\/\/atlas\.example\/\. Acesso em: 31 dez\. 2026\.$/);
  assert.match(written[1], /<strong>ModAtlas<\/strong>/);
  t.mock.timers.tick(2400);
  assert.deepEqual(buttons.map(b => b.firstChild.textContent), ['Copiar link', 'Copiar']);
  clipboard.write = refuse;
  await copy('software');
  assert.equal(written.length, 1);
  clipboard.writeText = refuse;
  t.mock.timers.tick(60000);
  await copy('software');
  assert.deepEqual([dom.shareStatus.textContent, dom.shareStatus.classList.hidden, fixed.selected], ['Não foi possível copiar. Selecione o texto e copie.', false, '[data-text="software"]']);
  assert.match(dom.shareContent.innerHTML, /Acesso em: 1 jan\. 2027\./);
  await copy('link');
  assert.equal(fixed.selected, 'link');
});

// #74: edição científica simulada, lida como na saída web. Dados e créditos são inventados.
test('na edição científica, o painel lê o crédito e cita a vista, as fontes e os dados', async t => {
  const pilot = simulate(await loadWebPilot()), files = buildArtifacts({ ...pilot, releases: pilot.releases.map(r => ({ ...r, doi: '10.1234/dados' })), scientific: true });
  const shell = buildShell(asScientific(buildPayload(await loadDemoData(root))), offeredStages(files));
  initStore(shell, '', () => {});
  let held = null, edition = null;
  let served = files;
  const reader = createReader({ state: 'scientific', fetchText: async file => {
    if (file.includes('/metadata/')) await held;
    return served.get(file);
  } });
  const web = createWebView({ reader, notify: () => {}, onEdition: (layers, opened) => { applyOffer(layers); edition = opened; setEdition(opened); } });
  await new Promise(done => web.load([{ resource_id: 'eletricidade', stage_id: 'geracao' }], stages => { applyStages([{ resource_id: 'eletricidade', stage_id: 'geracao' }], stages); done(); }));
  t.after(() => setEdition(null));
  replaceState({ activeLayers: [{ resourceId: 'eletricidade', stageId: 'geracao', role: 'primary', scaleMode: 'absolute' }], compareMode: null, selectedCountry: 'BRA' });

  const saved = ['location', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => saved.forEach(([key, own]) => (own ? Object.defineProperty(globalThis, key, own) : delete globalThis[key])));
  t.after(() => ['shareDialog', 'shareContent', 'shareStatus', 'shareButton'].forEach(key => delete dom[key]));
  Object.defineProperty(globalThis, 'location', { value: new URL('https://atlas.example/'), configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: { activeElement: null, getElementById: () => null }, configurable: true, writable: true });
  let open;
  Object.assign(dom, {
    shareButton: { addEventListener: (type, listener) => { open = listener; } },
    shareDialog: { open: false, dataset: { app: JSON.stringify({ version: '0.1.0', year: '2026', released: false, doi: null }) }, showModal() { this.open = true; } },
    shareStatus: { textContent: '', classList: { toggle() {} } },
    shareContent: { innerHTML: '', addEventListener() {}, contains: () => false }
  });
  bindShare(items => web.facts(items));
  // Espera a leitura terminar, até 5 s, e dá uma volta no ciclo de eventos, para a leitura vencida também chegar.
  const settled = async () => {
    for (const limit = Date.now() + 5000; dom.shareContent.innerHTML.includes('Lendo a edição…');) {
      assert.ok(Date.now() < limit, 'a leitura da edição não terminou');
      await new Promise(done => setTimeout(done, 5));
    }
    await new Promise(setImmediate);
  };
  const show = () => { open({ currentTarget: null }); return dom.shareContent.innerHTML; };

  let answer;
  held = new Promise(done => { answer = done; });
  const first = show();
  assert.deepEqual(keys(first), ['link', 'software']);
  assert.match(first, /Lendo a edição…/);
  assert.doesNotMatch(first, /indisponível|fictícios/);
  answer();
  await settled();
  const full = dom.shareContent.innerHTML;
  assert.deepEqual(keys(full), ['link', 'view', 'sources', 'data', 'software']);
  assert.match(full, /Observatório elétrico fictício, edição 2026, licença fictícia/);
  assert.match(full, /País selecionado: Brasil\./);
  assert.ok(full.includes(`edição de dados ${edition.release_id}`));
  assert.deepEqual(full.match(/[^.]*\. DOI: 10\.1234\/\w+/g), [' Conjunto de dados. DOI: 10.1234/dados']);
  assert.ok(full.includes(`release=${edition.release_id}&amp;layers=eletricidade`));
  assert.doesNotMatch(full, /Lendo|indisponível/);
  assert.equal(dom.shareStatus.textContent, 'Citações atualizadas.');

  // Comparação: cada etapa leva o seu nome, unidade e escala.
  const both = ['geracao', 'renovaveis'].map(stage_id => ({ resource_id: 'eletricidade', stage_id }));
  await new Promise(done => web.load(both, stages => { applyStages(both, stages); done(); }));
  replaceState({ activeLayers: [{ resourceId: 'eletricidade', stageId: 'geracao', role: 'primary', scaleMode: 'relative' }],
    compareMode: { type: 'stages', resourceId: 'eletricidade', firstStageId: 'geracao', secondStageId: 'renovaveis' }, selectedCountry: null });
  show();
  await settled();
  const two = await web.facts(both);
  assert.deepEqual(two.map(f => f.selection.stage_id), ['geracao', 'renovaveis']);
  const [a, b] = two.map(f => f.selection);
  const view = dom.shareContent.innerHTML.split('data-text="view"')[1].split('</section>')[0];
  const at = s => view.indexOf(`(${s.unit})`);
  assert.ok(at(a) > 0 && at(b) > at(a), view);
  assert.match(view, /2 mapas/);
  assert.equal(view.match(/escala relativa/g).length, 2);

  // Uma leitura antiga não sobrescreve a mais nova, ainda que a vista seja a mesma.
  const calls = [];
  const controlled = () => new Promise((resolve, reject) => calls.push({ resolve, reject }));
  const good = await web.facts(both), withdrawn = Object.assign(new Error('x'), { code: 'WITHDRAWN', date: '2027-01-10' });
  bindShare(controlled);
  show(); show();
  calls[1].resolve(good);
  await settled();
  calls[0].reject(new Error('rede'));
  await settled();
  assert.deepEqual(keys(dom.shareContent.innerHTML), ['link', 'view', 'sources', 'data', 'software']);
  calls.length = 0;
  show(); show();
  calls[1].reject(withdrawn);
  await settled();
  calls[0].resolve(good);
  await settled();
  assert.deepEqual(keys(dom.shareContent.innerHTML), ['link', 'software']);

  bindShare(async () => { throw new Error('rede'); });
  show();
  await settled();
  assert.deepEqual(keys(dom.shareContent.innerHTML), ['link', 'software']);
  assert.match(dom.shareContent.innerHTML, /Não foi possível abrir esta vista\./);

  // Retirada depois de a edição estar aberta, também no mapa neutro.
  served = buildArtifacts({ ...simulate(pilot), scientific: true, withdrawn: { [edition.release_id]: '2027-01-10' }, active: null });
  const gone = served;
  for (const activeLayers of [[{ resourceId: 'eletricidade', stageId: 'geracao', role: 'primary', scaleMode: 'absolute' }], []]) {
    const ended = [];
    served = files;
    const again = createWebView({ reader, notify: view => { if (view?.ended) ended.push(view.message); }, onEdition: (layers, opened) => { applyOffer(layers); setEdition(opened); } });
    await again.load([], () => {});
    served = gone;
    bindShare(items => again.facts(items));
    replaceState({ activeLayers, compareMode: null, selectedCountry: null });
    assert.deepEqual(keys(show()), ['link', 'software']);
    await settled();
    assert.deepEqual(keys(dom.shareContent.innerHTML), ['link', 'software']);
    assert.match(dom.shareContent.innerHTML, /Esta edição foi retirada em 10\/01\/2027\./);
    assert.deepEqual(ended, ['Esta edição foi retirada em 10/01/2027.'], 'a página também recebe a retirada');
  }
});
