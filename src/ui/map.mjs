// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Pintura do mapa, segunda camada, pontos industriais, comparação e destaque.
import { layerValue, overlayBin, periodFor } from '../logic.mjs';
import { rampColor, outlineFor } from '../legend-scale.mjs';
import {
  industrialEntriesForResource, groupIndustrialSites, projectIndustrialPoint, industrialSiteHasProduction,
  industrialCoordinateLabel
} from '../industrial-points.mjs';
import { setHtml, html } from '../html.mjs';
import { visibleContexts, atlas, isPointStage, primaryContext, compareContexts, secondaryContext } from './store.mjs';
import { dom } from './dom.mjs';
import {
  rankPosition, unitValue, STATUS_LABELS, nameFor, industrialMetricLabel, industrialValue, isoForPath, normalizedValue
} from './format.mjs';
import { renderLegend, mapCaption } from './legend.mjs';

import { patternFactor, syncMapZoom } from './map-zoom.mjs';

export const STATUS_FILLS = {
  reported_zero: 'url(#pat-dots)',
  below_reporting_threshold: 'url(#pat-diagonal)',
  not_separately_reported: 'url(#pat-cross)',
  not_available: 'var(--no-data)',
  not_applicable: 'url(#pat-horizontal)'
};

// Os momentos da DDR-004 tocam uma vez. O atributo sai depois, senão a animação recomeça sempre que o mapa reaparece.
const momentTimers = new Map();
export function playMoment(node, name) {
  clearTimeout(momentTimers.get(name));
  node.dataset[name] = 'true';
  momentTimers.set(name, setTimeout(() => { delete node.dataset[name]; }, 300));
}

function updatePatternTransform(defs) {
  const scale = dom.svg.getScreenCTM()?.a || 1;
  const factor = patternFactor(scale, Number(dom.svg.getAttribute?.('viewBox')?.split(' ')[2]) || undefined);
  const angle = dom.workspace.dataset.pattern === 'horizontal' ? 45 : 0;
  defs.querySelectorAll('pattern').forEach(pattern => {
    pattern.setAttribute('patternTransform', 'scale(' + factor + ') rotate(' + angle + ')');
  });
}

export function setOverlayPattern(value) {
  dom.workspace.dataset.pattern = value === 'horizontal' ? 'horizontal' : 'diagonal';
  const defs = dom.svg.querySelector('defs[data-atlas-overlay]');
  if (defs) updatePatternTransform(defs);
}

function ensureOverlayInfrastructure() {
  let defs = dom.svg.querySelector('defs[data-atlas-overlay]');
  if (!defs) {
    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.dataset.atlasOverlay = 'true';
    dom.svg.insertBefore(defs, dom.svg.firstChild);
    // O SVG encolhe no celular. Mantenha as linhas legíveis e a proporção entre os quatro padrões.
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => updatePatternTransform(defs)).observe(dom.svg);
    }
    [1, 2, 3, 4].forEach(bin => {
      const size = [12, 10, 8, 6][bin - 1];
      const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
      pattern.setAttribute('id', `secondary-${bin}`);
      pattern.setAttribute('patternUnits', 'userSpaceOnUse');
      pattern.setAttribute('width', size);
      pattern.setAttribute('height', size);
      pattern.dataset.bin = String(bin);
      const diagonal = `M-${size / 2},${size / 2} L${size / 2},-${size / 2} M0,${size} L${size},0 M${size / 2},${size * 1.5} L${size * 1.5},${size / 2}`;
      const crossed = `M-${size / 2},${size / 2} L${size / 2},${size * 1.5} M0,0 L${size},${size} M${size / 2},-${size / 2} L${size * 1.5},${size / 2}`;
      const shapes = bin === 4 ? [diagonal, crossed] : [diagonal];
      const stroke = (d, className, width) => pattern.appendChild(svgNode('path', { d, fill: 'none', class: className, 'stroke-width': width }));
      shapes.forEach(d => stroke(d, 'overlay-pattern-halo', bin >= 3 ? '2.1' : '2.6'));
      shapes.forEach(d => stroke(d, 'overlay-pattern-stroke', '1.05'));
      defs.appendChild(pattern);
    });
    updatePatternTransform(defs);
  }
  let group = dom.svg.querySelector('#secondaryOverlay');
  if (!group) {
    group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.id = 'secondaryOverlay';
    group.setAttribute('aria-hidden', 'true');
    [...dom.svg.querySelectorAll('path.country')].forEach(path => {
      const clone = path.cloneNode(false);
      clone.removeAttribute('id');
      clone.removeAttribute('tabindex');
      clone.removeAttribute('role');
      clone.removeAttribute('aria-label');
      clone.removeAttribute('data-value');
      clone.removeAttribute('data-status');
      clone.dataset.iso = path.id;
      clone.classList.add('overlay-country');
      clone.style.pointerEvents = 'none';
      const halo = clone.cloneNode(false);
      halo.classList.replace('overlay-country', 'overlay-halo');
      halo.style.fill = 'none';
      halo.style.stroke = 'none';
      group.appendChild(halo);
      group.appendChild(clone);
    });
    dom.svg.insertBefore(group, dom.svg.querySelector('#highlightLayer'));
  }
  return { defs, group };
}

function ariaLabelForIso(iso, contexts = visibleContexts()) {
  const rows = contexts.map(context => {
    const entry = layerValue(context.stage, iso);
    const { position, total } = rankPosition(context.stage, iso);
    const parts = [unitValue(entry, context.stage), periodFor(entry, context.stage)];
    if (position >= 0) parts.push(`${position + 1}º de ${total} países`);
    // unitValue já diz o valor ou o estado de quem não tem número: só o zero reportado pede as duas coisas
    if (Number.isFinite(entry.value) && entry.status !== 'reported') parts.push(STATUS_LABELS[entry.status] || entry.status);
    return `${context.resource.label}, ${context.stage.label}: ${parts.join(', ')}`;
  });
  return `${nameFor(iso)}. ${rows.join('. ')}`;
}

function clearIndustrialPoints(mapSvg) {
  mapSvg.querySelector('[data-industrial-points]')?.remove();
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgNode(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

// um marcador por instalação (métricas da mesma planta não se somam). Forma além da cor: preenchido = há produção efetiva,
// vazado = só capacidade nominal; anel tracejado = posição aproximada (centroide da localidade). Na miniatura, só o desenho.
function renderIndustrialPoints(mapSvg, context, interactive = false) {
  clearIndustrialPoints(mapSvg);
  const entries = industrialEntriesForResource(atlas.industrialEvidence || {}, context.resource.id);
  const sites = groupIndustrialSites(entries);
  if (!sites.length) return;
  const group = svgNode('g', { class: 'pontos-industriais' });
  group.dataset.industrialPoints = 'true';
  if (interactive) group.setAttribute('aria-label', 'Instalações industriais documentadas');
  else group.setAttribute('aria-hidden', 'true');
  sites.forEach((site, index) => {
    const projected = projectIndustrialPoint(site.latitude, site.longitude);
    if (!projected) return;
    const marker = svgNode('g', { transform: `translate(${projected.x.toFixed(2)} ${projected.y.toFixed(2)})` });
    const hasProduction = industrialSiteHasProduction(site);
    marker.classList.add('industrial-map-point', hasProduction ? 'is-production' : 'is-capacity');
    if (site.coordinate_precision === 'locality') marker.classList.add('is-approximate');
    const measurements = site.entries.map(entry =>
      `${industrialMetricLabel(entry.metric)}: ${entry.measure_type === 'reported_site_production' ? 'produção efetiva' : 'capacidade nominal'} ${industrialValue(entry)}`
    ).join('; ');
    const label = `${site.site}, ${site.subnational_location}. ${measurements}. ${industrialCoordinateLabel(site)}.`;
    // área de toque maior que o desenho; o anel de foco fica fora do contorno branco
    marker.append(
      svgNode('path', { class: 'industrial-map-hit', d: 'M0 0h.01' }),
      svgNode('circle', { class: 'industrial-map-ring', r: '9.8' }),
      svgNode('circle', { class: 'industrial-map-halo', r: '7.6' }),
      svgNode('circle', { class: 'industrial-map-marker', r: '4.8' })
    );
    if (interactive) {
      marker.id = `industrial-site-${index + 1}`;
      marker.dataset.industrialSiteKey = site.key;
      marker.setAttribute('tabindex', '0');
      marker.setAttribute('role', 'button');
      marker.setAttribute('aria-haspopup', 'dialog');
      marker.setAttribute('aria-label', `${label} Abrir detalhes da instalação.`);
      const title = svgNode('title');
      title.textContent = label;
      marker.appendChild(title);
    }
    group.appendChild(marker);
  });
  mapSvg.appendChild(group);
}

export function paintMapInstance(mapSvg, context, interactive = false) {
  // O mapa interativo agrupa os botões de territórios ou instalações.
  if (interactive) {
    mapSvg.setAttribute('role', context ? 'group' : 'img');
    mapSvg.setAttribute('aria-label', !context ? 'Mapa mundial sem camada ativa' :
      isPointStage(context.stage) ? 'Mapa de instalações industriais' : 'Mapa de países e territórios');
  }
  const paths = [...mapSvg.querySelectorAll('path.country')];
  clearIndustrialPoints(mapSvg);
  // camada pontual: países neutros (sem valor nacional, fora da navegação) e os marcadores por cima
  if (!context || isPointStage(context.stage)) {
    paths.forEach(path => {
      path.dataset.status = 'not_applicable';
      path.dataset.value = '';
      path.dataset.outline = 'pale';
      path.style.fill = 'var(--no-data)';
      path.setAttribute('tabindex', '-1');
      path.removeAttribute('role');
      path.removeAttribute('aria-label');
    });
    if (context) renderIndustrialPoints(mapSvg, context, interactive);
    return;
  }
  const contexts = interactive ? visibleContexts() : null;   // uma vez por pintura, não por país
  paths.forEach(path => {
    const iso = isoForPath(path);
    const entry = layerValue(context.stage, iso);
    path.dataset.status = entry.status;
    path.dataset.value = Number.isFinite(entry.value) ? String(entry.value) : '';
    if (entry.status === 'reported' && Number.isFinite(entry.value)) {
      const tone = normalizedValue(entry, context.stage, context.layerState.scaleMode);
      path.dataset.outline = outlineFor(tone);
      path.style.fill = rampColor(tone);
    } else {
      path.dataset.outline = 'pale';
      path.style.fill = STATUS_FILLS[entry.status] || STATUS_FILLS.not_available;
    }
    if (interactive) {
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'button');
      path.setAttribute('aria-label', ariaLabelForIso(iso, contexts));
    } else {
      path.setAttribute('tabindex', '-1');
      path.removeAttribute('role');
    }
  });
}

function clearOverlay() {
  const group = dom.svg.querySelector('#secondaryOverlay');
  if (!group) return;
  [...group.querySelectorAll('.overlay-country, .overlay-halo')].forEach(path => {
    path.style.fill = 'none';
    path.style.stroke = 'none';
  });
}

// tema que já está em linhas: repintar ou sair da comparação não é uma nova chegada
let overlayShown = null;
function paintOverlay(context) {
  const { defs, group } = ensureOverlayInfrastructure();
  const shown = `${context.resource.id}:${context.stage.id}`;
  if (shown !== overlayShown) playMoment(group, 'arriving');
  overlayShown = shown;
  const color = 'var(--overlay)';
  defs.querySelectorAll('.overlay-pattern-halo').forEach(node => { node.style.stroke = 'var(--overlay-halo)'; });
  defs.querySelectorAll('.overlay-pattern-stroke').forEach(node => { node.style.stroke = color; });
  [...group.querySelectorAll('.overlay-country')].forEach(path => {
    const entry = layerValue(context.stage, path.dataset.iso);
    path.style.fill = 'none';
    path.style.stroke = 'none';
    const halo = path.previousElementSibling;
    halo.style.stroke = 'none';
    if (!Number.isFinite(entry.value) || !['reported', 'reported_zero'].includes(entry.status)) return;
    const bin = overlayBin(entry.value, context.stage, context.layerState.scaleMode);
    if (bin === 0) {
      path.style.stroke = color;
      path.style.strokeWidth = '1.4';
      halo.style.stroke = 'var(--overlay-halo)';
      halo.style.strokeWidth = '3';
      return;
    }
    path.style.fill = `url(#secondary-${bin})`;
    path.style.stroke = color;
    path.style.strokeWidth = '.75';
  });
}

// o molde limpo (sem ids, títulos nem camadas do mapa principal) é montado uma vez; as cópias saem dele e são repintadas por inteiro
let worldmapTemplate = null;
export function cloneWorldmap() {
  if (!worldmapTemplate) worldmapTemplate = buildWorldmapTemplate();
  return worldmapTemplate.cloneNode(true);
}

function buildWorldmapTemplate() {
  const clone = dom.svg.cloneNode(true);
  clone.removeAttribute('id');
  ['#secondaryOverlay', 'defs[data-atlas-overlay]', '#highlightLayer', '.oceanos', '[data-industrial-points]'].forEach(selector => clone.querySelector(selector)?.remove());
  clone.querySelectorAll('title').forEach(title => title.remove());
  clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  clone.querySelectorAll('[id]').forEach(node => {
    if (node.matches('path.country')) node.dataset.iso = node.id;
    node.removeAttribute('id');
  });
  clone.querySelectorAll('path.country').forEach(path => {
    path.setAttribute('tabindex', '-1');
    path.removeAttribute('role');
    path.removeAttribute('aria-label');
    path.removeAttribute('data-value');
    path.removeAttribute('data-status');
  });
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('focusable', 'false');
  return clone;
}

function buildComparisonMap(context) {
  dom.comparisonMapMount.replaceChildren();
  const caption = document.createElement('div');
  caption.className = 'map-card-head';
  setHtml(caption, mapCaption(context));
  const wrap = document.createElement('div');
  wrap.className = 'comparison-map-wrap';
  const clone = cloneWorldmap();
  wrap.appendChild(clone);
  dom.comparisonMapMount.append(caption, wrap);
  paintMapInstance(clone, context, false);
}

export function ensureHighlightLayer() {
  let layer = dom.svg.querySelector('#highlightLayer');
  if (layer) return layer;
  layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  layer.id = 'highlightLayer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.display = 'none';
  setHtml(layer, html`<clipPath id="highlightClip"><use></use></clipPath><path class="destaque destaque--fora"></path><path class="destaque destaque--dentro" clip-path="url(#highlightClip)"></path>`);
  dom.svg.appendChild(layer);
  return layer;
}

const OCEAN_LABELS = [['Oceano', 'Pacífico', 150, 330], ['Oceano', 'Atlântico', 387, 180], ['Oceano', 'Pacífico', 954, 228], ['Oceano', 'Índico', 701, 386]];
export function ensureOceanLabels() {
  if (dom.svg.querySelector('.oceanos')) return;
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.setAttribute('class', 'oceanos');
  group.setAttribute('aria-hidden', 'true');
  setHtml(group, html`${OCEAN_LABELS.map(([first, second, x, y]) => html`<text x="${x}" y="${y}"><tspan x="${x}">${first}</tspan><tspan x="${x}" dy="1.45em">${second}</tspan></text>`)}`);
  dom.svg.insertBefore(group, dom.svg.querySelector('#highlightLayer'));
}

let fillTransitionTimer = null;
export function markFillTransition(event) {
  clearTimeout(fillTransitionTimer);
  // clique de teclado (detail 0) não anima: ação repetida pede resposta imediata
  dom.mapCanvas.dataset.transition = event?.detail > 0 ? 'fill' : 'none';
  fillTransitionTimer = setTimeout(() => { dom.mapCanvas.dataset.transition = 'none'; }, 320);
}

export function renderMaps() {
  const primary = primaryContext();
  const compare = compareContexts();
  if (compare) {
    if (!dom.mapCanvas.classList.contains('is-comparing')) playMoment(dom.mapCanvas, 'splitting');
    dom.mapCanvas.classList.add('is-comparing');
    dom.primaryMapCaption.hidden = false;
    setHtml(dom.primaryMapCaption, mapCaption(compare[0]));
    dom.comparisonMapMount.hidden = false;
    clearOverlay();
    paintMapInstance(dom.svg, compare[0], true);
    buildComparisonMap(compare[1]);
  } else {
    dom.mapCanvas.classList.remove('is-comparing');
    dom.primaryMapCaption.hidden = true;
    dom.primaryMapCaption.replaceChildren();
    dom.comparisonMapMount.hidden = true;
    dom.comparisonMapMount.replaceChildren();
    paintMapInstance(dom.svg, primary, true);
    const secondary = secondaryContext();
    if (secondary && !isPointStage(primary?.stage)) paintOverlay(secondary);
    else {
      clearOverlay();
      overlayShown = null;
    }
  }
  syncMapZoom(dom, nameFor, updatePatternTransform);
  renderLegend();
}

function normalizeOverlayClones() {
  dom.svg.querySelectorAll('#secondaryOverlay .country').forEach(path => {
    path.classList.remove('country');
    path.removeAttribute('tabindex');
    path.removeAttribute('role');
    path.removeAttribute('aria-label');
    path.setAttribute('aria-hidden', 'true');
  });
}
export function watchOverlayClones() {
  if (!dom.svg || typeof MutationObserver === 'undefined') return;
  normalizeOverlayClones();
  new MutationObserver(normalizeOverlayClones).observe(dom.svg, { childList: true, subtree: true });
}
