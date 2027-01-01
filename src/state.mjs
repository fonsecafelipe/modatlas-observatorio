// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
const SCALE_MODES = new Set(['absolute', 'relative']);

export function findResource(resources, resourceId) {
  return (resources || []).find(resource => resource.id === resourceId) || null;
}

export function firstAvailableStage(resource) {
  return resource?.stages?.find(stage => stage && stage.id) || null;
}

export function findStage(resources, resourceId, stageId) {
  const resource = findResource(resources, resourceId);
  return resource?.stages?.find(stage => stage.id === stageId) || null;
}

export function makeLayer(resources, resourceId, stageId, role = 'primary', scaleMode = 'absolute') {
  const resource = findResource(resources, resourceId);
  if (!resource) throw new Error(`Recurso inexistente: ${resourceId}`);
  const stage = stageId ? findStage(resources, resourceId, stageId) : firstAvailableStage(resource);
  if (!stage) throw new Error(`Etapa inexistente para ${resourceId}: ${stageId || '—'}`);
  if (!['primary', 'secondary'].includes(role)) throw new Error(`Papel de camada inválido: ${role}`);
  if (!SCALE_MODES.has(scaleMode)) throw new Error(`Escala inválida: ${scaleMode}`);
  return { resourceId, stageId: stage.id, scaleMode, role };
}

export function createInitialAtlasState(catalog, resources) {
  const requested = findResource(resources, catalog?.default_resource);
  const resource = requested && firstAvailableStage(requested)
    ? requested
    : (resources || []).find(firstAvailableStage);
  if (!resource) throw new Error('Atlas sem recurso cartografável.');
  return {
    activeLayers: [makeLayer(resources, resource.id, firstAvailableStage(resource).id)],
    compareMode: null,
    selectedCountry: null
  };
}

function normalizedLayers(layers) {
  const primary = layers.find(layer => layer.role === 'primary');
  const secondary = layers.find(layer => layer.role === 'secondary');
  if (primary) return secondary ? [primary, secondary] : [primary];
  if (secondary) return [{ ...secondary, role: 'primary' }];
  return [];
}

export function setPrimaryResource(state, resources, resourceId) {
  const resource = findResource(resources, resourceId);
  const stage = firstAvailableStage(resource);
  if (!resource || !stage) throw new Error(`Recurso sem camada cartográfica: ${resourceId}`);
  const current = state.activeLayers.find(layer => layer.role === 'primary');
  const nextPrimary = makeLayer(resources, resourceId, stage.id, 'primary', current?.scaleMode || 'absolute');
  const secondary = state.activeLayers.find(layer => layer.role === 'secondary');
  const keepSecondary = stage.stage_type !== 'industrial_points' && secondary;
  return { ...state, activeLayers: keepSecondary ? [nextPrimary, secondary] : [nextPrimary], compareMode: null };
}

export function setLayerStage(state, resources, role, stageId) {
  const target = state.activeLayers.find(layer => layer.role === role);
  if (!target) throw new Error(`Camada ${role} inexistente.`);
  const stage = findStage(resources, target.resourceId, stageId);
  if (!stage) throw new Error(`Etapa inválida: ${stageId}`);
  if (role === 'secondary' && stage.stage_type === 'industrial_points') throw new Error('Camadas pontuais industriais só podem ser usadas como camada principal.');
  return {
    ...state,
    activeLayers: state.activeLayers.map(layer => layer.role === role ? { ...layer, stageId } : layer),
    compareMode: role === 'primary' ? null : state.compareMode
  };
}

export function setLayerScale(state, role, scaleMode) {
  if (!SCALE_MODES.has(scaleMode)) throw new Error(`Escala inválida: ${scaleMode}`);
  if (!state.activeLayers.some(layer => layer.role === role)) throw new Error(`Camada ${role} inexistente.`);
  return { ...state, activeLayers: state.activeLayers.map(layer => layer.role === role ? { ...layer, scaleMode } : layer) };
}

export function addSecondaryLayer(state, resources, resourceId, stageId) {
  if (state.activeLayers.length >= 2 || state.activeLayers.some(layer => layer.role === 'secondary')) {
    throw new Error('O atlas aceita no máximo duas camadas simultâneas.');
  }
  const stage = stageId ? findStage(resources, resourceId, stageId) : firstAvailableStage(findResource(resources, resourceId));
  if (stage?.stage_type === 'industrial_points') throw new Error('Camadas pontuais industriais só podem ser usadas como camada principal.');
  const layer = makeLayer(resources, resourceId, stageId, 'secondary', 'absolute');
  return { ...state, activeLayers: normalizedLayers([...state.activeLayers, layer]), compareMode: null };
}

export function removeLayer(state, role) {
  if (role === 'secondary') return { ...state, activeLayers: state.activeLayers.filter(layer => layer.role !== 'secondary') };
  const secondary = state.activeLayers.find(layer => layer.role === 'secondary');
  if (!secondary) return state;
  return { ...state, activeLayers: [{ ...secondary, role: 'primary' }], compareMode: null };
}

export function setSelectedCountry(state, iso3) {
  const normalized = typeof iso3 === 'string' && /^[A-Z]{3}$/.test(iso3.toUpperCase()) ? iso3.toUpperCase() : null;
  return { ...state, selectedCountry: normalized };
}

export function enterStageCompare(state, resources, firstStageId, secondStageId) {
  const primary = state.activeLayers.find(layer => layer.role === 'primary');
  if (!primary) throw new Error('Camada principal inexistente.');
  if (firstStageId === secondStageId) throw new Error('A comparação exige duas etapas distintas.');
  const first = findStage(resources, primary.resourceId, firstStageId);
  const second = findStage(resources, primary.resourceId, secondStageId);
  if (!first || !second) throw new Error('As duas etapas devem pertencer ao recurso principal.');
  if (first.stage_type === 'industrial_points' || second.stage_type === 'industrial_points') throw new Error('Camadas pontuais industriais não entram em comparação de etapas.');
  return {
    ...state,
    compareMode: { type: 'stages', resourceId: primary.resourceId, firstStageId, secondStageId }
  };
}

const mapLayersKey = state => state.activeLayers.map(layer => `${layer.role}:${layer.resourceId}:${layer.stageId}`).join();
// Par de uma comparação que se fecha, para voltar igual enquanto as camadas do mapa forem as mesmas.
export const keepPair = state => ({ key: mapLayersKey(state), pair: [state.compareMode.firstStageId, state.compareMode.secondStageId] });

// Par ao abrir a comparação: o da última, se o mapa não mudou; a etapa que já está em linhas, se for do mesmo recurso; ou a primeira diferente da principal.
// Nulo quando não há duas etapas.
export function comparisonPair(state, stages, kept = null) {
  if (kept?.key === mapLayersKey(state) && kept.pair.every(id => stages.some(stage => stage.id === id))) return kept.pair;
  const [primary, secondary] = ['primary', 'secondary'].map(role => state.activeLayers.find(layer => layer.role === role));
  const others = stages.filter(stage => stage.id !== primary?.stageId);
  const partner = others.find(stage => secondary?.resourceId === primary?.resourceId && stage.id === secondary?.stageId) || others[0];
  return primary && partner ? [primary.stageId, partner.id] : null;
}

export function setCompareStage(state, resources, slot, stageId) {
  if (state.compareMode?.type !== 'stages') throw new Error('Comparação de etapas não está ativa.');
  if (!['first', 'second'].includes(slot)) throw new Error(`Posição inválida: ${slot}`);
  const key = slot === 'first' ? 'firstStageId' : 'secondStageId';
  const otherKey = slot === 'first' ? 'secondStageId' : 'firstStageId';
  const stage = findStage(resources, state.compareMode.resourceId, stageId);
  if (!stage) throw new Error(`Etapa inválida: ${stageId}`);
  if (stage.stage_type === 'industrial_points') throw new Error('Camadas pontuais industriais não entram em comparação de etapas.');
  if (stageId === state.compareMode[otherKey]) throw new Error('A comparação exige duas etapas distintas.');
  return { ...state, compareMode: { ...state.compareMode, [key]: stageId } };
}

export function exitStageCompare(state) {
  return { ...state, compareMode: null };
}

function layerToken(layer) {
  return [layer.resourceId, layer.stageId, layer.scaleMode].map(encodeURIComponent).join(':');
}

// release_id: edição aberta (#16). O mapa neutro não a grava, para a página inicial abrir sempre a ativa.
export function serializeAtlasState(state, release_id = null) {
  const params = new URLSearchParams();
  const layers = normalizedLayers(state.activeLayers || []);
  if (release_id && layers.length) params.set('release', release_id);
  if (layers.length) params.set('layers', layers.map(layerToken).join(','));
  if (state.compareMode?.type === 'stages') {
    params.set('mode', 'stages');
    params.set('compare', `${encodeURIComponent(state.compareMode.firstStageId)},${encodeURIComponent(state.compareMode.secondStageId)}`);
  }
  if (state.selectedCountry && /^[A-Z]{3}$/.test(state.selectedCountry)) params.set('country', state.selectedCountry);
  const query = params.toString();
  return query ? `?${query}` : '';
}

function parseLayerToken(token, role, resources) {
  const [resourceIdRaw, stageIdRaw, scaleRaw] = String(token || '').split(':');
  const scaleMode = SCALE_MODES.has(scaleRaw) ? scaleRaw : 'absolute';
  try {
    // decodeURIComponent lança erro com texto malformado (um "%" solto): a camada é descartada, e a página abre
    const resourceId = decodeURIComponent(resourceIdRaw || '');
    const stageId = decodeURIComponent(stageIdRaw || '');
    const layer = makeLayer(resources, resourceId, stageId, role, scaleMode);
    const stage = findStage(resources, resourceId, layer.stageId);
    if (role === 'secondary' && stage?.stage_type === 'industrial_points') return null;
    return layer;
  }
  catch { return null; }
}

export function parseAtlasState(search, catalog, resources) {
  const fallback = createInitialAtlasState(catalog, resources);
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const tokens = (params.get('layers') || '').split(',').filter(Boolean).slice(0, 2);
  const parsed = tokens.map((token, index) => parseLayerToken(token, index === 0 ? 'primary' : 'secondary', resources)).filter(Boolean);
  let activeLayers = parsed.length ? normalizedLayers(parsed) : fallback.activeLayers;
  const parsedPrimary = activeLayers.find(layer => layer.role === 'primary');
  const parsedPrimaryStage = parsedPrimary ? findStage(resources, parsedPrimary.resourceId, parsedPrimary.stageId) : null;
  if (parsedPrimaryStage?.stage_type === 'industrial_points') activeLayers = [parsedPrimary];
  let state = { ...fallback, activeLayers };

  const country = params.get('country');
  if (country && /^[A-Z]{3}$/i.test(country)) state = setSelectedCountry(state, country.toUpperCase());

  if (params.get('mode') === 'stages') {
    try {
      const [firstStageId, secondStageId] = (params.get('compare') || '').split(',').map(value => decodeURIComponent(value || ''));
      state = enterStageCompare(state, resources, firstStageId, secondStageId);
    }
    catch { state = { ...state, compareMode: null }; }
  }
  return state;
}
