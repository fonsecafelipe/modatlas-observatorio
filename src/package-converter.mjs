// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D04: transforma pacotes validados no formato de leitura da interface.
// Toda seleção gera uma tabela. Mapa, detalhe nacional, contexto e pontos são saídas adicionais.
import { selectSlice, admit, admissibleOperations, compareSlices, periodLabel, rowValue, hasValue, entityOf, siteAt,
  isOtherAggregate, SliceError } from './slice.mjs';
import { legacyLayer } from './package-identity.mjs';
import { methodFactorMatches, unitInfo } from './units.mjs';

export const CONVERTER_VERSION = '0.1.0';
const MEASURES = ['reported_site_production', 'nominal_site_capacity'];
const ROLE_FOR = { layer: ['canonical'], detail: ['national_detail'], context: ['context'], sites: ['canonical', 'national_detail'] };

function checkMethods(pkg) {
  for (const m of pkg.methods ?? []) {
    if (methodFactorMatches(m) === false) throw new SliceError('UNIT_FACTOR', `Fator incompatível com as unidades em ${m.method_id}.`);
  }
}

// Razão entre duas medidas é cálculo do atlas. As outras transformações são conversão de unidade.
const isRatio = row => !!row.transformation?.operands;
const origins = row => row.transformation
  ? { value_origin: isRatio(row) ? 'atlas_derived' : 'atlas_converted', upstream_value_origin: row.origin } : { value_origin: row.origin };

// Frase da ficha que diz onde o valor do mapa é uma razão, e entre o quê.
function derivation(slice, rows) {
  const { numerator, denominator } = rows[0].transformation.operands;
  const names = [...new Set(rows.map(r => entityOf(slice, r).name))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const lower = text => text.charAt(0).toLocaleLowerCase('pt-BR') + text.slice(1);
  return `Para ${new Intl.ListFormat('pt-BR').format(names)}, o valor do mapa é a razão entre duas medidas em ${numerator.unit}, `
    + `${lower(numerator.indicator)} e ${lower(denominator.indicator)}, calculada pelo ModAtlas. A tabela traz também o valor publicado pela fonte.`;
}
const verdicts = slice => Object.fromEntries(Object.entries(admissibleOperations(slice)));

function describe(slice) {
  const { rows, series } = slice;
  const shown = rows.some(hasValue) ? rows.filter(hasValue) : rows;
  const labels = [...new Set([...shown].sort((a, b) => (a.start < b.start ? 1 : -1)).map(r => periodLabel(series, r)))];
  return labels.length === 1 ? labels[0] : `${labels[0]}, com períodos anteriores indicados por território`;
}

function toTable(slice, id, label) {
  const { series, source } = slice;
  return {
    id, series_id: series.series_id, resource_id: series.theme_id, metric: series.indicator_id, label,
    definition_version: series.definition_version, product: series.product, process: series.process, unit: series.unit,
    basis: series.basis, universe: series.universe, calendar: series.calendar, reference_period: describe(slice),
    dimensions: Object.entries(slice.dimensions).map(([name, value]) => ({ name, value })),
    source_id: source.source_id, edition_id: source.edition_id, operations: verdicts(slice), comparisons: [],
    rows: [...slice.rows, ...slice.totals].map(r => {
      const entity = entityOf(slice, r), e = r.entity;
      return { entity_kind: e.kind, entity_id: e.kind === 'flow' ? `${e.origin}-${e.destination}` : e.id,
        name: entity?.name ?? (e.kind === 'flow' ? `${e.origin} a ${e.destination}` : e.id),
        mappable: e.kind === 'territory' ? entity?.mappable === true : null,
        start: r.start, end: r.end, reference_period: periodLabel(series, r), value: hasValue(r) ? rowValue(r) : null,
        status: r.status, original_value: r.original_value, original_unit: r.original_unit, ...origins(r),
        revision_state: r.revision_state, source_flag_original: r.flag, reason: r.reason };
    })
  };
}

// Decisão de 29/12/2026 (#74): porcentagem e intensidade em escala linear, e só as quantidades em logarítmica.
// A unidade decide: a que não se soma é razão. O domínio começa sempre em zero. Unidade desconhecida segue como quantidade.
function scaleOf(unit, values) {
  const info = unitInfo(unit), max = Math.max(0, ...values);
  if (info?.additive !== false) return { type: 'log1p' };
  if (info.quantity === 'ratio') return { type: 'linear', domain: [0, 100] };
  return max > 0 ? { type: 'linear', domain: [0, max] } : { type: 'log1p' };
}

function toStage(slice, legacy, label) {
  const { series, source } = slice, map = admit(slice, 'map');
  if (!map.allowed) throw new SliceError(map.reasons[0], `A série ${series.series_id} não admite mapa.`);
  const match = legacyLayer(series, legacy);
  if (!match || match[3] === 'industrial_points') throw new SliceError('LAYER', `A série ${series.series_id} não corresponde a uma camada.`);
  const mapped = slice.rows.filter(r => entityOf(slice, r)?.mappable);
  const converted = slice.rows.find(r => r.transformation && !isRatio(r));
  // A curadoria descreve a conversão em palavras na evidência. Sem ela, resta o método.
  const how = converted && slice.evidence.find(e => e.evidence_id === converted.evidence_id)?.reason;
  const ratios = mapped.filter(r => isRatio(r) && hasValue(r));
  const operations = verdicts(slice);
  const total = slice.totals.filter(row => hasValue(row) && !isOtherAggregate(row));
  const other = slice.totals.find(isOtherAggregate);
  // No último disponível, o número de Outros pode ser de outro período: aí só se anuncia o agregado.
  const otherValue = other && hasValue(other) && !slice.mixed ? rowValue(other) : null;
  return { resource_id: match[0], stage: {
    id: match[1], stage_type: match[3], label, metric: match[2], series_id: series.series_id, reference_period: describe(slice), unit: series.unit,
    source: { source_id: source.source_id, edition_id: source.edition_id, publisher: source.publisher, title: source.locator, url: source.url, accessed_at: source.accessed_at },
    coverage: { scope: series.universe, complete: false, reported_country_count: mapped.filter(hasValue).length,
      has_other_aggregate: !!other, ...(otherValue === null ? {} : { other_value: otherValue }),
      ...(operations.share.allowed ? { world_total: rowValue(total[0]) } : {}) },
    methodology: { definition: `${series.product}, ${series.process}. ${series.basis}.`, is_proxy: false,
      ...(converted ? { original_unit: converted.original_unit, conversion: how ? `${how.replace(/\.$/, '')}.` : `${converted.transformation.method_id} ${converted.transformation.version}` } : {}),
      ...(ratios.length ? { derivation: derivation(slice, ratios) } : {}) },
    scale: scaleOf(series.unit, mapped.filter(hasValue).map(rowValue)), operations,
    values: Object.fromEntries(mapped.map(r => [r.entity.id, { value: hasValue(r) ? rowValue(r) : null, status: r.status, ...origins(r),
      revision_state: r.revision_state, reference_period: periodLabel(series, r), source_flag_original: r.flag,
      ...(isRatio(r) && hasValue(r) ? { published_value: r.original_value } : {}) }]))
  } };
}

function toDetails(slice, label, publishers) {
  const { series, source } = slice;
  const who = publishers.find(p => p.source_id === source.source_id);
  if (!who) throw new SliceError('PUBLISHER', `Falta o tipo de publicador de ${source.source_id}.`);
  if (slice.rows.some(r => r.entity.kind !== 'territory')) throw new SliceError('ENTITY_KIND', 'Detalhe nacional exige território.');
  return slice.rows.filter(hasValue).map(r => [r.entity.id, {
    id: [series.series_id, source.source_id, source.edition_id, r.entity.id, r.start, r.end].join('--'),
    series_id: series.series_id, metric: series.indicator_id, resource_id: series.theme_id, label, value: rowValue(r), unit: series.unit,
    reference_period: periodLabel(series, r), basis: series.basis, universe: series.universe, ...origins(r), revision_state: r.revision_state,
    source_id: source.source_id, edition_id: source.edition_id, publisher_type: who.publisher_type, publisher_territory: who.publisher_territory }]);
}

function toContext(slice, id, label) {
  const total = slice.totals.filter(hasValue);
  if (total.length !== 1 || isOtherAggregate(total[0]) || slice.rows.length) throw new SliceError('ENTITY_KIND', 'Contexto global exige um único agregado.');
  const { series, source } = slice, [r] = total;
  return { id, resource_ids: [series.theme_id], label, value: rowValue(r), unit: series.unit, reference_period: periodLabel(series, r),
    source_id: source.source_id, edition_id: source.edition_id, cartographic: false, scope: series.universe, ...origins(r) };
}

function toSites(slice, item) {
  const { series, source } = slice;
  if (!MEASURES.includes(item.measure_type)) throw new SliceError('MEASURE', 'Declare produção efetiva ou capacidade nominal.');
  if (slice.rows.some(r => r.entity.kind !== 'site')) throw new SliceError('ENTITY_KIND', 'Medida industrial exige instalação.');
  return slice.rows.filter(hasValue).map(r => {
    const entity = entityOf(slice, r), at = siteAt(entity, r);
    if (!at) throw new SliceError('SITE_PERIOD', `Sem operador e local únicos durante o período de ${r.entity.id}.`);
    const located = admit(slice, 'points').allowed && at.latitude !== null;
    if (located && !item.coordinate_source) throw new SliceError('COORDINATE_SOURCE', 'Declare a fonte das coordenadas.');
    return { id: [series.series_id, source.source_id, source.edition_id, r.entity.id, r.start, r.end].join('--'), site_id: r.entity.id,
      resource_id: series.theme_id, country: at.territory, site: entity.name, producer: at.operator, metric: series.indicator_id,
      measure_type: item.measure_type, value: rowValue(r), unit: series.unit, reference_period: periodLabel(series, r), ...origins(r),
      source_id: source.source_id, edition_id: source.edition_id, cartographic: false, national_total: false,
      ...(located ? { latitude: at.latitude, longitude: at.longitude, coordinate_precision: at.precision,
        coordinate_basis: at.precision === 'facility' ? 'facility_reported' : 'locality_centroid',
        coordinate_source_id: item.coordinate_source.source_id, coordinate_edition_id: item.coordinate_source.edition_id } : {}) };
  });
}

// selection: [{ id, label, as, series_id, source_id, edition_id, dimensions, period, measure_type?, coordinate_source? }]
export function convertEdition({ packages, selection, legacy = [], publishers = [] }) {
  packages.forEach(checkMethods);
  const out = { stages: [], nationalDetails: {}, globalContext: [], industrialEvidence: [], tables: [] };
  const ids = new Set(), slots = new Set(), slices = [];
  for (const item of selection) {
    if (!item.id || ids.has(item.id)) throw new SliceError('SELECTION', 'Cada seleção precisa de um ID único.');
    ids.add(item.id);
    const owners = packages.filter(p => p.series.some(s => s.series_id === item.series_id));
    if (owners.length !== 1) throw new SliceError('SERIES', 'A série precisa existir em um único pacote.');
    const slice = selectSlice(owners[0], item);
    if (!admit(slice, 'table').allowed) throw new SliceError(admit(slice, 'table').reasons[0], `A série ${item.series_id} não admite tabela.`);
    const table = toTable(slice, item.id, item.label);
    if (!['table', ...Object.keys(ROLE_FOR)].includes(item.as)) throw new SliceError('SELECTION', 'Destino desconhecido.');
    if (item.as !== 'table' && !ROLE_FOR[item.as].includes(slice.source.role)) throw new SliceError('SOURCE_ROLE', `O papel da fonte não permite ${item.as}.`);
    if (item.as === 'layer') {
      const made = toStage(slice, legacy, item.label), slot = made.resource_id + '/' + made.stage.id;
      if (slots.has(slot)) throw new SliceError('SOURCE_CHOICE', 'Duas séries disputam a mesma camada.');
      slots.add(slot); made.stage.selection_id = item.id; out.stages.push(made);
    }
    if (item.as === 'detail') for (const [code, d] of toDetails(slice, item.label, publishers)) (out.nationalDetails[code] ??= []).push(d);
    if (item.as === 'context') out.globalContext.push(toContext(slice, item.id, item.label));
    if (item.as === 'sites') out.industrialEvidence.push(...toSites(slice, item));
    out.tables.push(table); slices.push(slice);
  }
  // Séries do mesmo tema recebem o veredito de comparação, inclusive o motivo da recusa.
  slices.forEach((a, i) => slices.forEach((b, j) => {
    if (i === j || a.series.theme_id !== b.series.theme_id) return;
    out.tables[i].comparisons.push({ table_id: out.tables[j].id, ...compareSlices(a, b) });
  }));
  return out;
}
