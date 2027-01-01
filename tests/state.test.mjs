// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialAtlasState, setPrimaryResource, setLayerScale, addSecondaryLayer,
  removeLayer, enterStageCompare, keepPair, comparisonPair, exitStageCompare, setCompareStage, parseAtlasState, serializeAtlasState, setSelectedCountry
} from '../src/state.mjs';

const catalog={default_resource:'algodao'};
const resources=[
  {id:'algodao',stages:[{id:'producao'},{id:'mill-use'},{id:'exportacao'}]},
  {id:'litio',stages:[{id:'mineracao'},{id:'refino'}]},
  {id:'terras-raras',stages:[{id:'mineracao'},{id:'refino'}]},
  {id:'auditoria',stages:[]},
  {id:'mmcf',stages:[{id:'industrial-sites',stage_type:'industrial_points'}]},
  {id:'mixed',stages:[{id:'producao'},{id:'industrial-sites',stage_type:'industrial_points'}]}
];

test('estado inicial usa default_resource',()=>{
  const s=createInitialAtlasState(catalog,resources);
  assert.equal(s.activeLayers[0].resourceId,'algodao');
  assert.equal(s.activeLayers[0].stageId,'producao');
});

test('troca de recurso usa primeira etapa válida',()=>{
  const s=setPrimaryResource(createInitialAtlasState(catalog,resources),resources,'litio');
  assert.equal(s.activeLayers[0].stageId,'mineracao');
});

test('segunda camada pode ser adicionada e terceira é recusada',()=>{
  let s=createInitialAtlasState(catalog,resources);
  s=addSecondaryLayer(s,resources,'litio','mineracao');
  assert.equal(s.activeLayers.length,2);
  assert.throws(()=>addSecondaryLayer(s,resources,'terras-raras','mineracao'),/no máximo duas/);
});

test('camada industrial_points só pode ser principal',()=>{
  let s=createInitialAtlasState(catalog,resources);
  assert.throws(()=>addSecondaryLayer(s,resources,'mmcf','industrial-sites'),/só podem ser usadas como camada principal/);
  const pointState=setPrimaryResource(s,resources,'mmcf');
  assert.equal(pointState.activeLayers[0].stageId,'industrial-sites');
});

test('industrial_points não entra em comparação de etapas',()=>{
  const s=setPrimaryResource(createInitialAtlasState(catalog,resources),resources,'mixed');
  assert.throws(()=>enterStageCompare(s,resources,'producao','industrial-sites'),/não entram em comparação/);
});

test('remoção da principal promove a secundária',()=>{
  let s=createInitialAtlasState(catalog,resources);
  s=addSecondaryLayer(s,resources,'litio','mineracao');
  s=removeLayer(s,'primary');
  assert.equal(s.activeLayers.length,1);
  assert.equal(s.activeLayers[0].role,'primary');
  assert.equal(s.activeLayers[0].resourceId,'litio');
});

test('escala é independente por camada',()=>{
  let s=createInitialAtlasState(catalog,resources);
  s=addSecondaryLayer(s,resources,'litio','mineracao');
  s=setLayerScale(s,'secondary','relative');
  assert.equal(s.activeLayers[0].scaleMode,'absolute');
  assert.equal(s.activeLayers[1].scaleMode,'relative');
});

test('comparação exige duas etapas distintas do mesmo recurso',()=>{
  const s=createInitialAtlasState(catalog,resources);
  assert.equal(enterStageCompare(s,resources,'producao','mill-use').compareMode.type,'stages');
  assert.throws(()=>enterStageCompare(s,resources,'producao','producao'),/distintas/);
  assert.throws(()=>enterStageCompare(s,resources,'producao','mineracao'),/recurso principal/);
});

test('parsing não restaura industrial_points como secundária ou com overlay',()=>{
  const secondary=parseAtlasState('?layers=algodao:producao:absolute,mmcf:industrial-sites:absolute',catalog,resources);
  assert.equal(secondary.activeLayers.length,1);
  assert.equal(secondary.activeLayers[0].resourceId,'algodao');

  const pointPrimary=parseAtlasState('?layers=mmcf:industrial-sites:absolute,litio:mineracao:absolute',catalog,resources);
  assert.equal(pointPrimary.activeLayers.length,1);
  assert.equal(pointPrimary.activeLayers[0].resourceId,'mmcf');
});

test('parsing ignora IDs inválidos',()=>{
  const s=parseAtlasState('?layers=inexistente:x:absolute',catalog,resources);
  assert.equal(s.activeLayers[0].resourceId,'algodao');
});

test('serialize e parse preservam camadas, escalas, comparação e país',()=>{
  let s=createInitialAtlasState(catalog,resources);
  s=addSecondaryLayer(s,resources,'litio','mineracao');
  s=setLayerScale(s,'secondary','relative');
  s=enterStageCompare(s,resources,'producao','mill-use');
  s=setSelectedCountry(s,'bra');
  const parsed=parseAtlasState(serializeAtlasState(s),catalog,resources);
  assert.deepEqual(parsed.activeLayers,s.activeLayers);
  assert.deepEqual(parsed.compareMode,s.compareMode);
  assert.equal(parsed.selectedCountry,'BRA');
});

test('link malformado não interrompe a leitura e preserva a parte válida',()=>{
  for (const search of ['?layers=%25','?layers=algodao:%25','?layers=%E0%A4%A','?mode=stages&compare=%25,mill-use']) {
    const s=parseAtlasState(search,catalog,resources);
    assert.equal(s.activeLayers[0].resourceId,'algodao',search);
    assert.equal(s.activeLayers[0].stageId,'producao',search);
    assert.equal(s.compareMode,null,search);
  }
  const partial=parseAtlasState('?layers=litio:refino:relative,%25&mode=stages&compare=%25,refino&country=BRA',catalog,resources);
  assert.deepEqual(partial.activeLayers,[{resourceId:'litio',stageId:'refino',scaleMode:'relative',role:'primary'}]);
  assert.equal(partial.compareMode,null);
  assert.equal(partial.selectedCountry,'BRA');
});

test('comparar parte do par que já está no mapa, quando é do mesmo recurso',()=>{
  const alone=createInitialAtlasState(catalog,resources), stages=resources[0].stages;
  assert.deepEqual(comparisonPair(alone,stages),['producao','mill-use']);
  assert.deepEqual(comparisonPair(addSecondaryLayer(alone,resources,'algodao','exportacao'),stages),['producao','exportacao']);
  // outro recurso no cruzamento não entra na comparação, nem com etapa de mesmo nome
  const crossed=addSecondaryLayer(setPrimaryResource(alone,resources,'terras-raras'),resources,'litio','refino');
  assert.deepEqual(comparisonPair(crossed,[{id:'mineracao'},{id:'separacao'},{id:'refino'}]),['mineracao','separacao']);
  assert.equal(comparisonPair(alone,[stages[0]]),null);
});

test('sair da comparação e voltar mantém o par escolhido, enquanto o mapa for o mesmo',()=>{
  const map=createInitialAtlasState(catalog,resources), stages=resources[0].stages;
  let compared=setCompareStage(enterStageCompare(map,resources,'producao','mill-use'),resources,'second','exportacao');
  compared=setCompareStage(compared,resources,'first','mill-use');
  const kept=keepPair(compared), back=exitStageCompare(compared);
  assert.deepEqual(comparisonPair(back,stages,kept),['mill-use','exportacao']);
  assert.deepEqual(comparisonPair(back,stages.slice(0,2),kept),['producao','mill-use']); // etapa que a edição não tem mais
  assert.deepEqual(comparisonPair(setPrimaryResource(back,resources,'litio'),resources[1].stages,kept),['mineracao','refino']);
});
