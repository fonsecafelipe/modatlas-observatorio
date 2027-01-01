// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Descoberta e seleção. A prévia nunca altera o mapa.
import { html, setHtml } from '../html.mjs';
import { makeLayer, parseAtlasState } from '../state.mjs';
import { resources, getState, isPointStage } from './store.mjs';
import { dom } from './dom.mjs';
import { resourceIcon } from './format.mjs';

// Nome de cada grupo de temas, o mesmo no menu e na ficha do país.
export const axes = { all: 'Todos', materiais: 'Produção têxtil', infraestrutura: 'Infraestrutura digital', energia: 'Energia' };
const aliases = { 'poliamida-nylon': 'náilon', 'fibras-celulosicas-manufaturadas': 'mmcf viscose', 'fibras-manufaturadas': 'fibras químicas', 'terras-raras': 'terras raras', eletricidade: 'energia elétrica' };
export const fold = value => value.normalize('NFD').replace(new RegExp('[\u0300-\u036f]', 'g'), '').toLowerCase().trim();
export const neutral = () => ({ activeLayers: [], compareMode: null, selectedCountry: null });

export function restoreView(search, data) {
  const params = new URLSearchParams(search);
  const tokens = (params.get('layers') || '').split(',').filter(Boolean);
  // O leitor legado assume o primeiro tema se nada for válido. Na interface só aceitamos camadas identificadas.
  const valid = tokens.filter(token => {
    try {
      const parts = token.split(':').map(part => decodeURIComponent(part));
      return data.resources.some(r => r.id === parts[0] && r.stages.some(s => s.id === parts[1]));
    } catch { return false; }
  });
  if (!valid.length) return { state: neutral(), partial: ['layers','mode','compare','country'].some(k => params.has(k)) };
  params.set('layers', valid.join(','));
  // A comparação é do primeiro tema do link. Sem ele, o segundo não a herda.
  if (valid[0] !== tokens[0]) ['mode', 'compare'].forEach(key => params.delete(key));
  const state = parseAtlasState(params.toString(), data.catalog, data.resources);
  const [a,b] = state.activeLayers;
  if (b && a.resourceId === b.resourceId && a.stageId === b.stageId) state.activeLayers.pop();
  if (state.selectedCountry && !data.countries[state.selectedCountry]) state.selectedCountry = null;
  const partial = state.activeLayers.length !== tokens.length || (params.has('country') && !state.selectedCountry)
    || ((params.has('mode') || params.has('compare')) && !state.compareMode)
    || valid.some(t => !['absolute','relative'].includes(t.split(':')[2]));
  return { state, partial };
}

export function chooseLayer(state, list, role, id, stageId) {
  const layers = state.activeLayers.filter(l => l.role !== role);
  const layer = makeLayer(list, id, stageId, role);
  if (layers.some(l => l.resourceId === id && l.stageId === stageId)) throw new Error('Indicador já ativo. Escolha outro indicador ou troque a camada existente.');
  if (role === 'secondary' && !layers.length) throw new Error('Escolha o primeiro tema.');
  const activeLayers = role === 'primary' ? [layer, ...layers] : [...layers, layer];
  if (activeLayers.length > 1 && activeLayers.some(l => isPointStage(list.find(r => r.id === l.resourceId).stages.find(s => s.id === l.stageId))))
    throw new Error('Instalações em pontos não cruzam com países. Remova a outra camada primeiro.');
  return { ...neutral(), activeLayers };
}

const inAxis = (r, axis) => axis === 'all' || r.family === axis || !!r.axes?.includes(axis);
export function topicMatches(r, query, axis) {
  const text = [r.label, r.id, aliases[r.id], ...(r.aliases || []), ...r.stages.map(s => s.label)].join(' ');
  return inAxis(r, axis) && fold(text).includes(fold(query));
}

export function stageCard(resource, stage, active) {
  return html`<button data-stage="${stage.id}" aria-pressed="${String(active)}"><strong>${stage.label}${active ? ' · ativo' : ''}</strong>
    <small>${[stage.unit, stage.reference_period, isPointStage(stage) ? 'Pontos' : 'Países'].filter(Boolean).join(' · ')}</small></button>`;
}

let axis = 'all';
let currentTopic = null;
let hoverTimer;
function previewTopic(id) {
  currentTopic = resources.find(r => r.id === id);
  const r = currentTopic;
  if (!r) {
    dom.preview.textContent = 'Escolha um tema para ver os indicadores.';
    return;
  }
  for (const btn of dom.resourceGroups.querySelectorAll('[data-resource]')) btn.classList.toggle('previewing', btn.dataset.resource === id);
  setHtml(dom.preview, html`<button id="backTopics">← Temas</button><h2>${resourceIcon(r)} ${r.label}</h2>
    ${r.stages.length ? r.stages.map(s => stageCard(r, s, getState().activeLayers.some(l => l.resourceId === id && l.stageId === s.id)))
      : html`<p>Sem camada cartográfica. Isso não significa zero.</p><button data-audit>Ver disponibilidade</button>`}`);
}

export function renderTopics(reset = false) {
  clearTimeout(hoverTimer);
  if (reset) { axis = 'all'; dom.query.value = ''; }
  dom.resourceRail.classList.remove('detail');
  // Só os grupos com tema na edição. O escolhido pode deixar de existir em outra edição.
  const offered = Object.keys(axes).filter(key => resources.some(r => inAxis(r, key)));
  if (!offered.includes(axis)) axis = 'all';
  const list = resources.filter(r => topicMatches(r, dom.query.value, axis));
  setHtml(dom.axes, html`${offered.map(key => html`<button data-axis="${key}" aria-pressed="${String(key === axis)}">${axes[key]}</button>`)}`);
  setHtml(dom.resourceGroups, html`<span role="status" class="visually-hidden">${list.length} temas</span>${list.length ? list.map((r,i) => html`
    ${r.family !== list[i-1]?.family ? html`<h3>${axes[r.family]}</h3>` : ''}
    <button data-resource="${r.id}">${resourceIcon(r)}<span>${r.label}${getState().activeLayers.some(l => l.resourceId === r.id) ? ' · ativo' : ''}</span>
    <small>${r.stages.length > 1 ? r.stages.length + ' indicadores' : r.stages[0]?.label || 'Sem mapa'}</small></button>`)
    : resources.length ? html`<p>Nenhum tema encontrado.</p><button data-reset>Limpar filtros</button>` : html`<p>Nenhum tema disponível.</p>`}`);
  dom.resourceGroups.scrollTop = 0;
  previewTopic(null);
}

// Atualiza Temas aberto quando a vista ou a oferta muda, sem perder o indicador aberto, a rolagem nem o foco.
export function refreshTopics() {
  const topic = currentTopic?.id, detail = dom.resourceRail.classList.contains('detail'), scroll = dom.resourceGroups.scrollTop;
  const { activeElement: held } = document, inside = dom.resourceRail.contains(held);
  const key = inside && ['stage', 'resource', 'axis'].find(name => held.dataset[name]);
  renderTopics();
  if (topic) previewTopic(topic);
  dom.resourceRail.classList.toggle('detail', detail && !!currentTopic);
  dom.resourceGroups.scrollTop = scroll;
  if (inside && !held.isConnected) {
    const again = key ? dom.resourceRail.querySelector(`[data-${key}="${held.dataset[key]}"]`) : held.id && document.getElementById(held.id);
    (again || dom.query).focus({ preventScroll: true });
  }
}

export function bindTopics(select, audit) {
  dom.query.addEventListener('input', () => renderTopics());
  dom.resourceGroups.addEventListener('pointerover', event => {
    const row = event.target.closest('[data-resource]');
    if (!row || event.pointerType !== 'mouse' || innerWidth <= 820) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => previewTopic(row.dataset.resource), currentTopic ? 300 : 0);
  });
  dom.resourceGroups.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
  dom.resourceRail.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    clearTimeout(hoverTimer);
    const d = b.dataset;
    if (d.axis || b.hasAttribute('data-reset')) {
      axis = d.axis || 'all';
      renderTopics(!d.axis);
      dom.query.focus();
    } else if (d.resource) {
      previewTopic(d.resource);
      if (!currentTopic.stages.length) return audit(currentTopic, b);
      if (currentTopic.stages.length === 1) return select(currentTopic.id, currentTopic.stages[0].id);
      dom.resourceRail.classList.add('detail');
      dom.preview.querySelector('[data-stage]').focus();
    } else if (d.stage) select(currentTopic.id, d.stage);
    else if (b.hasAttribute('data-audit')) audit(currentTopic, b);
    else if (b.id === 'backTopics') {
      dom.resourceRail.classList.remove('detail');
      dom.resourceGroups.querySelector('.previewing')?.focus();
    }
  });
  dom.resourceRail.addEventListener('keydown', event => {
    const row = event.target.closest('[data-resource]');
    const inPreview = dom.preview.contains(event.target);
    if (event.key === 'ArrowLeft' && inPreview) return dom.preview.querySelector('#backTopics').click();
    if (event.key === 'ArrowRight' && row) {
      previewTopic(row.dataset.resource);
      dom.resourceRail.classList.add('detail');
      dom.preview.querySelector('[data-stage], [data-audit]').focus();
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    clearTimeout(hoverTimer);
    const options = [...(inPreview ? dom.preview.querySelectorAll('[data-stage]') : dom.resourceGroups.querySelectorAll('[data-resource]'))];
    const i = options.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
    const next = options[Math.max(0, Math.min(i, options.length - 1))];
    next?.focus();
    if (next && !inPreview) previewTopic(next.dataset.resource);
  });
}
