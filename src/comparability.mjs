// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
export const RECYCLED_SCOPE_STATUSES = new Set([
  'explicitly_includes_recycled',
  'recycled_scope_not_separately_reported',
  'upstream_scope_not_documented_publicly',
  'not_applicable'
]);

const RECYCLED_SCOPE_LABELS = {
  explicitly_includes_recycled: 'inclui reciclado explicitamente',
  recycled_scope_not_separately_reported: 'virgin/recycled não separado',
  upstream_scope_not_documented_publicly: 'escopo a montante não documentado publicamente',
  not_applicable: 'não aplicável'
};

export function recycledScopeLabel(status) {
  return RECYCLED_SCOPE_LABELS[status] || status?.replaceAll('_', ' ') || null;
}

const RESOURCE_METRIC_RULES = {
  'poliester': metric => metric.startsWith('polyester_'),
  'poliamida-nylon': metric => metric.startsWith('nylon_'),
  'fibras-celulosicas-manufaturadas': metric => metric.startsWith('cellulosic_') || metric.startsWith('viscose_'),
  'fibras-manufaturadas': metric => ['chemical_fibres_total_kt','synthetic_fibres_total_kt'].includes(metric)
};

// Prefixos das camadas candidatas de cada recurso, coerentes com RESOURCE_METRIC_RULES.
const RESOURCE_LAYER_PREFIXES = {
  'poliester': ['polyester_'],
  'poliamida-nylon': ['nylon_'],
  'fibras-celulosicas-manufaturadas': ['cellulosic_', 'viscose_'],
  'fibras-manufaturadas': ['chemical_fibres_', 'synthetic_fibres_']
};

const METRIC_LABELS = {
  chemical_fibres_total_kt: 'Fibras químicas · total',
  synthetic_fibres_total_kt: 'Fibras sintéticas · total',
  cellulosic_fibres_kt: 'Fibras celulósicas',
  nylon_total_kt: 'Nylon · total',
  nylon_filament_kt: 'Nylon · filament',
  nylon_filament_yarn_kt: 'Nylon · filament yarn',
  polyester_total_kt: 'Poliéster · total',
  polyester_filament_kt: 'Poliéster · filament',
  polyester_filament_yarn_kt: 'Poliéster · filament yarn',
  polyester_staple_kt: 'Poliéster · staple',
  polyester_staple_fibre_kt: 'Poliéster · staple fibre',
  viscose_staple_fibre_kt: 'Viscose · staple fibre',
  viscose_filament_yarn_kt: 'Viscose · filament yarn'
};

const PERIOD_LABELS = {
  calendar_year: 'ano civil',
  financial_year: 'exercício fiscal'
};

const SERIES_SCOPE_LABELS = {
  sector_composite: 'série setorial composta',
  registered_reporting_entities: 'entidades registradas'
};

export function metricBelongsToResource(metric, resourceId) {
  const rule = RESOURCE_METRIC_RULES[resourceId];
  return Boolean(rule?.(metric));
}

export function metricLabel(metric) {
  return METRIC_LABELS[metric] || metric.replace(/_(kt|pct)$/, '').replaceAll('_', ' ');
}

export function metricUnit(metric) {
  if (metric.endsWith('_kt')) return 'mil t';
  if (metric.endsWith('_pct')) return '%';
  return '(unidade não informada)';
}

export function periodTypeLabel(type) {
  return PERIOD_LABELS[type] || type || 'período não classificado';
}

export function seriesScopeLabel(scope) {
  return SERIES_SCOPE_LABELS[scope] || scope?.replaceAll('_', ' ') || null;
}

// Duas formas aceitas: `metrics` (métrica e valor) e `metric_ids` (só o escopo, sem valor).
function auditMetrics(row) {
  if (row?.metrics) return row.metrics;
  const ids = Array.isArray(row?.metric_ids) ? row.metric_ids : Object.keys(row?.metric_ids || {});
  return Object.fromEntries(ids.map(id => [id, null]));
}

// Auditoria que nenhuma das formas alcança: quem carrega recusa, em vez de omitir a ressalva.
export function unreadableAudits(audits = []) {
  return (audits || []).filter(audit => !Array.isArray(audit?.matrix) || !audit.matrix.length ||
    audit.matrix.some(row => !Object.keys(auditMetrics(row)).length)).map(audit => audit?.topic || 'sem tópico');
}

export function comparabilityRowsForResource(audits = [], resourceId) {
  return (audits || []).flatMap(audit =>
    (audit.matrix || []).flatMap(row => {
      const metrics = Object.entries(auditMetrics(row))
        .filter(([metric]) => metricBelongsToResource(metric, resourceId))
        .map(([metric, value]) => ({
          metric,
          label: metricLabel(metric),
          value,
          unit: metricUnit(metric),
          scope_note: row.metric_notes?.[metric] || null
        }));
      if (!metrics.length) return [];
      return [{
        audit_topic: audit.topic,
        country: row.country,
        period: row.period,
        period_type: row.period_type,
        period_type_label: periodTypeLabel(row.period_type),
        publisher: row.publisher,
        statistical_origin: row.statistical_origin || null,
        source_lineage_note: row.source_lineage_note || null,
        series_scope: row.series_scope || null,
        series_scope_label: seriesScopeLabel(row.series_scope),
        provisional: Boolean(row.provisional),
        metrics,
        recycled_scope_label: row.recycled_scope_status ? recycledScopeLabel(row.recycled_scope_status) : null,
        comparability_note: row.comparability_note ?? ([row.evidence, row.implication].filter(Boolean).join(' ') || null)
      }];
    })
  );
}

function assessmentBelongsToResource(assessment, resourceId) {
  const id = assessment?.proposed_layer || '';
  return (RESOURCE_LAYER_PREFIXES[resourceId] || []).some(prefix => id.startsWith(prefix));
}

export function layerAssessmentsForResource(audits = [], resourceId) {
  return (audits || []).flatMap(audit =>
    (audit.layer_assessment || [])
      .filter(assessment => assessmentBelongsToResource(assessment, resourceId))
      .map(assessment => ({
        ...assessment,
        audit_topic: audit.topic
      }))
  );
}

export function comparabilityProfile(audits = [], resourceId) {
  const rows = comparabilityRowsForResource(audits, resourceId);
  const assessments = layerAssessmentsForResource(audits, resourceId);
  const decisions = [...new Set((audits || [])
    .filter(audit => (audit.matrix || []).some(row =>
      Object.keys(auditMetrics(row)).some(metric => metricBelongsToResource(metric, resourceId))
    ))
    .map(audit => audit.editorial_decision)
    .filter(Boolean))];
  return { rows, assessments, editorialDecisions: decisions };
}
