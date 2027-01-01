// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Dica do mapa e destaque ligado entre os mapas.
import { layerValue, periodFor } from '../logic.mjs';
import { html, setHtml } from '../html.mjs';
import { visibleContexts } from './store.mjs';
import { dom } from './dom.mjs';
import { rankPosition, STATUS_LABELS, stageValue, originText, isoForPath, nameFor } from './format.mjs';
import { STATUS_SWATCH } from './legend.mjs';
import { ensureHighlightLayer } from './map.mjs';

let highlightedIso = null;
let lastTooltipIso = null;

export function tooltipBlock(context, iso, compact) {
  const entry = layerValue(context.stage, iso);
  const { position, total } = rankPosition(context.stage, iso);
  const status = entry.status || 'not_available';
  const statusLabel = STATUS_LABELS[status] || status;
  const swatch = html`<span class="amostra amostra--${STATUS_SWATCH[status] || 'sem-dado'}" aria-hidden="true"></span>`;
  const value = Number.isFinite(entry.value)
    ? html`${stageValue(entry.value, context.stage)} <span class="unidade">${context.stage.unit}</span>`
    : statusLabel;
  const origin = originText(entry) || '—';
  const source = html`<p class="t3 card2-fonte">Fonte: ${context.stage.source?.publisher || '—'} · ${context.stage.coverage?.complete ? 'cobertura global' : 'cobertura parcial'}</p>`;
  if (compact) {
    // duas camadas: período na linha de contexto e ranking ao lado do valor, para caber na altura do mapa
    return html`<div class="tooltip-camada">
      <p class="t3 meta">${context.resource.label} · ${context.stage.label} · ${periodFor(entry, context.stage)}</p>
      <p class="h2">${value}${position >= 0 ? html` <span class="tooltip-rank">· ${position + 1}º de ${total}</span>` : ''}</p>
      <dl class="card2-dados">
        <dt class="t2">Estado do dado</dt><dd class="t2">${swatch}${statusLabel}</dd>
        <dt class="t2">Origem do número</dt><dd class="t2">${origin}</dd>
      </dl>
      ${source}
    </div>`;
  }
  return html`<div class="tooltip-camada">
      <p class="t3 meta">${context.resource.label} · ${context.stage.label}</p>
      <p class="h2">${value}</p>
      <p class="t2 meta">${periodFor(entry, context.stage)}</p>
      <dl class="card2-dados">
        <dt class="t2">Ranking</dt><dd class="t2">${position >= 0 ? `${position + 1}º de ${total} países` : '—'}</dd>
        <dt class="t2">Estado do dado</dt><dd class="t2">${swatch}${statusLabel}</dd>
        <dt class="t2">Origem do número</dt><dd class="t2">${origin}</dd>
      </dl>
      ${source}
    </div>`;
}

function placeTooltip({ x, y }) {
  const margin = 16;
  const pad = 8;
  // offsetWidth/offsetHeight ignoram o scale(.97) da primeira aparição
  const width = dom.tooltip.offsetWidth;
  const height = dom.tooltip.offsetHeight;
  const bounds = dom.mapCanvas.getBoundingClientRect();
  const minLeft = Math.max(pad, bounds.left);
  const maxRight = Math.min(bounds.right, innerWidth - pad);
  let left = x + margin;
  let origin = 'left';
  if (left + width > maxRight) { left = x - margin - width; origin = 'right'; }
  left = Math.max(minLeft, Math.min(left, maxRight - width));
  // mais alto que o mapa: mantém a base acima dos painéis inferiores e só então limita à janela
  let top = Math.min(Math.max(y - height / 2, bounds.top + pad), bounds.bottom - height - pad);
  top = Math.max(pad, Math.min(top, innerHeight - height - pad));
  dom.tooltip.style.left = `${left}px`;
  dom.tooltip.style.top = `${top}px`;
  dom.tooltip.style.transformOrigin = `${origin} center`;
}

export function showTooltip(path, event) {
  const iso = isoForPath(path);
  if (!iso) return;
  const wasHidden = !dom.tooltip.classList.contains('show');
  if (!(iso === lastTooltipIso && dom.tooltip.classList.contains('show'))) {
    const contexts = visibleContexts();
    setHtml(dom.tooltip, html`<div class="card2-cab"><span class="h3">${nameFor(iso)}</span><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-chev-right"></use></svg></div>${contexts.map(context => tooltipBlock(context, iso, contexts.length > 1))}`);
    dom.tooltip.classList.toggle('tooltip--duplo', contexts.length > 1);
    lastTooltipIso = iso;
  }
  // duas colunas só quando o mapa tem largura para elas; do contrário, empilhado
  dom.tooltip.classList.toggle('tooltip--lado-a-lado', dom.tooltip.classList.contains('tooltip--duplo') && dom.mapCanvas.clientWidth >= 600);
  dom.tooltip.classList.toggle('is-instant', !wasHidden);
  dom.tooltip.classList.add('show');
  const rect = event?.clientX == null ? path.getBoundingClientRect() : null;
  placeTooltip(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : { x: event.clientX, y: event.clientY });
  linkHighlight(iso);
}

export function hideTooltip() {
  dom.tooltip.classList.remove('show', 'is-instant');
  lastTooltipIso = null;
  linkHighlight(null);
}
function linkHighlight(iso) {
  if (iso === highlightedIso) return;
  if (highlightedIso) dom.comparisonMapMount.querySelector(`[data-iso="${highlightedIso}"]`)?.classList.remove('is-linked-highlight');
  highlightedIso = iso;
  const layer = ensureHighlightLayer();
  const source = iso ? document.getElementById(iso) : null;
  const clipUse = layer.querySelector('clipPath use');
  if (source) clipUse.setAttribute('href', `#${iso}`); else clipUse.removeAttribute('href');
  layer.querySelectorAll('path.destaque').forEach(path => { if (source) path.setAttribute('d', source.getAttribute('d')); else path.removeAttribute('d'); });
  layer.style.display = source ? '' : 'none';
  if (iso) dom.comparisonMapMount.querySelector(`[data-iso="${iso}"]`)?.classList.add('is-linked-highlight');
}

export function resetTooltip() {
  if (dom.tooltip.classList.contains('show')) hideTooltip(); else lastTooltipIso = null;
}
