// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { rankLayer, concentration, normalizeAbsolute, normalizeRelative, rankingLabel, layerValue, overlayBin } from '../src/logic.mjs';
import { originFromSourceFlag, assertBgsApiValueIsSafe, applyProvenance } from '../src/provenance.mjs';

const layer={coverage:{complete:false,reported_country_count:3,world_total:100},scale:{type:'log1p'},values:{AAA:{value:60,status:'reported'},BBB:{value:20,status:'reported'},CCC:{value:0,status:'reported_zero'},DDD:{status:'not_available'}}};
test('ranking inclui somente reportados e preserva zero explícito',()=>{assert.deepEqual(rankLayer(layer).map(([iso])=>iso),['AAA','BBB','CCC']);});
test('concentração usa denominador mundial explícito',()=>{const c=concentration(layer);assert.equal(c.leader,'AAA');assert.equal(c.top1,60);assert.equal(c.top3,80);});
test('ranking parcial não afirma cobertura mundial',()=>{assert.match(rankingLabel(layer),/com valor próprio/);});
test('ausência não vira zero',()=>{assert.equal(layerValue(layer,'ZZZ').status,'not_available');});
test('normalização log preserva produtores intermediários',()=>{const t=normalizeAbsolute(20,layer,[60,20,0]);assert.ok(t>0.5&&t<1);});
test('posição relativa ordena distribuição',()=>{assert.equal(normalizeRelative(60,layer),1);assert.equal(normalizeRelative(0,layer),0);});
test('overlay distingue ausência e zero explícito',()=>{assert.equal(overlayBin(undefined,layer),null);assert.equal(overlayBin(0,layer),0);assert.equal(overlayBin(60,layer),4);assert.ok(overlayBin(20,layer)>=1&&overlayBin(20,layer)<=4);});
test('flags FAO são convertidos em proveniência sem apagar significado',()=>{assert.equal(originFromSourceFlag('Official value'),'reported');assert.equal(originFromSourceFlag('Estimated value'),'estimated_by_source');assert.equal(originFromSourceFlag('Value imputed by a receiving agency'),'imputed_by_source');assert.equal(originFromSourceFlag('Value from external organization'),'unknown_origin');});
test('zero da API BGS sem flag original é rejeitado',()=>{assert.throws(()=>assertBgsApiValueIsSafe({value:0}),/zero sem flag original/);assert.equal(assertBgsApiValueIsSafe({value:0,source_flag_original:'nil'}),true);});
test('overlay não classifica conversão como atlas_converted sem método de conversão',()=>{const resources=[{id:'x',stages:[{id:'y',coverage:{complete:false},methodology:{notes:'x'},values:{BRA:{value:1,status:'reported'}}}]}];const out=applyProvenance(resources,{layers:{'x/y':{default_value_origin:'atlas_converted',upstream_value_origin:'estimated_by_source'}}});assert.equal(out[0].stages[0].values.BRA.value_origin,'estimated_by_source');});
