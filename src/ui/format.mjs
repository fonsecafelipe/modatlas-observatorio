// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Números, unidades, nomes e ícones usados por toda a interface.
import { reportedEntries, rankLayer, normalizeAbsolute } from '../logic.mjs';
import { originLabel } from '../provenance.mjs';
import { html } from '../html.mjs';
import { countries } from './store.mjs';

export const STATUS_LABELS = {
  reported: 'com valor',
  reported_zero: 'zero reportado',
  below_reporting_threshold: 'abaixo do limiar de divulgação',
  not_separately_reported: 'incluído em agregado',
  not_available: 'sem dado',
  not_applicable: 'não aplicável'
};

const RESOURCE_ICON_IDS = new Set([
  'algodao', 'celulose-dissolvente', 'la', 'linho', 'canhamo', 'borracha-natural', 'fibras-manufaturadas', 'poliester', 'poliamida-nylon', 'fibras-celulosicas-manufaturadas',
  'litio', 'cobalto', 'grafite', 'manganes', 'niquel', 'terras-raras',
  'petroleo', 'gas-natural', 'carvao', 'eletricidade'
]);
export function resourceIcon(resource) {
  if (!RESOURCE_ICON_IDS.has(resource?.id)) return '';
  return html`<svg class="ico resource-icon" aria-hidden="true" focusable="false"><use href="#icon-${resource.id}"></use></svg>`;
}
export function nameFor(iso) { return countries[iso] || document.getElementById(iso)?.querySelector('title')?.textContent || iso; }
export function safeOriginLabel(origin) {
  if (!origin) return 'origem não indicada';
  return typeof originLabel === 'function' ? originLabel(origin) : String(origin).replaceAll('_', ' ');
}
// De onde vem o número: o que a fonte informou e, depois, o que o atlas fez com ele.
// Origens diferentes podem ter o mesmo rótulo: compara-se o texto exibido.
export function originText(entry) {
  if (!entry.value_origin) return '';
  return [...new Set([entry.upstream_value_origin, entry.value_origin].filter(Boolean).map(safeOriginLabel))].join(' + ');
}
export function isoForPath(path) { return path?.dataset?.iso || path?.id || null; }

// toLocaleString monta um Intl.NumberFormat a cada chamada (uma por país a cada pintura do mapa); aqui há um por número de casas, com a mesma saída
const numberFormats = new Map();
export function fmtNumber(value, digits = 1, least = 0) {
  if (!Number.isFinite(value)) return '—';
  const key = `${digits}/${least}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: least });
    numberFormats.set(key, format);
  }
  return format.format(value);
}
const exact = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
// Onde o mapa mostra uma razão calculada, a tabela traz também o número da fonte, com três casas (D07).
export const publishedText = (entry, stage) => (Number.isFinite(entry.published_value) ? `${exact.format(entry.published_value)} ${stage.unit} publicado pela fonte` : '');

// valores que o arredondamento levaria a "0" mostram o limiar da própria precisão (< 0,01 com 2 casas, < 0,1 com 1)
export function displayValue(value, digits = Math.abs(value) < 10 ? 2 : 1, least = 0) {
  const floor = 10 ** -digits;
  if (value !== 0 && Math.abs(value) < floor / 2) return `< ${fmtNumber(floor, digits)}`;
  return fmtNumber(value, digits, least);
}
// os dados são estáticos: valores reportados e a ordenação de cada etapa são calculados uma vez (antes, uma vez por país a cada pintura)
const stageStatsCache = new WeakMap();
export function stageStats(stage) {
  let stats = stageStatsCache.get(stage);
  if (!stats) {
    const entries = reportedEntries(stage), reported = entries.map(([, item]) => item.value);
    // A conversão do atlas arredonda todos à mesma casa. Os números da fonte seguem sem zeros acrescentados.
    const least = entries.every(([, item]) => item.value_origin === 'atlas_converted') && reported.some(value => !Number.isInteger(value)) ? 1 : 0;
    stats = { reported, least, sorted: [...reported].sort((a, b) => a - b) };
    stageStatsCache.set(stage, stats);
  }
  return stats;
}
// O número de um país, ou de "Outros", como a camada o escreve em toda a interface. Na escala, só o maior valor sai assim.
export const stageValue = (value, stage) => displayValue(value, undefined, value === 0 ? 0 : stageStats(stage).least);
// mesma regra de normalizeRelative (posição do primeiro valor >= value), com busca binária sobre a lista já ordenada
function relativePosition(value, sorted) {
  if (!sorted.length) return 0;
  if (sorted.length === 1) return 1;
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] >= value) high = mid; else low = mid + 1;
  }
  return (low === sorted.length ? sorted.length - 1 : low) / (sorted.length - 1);
}
const rankIndexCache = new WeakMap();
export function rankPosition(stage, iso) {
  let index = rankIndexCache.get(stage);
  if (!index) {
    index = new Map(rankLayer(stage).map(([code], position) => [code, position]));
    rankIndexCache.set(stage, index);
  }
  return { position: index.has(iso) ? index.get(iso) : -1, total: index.size };
}
export function unitValue(entry, stage) {
  if (!entry || !Number.isFinite(entry.value)) return STATUS_LABELS[entry?.status || 'not_available'] || entry?.status;
  return `${stageValue(entry.value, stage)} ${stage.unit}`;
}

export function badgeIcon(id) {
  return html`<svg class="badge-icon" aria-hidden="true" focusable="false"><use href="#icon-badge-${id}"></use></svg>`;
}

// precisão de origem (sem zeros artificiais): inteiro sem casas, fração com três
export function industrialValue(entry) { return `${fmtNumber(entry.value, Number.isInteger(entry.value) ? 0 : 3)} ${entry.unit}`; }
// a mesma forma do marcador do mapa ao lado do nome da medida: preenchido = produção efetiva, vazado = capacidade nominal
export function measureGlyph(entry) {
  return html`<span class="ponto-chave ponto-chave--${entry.measure_type === 'reported_site_production' ? 'producao' : 'capacidade'}" aria-hidden="true"></span>`;
}

export function normalizedValue(entry, stage, scaleMode) {
  if (!Number.isFinite(entry?.value)) return null;
  const { reported, sorted } = stageStats(stage);
  return scaleMode === 'relative' ? relativePosition(entry.value, sorted) : normalizeAbsolute(entry.value, stage, reported);
}

export function industrialMetricLabel(metric) {
  return ({
    viscose_staple_fibre: 'viscose staple fibre',
    viscose_fibre: 'viscose',
    viscose_modal_fibre: 'viscose/modal',
    lyocell_fibre: 'lyocell'
  })[metric] || String(metric || '').replaceAll('_', ' ');
}
