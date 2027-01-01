// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #7: o que as fichas do país e da camada dizem do número. Dados fictícios, sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { initStore, primaryContext, getState, replaceState } from '../src/ui/store.mjs';
import { setSelectedCountry } from '../src/state.mjs';
import { dom } from '../src/ui/dom.mjs';
import { renderCountryProfile, switchLayerInfo } from '../src/ui/inspect.mjs';
import { analysisCard } from '../src/ui/analysis.mjs';
import { otherText, layerCard, mapCaption, legendDetails, limitText } from '../src/ui/legend.mjs';
import { legendTicks } from '../src/legend-scale.mjs';
import { coverageText } from '../src/ui/sources.mjs';
import { legendItems } from '../src/ui/image.mjs';
import { tooltipBlock } from '../src/ui/tooltip.mjs';
import { stageValue } from '../src/ui/format.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));

// Uma camada só com os valores informados. A origem é a mesma para todos.
function open(values, origin) {
  initStore(structuredClone(data), '', () => {});
  const { stage } = primaryContext();
  stage.values = Object.fromEntries(Object.entries(values).map(([iso, value]) =>
    [iso, { status: value === 0 ? 'reported_zero' : 'reported', value, reference_period: '2025', ...origin }]));
  return stage;
}
function profile(iso) {
  Object.assign(dom, { countryDrawerTitle: {}, activeCountrySummary: {}, countryContent: {} });
  replaceState(setSelectedCountry(getState(), iso));
  renderCountryProfile();
  return dom.countryContent.innerHTML;
}
const CONVERTED = { value_origin: 'atlas_converted', upstream_value_origin: 'estimated_by_source' };

test('na camada convertida, todos os números têm a mesma casa em toda a interface', () => {
  const stage = open({ BRA: 1500, URY: 1200.5, ARG: 4, CHL: 0 }, CONVERTED);
  stage.coverage = { ...stage.coverage, has_other_aggregate: true, other_value: 900 };
  assert.deepEqual([1500, 1200.5, 4, 0, 0.004].map(v => stageValue(v, stage)), ['1.500,0', '1.200,5', '4,0', '0', '< 0,01']);
  assert.match(profile('BRA'), /<span class="profile-value">1\.500,0 /);
  assert.match(String(analysisCard(primaryContext())), /<span class="v">1\.500,0<\/span>/);
  assert.match(String(tooltipBlock(primaryContext(), 'BRA')), /1\.500,0 <span/);
  assert.match(String(tooltipBlock(primaryContext(), 'BRA')), /<\/span>com valor<\/dd>/);
  assert.match(otherText(stage).join(''), /\(900,0 /);
});

test('número da fonte não ganha zero, nem a conversão que só tem inteiros', () => {
  assert.equal(stageValue(1500, open({ BRA: 1500, URY: 1200.5 }, { value_origin: 'reported' })), '1.500');
  assert.equal(stageValue(1500, open({ BRA: 1500, URY: 1200 }, CONVERTED)), '1.500');
  const mixed = open({ BRA: 1500, URY: 1200.5 }, CONVERTED);
  mixed.values.BRA.value_origin = 'reported';
  assert.equal(stageValue(1500, mixed), '1.500');
});

test('o fim da escala é escrito como o maior valor do ranking', () => {
  dom.mapIsoList = ['BRA', 'URY'];
  const ends = values => {
    const stage = open(values, CONVERTED), context = primaryContext();
    const card = /<div class="limits"><span>[^<]*<\/span><span>([^<]*)<\/span>/.exec(String(layerCard(context)))[1];
    const caption = /([^>]*)<\/span>$/.exec(String(mapCaption(context)))[1];
    const mark = /([^>]*)<\/li><\/ol><\/div>/.exec(String(legendDetails(context)))[1];
    return [card, caption, mark, limitText(legendTicks(stage, Object.values(values)).at(-1).value, stage)];
  };
  assert.deepEqual(ends({ BRA: 1500, URY: 1200.5 }), Array(4).fill('1.500,0'));
  assert.deepEqual(ends({ BRA: 1234.5, URY: 12 }), Array(4).fill('1.234,5'));
  assert.deepEqual(ends({ BRA: 1500, URY: 1200 }), Array(4).fill('1.500'));
  // As outras marcas não são valor de país: seguem arredondadas.
  assert.equal(limitText(1000, open({ BRA: 1500, URY: 1200.5 }, CONVERTED)), '1.000');
  // Domínio declarado além do maior valor também não é valor de país.
  const stage = open({ BRA: 80, URY: 12.5 }, CONVERTED);
  stage.scale = { type: 'linear', domain: [0, 100] };
  assert.match(String(layerCard(primaryContext())), /<span>0<\/span><span>100<\/span>/);
});

// O que o cartão, a Análise e a imagem escrevem nas faixas da camada em linhas.
function bands(values, scaleMode, scale = { type: 'log1p' }) {
  const stage = open(values, CONVERTED), context = { ...primaryContext(), layerState: { ...primaryContext().layerState, role: 'secondary', scaleMode } };
  stage.scale = scale;
  dom.mapIsoList = Object.keys(values);
  return {
    card: [...String(layerCard(context)).matchAll(/<li>([^<]*)<\/li>/g)].map(match => match[1]),
    analysis: /Faixas, em [^:]*: ([^<]*?)\.(?: Zero| Sem|<)/.exec(String(legendDetails(context)))?.[1].split(' · ') ?? [],
    image: legendItems(context, { k: 1, color: name => name, counts: {} }).map(item => item.label).filter(label => / a /.test(label)).map(label => label.replace(` ${stage.unit}`, ''))
  };
}
test('nas linhas, o maior valor sai como no ranking no cartão, na Análise e na imagem', () => {
  const { card, analysis, image } = bands({ BRA: 1500, URY: 1200.5, ARG: 3.5 }, 'absolute');
  assert.equal(card.at(-1), '1.500,0');
  assert.match(analysis.at(-1), / a 1\.500,0$/);
  assert.deepEqual(image, analysis);
  // Marcas calculadas iguais ao maior valor, a menos do arredondamento da conta.
  assert.equal(bands({ BRA: 1200.307, URY: 171.822 }, 'absolute', { type: 'linear' }).card.at(-1), '1.200,3');
});
test('nas linhas relativas, nenhuma faixa começa acima do próprio fim', () => {
  const { card, analysis, image } = bands({ BRA: 1499.9, URY: 1499.6, ARG: 3, CHL: 2, PER: 1 }, 'relative');
  assert.deepEqual(card.slice(-2), ['1.499,6', '1.499,9']);
  assert.equal(analysis.at(-1), '1.499,6 a 1.499,9');
  assert.deepEqual(image, analysis);
});
test('camada só com zeros não ganha faixa', () => {
  const { card, analysis, image } = bands({ BRA: 0, URY: 0, ARG: 0 }, 'relative');
  assert.deepEqual([card, analysis, image], [['—', '—', '—', '—', '0'], [], []]);
});
test('os tons da imagem terminam no maior valor, como no ranking', () => {
  open({ BRA: 1500, URY: 1200.5 }, CONVERTED);
  const { stage } = primaryContext(), labels = legendItems(primaryContext(), { k: 1, color: name => name, counts: {} }).map(item => item.label);
  assert.ok(labels.includes(`1.500,0 ${stage.unit}`), labels.join());
});
test('a frase do mapa comparado só aparece em tela larga, e os dois títulos têm a mesma altura', async () => {
  const css = (await readFile(new URL('../src/app.css', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  assert.match(css, /^\.map-offmap \{ display: none; \}$/m);
  const wide = /@supports \(grid-template-rows: subgrid\) \{\n  @media \(min-width:821px\) \{\n([\s\S]*?)\n  \}\n\}/.exec(css)?.[1] ?? '';
  assert.match(wide, /\.map-offmap \{ display: block;/);
  assert.match(wide, /\.is-comparing > \.map-card \{[^}]*grid-row: span 2; grid-template-rows: subgrid;/);
});

test('o mapa comparado diz o que ficou fora dele, só quando há agregado', () => {
  const stage = open({ BRA: 1500, URY: 1200.5 }, CONVERTED);
  stage.coverage = { ...stage.coverage, has_other_aggregate: false };
  assert.doesNotMatch(String(mapCaption(primaryContext())), /Fora do mapa|map-offmap/);
  stage.coverage = { ...stage.coverage, has_other_aggregate: true, other_value: 900 };
  assert.ok(String(mapCaption(primaryContext())).includes(`<span class="map-offmap">Fora do mapa: “Outros”, agregado da fonte (900,0 ${stage.unit})</span>`));
});

test('Análise e cobertura falam em valor próprio, não em país reportado', () => {
  const stage = open({ BRA: 50, URY: 30, ARG: 10, CHL: 5 }, CONVERTED);
  stage.reference_period = '2025';
  stage.coverage = { complete: false, reported_country_count: 4, world_total: 200, has_other_aggregate: false };
  const text = String(analysisCard(primaryContext()));
  assert.match(text, /maior com valor próprio \(Brasil\)/);
  assert.match(text, /3 maiores com valor próprio/);
  assert.match(text, /title="Maiores países com valor próprio — 4 países"/);
  assert.equal(String(coverageText(stage)), 'Cobertura parcial · 4 países com valor próprio');
});

test('a ficha do país dá ao grupo o nome que ele tem no menu', () => {
  open({ BRA: 1 }, CONVERTED);
  assert.match(profile('BRA'), /<h3>Produção têxtil<\/h3>/);
  assert.match(profile('BRA'), /<h4>Produção têxtil<\/h4>/);
  assert.doesNotMatch(profile('BRA'), /Matérias da moda/);
});

test('a ficha do país diz a origem do número, sem chamar de reportado o que a fonte estima', () => {
  const meta = iso => profile(iso).match(/<span class="profile-meta">(2025.*?)<\/span>/)[1];
  open({ BRA: 1, URY: 0 }, CONVERTED);
  assert.equal(meta('BRA'), '2025 · estimativa da fonte + unidade convertida pelo atlas');
  assert.equal(meta('URY'), '2025 · zero reportado · estimativa da fonte + unidade convertida pelo atlas');
  open({ BRA: 1 }, { value_origin: 'reported' });
  assert.equal(meta('BRA'), '2025 · valor reportado');
  open({ BRA: 1 }, {});
  assert.equal(meta('BRA'), '2025 · origem não indicada');
});

test('a ficha da camada lista as origens dos números que ela tem', t => {
  globalThis.document = { activeElement: null, body: null, querySelector: () => null };
  t.after(() => delete globalThis.document);
  Object.assign(dom, { layerInfoSwitch: { replaceChildren() {} }, metaPanel: {} });
  const origin = () => {
    switchLayerInfo('primary');
    return dom.metaPanel.innerHTML.match(/Origem do número[\s\S]*?<\/dt><dd>(.*?)<\/dd>/)?.[1];
  };
  const stage = open({ BRA: 1, URY: 2, ARG: 3 }, CONVERTED);
  assert.equal(origin(), 'estimativa da fonte + unidade convertida pelo atlas');
  stage.values.ARG.value_origin = 'reported';
  delete stage.values.ARG.upstream_value_origin;
  stage.values.CHL = { status: 'not_available', value: null, value_origin: 'provisional' };
  assert.equal(origin(), 'estimativa da fonte + unidade convertida pelo atlas; valor reportado');
  open({ BRA: 1 }, {});
  assert.equal(origin(), undefined);
});
