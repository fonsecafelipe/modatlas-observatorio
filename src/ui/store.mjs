// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Estado compartilhado da interface. Não desenha nada e não acessa a página ao ser importado.
import { findResource, findStage, parseAtlasState, serializeAtlasState } from '../state.mjs';

export let atlas = {};
export let resources = [];
export let countries = {};
export let sourceById = {};
export let nationalDetails = {};
export let photoIds = new Set();
export let known = []; // temas da página, antes do recorte da edição
export let release = null; // edição aberta, que acompanha o endereço da vista
let atlasState = null;
let writeUrl = () => {};
const listeners = new Set();

export function initStore(data, search, onUrl) {
  atlas = data;
  resources = known = data.resources || [];
  countries = data.countries || {};
  sourceById = Object.fromEntries((data.sourceRegistry || []).map(source => [source.id, source]));
  nationalDetails = data.nationalDetails || {};
  photoIds = new Set(data.photos || []);
  writeUrl = onUrl;
  atlasState = parseAtlasState(search, data.catalog, resources);
}

// Na saída web, a página chega sem valores, e as etapas são lidas sob demanda (web-view.mjs).
export const isShell = data => (data.resources || []).every(r => r.stages.every(s => !s.values));
function setResources(list) {
  resources = list;
  atlas = { ...atlas, resources };
}
function replaceStages(change, from = resources) {
  setResources(from.map(r => ({ ...r, stages: r.stages.map(s => change(r, s)).filter(Boolean) })).filter(r => r.stages.length));
}
const years = periods => {
  const all = periods.flatMap(p => [p.start.slice(0, 4), p.end.slice(0, 4)]).sort();
  return all[0] === all.at(-1) ? all[0] : `${all[0]} a ${all.at(-1)}`;
};
const outline = ({ id, label, stage_type, metric, unit, reference_period }) => ({ id, label, stage_type, metric, unit, reference_period });
// Só o que a edição oferece continua em Temas, com o nome, a unidade e o período do catálogo.
export function applyOffer(layers) {
  replaceStages((r, s) => {
    const found = layers.find(l => l.resource_id === r.id && l.stage_id === s.id);
    return found && { ...s, label: found.label, unit: found.unit, reference_period: years(found.periods) };
  }, known);
}
// Edição retirada: saem os valores, a oferta e a vista. Quem chama redesenha.
export function dropEdition() {
  setResources([]);
  atlasState = { activeLayers: [], compareMode: null, selectedCountry: null };
}
// Ficam com valores só as etapas da vista: a ficha de um país não pode depender do que foi aberto antes.
export function applyStages(items, loaded = []) {
  replaceStages((r, s) => {
    const mine = x => x.resource_id === r.id && (x.stage_id ?? x.stage.id) === s.id;
    return items.some(mine) ? loaded.find(mine)?.stage ?? s : outline(s);
  });
}
export const hasStage = ({ resource_id, stage_id }) => !!findStage(resources, resource_id, stage_id)?.values;

export function setRelease(id) { release = id; }
export function getState() { return atlasState; }
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function syncUrl() { writeUrl(serializeAtlasState(atlasState, release)); }
// Troca o estado sem redesenhar tudo: quem chama atualiza só o que mudou.
export function replaceState(nextState) { atlasState = nextState; }
export function commitState(nextState) {
  atlasState = nextState;
  listeners.forEach(listener => listener());
  syncUrl();
}

export function primaryLayerState() { return atlasState.activeLayers.find(layer => layer.role === 'primary') || atlasState.activeLayers[0]; }
export function secondaryLayerState() { return atlasState.activeLayers.find(layer => layer.role === 'secondary') || null; }
export function contextForLayerState(layerState) {
  if (!layerState) return null;
  const resource = findResource(resources, layerState.resourceId);
  const stage = findStage(resources, layerState.resourceId, layerState.stageId);
  return resource && stage ? { layerState, resource, stage } : null;
}
export function primaryContext() { return contextForLayerState(primaryLayerState()); }
export function secondaryContext() { return contextForLayerState(secondaryLayerState()); }
export function compareContexts() {
  if (atlasState.compareMode?.type !== 'stages') return null;
  const resource = findResource(resources, atlasState.compareMode.resourceId);
  if (!resource) return null;
  const scaleMode = primaryLayerState()?.scaleMode || 'absolute';
  const first = findStage(resources, resource.id, atlasState.compareMode.firstStageId);
  const second = findStage(resources, resource.id, atlasState.compareMode.secondStageId);
  return first && second ? [
    { layerState: { ...primaryLayerState(), stageId: first.id, role: 'compare-first', scaleMode }, resource, stage: first },
    { layerState: { ...primaryLayerState(), stageId: second.id, role: 'compare-second', scaleMode }, resource, stage: second }
  ] : null;
}
export function visibleContexts() {
  const compare = compareContexts();
  if (compare) return compare;
  return [primaryContext(), secondaryContext()].filter(Boolean);
}

export function isPointStage(stage) { return stage?.stage_type === 'industrial_points'; }
export function comparableStages(resource) { return (resource?.stages || []).filter(stage => !isPointStage(stage)); }
