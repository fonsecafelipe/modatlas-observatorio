// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { initStore, primaryContext, replaceState, getState } from '../src/ui/store.mjs';
import { sourceLink } from '../src/ui/sources.mjs';
import { analysisCard } from '../src/ui/analysis.mjs';
import { rampBlock } from '../src/ui/legend.mjs';
import { stageCard } from '../src/ui/catalog.mjs';
import { tooltipBlock } from '../src/ui/tooltip.mjs';
import { metricNotice, openLayerInfo } from '../src/ui/inspect.mjs';
import { dom } from '../src/ui/dom.mjs';

const mal = `"'><img src=x onerror="x">`;
const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
for (const resource of data.resources) {
  resource.label += mal;
  for (const stage of resource.stages) { stage.label += mal; stage.unit += mal; stage.reference_period += mal; stage.source.publisher += mal; }
}
for (const iso of Object.keys(data.countries)) data.countries[iso] += mal;
initStore(data, '', () => {});

test('cartões, legenda, etapas e dica mostram o texto sem criar marcação', () => {
  const context = primaryContext();
  const iso = Object.keys(context.stage.values)[0];
  for (const part of [analysisCard(context), rampBlock(context), tooltipBlock(context, iso, false),
    stageCard(context.resource, context.stage, true, 'primary', 1, false)]) {
    assert.doesNotMatch(String(part), /<img/);
    assert.match(String(part), /&lt;img/);
  }
});
test('fonte sem endereço válido aparece sem link', () => {
  assert.doesNotMatch(String(sourceLink({ publisher: 'P', url: 'javascript:x' })), /<a /);
  assert.match(String(sourceLink({ publisher: 'P', url: 'https://a.invalid' })), /<a href="https:\/\/a\.invalid"/);
});
test('só a ficha da geração elétrica traz o aviso aprovado no D07', () => {
  const approved = readFileSync(new URL('../docs/D07.md', import.meta.url), 'utf8').match(/Aviso aprovado em 23\/12\/2026 para a ficha da geração: “([^”]+)”/)[1];
  const stages = data.resources.flatMap(resource => resource.stages);
  const noted = stages.filter(stage => String(metricNotice(stage)));
  assert.deepEqual(noted.map(stage => stage.metric), ['electricity_generation']);
  assert.equal(String(metricNotice(noted[0])), `<dt>Aviso</dt><dd>${approved}</dd>`);
  // A ficha aberta mostra o aviso uma vez, no mapa principal, na camada secundária e nos dois lados da comparação.
  Object.assign(dom, { metaPanel: {}, layerInfoSwitch: { replaceChildren() {} }, layerInfoDialog: { showModal() {} } });
  const before = getState(), pair = ['geracao', 'renovaveis'];
  const count = target => { openLayerInfo(target, null); return dom.metaPanel.innerHTML.split(approved).length - 1; };
  const layers = ids => ids.map((stageId, i) => ({ resourceId: 'eletricidade', stageId, role: i ? 'secondary' : 'primary', scaleMode: 'absolute' }));
  for (const [ids, expected] of [[pair, [1, 0]], [pair.toReversed(), [0, 1]]]) {
    replaceState({ ...before, activeLayers: layers(ids), compareMode: null });
    assert.deepEqual(['primary', 'secondary'].map(count), expected);
    replaceState({ ...before, activeLayers: layers(ids.slice(0, 1)), compareMode: { type: 'stages', resourceId: 'eletricidade', firstStageId: ids[0], secondStageId: ids[1] } });
    assert.deepEqual(['compare-first', 'compare-second'].map(count), expected);
  }
  replaceState(before);
});
test('todo módulo da interface pode ser importado sem página', async () => {
  const dir = new URL('../src/ui/', import.meta.url);
  for (const file of readdirSync(dir)) await import(new URL(file, dir));
});
