// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D07 (#74): ensaio do piloto da Ember com três camadas de eletricidade no contrato 0.2.0.
// Tudo é inventado: territórios, valores, fonte e licença. Nada aqui entra no build nem em fixtures/packages.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SOURCE = { source_id: 'demo-rede', edition_id: 'ed-2026' };
const year = y => ({ start: `${y}-01-01`, end: `${y}-12-31` });

const series = (series_id, indicator_id, product, unit, additive) => ({ series_id, theme_id: 'eletricidade', indicator_id,
  definition_version: '1.0.0', product, process: 'Geração', unit, basis: 'Geração anual fictícia', universe: 'Territórios fictícios',
  frequency: 'annual', calendar: 'civil', dimensions: [],
  operations: [['table', true], ['map', true], ['rank', true], ['sum', additive], ['share', false], ['compare', false]]
    .map(([operation, allowed]) => ({ operation, allowed, reason: 'Exercício fictício' })) });

const INTENSITY = series('demo-intensidade', 'electricity_carbon_intensity', 'Emissões por kWh fictícias', 'gCO₂e/kWh', false);
const SHARE = series('demo-renovaveis', 'renewable_share_electricity', 'Participação renovável fictícia', '%', false);
const GENERATION = series('demo-geracao', 'electricity_generation', 'Eletricidade gerada fictícia', 'TWh', true);

const row = (s, id, value, extra = {}) => ({ series_id: s.series_id, ...SOURCE, entity: { kind: 'territory', id }, ...year(2025),
  dimensions: {}, original_value: value, original_unit: s.unit,
  status: value === null ? 'not_available' : value === 0 ? 'reported_zero' : 'reported', flag: null,
  reason: value === null ? 'Sem informação fictícia' : null, origin: 'reported', revision_state: 'unspecified',
  transformation: null, correction: null, evidence_id: null, ...extra });

// Percentual publicado acima de 100, com as duas medidas iguais: o mapa usa a razão e a tabela guarda o original (D07).
const ratio = { evidence_id: 'demo-razao', transformation: { method_id: 'demo-razao', version: '1.0.0', value: 100, operands: {
  numerator: { indicator: 'Geração renovável fictícia', value: 42, unit: 'TWh' },
  denominator: { indicator: 'Geração total fictícia', value: 42, unit: 'TWh' } } } };

const rowsA = [
  row(INTENSITY, 'XAA', 310), row(INTENSITY, 'XAB', 25), row(INTENSITY, 'XAC', 640), row(INTENSITY, 'XAE', null),
  row(INTENSITY, 'XAD', 480, year(2024)),
  row(SHARE, 'XAA', 38.5), row(SHARE, 'XAB', 100.004, ratio), row(SHARE, 'XAC', 0, { evidence_id: 'demo-zero' }), row(SHARE, 'XAD', 12)
];
// A segunda edição corrige um valor e estreia a geração. Os demais registros são os mesmos.
const rowsB = [
  row(INTENSITY, 'XAA', 305, { revision_state: 'revised', correction: { previous_version: '1.0.0', previous_value: 310,
    previous_status: 'reported', reason: 'Revisão fictícia da fonte' } }),
  ...rowsA.slice(1), row(GENERATION, 'XAA', 900), row(GENERATION, 'XAB', 42), row(GENERATION, 'XAC', 77), row(GENERATION, 'XAD', 5)
];

const evidence = (evidence_id, reason) => ({ evidence_id, ...SOURCE, theme_id: 'eletricidade', series_id: SHARE.series_id,
  decision: 'supports_value', reason });
const common = {
  'sources.json': [{ ...SOURCE, product_id: 'demo-rede-anual', publisher: 'Observatório elétrico fictício', role: 'canonical',
    url: 'https://rede.invalid/anual', accessed_at: '2026-12-01', locator: 'Tabela inventada', coverage: 'Cinco territórios fictícios',
    rights: [{ component: 'values', rights_id: 'demo-rede' }] }],
  'entities.json': [['XAA', true], ['XAB', true], ['XAC', true], ['XAD', false], ['XAE', true]]
    .map(([id, mappable]) => ({ kind: 'territory', id, name: 'Território fictício ' + id, mappable })),
  'methods.json': [{ method_id: 'demo-razao', version: '1.0.0', operation: 'ratio', factor: 100, input_unit: 'TWh', output_unit: '%',
    precision: 3, tolerance: 0, missing: 'propagate_null' }],
  'evidence.json': [evidence('demo-razao', 'Geração renovável e total iguais na tabela inventada'), evidence('demo-zero', 'Zero explícito na tabela inventada')],
  'README.md': '# Eletricidade fictícia\n\nEnsaio do piloto. Nenhum valor é real.\n',
  'CHANGELOG.md': '# Alterações\n\nEnsaio fictício.\n'
};

export const EDITIONS = {
  'piloto-a': { version: '1.0.0', history: { debut_reason: 'Ensaio fictício do piloto' }, series: [INTENSITY, SHARE], rows: rowsA },
  'piloto-b': { version: '1.1.0', history: { previous: '1.0.0' }, series: [INTENSITY, SHARE, GENERATION], rows: rowsB }
};

export function writeDraft(dir, release) {
  const { version, history, series: list, rows } = EDITIONS[release];
  mkdirSync(dir, { recursive: true });
  const files = { ...common, 'series.json': list, 'observations.json': rows, 'draft.json': { package_id: 'demo-eletricidade', version, history,
    maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-01-15', contract_version: '0.2.0', state: 'synthetic' } };
  for (const [name, value] of Object.entries(files))
    writeFileSync(path.join(dir, name), typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
  return dir;
}

// Permissão simulada, válida só na pasta temporária do teste.
export const openRights = (change = {}) => [{ id: 'demo-rede', ...SOURCE, component: 'values', estado: 'verified_open', license_id: 'demo',
  license_url: 'https://rede.invalid/licenca', verified_at: '2026-12-01', redistribution_allowed: true, commercial_use_allowed: true,
  derivatives_allowed: true, attribution_required: true, evidence_url: 'https://rede.invalid/termos', notes: 'Permissão fictícia', ...change }];

const pick = (s, id, label) => ({ id, label, as: 'layer', series_id: s.series_id, ...SOURCE, dimensions: {}, period: { mode: 'common', ...year(2025) } });
export const LAYERS = {
  'intensidade-carbono': pick(INTENSITY, 'intensidade', 'Intensidade de carbono fictícia'),
  renovaveis: pick(SHARE, 'renovaveis', 'Participação renovável fictícia'),
  geracao: pick(GENERATION, 'geracao', 'Geração fictícia')
};

// Seleção no formato do contrato 0.4.0: camada de cada série e crédito da fonte guardados na edição.
// A participação renovável tem valor calculado, então a nota dela é obrigatória.
const STAGE_TYPE = { 'intensidade-carbono': 'energy_context', renovaveis: 'energy_context', geracao: 'energy_context' };
export const selectionFile = (stages = Object.keys(LAYERS), change = {}) => ({
  selections: stages.map(stage_id => ({ ...LAYERS[stage_id], layer: { resource_id: 'eletricidade', stage_id, stage_type: STAGE_TYPE[stage_id] } })),
  publishers: [],
  credits: [{ ...SOURCE, component: 'values', text: 'Observatório elétrico fictício, edição 2026, licença fictícia. Recorte de 2025 pelo ModAtlas.',
    ...(stages.includes('renovaveis') ? { notes: [{ series_id: SHARE.series_id, text: 'Na participação renovável fictícia, um valor é calculado pelo ModAtlas.' }] } : {}) }],
  ...change
});
