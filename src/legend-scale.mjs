// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { overlayBin } from './logic.mjs';

// Escala visual do mapa e da legenda: rampa do design system, marcas na mesma normalização de logic.mjs e contagem por estado do dado.
export const RAMP_STOPS = [[0, '#c2d2ec'], [1 / 3, '#86a6d6'], [2 / 3, '#426eb0'], [1, '#193e78']];

function hexChannels(hex) {
  return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
}

export function rampColor(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  for (let index = 1; index < RAMP_STOPS.length; index++) {
    const [t1, c1] = RAMP_STOPS[index];
    if (x <= t1) {
      const [t0, c0] = RAMP_STOPS[index - 1];
      const k = (x - t0) / (t1 - t0);
      const a = hexChannels(c0);
      const b = hexChannels(c1);
      return `#${a.map((channel, i) => Math.round(channel + (b[i] - channel) * k).toString(16).padStart(2, '0')).join('')}`;
    }
  }
  return RAMP_STOPS[RAMP_STOPS.length - 1][1];
}

// Contorno do país conforme o tom. 'pale': claro demais para se separar do mar sozinho. 'deep': escuro demais para um traço escuro aparecer nele.
export const outlineFor = t => (!Number.isFinite(t) || t < 0.51 ? 'pale' : t < 0.66 ? 'medium' : 'deep');

const MIN_TICK_GAP = 0.09;

export function legendTicks(layer, values) {
  const numeric = values.filter(Number.isFinite);
  if (!numeric.length) return [];
  let ticks;
  if ((layer?.scale?.type || 'log1p') === 'linear') {
    const domain = layer?.scale?.domain;
    const min = Array.isArray(domain) ? Number(domain[0]) : Math.min(...numeric);
    const max = Array.isArray(domain) ? Number(domain[1]) : Math.max(...numeric);
    if (max === min) return [{ value: max, t: 1 }];
    ticks = [0, 0.25, 0.5, 0.75, 1].map(t => ({ value: min + (max - min) * t, t }));
  } else {
    const max = Math.max(...numeric);
    if (max <= 0) return [{ value: 0, t: 0 }];
    ticks = [{ value: 0, t: 0 }];
    for (let decade = 1; decade < max; decade *= 10) ticks.push({ value: decade, t: Math.log1p(decade) / Math.log1p(max) });
    ticks.push({ value: max, t: 1 });
  }
  const kept = [];
  for (const tick of ticks) {
    const last = kept[kept.length - 1];
    if (!last || tick.t - last.t >= MIN_TICK_GAP) kept.push(tick);
  }
  const end = ticks[ticks.length - 1];
  if (kept[kept.length - 1] !== end) {
    if (end.t - kept[kept.length - 1].t < MIN_TICK_GAP) kept.pop();
    kept.push(end);
  }
  return kept;
}

// Limites das quatro faixas de linhas de overlayBin: onde começa cada uma e o fim da última.
// Na escala relativa as faixas são de posição: cada limite é o menor valor que o mapa põe nela. Empates podem deixar uma faixa sem país: null.
export function binLimits(layer, values, scaleMode = 'absolute') {
  const numeric = values.filter(Number.isFinite);
  if (!numeric.length) return [];
  const max = Math.max(...numeric);
  if (scaleMode === 'relative') {
    const starts = [null, null, null, null];
    for (const value of numeric) {
      const bin = overlayBin(value, layer, scaleMode);
      if (bin) starts[bin - 1] = Math.min(value, starts[bin - 1] ?? value);
    }
    return [...starts, max];
  }
  if ((layer?.scale?.type || 'log1p') === 'linear') {
    const [low, high] = Array.isArray(layer?.scale?.domain) ? layer.scale.domain.map(Number) : [Math.min(...numeric), max];
    return [0, 0.25, 0.5, 0.75, 1].map(t => low + (high - low) * t);
  }
  return [...[0, 0.25, 0.5, 0.75].map(t => Math.expm1(t * Math.log1p(Math.max(0, max)))), Math.max(0, max)];
}

export function statusCounts(layer, isoList) {
  const counts = { reported: 0, reported_zero: 0, below_reporting_threshold: 0, not_separately_reported: 0, not_available: 0, not_applicable: 0 };
  for (const iso of isoList) {
    const status = layer?.values?.[iso]?.status || 'not_available';
    counts[status] = (counts[status] || 0) + 1;
  }
  return counts;
}
