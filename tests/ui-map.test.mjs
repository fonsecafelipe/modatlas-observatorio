// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { initStore, primaryContext } from '../src/ui/store.mjs';
import { dom } from '../src/ui/dom.mjs';
import { paintMapInstance } from '../src/ui/map.mjs';
import { renderTable } from '../src/ui/reading.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
initStore(structuredClone(data), '', () => {});

function element(id) {
  return {
    id, dataset: {}, style: {}, attrs: {},
    setAttribute(key, value) { this.attrs[key] = value; },
    removeAttribute(key) { delete this.attrs[key]; }
  };
}

test('o mapa interativo identifica cada território pelo nome e distingue ausência de zero', () => {
  const context = primaryContext();
  const paths = Object.keys(data.countries).map(element);
  const map = { ...element('worldmap'), querySelector: () => null, querySelectorAll: () => paths };
  context.stage.values.ALB = { status: 'reported_zero', value: 0, reference_period: 'período fictício local' };
  delete context.stage.values.ARM;
  paintMapInstance(map, context, true);
  assert.equal(map.attrs.role, 'group');
  assert.equal(paths.length, 242);
  for (const path of paths) {
    const name = data.countries[path.id];
    assert.notEqual(name, path.id);
    assert.equal(path.attrs.role, 'button');
    assert.ok(path.attrs['aria-label'].startsWith(name + '. '), path.id);
  }
  const label = id => paths.find(path => path.id === id).attrs['aria-label'];
  assert.match(label('ALB'), /^Albânia.*período fictício local.*zero reportado/);
  assert.match(label('ARM'), /^Armênia.*sem dado/);
  assert.ok(paths.every(path => !/com valor/.test(path.attrs['aria-label'])), 'o número já diz que há valor');
  paintMapInstance(map, null, true);
  assert.equal(map.attrs.role, 'img');
  assert.ok(paths.every(path => !path.attrs.role && !path.attrs['aria-label']));
});

test('a tabela encontra o mesmo território pelo código ou pelo nome sem acento', () => {
  dom.mapIsoList = Object.keys(data.countries);
  dom.rows = {};
  for (const value of ['ALB', 'albania']) {
    dom.countrySearch = { value };
    renderTable();
    assert.match(dom.rows.innerHTML, /<button data-country="ALB">Albânia<\/button>/);
  }
});

test('Trocar a base cartográfica não atribui valores fictícios aos novos territórios', () => {
  assert.equal(data.countries.SGP,'Singapura');
  assert.equal(data.countries.PSE,'Palestina');
  for (const resource of data.resources) for (const stage of resource.stages) {
    assert(!Object.hasOwn(stage.values,'SGP'));
  }
  const cotton = data.resources.find(r=>r.id==='algodao').stages.find(s=>s.id==='producao');
  assert.deepEqual(Object.keys(cotton.values), [
    'ARG','CHL','SOM','SDN','TCD','ATF','URY','PER','HND','BLZ','GUY','JAM','NAM','BEN',
    'CMR','LBR','ZMB','MOZ','BDI','MDG','PSE','GMB','PAK','SYR','UKR','POL','AUT','ROU'
  ]);
});

test('em janela larga o mapa começa no topo do palco, sob os botões, e só os botões recebem o ponteiro', async () => {
  const css = (await readFile(new URL('../src/app.css', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const stage = '#workspace:not([data-panel=analysis]) #stage:has(> #mapCanvas:not([hidden], .is-comparing))';
  const rule = child => css.split('\n').find(line => line.trim().startsWith(`${stage}${child} {`)) ?? '';
  assert.match(rule(' > #mapCanvas'), /grid-area: 1\/1\/5\/2;/);
  assert.match(rule(' > .tools'), /grid-area: 1\/1; pointer-events: none;/);
  assert.match(rule(' > .tools > .toolgroup'), /pointer-events: auto;/);
  assert.match(rule(' > #resourceHint'), /z-index: 2;/);
  assert.match(rule(' > #lessonReturn'), /z-index: 2;/);
  assert.match(rule(' > .map-credit'), /grid-area: 5\/1;/);
  // Em janela mais baixa, os botões cobririam países inteiros.
  assert.ok(css.includes(`@media (min-width:1250.02px) and (min-height:700.02px) {\n  ${stage} {`));
});
