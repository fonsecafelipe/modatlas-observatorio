// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Cenários inventados da D04 no formato do contrato 0.1.0. Nenhum número, lugar ou instituição é real.
// Silício fica aqui, e não num pacote, porque o tema ainda não existe em resource-schema.json.
const all = ['table', 'map', 'rank', 'sum', 'share', 'compare', 'points'];
export const series = (series_id, theme_id, extra = {}) => ({ series_id, theme_id, indicator_id: 'demo_' + series_id.replaceAll('-', '_'),
  definition_version: '1.0.0', product: 'Produto fictício', process: 'Produção', unit: 'kt', basis: 'Massa fictícia',
  universe: 'Universo fictício', frequency: 'annual', calendar: 'civil', dimensions: [],
  operations: all.map(operation => ({ operation, allowed: true, reason: 'Exercício fictício' })), ...extra });
export const source = (source_id, role = 'canonical', extra = {}) => ({ source_id, edition_id: 'ed-a', product_id: 'produto-' + source_id,
  publisher: 'Instituto fictício ' + source_id, role, url: `https://${source_id}.invalid/demo`, accessed_at: '2026-01-15',
  locator: 'Tabela inventada', coverage: 'Universo fictício', rights: [{ component: 'values', rights_id: 'demo-' + source_id }], ...extra });
export const year = y => ({ start: `${y}-01-01`, end: `${y}-12-31` });
export const row = (series_id, source_id, entity, value, extra = {}) => ({ series_id, source_id, edition_id: 'ed-a',
  entity: typeof entity === 'string' ? { kind: 'territory', id: entity } : entity, ...year(2024), dimensions: {}, original_value: value,
  original_unit: 'kt', status: value === null ? 'not_available' : 'reported', flag: null, reason: value === null ? 'Sem informação fictícia' : null,
  origin: 'reported', revision_state: 'unspecified', transformation: null, correction: null, evidence_id: null, ...extra });
export const territories = [['XAA', true], ['XAB', false], ['XAC', true], ['XAD', true]].map(([id, mappable]) =>
  ({ kind: 'territory', id, name: 'Território fictício ' + id, mappable }));
export const WORLD = { kind: 'global', id: 'mundo-ficticio' };
export const pkg = parts => ({ series: [], sources: [], observations: [], methods: [], evidence: [], ...parts,
  entities: [...territories, { ...WORLD, name: 'Mundo fictício' }, ...(parts.entities ?? [])] });

const FISCAL = { start: '2024-04-01', end: '2025-03-31' };
// Mesmo território e mesmo exercício fiscal, universos diferentes.
export const polyester = () => {
  const common = { indicator_id: 'demo_polyester_filament', product: 'Filamento de poliéster fictício', calendar: 'fiscal' };
  const at = (s, src, v, extra) => row(s, src, 'XAA', v, { ...FISCAL, ...extra });
  return pkg({
    series: [series('demo-pet-setor', 'poliester', { ...common, universe: 'Setor composto fictício' }),
      series('demo-pet-registradas', 'poliester', { ...common, universe: 'Entidades registradas fictícias' }),
      series('demo-pet-civil', 'poliester', { ...common, universe: 'Setor composto fictício', calendar: 'civil' })],
    sources: [source('associacao', 'national_detail'), source('ministerio', 'national_detail')],
    observations: [at('demo-pet-setor', 'associacao', 900), at('demo-pet-registradas', 'ministerio', 300, { revision_state: 'provisional' }),
      row('demo-pet-civil', 'associacao', 'XAC', 700)]
  });
};
export const POLYESTER_PERIOD = { mode: 'common', ...FISCAL };
export const publishers = [{ source_id: 'associacao', publisher_type: 'sector_association', publisher_territory: 'XAA' },
  { source_id: 'ministerio', publisher_type: 'state', publisher_territory: 'XAA' }];

// Agregado com ferrossilício, grau eletrônico e capacidade de lâminas: três grandezas que não se substituem.
export const silicon = () => pkg({
  series: [series('demo-si-agregado', 'silicio', { product: 'Ferrossilício e silício metálico fictícios' }),
    series('demo-si-eletronico', 'silicio', { product: 'Polissilício eletrônico fictício', process: 'Purificação' }),
    series('demo-si-laminas', 'silicio', { product: 'Lâmina fictícia', process: 'Capacidade nominal', unit: 'lâminas/mês', basis: 'Capacidade instalada fictícia' })],
  sources: [source('geologia'), source('fabricantes')],
  observations: [row('demo-si-agregado', 'geologia', 'XAA', 50), row('demo-si-agregado', 'geologia', 'XAC', 20),
    row('demo-si-eletronico', 'fabricantes', 'XAA', 4),
    ...[2022, 2024].map(y => row('demo-si-laminas', 'fabricantes', { kind: 'site', id: 'demo-fabrica' }, 100, { ...year(y), original_unit: 'lâminas/mês' })),
    row('demo-si-laminas', 'fabricantes', { kind: 'site', id: 'demo-fabrica' }, 100, { ...year(2023), original_unit: 'lâminas/mês' })],
  evidence: [{ evidence_id: 'demo-agregado', source_id: 'geologia', edition_id: 'ed-a', theme_id: 'silicio', series_id: 'demo-si-agregado',
    decision: 'context_only', reason: 'Agregado fictício não isola o silício metálico.' }],
  entities: [{ kind: 'site', id: 'demo-fabrica', name: 'Fábrica fictícia', history: [
    { from: '2020-01-01', to: '2023-06-30', operator: 'Operadora um', territory: 'XAA', latitude: -10, longitude: -40, precision: 'locality' },
    { from: '2023-07-01', to: null, operator: 'Operadora dois', territory: 'XAA', latitude: -10.01, longitude: -40.02, precision: 'facility' }] }]
});

// Uma série territorial com total mundial, para as contas de participação.
export const totals = (values, total, extra = {}) => pkg({
  series: [series('demo-serie', 'eletricidade', extra)], sources: [source('unica')],
  observations: [...Object.entries(values).map(([id, v]) => (Array.isArray(v) ? row('demo-serie', 'unica', id, v[0], year(v[1])) : row('demo-serie', 'unica', id, v))),
    ...(total === undefined ? [] : [row('demo-serie', 'unica', WORLD, total)])]
});
