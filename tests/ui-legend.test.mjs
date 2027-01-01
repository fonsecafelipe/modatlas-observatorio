// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dom } from '../src/ui/dom.mjs';
import { layerCard, legendDetails, mapCaption } from '../src/ui/legend.mjs';

const CASES = {
  below_reporting_threshold: ['limiar', 'abaixo do limiar de divulgação'],
  not_separately_reported: ['agregado', 'incluído em agregado'],
  not_applicable: ['na', 'não aplicável']
};
dom.mapIsoList = ['AAA', 'BBB', 'CCC'];
const card = (role, status) => String(layerCard({
  resource: { id: 'x', label: 'Tema' },
  stage: { id: 's', label: 'Etapa', unit: 'u', reference_period: 'p',
    values: { AAA: { status: 'reported', value: 10 }, ...(status && { BBB: { status } }) } },
  layerState: { role, scaleMode: 'absolute' }
}));

for (const [status, [swatch, label]] of Object.entries(CASES)) {
  test(`cartão mostra "${label}" só quando há território nesse estado`, () => {
    for (const role of ['primary', 'compare-first', 'compare-second']) {
      assert.match(card(role, status), new RegExp(`amostra--${swatch}"></i>${label}</span>`));
      assert.doesNotMatch(card(role), new RegExp(label));
    }
    assert.match(card('secondary', status), new RegExp(`sem linhas: sem dado, ${label}</span>`));
    assert.doesNotMatch(card('secondary', status), new RegExp(`amostra--${swatch}"`));
    assert.doesNotMatch(card('secondary'), new RegExp(label));
  });
}
test('a Análise lista só os estados que estão no mapa', () => {
  const details = (values, coverage, role = 'primary') => String(legendDetails({ resource: { id: 'x', label: 'Tema' },
    stage: { id: 's', label: 'Etapa', unit: 'u', reference_period: 'p', values, coverage }, layerState: { role, scaleMode: 'absolute' } }));
  const states = text => [...text.matchAll(/aria-hidden="true"><\/span><span>([^<]*)<\/span><span class="n">(\d+)</g)].map(m => [m[1], m[2]]);
  const reported = { AAA: { status: 'reported', value: 10 } };
  for (const role of ['primary', 'secondary', 'compare-first', 'compare-second']) {
    assert.deepEqual(states(details(reported, undefined, role)), [['com valor', '1'], ['sem dado', '2']], role);
    assert.deepEqual(states(details({ ...reported, BBB: { status: 'reported_zero', value: 0 }, CCC: { status: 'not_separately_reported' } }, undefined, role)),
      [['com valor', '1'], ['incluído em agregado', '1'], ['zero reportado', '1']], role);
  }
  assert.doesNotMatch(details(reported, undefined, 'secondary'), /Zero tem contorno|false/);
  assert.match(details({ ...reported, BBB: { status: 'reported_zero', value: 0 } }, undefined, 'secondary'), /Zero tem contorno\. Sem linhas/);
  assert.doesNotMatch(details(reported), /Fora do mapa|fora-mapa|null|false/);
  assert.match(details(reported, { has_other_aggregate: true, other_value: 4 }), /fora-mapa">Fora do mapa: “Outros”/);
});
test('nas linhas, a legenda só nomeia o que ficou sem linhas neste mapa', () => {
  const context = values => ({ resource: { id: 'x', label: 'Tema' }, stage: { id: 's', label: 'Etapa', unit: 'u', reference_period: 'p', values }, layerState: { role: 'secondary', scaleMode: 'absolute' } });
  const all = status => Object.fromEntries(['AAA', 'BBB', 'CCC'].map((iso, i) => [iso, i ? { status } : { status: 'reported', value: 5 }]));
  assert.match(String(layerCard(context(all('not_separately_reported')))), /sem linhas: incluído em agregado</);
  assert.match(String(legendDetails(context(all('not_separately_reported')))), /Sem linhas, consulte/);
  const full = String(legendDetails(context(Object.fromEntries(['AAA', 'BBB', 'CCC'].map((iso, i) => [iso, { status: i ? 'reported' : 'reported_zero', value: i }])))));
  assert.doesNotMatch(full, /Sem linhas|false/);
  assert.match(full, /Zero tem contorno/);
});
test('na Análise, as instalações listam só os marcadores presentes', () => {
  const source = readFileSync(new URL('../src/ui/legend.mjs', import.meta.url), 'utf8');
  assert.match(source, /const key = \(variant, label, n\) => n > 0 && html`/);
});
test('zero e sem dado só entram no cartão quando estão no mapa, e separados', () => {
  assert.match(card('primary', 'reported_zero'), /amostra--zero"><\/i>zero<\/span>[^]*amostra--sem-dado"><\/i>sem dado<\/span>/);
  assert.match(card('secondary', 'reported_zero'), /zero-line"><\/i>zero<\/span>[^]*amostra--sem-dado"><\/i>sem linhas<\/span>/);
  for (const role of ['primary', 'secondary', 'compare-first', 'compare-second']) {
    assert.doesNotMatch(card(role), /<\/i>zero</, role);
    assert.match(card(role), /amostra--sem-dado/, role);
  }
  dom.mapIsoList = ['AAA'];
  try { for (const role of ['primary', 'secondary']) assert.doesNotMatch(card(role), /amostra--(zero|sem-dado)|zero-line|null|<\/i>undefined/, role); }
  finally { dom.mapIsoList = ['AAA', 'BBB', 'CCC']; }
});
test('estado fora dos territórios do mapa não entra no cartão', () => {
  dom.mapIsoList = ['AAA'];
  try { assert.doesNotMatch(card('primary', 'not_applicable'), /não aplicável/); }
  finally { dom.mapIsoList = ['AAA', 'BBB', 'CCC']; }
});
test('cartão de instalações não mostra estados nacionais', () => {
  const text = String(layerCard({
    resource: { id: 'x', label: 'Tema' },
    stage: { id: 's', label: 'Etapa', unit: 'u', reference_period: 'p', stage_type: 'industrial_points', values: { BBB: { status: 'not_applicable' } } },
    layerState: { role: 'primary', scaleMode: 'absolute' }
  }));
  assert.match(text, /Instalações · sem escala nacional/);
  assert.doesNotMatch(text, /não aplicável|sem dado/);
});
test('a amostra de "abaixo do limiar" tem a inclinação do padrão do mapa', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.match(read('src/index.template.html'), /id="pat-diagonal"[^>]*rotate\(45\)/);
  // rotate(45) no padrão SVG equivale a -45deg no gradiente CSS.
  for (const path of ['src/styles.css', 'design-systems/atlas-ds/styles.css']) {
    assert.match(read(path), /\.amostra--limiar \{ background: repeating-linear-gradient\(-45deg/);
  }
});
const shares = (role, scale, scaleMode = 'absolute') => ({
  resource: { id: 'x', label: 'Tema' },
  stage: { id: 's', label: 'Etapa', unit: '%', reference_period: '2025', scale,
    values: Object.fromEntries([3, 20, 36, 60, 100].map((value, i) => ['A' + i, { status: 'reported', value }])) },
  layerState: { role, scaleMode }
});
const LINEAR = { type: 'linear', domain: [0, 100] }, LOG = { type: 'log1p' };
const limitsIn = text => [...text.match(/<ol class="limits"[^>]*>(.*?)<\/ol>/s)[1].matchAll(/<li>([^<]*)<\/li>/g)].map(m => m[1]);

test('cartão e comparação dizem a escala de cada camada', () => {
  for (const [scale, mode, name] of [[LINEAR, 'absolute', 'escala linear'], [LOG, 'absolute', 'escala logarítmica'], [LINEAR, 'relative', 'escala relativa'], [LOG, 'relative', 'escala relativa']]) {
    for (const role of ['primary', 'secondary', 'compare-first', 'compare-second']) {
      assert.match(String(layerCard(shares(role, scale, mode))), new RegExp(`% · 2025 · ${name}</p>`), role);
    }
    assert.match(String(mapCaption(shares('compare-first', scale, mode))), new RegExp(`2025 · % · ${name}</span>`));
  }
});
test('as linhas trazem os limites das quatro faixas', () => {
  assert.deepEqual(limitsIn(String(layerCard(shares('secondary', LINEAR)))), ['0', '25', '50', '75', '100']);
  assert.deepEqual(limitsIn(String(layerCard(shares('secondary', LOG)))), ['0', '2,17', '9,05', '30,9', '100']);
  assert.deepEqual(limitsIn(String(layerCard(shares('secondary', LINEAR, 'relative')))), ['3', '20', '36', '60', '100']);
  assert.doesNotMatch(String(layerCard(shares('primary', LINEAR))), /<ol class="limits"/);
});
test('em Análise, a camada em linhas diz a escala e as faixas', () => {
  dom.mapIsoList = ['A0'];
  try {
    const text = (scale, mode) => String(legendDetails(shares('secondary', scale, mode)));
    assert.match(text(LINEAR), /escala linear\. Faixas, em %: 0 a 25 · 25 a 50 · 50 a 75 · 75 a 100\./);
    assert.match(text(LOG), /escala logarítmica\. Faixas, em %: 0 a 2,17 · 2,17 a 9,05 · 9,05 a 30,9 · 30,9 a 100\./);
    assert.match(text(LINEAR, 'relative'), /escala relativa\. Faixas, em %: 3 a 20 · /);
    assert.doesNotMatch(text(LINEAR) + text(LOG), /escala absoluta/);
  } finally { dom.mapIsoList = ['AAA', 'BBB', 'CCC']; }
});
test('a rolagem reserva a altura da barra inferior fixa, para ela não cobrir o foco', () => {
  const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
  const narrow = css.slice(css.indexOf('@media (max-width:820px) {'));
  const bar = Number(/#spaces \{ position: fixed; bottom: 0;[^}]*height: (\d+)px/.exec(narrow)[1]);
  assert.ok(Number(/^ {2}html \{ scroll-padding-bottom: (\d+)px; \}/m.exec(narrow)?.[1]) >= bar + 6);
});
