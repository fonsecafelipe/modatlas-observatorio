// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
export const DATA_STATUSES = [
  'reported',
  'reported_zero',
  'below_reporting_threshold',
  'not_separately_reported',
  'not_available',
  'not_applicable'
];

export function reportedEntries(layer) {
  return Object.entries(layer?.values || {}).filter(([, entry]) =>
    entry && ['reported', 'reported_zero'].includes(entry.status) && Number.isFinite(entry.value)
  );
}

export function rankLayer(layer) {
  return reportedEntries(layer).sort((a, b) => b[1].value - a[1].value);
}

// Períodos declarados por território que diferem do período da camada.
export function hasMixedPeriods(layer) {
  return reportedEntries(layer).some(([, entry]) => entry.reference_period && entry.reference_period !== layer?.reference_period);
}

// Folga por arredondamento entre as partes e o total publicado; igual à de slice.mjs.
const WORLD_TOTAL_TOLERANCE = 0.005;

// Sem participação quando as partes superam o total ou quando há anos diferentes sobre um mesmo denominador.
// proven1 e proven3: o que falta individualizar não esconde um território maior que o 1º ou o 3º.
export function concentration(layer) {
  const total = Number(layer?.coverage?.world_total);
  if (!Number.isFinite(total) || total <= 0 || hasMixedPeriods(layer)) return null;
  const ranked = rankLayer(layer);
  if (!ranked.length) return null;
  const sum = rows => rows.reduce((n, [, entry]) => n + entry.value, 0);
  if (sum(ranked) > total + total * WORLD_TOTAL_TOLERANCE) return null;
  const residual = Math.max(0, total - sum(ranked));
  const proven = k => ranked.length >= k && residual <= ranked[k - 1][1].value;
  return { top1: ranked[0][1].value / total * 100, top3: sum(ranked.slice(0, 3)) / total * 100, leader: ranked[0][0],
    proven1: proven(1), proven3: proven(3) };
}

export function normalizeAbsolute(value, layer, values) {
  if (!Number.isFinite(value)) return null;
  const numeric = values.filter(Number.isFinite);
  if (!numeric.length) return 0;
  const scale = layer?.scale?.type || 'log1p';
  if (scale === 'linear') {
    const domain = layer?.scale?.domain;
    const min = Array.isArray(domain) ? Number(domain[0]) : Math.min(...numeric);
    const max = Array.isArray(domain) ? Number(domain[1]) : Math.max(...numeric);
    if (max === min) return 1;
    return Math.max(0, Math.min(1, (value - min) / (max - min)));
  }
  const max = Math.max(...numeric);
  if (max <= 0) return 0;
  return Math.log1p(Math.max(0, value)) / Math.log1p(max);
}

export function normalizeRelative(value, layer) {
  if (!Number.isFinite(value)) return null;
  const sorted = reportedEntries(layer).map(([, entry]) => entry.value).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  if (sorted.length === 1) return 1;
  const first = sorted.findIndex(v => v >= value);
  const idx = first === -1 ? sorted.length - 1 : first;
  return idx / (sorted.length - 1);
}

export function layerValue(layer, iso) {
  const entry = layer?.values?.[iso];
  if (!entry) return { status: 'not_available' };
  return entry;
}

export function rankingLabel(layer) {
  const count = layer?.coverage?.reported_country_count ?? reportedEntries(layer).length;
  return layer?.coverage?.complete
    ? 'Maiores países — cobertura global'
    : `Maiores países com valor próprio — ${count} países`;
}

export function formatNumber(value, maxFractionDigits = 1) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR', { maximumFractionDigits: maxFractionDigits });
}

export function periodFor(entry, layer) {
  return entry?.reference_period || layer?.reference_period || '—';
}

export function overlayBin(value, layer, scaleMode = 'absolute') {
  if (!Number.isFinite(value)) return null;
  if (value === 0) return 0;
  const reported = reportedEntries(layer).map(([, entry]) => entry.value);
  const normalized = scaleMode === 'relative'
    ? normalizeRelative(value, layer)
    : normalizeAbsolute(value, layer, reported);
  if (!Number.isFinite(normalized)) return null;
  return Math.max(1, Math.min(4, 1 + Math.floor(Math.min(0.999999, normalized) * 4)));
}
