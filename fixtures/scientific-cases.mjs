// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Casos sintéticos para os testes científicos. Nada aqui descreve país, empresa, instalação ou fonte real:
// códigos de país são AAA–GGG, valores são sequências óbvias e coordenadas são múltiplos de dez.
// Só os ids de recurso, os nomes de métrica e os estados repetem o vocabulário que os módulos de src/ reconhecem.
// Cada função devolve objetos novos, para que um teste não altere o caso do outro.

export const PERIOD = 'FICTÍCIO-1';
export const FISCAL_PERIOD = 'FICTÍCIO-1/2';

export function sourceRegistryCase() {
  return [
    { id: 'fonte-aberta', publisher: 'Instituto Imaginário', title: 'Tabela inventada', resources: ['poliester', 'algodao'], access_model: 'open_structured_data', visibility_constraints: [] },
    { id: 'fonte-paga', publisher: 'Editora Imaginária', title: 'Anuário inventado', resources: ['poliester'], access_model: 'public_excerpt_paid_full', visibility_constraints: ['paywall'] },
    { id: 'fonte-sigilosa', publisher: 'Escritório Imaginário', title: 'Inquérito inventado', resources: ['poliester'], access_model: 'public_report', visibility_constraints: ['statistical_confidentiality', 'coverage_insufficient'] },
    { id: 'fonte-de-outro-recurso', publisher: 'Editora Imaginária', title: 'Outro anuário inventado', resources: ['la'], access_model: 'restricted_paid', visibility_constraints: ['paywall'] }
  ];
}

// Um país por estado do dado; FFF não aparece na camada.
export function statesLayerCase() {
  return {
    id: 'producao', label: 'Produção fictícia', unit: 'u. teste', reference_period: PERIOD,
    source: { source_id: 'fonte-aberta', publisher: 'Instituto Imaginário', title: 'Tabela inventada' },
    methodology: { notes: 'Camada inventada.' },
    scale: { type: 'log1p' },
    coverage: { scope: 'teste', complete: false, reported_country_count: 2, has_other_aggregate: true, other_value: 30, world_total: 200 },
    values: {
      AAA: { status: 'reported', value: 100 },
      BBB: { status: 'reported_zero', value: 0 },
      CCC: { status: 'below_reporting_threshold' },
      DDD: { status: 'not_separately_reported' },
      EEE: { status: 'not_available' },
      GGG: { status: 'not_applicable' }
    }
  };
}

export const STATES_COUNTRIES = ['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF', 'GGG'];

export function resourcesCase() {
  return [
    { id: 'algodao', label: 'Recurso com mapa', stages: [statesLayerCase()] },
    { id: 'poliester', label: 'Recurso sem mapa', stages: [] }
  ];
}

export function nationalDetailsCase() {
  return {
    AAA: [
      { resource_id: 'poliester', label: 'Detalhe um', value: 11, source_id: 'fonte-aberta' },
      { resource_id: 'poliester', label: 'Detalhe dois', value: 22, source_id: 'fonte-paga' },
      { resource_id: 'algodao', label: 'Detalhe nacional divergente', value: 111, source_id: 'fonte-paga' }
    ],
    BBB: [{ resource_id: 'poliester', label: 'Detalhe três', value: 33, source_id: 'fonte-aberta' }],
    CCC: []
  };
}

export function globalContextCase() {
  return {
    version: 'teste',
    entries: [
      { id: 'contexto-um', resource_ids: ['poliester', 'celulose-dissolvente'], label: 'Contexto compartilhado', value: 1000, unit: 'u. teste', reference_period: PERIOD, source_id: 'fonte-aberta', scope: 'global', cartographic: false, notes: 'Nota inventada' },
      { id: 'contexto-dois', resource_ids: ['poliester'], label: 'Contexto sem número', unit: 'u. teste', reference_period: PERIOD, source_id: 'fonte-paga', scope: 'global', cartographic: false }
    ]
  };
}

export function industrialEvidenceCase() {
  const site = {
    resource_id: 'fibras-celulosicas-manufaturadas', country: 'AAA', site: 'Planta Alfa', producer: 'Companhia Imaginária',
    subnational_location: 'Lugar Nenhum', latitude: 10, longitude: 20, coordinate_basis: 'facility_reported',
    coordinate_precision: 'facility', coordinate_source_id: 'fonte-aberta', source_id: 'fonte-aberta',
    unit: 'u. teste/ano', reference_period: PERIOD, cartographic: false, national_total: false
  };
  return {
    version: 'teste',
    entries: [
      { ...site, id: 'alfa-fibra-x', metric: 'fibra_x', measure_type: 'nominal_site_capacity', value: 40 },
      { ...site, id: 'alfa-fibra-y', metric: 'fibra_y', measure_type: 'nominal_site_capacity', value: 60 },
      { ...site, id: 'beta-fibra-x', site: 'Planta Beta', latitude: -10, longitude: -20, coordinate_basis: 'locality_centroid', coordinate_precision: 'locality', metric: 'fibra_x', measure_type: 'reported_site_production', value: 50, unit: 'u. teste' },
      { ...site, id: 'gama-fibra-x', country: 'BBB', site: 'Planta Gama', latitude: 30, longitude: 40, metric: 'fibra_x', measure_type: 'nominal_site_capacity', value: 70 },
      { ...site, id: 'delta-outro-recurso', resource_id: 'poliester', country: 'CCC', site: 'Planta Delta', latitude: 50, longitude: 60, metric: 'fibra_z', measure_type: 'nominal_site_capacity', value: 80 }
    ]
  };
}

export function comparabilityAuditsCase() {
  return [
    {
      topic: 'auditoria-escopo',
      editorial_decision: 'Decisão inventada: não mapear.',
      matrix: [
        {
          country: 'AAA', period: PERIOD, period_type: 'calendar_year', publisher: 'Instituto Imaginário',
          statistical_origin: 'Levantamento inventado', comparability_note: 'Total e formas publicados.',
          recycled_scope_status: 'explicitly_includes_recycled',
          metrics: { polyester_total_kt: 100, polyester_filament_kt: 70, polyester_staple_kt: 20, nylon_total_kt: 10, cellulosic_fibres_kt: 5, chemical_fibres_total_kt: 115 },
          metric_notes: { polyester_filament_kt: 'Escopo inventado A.' }
        },
        {
          country: 'BBB', period: PERIOD, period_type: 'calendar_year', publisher: 'Escritório Imaginário',
          source_lineage_note: 'Linhagem inventada não confirmada.', comparability_note: 'Só as formas são publicadas.',
          recycled_scope_status: 'recycled_scope_not_separately_reported',
          metrics: { polyester_filament_kt: 0, polyester_staple_kt: null }
        }
      ],
      layer_assessment: [
        { proposed_layer: 'polyester_filament_production', status: 'blocked_for_map', reason: 'Escopos inventados diferentes.' },
        { proposed_layer: 'nylon_total_production', status: 'blocked_for_map', reason: 'Só um país fictício.' },
        { proposed_layer: 'cellulosic_total_production', status: 'blocked_for_map', reason: 'Definições inventadas diferentes.' }
      ]
    },
    {
      topic: 'auditoria-series-paralelas',
      editorial_decision: 'Decisão inventada: manter as duas séries.',
      matrix: [
        { country: 'CCC', period: FISCAL_PERIOD, period_type: 'financial_year', publisher: 'Associação Imaginária', series_scope: 'sector_composite', comparability_note: 'Universo amplo.', metrics: { polyester_filament_yarn_kt: 90, viscose_staple_fibre_kt: 8, viscose_filament_yarn_kt: 2 } },
        { country: 'CCC', period: FISCAL_PERIOD, period_type: 'financial_year', publisher: 'Escritório Imaginário', series_scope: 'registered_reporting_entities', provisional: true, comparability_note: 'Só entidades registradas.', metrics: { polyester_filament_yarn_kt: 30 } }
      ]
    },
    {
      topic: 'auditoria-de-outra-fibra',
      editorial_decision: 'Decisão inventada sobre outra fibra.',
      matrix: [{ country: 'DDD', period: PERIOD, period_type: 'calendar_year', publisher: 'Instituto Imaginário', metrics: { nylon_filament_kt: 6 } }]
    }
  ];
}

export function equivalentOverrideCase() {
  return {
    source_id: 'fonte-paga',
    compatibility: { status: 'equivalent', definition_match: true, unit_match: true, period_match: true, scope_match: true }
  };
}
