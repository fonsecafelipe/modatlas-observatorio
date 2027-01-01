// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #176: contorno do mapa, cobertura, chave da comparação e ressalvas da fonte. Valores fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rampColor, outlineFor } from '../src/legend-scale.mjs';
import { dom } from '../src/ui/dom.mjs';
import { coverageLine, compareKeys, layerCard } from '../src/ui/legend.mjs';
import { estimateNotice, leftOutNotice } from '../src/ui/sources.mjs';
import { compareLabel } from '../src/ui/main.mjs';
import { paintMapInstance } from '../src/ui/map.mjs';

const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

test('todo país se separa do mar com ao menos 3:1, pelo tom ou pelo contorno', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const token = name => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))[1];
  const sea = token('ocean'), rules = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
  const stroke = selector => {
    const value = rules.split('\n').find(row => row.startsWith(selector + ' {')).match(/stroke: ([^;]+);/)[1];
    return value === 'white' ? '#ffffff' : value.startsWith('var(--') ? token(value.slice(6, -1)) : value;
  };
  const line = stroke('#mapCanvas .country[data-outline=pale]'), ink = stroke('[data-contrast] #mapCanvas .country'), deep = stroke('[data-contrast] #mapCanvas .country[data-outline=deep]');
  assert.ok(contrast(line, sea) >= 3);
  assert.ok(contrast(line, token('no-data')) >= 3);
  assert.equal(outlineFor(NaN), 'pale');
  for (let i = 0; i <= 100; i++) {
    const kind = outlineFor(i / 100), fill = rampColor(i / 100);
    if (kind !== 'pale') assert.ok(contrast(fill, sea) >= 3, `tom ${i}`);
    // no alto contraste, o traço também se separa do preenchimento
    assert.ok(contrast(kind === 'deep' ? deep : ink, fill) >= 3, `traço no tom ${i}`);
  }
});

dom.mapIsoList = ['AAA', 'BBB', 'CCC', 'DDD'];
const stage = { id: 's', label: 'Etapa', unit: 'u', reference_period: 'p', values: {
  AAA: { status: 'reported', value: 3 }, BBB: { status: 'reported_zero', value: 0 }, CCC: { status: 'not_separately_reported' }, FORA: { status: 'reported', value: 9 } } };

test('a cobertura conta só os territórios do mapa, e zero é valor', () => {
  assert.equal(coverageLine(stage), '2 territórios com valor no mapa e 1 sem dado');
  assert.equal(coverageLine({ values: { AAA: { status: 'reported', value: 1 } } }), '1 território com valor no mapa e 3 sem dado');
  // depois da escala, que assim continua visível na gaveta do celular
  assert.match(String(layerCard({ resource: { id: 'x', label: 'Tema' }, stage, layerState: { role: 'primary', scaleMode: 'absolute' } })), /class="keys">[\s\S]*com valor no mapa[\s\S]*class="layer-actions"/);
  const off = coverage => String(layerCard({ resource: { id: 'x', label: 'Tema' }, stage: { ...stage, unit: 'u. demo', coverage }, layerState: { role: 'primary', scaleMode: 'absolute' } }));
  assert.match(off({ has_other_aggregate: true, other_value: 12.5 }), /sem dado<\/p>\s*<p>Fora do mapa: “Outros”, agregado da fonte \(12,5 u\. demo\)<\/p>/);
  assert.doesNotMatch(off({ has_other_aggregate: false }), /Fora do mapa|null|false/);
  const card = layerCard({ resource: { id: 'x', label: 'Tema' }, stage: { ...stage, stage_type: 'industrial_points' }, layerState: { role: 'primary', scaleMode: 'absolute' } });
  assert.doesNotMatch(String(card), /com valor no mapa/);
});

test('a chave da comparação reúne os estados dos dois mapas', () => {
  const plain = { values: { AAA: { status: 'reported', value: 1 } } };
  assert.match(String(compareKeys([{ stage: plain }, { stage }])), /amostra--zero"><\/i>zero[\s\S]*amostra--sem-dado"><\/i>sem dado/);
  assert.doesNotMatch(String(compareKeys([{ stage: plain }, { stage: plain }])), /amostra--zero/);
  const full = { values: Object.fromEntries(dom.mapIsoList.map(iso => [iso, { status: 'reported', value: 1 }])) };
  assert.equal(String(compareKeys([{ stage: full }, { stage: full }])).replace(/\s/g, ''), '<spanclass="keys"></span>');
  assert.doesNotMatch(String(compareKeys([{ stage: plain }, { stage: plain }])), /agregado/);
  assert.match(String(compareKeys([{ stage: plain }, { stage }])), /amostra--agregado"><\/i>incluído em agregado/);
});

test('as ressalvas valem só para a edição da fonte que as motivou', () => {
  const ember = { source: { source_id: 'ember-yearly-electricity', edition_id: 'ed-2026-12-01' }, values: { AAA: {} } };
  const approved = readFileSync(new URL('../scripts/edition-texts.mjs', import.meta.url), 'utf8');
  assert.ok(approved.includes(estimateNotice(ember)) && estimateNotice(ember));
  assert.match(leftOutNotice(ember), /^Kosovo, Malta e Singapura/);
  assert.match(leftOutNotice(ember, 'SGP'), /^Kosovo/);
  assert.match(coverageLine(ember), /, 3 deles fora desta edição por decisão do atlas$/);
  assert.equal(leftOutNotice(ember, 'AAA'), '');
  assert.equal(leftOutNotice({ ...ember, values: { MLT: {} } }), '');
  for (const source of [undefined, { ...ember.source, edition_id: 'ed-2027' }]) {
    assert.equal(estimateNotice({ source, values: {} }) + leftOutNotice({ source, values: {} }), '');
  }
});

test('o mapa marca o contorno de cada país conforme o valor', () => {
  const path = id => ({ id, dataset: {}, style: {}, setAttribute() {}, removeAttribute() {} });
  const paths = ['AAA', 'BBB', 'CCC'].map(path);
  const map = { querySelector: () => null, querySelectorAll: () => paths };
  const scaled = { ...stage, scale: { type: 'linear', domain: [0, 100] }, values: { AAA: { status: 'reported', value: 100 }, BBB: { status: 'reported', value: 5 } } };
  paintMapInstance(map, { resource: { id: 'x' }, stage: scaled, layerState: { role: 'primary', scaleMode: 'absolute' } });
  assert.deepEqual(paths.map(p => p.dataset.outline), ['deep', 'pale', 'pale']);
});

test('o botão de comparar fala em indicadores só nos temas de energia', () => {
  const resource = (...types) => ({ stages: types.map((stage_type, i) => ({ id: 's' + i, stage_type })) });
  assert.equal(compareLabel(resource('energy_context', 'energy_context')), 'Comparar indicadores');
  assert.equal(compareLabel(resource('origin', 'energy_context')), 'Comparar etapas');
  assert.equal(compareLabel(undefined), 'Comparar etapas');
});

test('a Ajuda não cita o que só algumas edições têm, fora do trecho condicional', () => {
  const page = readFileSync(new URL('../src/index.template.html', import.meta.url), 'utf8');
  const help = /<dialog[^>]*id="helpDialog"[\s\S]*?<\/dialog>/.exec(page)[0];
  assert.match(help, /<p id="pointsHelp" hidden>/);
  assert.doesNotMatch(help.replace(/<p id="pointsHelp"[\s\S]*?<\/p>/, ''), /instalaç|marcador|algodão|perfil/);
});
