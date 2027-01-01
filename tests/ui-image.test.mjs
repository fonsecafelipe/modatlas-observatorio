// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #121: o que a página entrega para a imagem da vista, conferido contra o módulo que a compõe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { composeViewSvg } from '../src/view-image.mjs';
import { imageLayer, legendItems, saveImage, shapeOf, shownBox, textFontNotice, touches } from '../src/ui/image.mjs';
import { dom } from '../src/ui/dom.mjs';
import { legendDetails } from '../src/ui/legend.mjs';
import { setEdition } from '../src/ui/edition.mjs';
import { bindShare, sameView, sharePanel } from '../src/ui/share.mjs';
import { citations } from '../src/citation.mjs';
import { neutral } from '../src/ui/catalog.mjs';
import { initStore, replaceState } from '../src/ui/store.mjs';
import { asScientific } from '../fixtures/scientific-copy.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const payload = buildPayload(await loadDemoData(root));
initStore(payload, '', () => {});
const font = name => readFileSync(new URL('../src/fonts/' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n').trim();
const color = name => (name === '--overlay' ? '#63341b' : '#718398');
const counts = { reported: 3, reported_zero: 0, not_available: 2 };
const contextOf = (resourceId, stageId, layerState = { role: 'primary', scaleMode: 'absolute' }) => {
  const resource = payload.resources.find(r => r.id === resourceId);
  return { resource, stage: resource.stages.find(s => s.id === stageId), layerState };
};
const legend = (context, change = {}) => legendItems(context, { k: 2, color, counts, ...change });
const labels = items => items.map(item => item.label);
const cotton = contextOf('algodao', 'producao');
const SOURCE_FACT = { selection: { use: 'noncommercial' }, credits: [{ component: 'values', text: 'Rede inventada.', note: 'Nota do indicador.' }] };

test('a legenda da imagem traz a escala, o zero quando há e a ausência de dado', () => {
  assert.ok(!labels(legend(cotton)).includes('zero'));
  const zeros = { ...counts, reported_zero: 1 };
  const absolute = legend(cotton, { counts: zeros });
  assert.match(absolute[0].label, /^próximo de 0 /);
  assert.deepEqual(labels(absolute).slice(-2), ['zero', 'sem dado']);
  assert.deepEqual(absolute.filter(item => item.absence).map(item => item.label), ['sem dado']);
  assert.deepEqual(labels(legend({ ...cotton, layerState: { role: 'primary', scaleMode: 'relative' } })),
    ['menor posição', 'posição intermediária', 'maior posição', 'sem dado']);
  assert.ok(labels(legend(cotton, { counts: { ...zeros, below_reporting_threshold: 1 } })).length === absolute.length + 1);
});

test('a camada em linhas traz as quatro faixas, e os outros estados entram em "sem linhas"', () => {
  const lines = { ...cotton, layerState: { role: 'secondary', scaleMode: 'absolute' } };
  assert.ok(!labels(legend(lines)).includes('zero: só o contorno'));
  const items = legend(lines, { counts: { ...counts, reported_zero: 1, not_applicable: 1 } });
  assert.equal(items.length, 6);
  assert.deepEqual(items.slice(0, 4).map(item => item.swatch[0].children[1].attrs.fill), [1, 2, 3, 4].map(n => `url(#secondary-${n})`));
  assert.equal(items[4].label, 'zero: só o contorno');
  assert.match(items[5].label, /^sem linhas: .+, .+/);
  // Na escala relativa, uma faixa sem país não aparece, e nenhum limite sai vazio.
  const few = { ...lines, layerState: { role: 'secondary', scaleMode: 'relative' }, stage: { ...cotton.stage, values: { AAA: { status: 'reported', value: 5 }, BBB: { status: 'reported', value: 9 } } } };
  assert.ok(labels(legend(few)).every(label => !/—|undefined|NaN/.test(label)), labels(legend(few)).join());
});

test('na vista ampliada, a amostra acompanha a hachura do mapa e o marcador mantém o tamanho', () => {
  // Hachura de 4 unidades reduzida 8 vezes no mapa: 4 / 8 * 16 dá os mesmos 8 pixels da vista mundial.
  const [zero] = legend(cotton, { k: 16, world: 2, counts: { ...counts, reported_zero: 1 } }).slice(-2), [{ attrs, children: [rect] }] = zero.swatch;
  assert.equal(attrs.transform, 'translate(0 6) scale(16)');
  assert.equal(rect.attrs.width * 16, 46);
  const [mark] = legend(contextOf('fibras-celulosicas-manufaturadas', 'industrial-sites'), { k: 16, world: 2 });
  assert.equal(mark.swatch[0].attrs.transform, 'translate(24 6) scale(2)');
});

test('a camada leva os créditos da edição sem mudança, e a demonstração, só o nome da fonte', () => {
  const real = imageLayer(cotton, SOURCE_FACT);
  assert.equal(real.use, 'noncommercial');
  assert.deepEqual(real.sources, [{ label: cotton.stage.source.publisher, attributionRequired: true, credit: 'Rede inventada.', note: 'Nota do indicador.' }]);
  assert.deepEqual([imageLayer(cotton).use, imageLayer(cotton).sources], ['open', [{ label: cotton.stage.source.publisher }]]);
  const varied = { ...cotton, stage: { ...cotton.stage, values: { AAA: { reference_period: '2023' }, BBB: { reference_period: '2024' } } } };
  assert.deepEqual([imageLayer(cotton).variablePeriod, imageLayer(varied).variablePeriod], [false, true]);
});

test('a imagem repete a frase da legenda sobre "Outros", só na camada que o tem', t => {
  const coverage = { has_other_aggregate: true, other_value: 30 }, context = { ...cotton, stage: { ...cotton.stage, unit: 'mil t & u', coverage } };
  assert.equal('offMap' in imageLayer(cotton), false);
  assert.equal(imageLayer(context).offMap, 'Fora do mapa: “Outros”, agregado da fonte (30 mil t & u)');
  assert.equal(imageLayer({ ...context, stage: { ...context.stage, coverage: { has_other_aggregate: true } } }).offMap, 'Fora do mapa: “Outros”, agregado da fonte');
  assert.equal('offMap' in imageLayer({ ...context, stage: { ...context.stage, stage_type: 'industrial_points' } }), false);
  dom.mapIsoList = ['BRA'];
  t.after(() => { delete dom.mapIsoList; });
  const shown = String(legendDetails(context)).split('fora-mapa">')[1].split('</p>')[0].replace(/<span class="glossary-tip"[\s\S]*?<\/span>/, '').replace(/<[^>]+>/g, '').replaceAll('&amp;', '&');
  assert.equal(shown, imageLayer(context).offMap);
});

test('sem o registro da edição, a página científica não consegue exportar', () => {
  const { catalog } = payload;
  initStore({ ...payload, catalog: { ...catalog, demo_only: false } }, '', () => {});
  try { assert.equal(imageLayer(cotton).use, undefined); } finally { initStore(payload, '', () => {}); }
});

test('camada e legenda são aceitas pelo módulo, com a fonte e a licença dela', () => {
  const notice = textFontNotice([font('NOTICE.txt'), font('licenses/OFL-Saira.txt').replace(/^[\s\S]*?(?=-----)/, ''), font('licenses/UFL.txt')].join('\n\n'));
  assert.match(notice, /^ModAtlas Texto, recorte de Saira/);
  assert.match(notice, /SIL OPEN FONT LICENSE[\s\S]*OTHER DEALINGS IN THE FONT SOFTWARE\.$/);
  assert.doesNotMatch(notice, /UBUNTU|Lubrifont/i);
  const view = { release: 'demo', softwareVersion: '0.1.0', date: '2026-12-30', url: 'https://atlas.example/?release=demo', synthetic: true, fontNotice: notice,
    fontBase64: readFileSync(new URL('../src/fonts/text.woff2', import.meta.url)).toString('base64') };
  const pattern = id => ({ tag: 'pattern', attrs: { id, width: 4, height: 4 }, children: [{ tag: 'rect', attrs: { width: 4, height: 4, fill: '#eee' } }] });
  const map = { viewBox: [0, 0, 1000, 520], shapes: [{ tag: 'defs', children: ['pat-dots', 'secondary-1', 'secondary-2', 'secondary-3', 'secondary-4'].map(pattern) }, { tag: 'path', attrs: { d: 'M0,0 L1,1 Z', fill: '#eee' } }] };
  const layer = context => ({ ...imageLayer(context), legend: legend(context) });
  const second = contextOf('litio', 'mineracao', { role: 'secondary', scaleMode: 'absolute' });
  const points = contextOf('fibras-celulosicas-manufaturadas', 'industrial-sites');
  for (const [mode, contexts] of [['single', [cotton]], ['overlay', [cotton, second]], ['comparison', [cotton, contextOf('algodao', 'exportacao')]], ['points', [points]]]) {
    const { svg } = composeViewSvg({ ...view, mode, layers: contexts.map(layer), maps: mode === 'comparison' ? [map, map] : [map] });
    assert.match(svg, /DADOS FICTÍCIOS/, mode);
  }
});

test('o desenho leva cores resolvidas, a hachura pelo identificador e o traço na unidade do mapa', () => {
  const node = (tagName, attrs, css, children = []) => ({ tagName, id: attrs.id, children, css: { fill: 'none', stroke: 'none', display: 'inline', ...css }, getAttribute: name => attrs[name] ?? null });
  const style = element => element.css;
  const path = css => shapeOf(node('path', { d: 'M0,0 L1,1 Z', class: 'country' }, css), { strokeScale: 0.5, style });
  assert.deepEqual(path({ fill: 'url("https://atlas.example/#pat-dots")', stroke: 'rgb(1, 2, 3)', strokeWidth: '2px', vectorEffect: 'non-scaling-stroke' }),
    { tag: 'path', attrs: { d: 'M0,0 L1,1 Z', fill: 'url(#pat-dots)', stroke: 'rgb(1, 2, 3)', 'stroke-width': 1, 'stroke-linejoin': 'round' } });
  assert.equal(path({ fill: '#fff', stroke: '#000', strokeWidth: '2px' }).attrs['stroke-width'], 2);
  // Áreas de toque, elementos escondidos e grupos vazios ficam fora.
  assert.equal(path({ stroke: 'rgba(0, 0, 0, 0)' }), null);
  assert.equal(path({ fill: '#fff', display: 'none' }), null);
  assert.equal(shapeOf(node('g', {}, {}, [node('title', {}, {}), node('path', { d: 'M0,0' }, {})]), { style }), null);
});

test('na vista ampliada, só vai o que toca o recorte', () => {
  const box = [100, 100, 50, 50];
  assert.equal(touches('M90,110 L105,110 L105,120 Z', box), true);
  assert.equal(touches('M10,110 L20,110 L20,120 Z', box), false);
  assert.equal(touches('M-20,-10 L300,-10 L300,400 Z', box), true);
});

test('o painel oferece a imagem só com um tema e com a edição lida', () => {
  const panel = change => String(sharePanel({ link: 'https://atlas.example/', local: false, neutral: false, notice: '', cites: citations({ app: { version: '0.1.0', year: '2026', released: false, url: null }, accessed: '2026-12-30', scientific: false }), ...change }));
  const buttons = text => [...text.matchAll(/data-image="(\w+)" aria-disabled="(\w+)"/g)].map(m => m.slice(1));
  assert.deepEqual(buttons(panel()), [['png', 'false'], ['svg', 'false']]);
  assert.deepEqual(buttons(panel({ neutral: true })), []);
  assert.deepEqual(buttons(panel({ wait: 'Lendo a edição…' })), []);
  const busy = panel({ saving: 'svg' });
  assert.deepEqual(buttons(busy), [['png', 'true'], ['svg', 'true']]);
  assert.match(busy, /Preparando…/);
});

test('o download só segue com a mesma vista, a edição válida e um tema no mapa', () => {
  const now = { link: '?a', neutral: false, failed: false };
  assert.equal(sameView('?a', now), true);
  assert.equal(sameView('?a', { ...now, wait: 'Lendo a edição…' }), true, 'reabrir o painel lê de novo e não cancela');
  for (const change of [{ link: '?b' }, { neutral: true }, { failed: true }]) assert.equal(sameView('?a', { ...now, ...change }), false);
});

test('na vista ampliada, a imagem traz tudo o que o quadro do mapa mostra', () => {
  const zoomed = [300, 100, 250, 130];
  assert.deepEqual(shownBox(zoomed, [{ width: 375, height: 304.5 }]), [300, 63.5, 250, 203]);
  assert.deepEqual(shownBox(zoomed, [{ width: 1000, height: 260 }]), [175, 100, 500, 130]);
  assert.deepEqual(shownBox(zoomed, [{ width: 600, height: 130, left: 100 }]), [75, 100, 600, 130], 'a margem dos cartões também mostra mapa');
  assert.deepEqual(shownBox(zoomed, [{ width: 250, height: 130 }, { width: 250, height: 260 }]), [300, 35, 250, 260], 'os dois mapas usam o mesmo recorte');
  assert.deepEqual(shownBox(zoomed, [{ width: 0, height: 0 }]), zoomed, 'mapa oculto pela tabela');
  assert.deepEqual(shownBox([0, 0, 1000, 520], [{ width: 375, height: 700 }]), [0, 0, 1000, 520]);
});

// Página simulada: só o que saveImage e o painel leem. Cada mapa tem um país, uma linha e uma instalação.
const solid = { fill: '#112233', stroke: 'none', display: 'inline' };
const fake = (tagName, attrs, css = solid, children = []) => ({ tagName, id: attrs.id, children, css, getAttribute: name => attrs[name] ?? null });
const fakeMap = (name, viewBox, frame, extra = []) => {
  const at = { country: [fake('path', { d: `M310,110 L311,111 L312,110 Z ${name}` }), ...extra], overlay: [fake('path', { d: 'M320,120 L321,121 L322,120 Z' }, { ...solid, fill: 'url("#secondary-1")' })],
    point: [fake('g', { transform: `translate(330 130) scale(1)` }, solid, [fake('circle', { r: '5' })])] };
  return { getAttribute: () => viewBox, getBoundingClientRect: () => frame, getPropertyValue: () => '#718398',
    querySelectorAll: selector => (selector.includes('overlay') ? at.overlay : selector.includes('point') ? at.point : at.country) };
};
function fakePage(t, { viewBox = '300 100 250 130', frame = { width: 250, height: 130 }, extra } = {}) {
  const keys = ['document', 'getComputedStyle', 'location'], saved = keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]), names = Object.keys(dom);
  t.after(() => {
    saved.forEach(([key, own]) => (own ? Object.defineProperty(globalThis, key, own) : delete globalThis[key]));
    Object.keys(dom).filter(key => !names.includes(key)).forEach(key => delete dom[key]);
    initStore(payload, '', () => {});
  });
  const set = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  const base64 = readFileSync(new URL('../src/fonts/text.woff2', import.meta.url)).toString('base64');
  set('getComputedStyle', node => node.css ?? node);
  set('location', new URL('https://atlas.example/'));
  set('document', { activeElement: null, querySelector: () => ({ textContent: 'aviso' }), createElement: () => ({}),
    getElementById: id => fake('pattern', { id, width: '4', height: '4', patternUnits: 'userSpaceOnUse', patternTransform: 'scale(1) rotate(0)' }, solid, [fake('rect', { width: '4', height: '4' })]),
    styleSheets: [{ cssRules: [{ style: { getPropertyValue: key => (key === 'src' ? `url(data:font/woff2;base64,${base64})` : '"ModAtlas Texto"') } }] }] });
  const second = fakeMap('L313,113', viewBox, frame, extra);
  Object.assign(dom, { svg: fakeMap('L314,114', viewBox, frame, extra), mapIsoList: ['BRA'], comparisonMapMount: { querySelector: () => second } });
}
const facts = null, request = { url: 'https://atlas.example/?v', version: '0.1.0', date: '2026-12-31', facts };
const drawings = svg => [...svg.matchAll(/<svg y="[\s\S]*?<\/svg>/g)].map(match => match[0]);

test('no navegador, a imagem usa a medida da fonte, e sem a fonte sai pela estimativa', async t => {
  fakePage(t);
  replaceState({ activeLayers: [{ resourceId: 'algodao', stageId: 'producao', role: 'primary', scaleMode: 'absolute' }], selectedCountry: null, compareMode: null });
  const fonts = [];
  const context = { set font(value) { this.used = value; fonts.push(value); }, measureText: text => ({ width: text.length * 10 }) };
  globalThis.document.createElement = () => ({ getContext: () => context });
  globalThis.document.fonts = { load: async () => [], check: () => true };
  const measured = await (await saveImage('svg', request)).blob.text();
  assert.match(measured, /font-weight="700" textLength="\d+" lengthAdjust="spacingAndGlyphs">Algodão/);
  assert.ok(fonts.includes('700 48px "ModAtlas Texto"') && fonts.includes('400 32px "ModAtlas Texto"'), fonts.join(' | '));
  globalThis.document.fonts = { load: async () => { throw new Error('sem fonte'); }, check: () => false };
  const estimated = await (await saveImage('svg', request)).blob.text();
  assert.match(estimated, /DADOS FICTÍCIOS/);
  assert.doesNotMatch(estimated, /textLength/);
});

test('o arquivo leva o mapa certo em cada painel, com linhas, pontos e hachuras da legenda', async t => {
  fakePage(t);
  const cobalt = payload.resources.find(r => r.id === 'cobalto') ?? cotton.resource, [a, b] = cobalt.stages.filter(s => s.stage_type !== 'industrial_points');
  replaceState({ activeLayers: [{ resourceId: cobalt.id, stageId: a.id, role: 'primary', scaleMode: 'absolute' }], selectedCountry: null,
    compareMode: { type: 'stages', resourceId: cobalt.id, firstStageId: a.id, secondStageId: b.id } });
  // Só a segunda etapa tem um país não separado pela fonte: a hachura dele entra no painel dela.
  const own = b.values.BRA;
  t.after(() => { b.values.BRA = own; });
  b.values.BRA = { status: 'not_separately_reported' };
  const compared = await (await saveImage('svg', request)).blob.text(), [first, second] = drawings(compared);
  assert.match(first, /L314,114/); assert.doesNotMatch(first, /L313,113/);
  assert.match(second, /L313,113/); assert.doesNotMatch(second, /L314,114/);
  assert.match(compared, /id="mapa-1-pat-cross"/); assert.doesNotMatch(compared, /id="mapa-0-pat-cross"/);
  assert.ok(compared.indexOf(a.label) < compared.indexOf(b.label));
  for (const drawing of [first, second]) {
    assert.match(drawing, /M320,120/);
    assert.match(drawing, /translate\(330 130\)/);
  }
  replaceState({ activeLayers: [{ resourceId: 'algodao', stageId: 'producao', role: 'primary', scaleMode: 'absolute' },
    { resourceId: cobalt.id, stageId: b.id, role: 'secondary', scaleMode: 'absolute' }], compareMode: null, selectedCountry: null });
  const crossed = await (await saveImage('svg', request)).blob.text();
  for (const bin of [1, 2, 3, 4]) assert.match(crossed, new RegExp(`<pattern [^>]*id="mapa-0-secondary-${bin}"`));
});

test('o país que só a sobra do quadro mostra também entra no arquivo', async t => {
  fakePage(t, { frame: { width: 250, height: 260 }, extra: [fake('path', { d: 'M400,240 L401,241 L402,240 Z' }), fake('path', { d: 'M400,400 L401,401 L402,400 Z' })] });
  replaceState({ activeLayers: [{ resourceId: 'algodao', stageId: 'producao', role: 'primary', scaleMode: 'absolute' }], compareMode: null, selectedCountry: null });
  const [drawing] = drawings(await (await saveImage('svg', request)).blob.text());
  assert.match(drawing, /viewBox="300 35 250 260"/);
  assert.match(drawing, /M400,240/);
  assert.doesNotMatch(drawing, /M400,400/);
});

test('o pedido baixa uma vez, libera os botões e só cancela quando a vista ou a edição muda', async t => {
  fakePage(t);
  initStore(asScientific(payload), '', () => {});
  setEdition({ release_id: 'ensaio', date: '2026-12-20' });
  t.after(() => setEdition(null));
  const cottonView = { activeLayers: [{ resourceId: 'algodao', stageId: 'producao', role: 'primary', scaleMode: 'absolute' }], compareMode: null, selectedCountry: null };
  replaceState(cottonView);
  // A liberação do endereço do arquivo, um minuto depois, não segura o teste.
  const { setTimeout: later } = globalThis;
  t.after(() => { globalThis.setTimeout = later; });
  globalThis.setTimeout = (run, ms) => { const timer = later(run, ms); if (ms >= 60000) timer.unref(); return timer; };
  const on = {}, downloads = [], wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  Object.assign(dom, {
    shareButton: { addEventListener: (type, listener) => { on.open = listener; } },
    shareDialog: { open: false, dataset: { app: JSON.stringify({ version: '0.1.0', year: '2026', released: false, doi: null }) }, showModal() { this.open = true; } },
    shareStatus: { textContent: '', classList: { toggle() {} } },
    shareContent: { innerHTML: '', addEventListener: (type, listener) => { on.press = listener; }, contains: () => false, querySelectorAll: () => [] }
  });
  document.createElement = () => ({ click() { downloads.push(this.download); } });
  let answer = async items => items.map(() => SOURCE_FACT);
  bindShare(items => answer(items));
  const open = async () => { on.open({ currentTarget: null }); await wait(5); };
  const press = () => on.press({ target: { closest: () => ({ dataset: { image: 'svg' } }) } });
  // Cada caso: o que acontece durante o preparo, e se o arquivo ainda sai.
  const case_ = async (name, during, expected) => {
    replaceState(cottonView);
    answer = async items => items.map(() => SOURCE_FACT);
    downloads.length = 0;
    await open();
    press();
    press();
    assert.match(dom.shareContent.innerHTML, /Preparando…/, name);
    during();
    await wait(130);
    assert.equal(downloads.length, expected, name);
    if (dom.shareDialog.open) {
      assert.doesNotMatch(dom.shareContent.innerHTML, /Preparando…/, name);
      assert.notEqual(dom.shareStatus.textContent, 'Preparando a imagem…', name);
    }
  };
  await case_('sem mudança', () => {}, 1);
  assert.equal(dom.shareStatus.textContent, 'Imagem pronta. O download começou.');
  await case_('fecha o painel', () => { dom.shareDialog.open = false; }, 1);
  await case_('reabre, ainda lendo', () => { answer = () => new Promise(() => {}); on.open({ currentTarget: null }); }, 1);
  await case_('reabre, e a edição saiu', () => { answer = async () => { throw Object.assign(new Error('x'), { code: 'WITHDRAWN', date: '2027-01-10' }); }; on.open({ currentTarget: null }); }, 0);
  await case_('limpa a vista', () => replaceState(neutral()), 0);
  await case_('muda a escala', () => replaceState({ ...cottonView, activeLayers: [{ ...cottonView.activeLayers[0], scaleMode: 'relative' }] }), 0);
  // A vista muda depois da primeira conferência, durante o desenho.
  await case_('muda no meio do desenho', () => {
    const notice = document.querySelector;
    document.querySelector = selector => { document.querySelector = notice; replaceState(neutral()); return notice(selector); };
  }, 0);
});
