// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { reportedEntries } from './logic.mjs';

export const ACCESS_MODELS = [
  'open_structured_data',
  'public_report',
  'public_excerpt_paid_full',
  'mixed_public_paid',
  'restricted_paid',
  'reuse_unclear'
];

export const VISIBILITY_CONSTRAINTS = [
  'paywall',
  'statistical_confidentiality',
  'suppressed_low_reliability',
  'technical_access_limit',
  'classification_incompatibility',
  'period_incompatibility',
  'coverage_insufficient',
  'reuse_unclear'
];

const CONDITIONED_ACCESS_MODELS = new Set([
  'public_excerpt_paid_full',
  'mixed_public_paid',
  'restricted_paid',
  'reuse_unclear'
]);

const ACCESS_LABELS = {
  open_structured_data: 'dados estruturados abertos',
  public_report: 'relatório público',
  public_excerpt_paid_full: 'excertos públicos; edição integral paga',
  mixed_public_paid: 'oferta pública e produto pago',
  restricted_paid: 'acesso pago/restrito',
  reuse_unclear: 'reuso não esclarecido'
};

const CONSTRAINT_LABELS = {
  paywall: 'conteúdo integral pago',
  statistical_confidentiality: 'confidencialidade estatística',
  suppressed_low_reliability: 'supressão por baixa confiabilidade',
  technical_access_limit: 'limitação técnica de acesso',
  classification_incompatibility: 'incompatibilidade classificatória',
  period_incompatibility: 'períodos não equivalentes',
  coverage_insufficient: 'cobertura territorial insuficiente',
  reuse_unclear: 'condição de reuso não esclarecida'
};

export const PUBLISHER_TYPES = {
  state: 'órgão estatal',
  intergovernmental: 'organização intergovernamental',
  sector_association: 'entidade setorial',
  company: 'empresa',
  nonprofit: 'organização sem fins lucrativos',
  research: 'centro de pesquisa',
  media: 'imprensa',
  community: 'base colaborativa'
};

// Só órgão estatal do próprio território conta como estatística oficial nacional.
export function isOfficialNational(detail, territory) {
  return detail?.publisher_type === 'state' && detail?.publisher_territory === territory;
}

export function publisherLabel(detail, territory) {
  const label = PUBLISHER_TYPES[detail?.publisher_type];
  if (!label) return 'tipo de publicador não informado';
  return detail.publisher_territory && detail.publisher_territory !== territory ? `${label} de outro território` : label;
}

export function accessModelLabel(model) {
  return ACCESS_LABELS[model] || model || 'condição de acesso não registrada';
}

export function visibilityConstraintLabel(constraint) {
  return CONSTRAINT_LABELS[constraint] || constraint || 'restrição não informada';
}

export function sourceHasConditionedAccess(source) {
  if (!source) return false;
  return CONDITIONED_ACCESS_MODELS.has(source.access_model) || (source.visibility_constraints || []).length > 0;
}

export function resourceVisibilityProfile(resource, { nationalDetails = {}, globalContext = {}, industrialEvidence = {}, sourceRegistry = [] } = {}) {
  const resourceId = resource?.id;
  if (!resourceId) return {
    cartographic: false,
    cartographicStageCount: 0,
    nationalDetailCount: 0,
    nationalCountryCount: 0,
    globalContextCount: 0,
    industrialEvidenceCount: 0,
    industrialCountryCount: 0,
    relatedSourceCount: 0,
    conditionedSourceCount: 0,
    constrainedSources: []
  };

  const cartographicStages = (resource.stages || []).filter(stage =>
    reportedEntries(stage).length > 0
  );

  const nationalRows = Object.entries(nationalDetails || {}).flatMap(([iso, rows]) =>
    (rows || [])
      .filter(detail => detail.resource_id === resourceId)
      .map(detail => ({ iso, detail }))
  );

  const globalRows = (globalContext?.entries || []).filter(entry =>
    (entry.resource_ids || []).includes(resourceId)
  );

  const industrialRows = (industrialEvidence?.entries || []).filter(entry =>
    entry.resource_id === resourceId
  );

  const relatedSources = (sourceRegistry || []).filter(source =>
    (source.resources || []).includes(resourceId)
  );

  const constrainedSources = relatedSources.filter(sourceHasConditionedAccess);

  return {
    cartographic: cartographicStages.length > 0,
    cartographicStageCount: cartographicStages.length,
    nationalDetailCount: nationalRows.length,
    nationalCountryCount: new Set(nationalRows.map(row => row.iso)).size,
    globalContextCount: globalRows.length,
    industrialEvidenceCount: industrialRows.length,
    industrialCountryCount: new Set(industrialRows.map(row => row.country).filter(Boolean)).size,
    relatedSourceCount: relatedSources.length,
    conditionedSourceCount: constrainedSources.length,
    constrainedSources
  };
}
