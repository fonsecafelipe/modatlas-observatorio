// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #176: anúncio da busca na tabela e posição do país no ranking. Dados fictícios, sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { initStore, primaryContext, replaceState, getState } from '../src/ui/store.mjs';
import { setPrimaryResource, setSelectedCountry } from '../src/state.mjs';
import { rankLayer } from '../src/logic.mjs';
import { dom } from '../src/ui/dom.mjs';
import { renderTable, announceResults } from '../src/ui/reading.mjs';
import { otherText } from '../src/ui/legend.mjs';
import { renderAnalysis, forgetSituated } from '../src/ui/analysis.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
initStore(structuredClone(data), '', () => {});
Object.assign(dom, { mapIsoList: Object.keys(data.countries), rows: { replaceChildren() {} }, tableSearchStatus: { textContent: '' },
  analysisGrid: { querySelectorAll: () => [] } });
const search = value => {
  dom.countrySearch = { value };
  return renderTable();
};

test('a busca devolve a contagem de territórios e de instalações, no singular, no plural e sem resultado', () => {
  assert.equal(search('albania'), '1 território encontrado.');
  assert.match(search('a'), /^\d+ territórios encontrados\.$/);
  assert.equal(search('zzzz'), 'Nenhum território encontrado.');
  assert.match(dom.rows.innerHTML, /Nenhum território encontrado\./);
  const before = getState();
  const points = data.resources.find(r => r.stages.some(s => s.stage_type === 'industrial_points'));
  replaceState(setPrimaryResource(before, data.resources, points.id));
  assert.match(search(''), /^(1 instalação encontrada|\d+ instalações encontradas)\.$/);
  assert.equal(search('zzzz'), 'Nenhuma instalação encontrada.');
  replaceState(before);
});

test('o agregado "Outros" tem linha própria, sem botão e fora da contagem, e a busca o encontra', () => {
  const { stage } = primaryContext(), own = stage.coverage, count = search('').match(/^\d+/)[0];
  const row = () => dom.rows.innerHTML.match(/<tr><th scope="row">Outros \(fora do mapa\)<\/th>([\s\S]*?)<\/tr>/)?.[1];
  assert.equal(row(), undefined);
  stage.coverage = { ...own, has_other_aggregate: true, other_value: 1234.5 };
  assert.equal(search('').match(/^\d+/)[0], count);
  assert.equal(row(), `<td>1.234,5 ${stage.unit}</td>`);
  assert.ok(dom.rows.innerHTML.lastIndexOf('data-country') < dom.rows.innerHTML.indexOf('Outros (fora do mapa)'), 'depois dos países');
  assert.equal(search('outros'), 'Outros (fora do mapa)');
  assert.ok(row());
  assert.doesNotMatch(dom.rows.innerHTML, /Nenhum território|data-country/);
  search('albania');
  assert.equal(row(), undefined);
  // Zero publicado é número. Sem número publicado, a legenda já diz que o agregado existe.
  stage.coverage = { ...own, has_other_aggregate: true, other_value: 0 };
  search('');
  assert.equal(row(), `<td>0 ${stage.unit} · zero reportado</td>`);
  // A legenda, que a imagem repete, escreve o número como a tabela: um valor pequeno não vira zero.
  for (const value of [0.004, 0.04, 4.25, 1234.56]) {
    stage.coverage = { ...own, has_other_aggregate: true, other_value: value };
    search('');
    assert.ok(otherText(stage).join('').includes(`(${row().replace(/<[^>]+>/g, '').replace('&lt;', '<')})`), String(value));
  }
  stage.coverage = { ...own, has_other_aggregate: true };
  assert.equal(search('outros'), 'Nenhum território encontrado.');
  stage.coverage = own;
});

test('com duas camadas, a coluna sem "Outros" fica com um traço', () => {
  const before = getState(), first = primaryContext().stage, own = first.coverage;
  const other = data.resources.find(r => r.id !== before.activeLayers[0].resourceId && r.stages[0]?.stage_type !== 'industrial_points' && r.stages.length);
  replaceState({ ...before, activeLayers: [before.activeLayers[0], { resourceId: other.id, stageId: other.stages[0].id, role: 'secondary', scaleMode: 'absolute' }] });
  first.coverage = { ...own, has_other_aggregate: true, other_value: 7 };
  search('outros');
  assert.match(dom.rows.innerHTML, new RegExp(`Outros \\(fora do mapa\\)</th><td>7 ${first.unit.replaceAll('.', '\\.')}</td><td>—</td>`));
  first.coverage = own;
  replaceState(before);
});

test('o anúncio espera a pausa na digitação, e uma vista nova o apaga', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  announceResults('9 territórios encontrados.');
  t.mock.timers.tick(300);
  announceResults('1 território encontrado.');
  t.mock.timers.tick(599);
  assert.equal(dom.tableSearchStatus.textContent, '');
  t.mock.timers.tick(1);
  assert.equal(dom.tableSearchStatus.textContent, '1 território encontrado.');
  announceResults('2 territórios encontrados.');
  announceResults('');
  t.mock.timers.tick(1000);
  assert.equal(dom.tableSearchStatus.textContent, '');
});

test('o país continua situado no ranking depois de fechar a ficha, até o mapa ser limpo', () => {
  const [iso] = rankLayer(primaryContext().stage).at(-1), before = getState();
  const placed = () => [...dom.analysisGrid.innerHTML.matchAll(/aria-current="true"[\s\S]*?data-country="([A-Z]{3})"/g)].map(m => m[1]);
  renderAnalysis();
  assert.deepEqual(placed(), []);
  replaceState(setSelectedCountry(before, iso));
  renderAnalysis();
  replaceState(before);
  renderAnalysis();
  assert.deepEqual(placed(), [iso]);
  forgetSituated();
  renderAnalysis();
  assert.deepEqual(placed(), []);
  replaceState(setSelectedCountry(before, iso));
  renderAnalysis();
  replaceState({ ...before, activeLayers: [] });
  renderAnalysis();
  replaceState(before);
  renderAnalysis();
  assert.deepEqual(placed(), []);
});

test('o atalho vem antes do mapa e fica acima dos controles de ampliação', () => {
  const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
  const page = read('index.template.html'), css = read('app.css');
  assert.ok(page.indexOf('id="shareButton"') < page.indexOf('id="skipMap"') && page.indexOf('id="skipMap"') < page.indexOf('id="mapCanvas"'));
  const layer = (text, name) => Number(new RegExp(`\\${name} \\{[^}]*z-index: ?(\\d+)`).exec(text)[1]);
  assert.ok(layer(css, '.map-skip') > layer(read('map-zoom.css'), '.map-zoom'));
});

test('com cores forçadas, as amostras da legenda conservam a cor', () => {
  const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
  const kept = /@media \(forced-colors: active\) \{\s*([^{]*)\{ forced-color-adjust: none; \}/.exec(css)[1];
  for (const name of ['.amostra', '.gradient', '.patterns i', '.ponto-chave', '.barra-v']) assert.ok(kept.includes(name), name);
});
