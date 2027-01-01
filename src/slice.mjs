// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D04: recorte explícito de uma série e operações que ele admite.
// Trabalha sobre registros do contrato 0.1.0 já validados. Só devolve códigos; os textos ficam em REASONS.
import { unitInfo } from './units.mjs';

export const OPERATIONS = ['table', 'map', 'rank', 'sum', 'share', 'compare', 'points'];
// Folga entre a soma das partes e o total publicado, por arredondamento na fonte. Revisar com a curadoria.
export const TOTAL_TOLERANCE = 0.005;

export const REASONS = {
  NOT_DECLARED: 'A série não declara esta operação.',
  DECLARED_BLOCK: 'A curadoria da série não admite esta operação.',
  EVIDENCE_BLOCK: 'Há evidência registrada contra esta operação.',
  NO_VALUES: 'O recorte não tem valor numérico.',
  ENTITY_KIND: 'A operação não se aplica a este tipo de entidade.',
  NO_GEOMETRY: 'Nenhum território com valor tem polígono no mapa.',
  NO_COORDINATES: 'Nenhuma instalação com valor tem coordenada no período.',
  PERIOD_MIXED: 'O recorte reúne períodos diferentes.',
  PERIOD_CALENDAR: 'Há período que não corresponde ao calendário declarado.',
  UNIT_UNKNOWN: 'A unidade não está no registro de unidades.',
  UNIT_INTENSIVE: 'A unidade é uma razão e não pode ser somada.',
  TOTAL_MISSING: 'Falta o total mundial da mesma fonte, edição, período e dimensões.',
  TOTAL_INVALID: 'O total mundial não é positivo.',
  TOTAL_EXCEEDED: 'A soma dos territórios supera o total mundial.',
  TOP_UNPROVEN: 'O resíduo não individualizado pode esconder um território maior.',
  TERRITORY_OFF_MAP: 'Há território com valor e sem polígono, visível só na tabela.',
  PARTIAL: 'Reúne apenas territórios com valor publicado.',
  DIFFERENT_SOURCE: 'As fontes são diferentes.',
  DIFFERS_THEME: 'Os temas são diferentes.', DIFFERS_DEFINITION: 'As definições do indicador são diferentes.',
  DIFFERS_PRODUCT: 'Os produtos são diferentes.', DIFFERS_PROCESS: 'As etapas são diferentes.',
  DIFFERS_UNIT: 'As unidades são diferentes.', DIFFERS_BASIS: 'As bases de medida são diferentes.',
  DIFFERS_UNIVERSE: 'Os universos cobertos são diferentes.', DIFFERS_CALENDAR: 'Os calendários são diferentes.',
  DIFFERS_FREQUENCY: 'As periodicidades são diferentes.', DIFFERS_DIMENSIONS: 'As dimensões escolhidas são diferentes.',
  DIFFERS_PERIOD: 'Os períodos são diferentes.'
};

export class SliceError extends Error {
  constructor(code, detail) { super(`[${code}] ${detail}`); this.code = code; }
}

const DAY = 864e5;
const utc = s => new Date(s + 'T00:00:00Z');
const iso = d => d.toISOString().slice(0, 10);
const shiftMonths = (s, n) => { const d = utc(s); d.setUTCMonth(d.getUTCMonth() + n); return iso(d); };
const endAfter = (start, months) => iso(new Date(utc(shiftMonths(start, months)) - DAY));

// Ano civil vai de janeiro a dezembro. Exercício fiscal e safra têm 12 meses a partir do dia 1º de qualquer mês.
export function periodMatchesCalendar(series, { start, end }) {
  if (!start.endsWith('-01')) return series.frequency === 'irregular';
  if (series.frequency === 'monthly') return end === endAfter(start, 1);
  if (series.frequency !== 'annual') return end >= start;
  return end === endAfter(start, 12) && (series.calendar !== 'civil' || start.endsWith('-01-01'));
}

export function periodLabel(series, { start, end }) {
  if (!periodMatchesCalendar(series, { start, end }) || series.frequency === 'irregular') return `${start} a ${end}`;
  if (series.frequency === 'monthly') return start.slice(0, 7);
  const [a, b] = [start.slice(0, 4), end.slice(0, 4)];
  const years = a === b ? a : `${a}-${b.slice(2)}`;
  return { civil: years, fiscal: `exercício fiscal ${years}`, crop: `safra ${years}` }[series.calendar];
}

export const rowValue = row => (row.transformation ? row.transformation.value : row.original_value);
export const hasValue = row => ['reported', 'reported_zero'].includes(row.status) && Number.isFinite(rowValue(row));
const samePeriod = (a, b) => a.start === b.start && a.end === b.end;
const sameSource = (a, b) => a.source_id === b.source_id && a.edition_id === b.edition_id;
const entityKey = e => JSON.stringify(e.kind === 'flow'
  ? [e.kind, e.origin, e.destination, e.direction, e.classification, e.revision, e.product_code] : [e.kind, e.id]);

// Nada é escolhido em silêncio: série, fonte, edição, dimensões e período são explícitos.
// period: { mode: 'common', start, end } ou { mode: 'latest' }.
export function selectSlice(pkg, { series_id, source_id, edition_id, dimensions = {}, period }) {
  const series = pkg.series.find(s => s.series_id === series_id);
  if (!series) throw new SliceError('SERIES', 'Série inexistente no pacote.');
  const source = pkg.sources.find(s => s.source_id === source_id && s.edition_id === edition_id);
  if (!source) throw new SliceError('SOURCE_CHOICE', 'Escolha uma fonte e uma edição do pacote.');
  const wanted = Object.keys(dimensions).sort(), declared = [...series.dimensions].sort();
  if (JSON.stringify(wanted) !== JSON.stringify(declared)) {
    throw new SliceError('DIMENSION_CHOICE', `Fixe um valor para cada dimensão: ${declared.join(', ') || 'nenhuma'}.`);
  }
  if (!period || !['common', 'latest'].includes(period.mode) || (period.mode === 'common' && !(period.start && period.end))) {
    throw new SliceError('PERIOD_CHOICE', 'Informe o período comum ou peça o último disponível.');
  }
  const candidates = pkg.observations.filter(r => r.series_id === series_id && sameSource(r, source) &&
    declared.every(k => r.dimensions[k] === dimensions[k]));
  let rows;
  if (period.mode === 'common') rows = candidates.filter(r => samePeriod(r, period));
  else {
    // Último valor publicado de cada entidade; sem valor em nenhum período, fica a ausência mais recente.
    const last = new Map();
    for (const row of candidates) {
      const key = entityKey(row.entity), now = last.get(key);
      if (!now || (hasValue(row) === hasValue(now) ? row.end > now.end : hasValue(row))) last.set(key, row);
    }
    // Na ordem do pacote, que não depende das linhas anteriores: a edição só guarda as escolhidas.
    const chosen = new Set(last.values());
    // Um "Outros" mais antigo que o restante é de quando a fonte ainda não individualizava alguns países: não se junta a eles.
    const newest = [...chosen].reduce((max, r) => (r.end > max ? r.end : max), '');
    for (const row of chosen) if (isOtherAggregate(row) && row.end < newest) chosen.delete(row);
    rows = candidates.filter(r => chosen.has(r));
  }
  if (!rows.length) throw new SliceError('EMPTY', 'Nenhum registro no recorte pedido.');
  const entities = new Map(pkg.entities.map(e => [entityKey(e), e]));
  const evidence = (pkg.evidence ?? []).filter(e => sameSource(e, source) &&
    (e.series_id === series_id || (e.series_id === null && e.theme_id === series.theme_id)));
  const totals = rows.filter(r => r.entity.kind === 'global');
  return { series, source, dimensions, period, evidence, entities,
    rows: rows.filter(r => r.entity.kind !== 'global'), totals,
    mixed: new Set(rows.filter(hasValue).map(r => r.start + r.end)).size > 1 };
}

export const entityOf = (slice, row) => slice.entities.get(entityKey(row.entity)) ?? null;

// Atributos da instalação vigentes durante todo o período medido.
export function siteAt(entity, { start, end }) {
  return entity?.history?.find(h => h.from <= start && (h.to === null || h.to >= end)) ?? null;
}

// #7: id reservado do agregado global em que a fonte reúne os países que não individualiza. Não é território nem total
// mundial: fica na tabela e na legenda, fora do mapa, do ranking e do denominador.
export const OTHER_AGGREGATE_ID = 'outros';
export const isOtherAggregate = row => row.entity.kind === 'global' && row.entity.id === OTHER_AGGREGATE_ID;

function worldTotal(slice) {
  const found = slice.totals.filter(row => hasValue(row) && !isOtherAggregate(row));
  return found.length === 1 ? rowValue(found[0]) : null;
}

// Matriz de operações: a declaração da série é necessária, nunca suficiente.
export function admit(slice, operation) {
  const { series, rows } = slice, reasons = [], notices = [];
  const no = (when, code) => { if (when) reasons.push(code); };
  const note = (when, code) => { if (when) notices.push(code); };
  const declared = series.operations.find(o => o.operation === operation);
  no(!declared, 'NOT_DECLARED');
  no(declared && !declared.allowed, 'DECLARED_BLOCK');
  const against = operation === 'table' ? [] : ['incompatible', 'context_only', ...(['map', 'points'].includes(operation) ? ['blocked_for_map'] : [])];
  no(slice.evidence.some(e => against.includes(e.decision)), 'EVIDENCE_BLOCK');
  const valued = rows.filter(hasValue);
  if (operation === 'table') { note(slice.mixed, 'PERIOD_MIXED'); return { allowed: !reasons.length, reasons, notices }; }

  no(!valued.length, 'NO_VALUES');
  no([...rows, ...slice.totals].some(r => !periodMatchesCalendar(series, r)), 'PERIOD_CALENDAR');
  const kind = { map: 'territory', points: 'site', rank: 'territory', sum: 'territory', share: 'territory' }[operation];
  no(kind && rows.some(r => r.entity.kind !== kind), 'ENTITY_KIND');
  if (['sum', 'share', 'compare'].includes(operation)) no(slice.mixed, 'PERIOD_MIXED');
  else note(slice.mixed, 'PERIOD_MIXED');
  if (operation === 'map') {
    const mapped = valued.filter(r => entityOf(slice, r)?.mappable === true);
    no(valued.length && !mapped.length, 'NO_GEOMETRY');
    note(mapped.length && mapped.length < valued.length, 'TERRITORY_OFF_MAP');
  }
  if (operation === 'points') no(!valued.some(r => siteAt(entityOf(slice, r), r)?.latitude != null), 'NO_COORDINATES');
  if (['rank', 'sum'].includes(operation)) note(true, 'PARTIAL');
  if (['sum', 'share'].includes(operation)) {
    const unit = unitInfo(series.unit);
    no(!unit, 'UNIT_UNKNOWN');
    no(unit && !unit.additive, 'UNIT_INTENSIVE');
  }
  if (operation === 'share') {
    const total = worldTotal(slice);
    no(total === null, 'TOTAL_MISSING');
    no(total !== null && total <= 0, 'TOTAL_INVALID');
    // Calcular a margem antes da soma evita reduzir 100,5 para 100,49999999999999.
    no(total > 0 && add(valued) > total + total * TOTAL_TOLERANCE, 'TOTAL_EXCEEDED');
  }
  return { allowed: !reasons.length, reasons, notices };
}

export const admissibleOperations = slice => Object.fromEntries(OPERATIONS.map(op => [op, admit(slice, op)]));

const add = rows => rows.reduce((n, r) => n + rowValue(r), 0);
const need = (slice, op) => {
  const verdict = admit(slice, op);
  if (!verdict.allowed) throw new SliceError(verdict.reasons[0], `Operação recusada: ${op}.`);
  return verdict;
};

export function rankSlice(slice) {
  const { notices } = need(slice, 'rank');
  return { notices, rows: slice.rows.filter(hasValue).sort((a, b) => rowValue(b) - rowValue(a)) };
}
export function sumSlice(slice) {
  const { notices } = need(slice, 'sum');
  return { notices, value: add(slice.rows.filter(hasValue)), count: slice.rows.filter(hasValue).length };
}

// O k-ésimo lugar só está garantido se tudo o que falta individualizar couber abaixo dele.
export function concentrationSlice(slice) {
  need(slice, 'share');
  const total = worldTotal(slice);
  const ranked = slice.rows.filter(hasValue).sort((a, b) => rowValue(b) - rowValue(a));
  const residual = Math.max(0, total - add(ranked));
  const top = k => (ranked.length >= k && residual <= rowValue(ranked[k - 1]) ? add(ranked.slice(0, k)) / total * 100 : null);
  const top1 = top(1), top3 = top(3);
  return { total, residual, top1, top3, reasons: top1 === null || top3 === null ? ['TOP_UNPROVEN'] : [] };
}

const FIELDS = { theme_id: 'THEME', product: 'PRODUCT', process: 'PROCESS', unit: 'UNIT', basis: 'BASIS',
  universe: 'UNIVERSE', calendar: 'CALENDAR', frequency: 'FREQUENCY' };

// Textos diferentes contam como diferença. Equivalência exige curadoria e uma definição comum.
export function compareSlices(a, b) {
  const reasons = Object.entries(FIELDS).filter(([f]) => a.series[f] !== b.series[f]).map(([, c]) => 'DIFFERS_' + c);
  if (a.series.indicator_id !== b.series.indicator_id || a.series.definition_version !== b.series.definition_version) reasons.push('DIFFERS_DEFINITION');
  const dims = s => JSON.stringify(Object.keys(s.dimensions).sort().map(k => [k, s.dimensions[k]]));
  if (dims(a) !== dims(b)) reasons.push('DIFFERS_DIMENSIONS');
  const periods = s => [...new Set(s.rows.filter(hasValue).map(r => r.start + r.end))];
  const [pa, pb] = [periods(a), periods(b)];
  if (pa.length === 1 && pb.length === 1 && pa[0] !== pb[0]) reasons.push('DIFFERS_PERIOD');
  for (const s of [a, b]) reasons.push(...admit(s, 'compare').reasons);
  return { comparable: !reasons.length, reasons: [...new Set(reasons)],
    notices: sameSource(a.source, b.source) ? [] : ['DIFFERENT_SOURCE'] };
}
