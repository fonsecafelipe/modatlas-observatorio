// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { selectSlice, admit, compareSlices, rankSlice, sumSlice, concentrationSlice, periodLabel, periodMatchesCalendar,
  siteAt, rowValue, REASONS, OPERATIONS, TOTAL_TOLERANCE } from '../src/slice.mjs';
import { UNITS, unitId, conversionFactor, methodFactorMatches } from '../src/units.mjs';
import { convertEdition, CONVERTER_VERSION } from '../src/package-converter.mjs';
import { checkPayload } from '../src/publication-gate.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { concentration, normalizeAbsolute, overlayBin } from '../src/logic.mjs';
import { polyester, silicon, totals, publishers, POLYESTER_PERIOD, year, series, pkg, source, row, WORLD } from '../fixtures/slice-cases.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = f => JSON.parse(readFileSync(root + f, 'utf8'));
const legacy = json('fixtures/packages/legacy.json');
const code = c => error => error.code === c;
const Y24 = { mode: 'common', ...year(2024) }, LATEST = { mode: 'latest' };
const one = (p, period = Y24) => selectSlice(p, { series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period });
const { index, packages: [pulp] } = await readRelease(root + 'fixtures/packages', 'demo-b');
const PULP = { series_id: 'demo-polpa', source_id: 'alfa', edition_id: 'ed-a', dimensions: { grade: 'demo', form: 'fibra' } };

test('recorte exige série, fonte, dimensões e período explícitos', () => {
  const pick = change => () => selectSlice(pulp, { ...PULP, period: Y24, ...change });
  assert.throws(pick({ series_id: 'x' }), code('SERIES'));
  assert.throws(pick({ source_id: undefined }), code('SOURCE_CHOICE'));
  assert.throws(pick({ dimensions: { grade: 'demo' } }), code('DIMENSION_CHOICE'));
  assert.throws(pick({ period: undefined }), code('PERIOD_CHOICE'));
  assert.throws(pick({ period: { mode: 'common' } }), code('PERIOD_CHOICE'));
  assert.throws(pick({ period: { mode: 'common', ...year(1999) } }), code('EMPTY'));
  // A segunda fonte concorrente nunca entra no recorte da primeira.
  assert.ok(selectSlice(pulp, { ...PULP, period: { mode: 'common', ...year(2023) } }).rows.every(r => r.source_id === 'alfa'));
});

test('ano civil, exercício fiscal e safra não se confundem', () => {
  const of = calendar => series('s', 'x', { calendar });
  const fiscal = { start: '2024-04-01', end: '2025-03-31' };
  assert.equal(periodLabel(of('civil'), year(2024)), '2024');
  assert.equal(periodLabel(of('fiscal'), fiscal), 'exercício fiscal 2024-25');
  assert.equal(periodLabel(of('crop'), { start: '2025-08-01', end: '2026-07-31' }), 'safra 2025-26');
  assert.equal(periodLabel(series('s', 'x', { frequency: 'monthly' }), { start: '2024-02-01', end: '2024-02-29' }), '2024-02');
  assert.equal(periodMatchesCalendar(of('civil'), fiscal), false);
  assert.equal(periodMatchesCalendar(of('fiscal'), { start: '2024-04-01', end: '2024-12-31' }), false);
  assert.equal(periodLabel(of('civil'), fiscal), '2024-04-01 a 2025-03-31');
  const p = totals({ XAA: 1 }); Object.assign(p.observations[0], fiscal);
  assert.deepEqual(admit(one(p, LATEST), 'map').reasons, ['PERIOD_CALENDAR']);
  assert.equal(admit(one(p, LATEST), 'table').allowed, true);
});

test('último dado disponível mostra o período de cada um e não alimenta soma, participação ou comparação', () => {
  const p = totals({ XAA: 50, XAC: [30, 2023], XAD: 10 }, 100);
  p.observations.push(row('demo-serie', 'unica', 'XAC', null)); // ausência mais nova não apaga o último valor
  const s = one(p, LATEST);
  assert.equal(s.mixed, true);
  assert.equal(rowValue(s.rows.find(r => r.entity.id === 'XAC')), 30);
  for (const op of ['sum', 'share', 'compare']) assert.ok(admit(s, op).reasons.includes('PERIOD_MIXED'), op);
  for (const op of ['table', 'map', 'rank']) assert.ok(admit(s, op).allowed && admit(s, op).notices.includes('PERIOD_MIXED'), op);
  assert.throws(() => sumSlice(s), code('PERIOD_MIXED'));
  assert.equal(one(p).rows.find(r => r.entity.id === 'XAC').status, 'not_available');
});

test('declaração da série é necessária e a evidência contrária prevalece', () => {
  const p = totals({ XAA: 5 });
  p.series[0].operations = [{ operation: 'table', allowed: true, reason: 'x' }, { operation: 'rank', allowed: false, reason: 'x' }];
  assert.deepEqual(admit(one(p), 'map').reasons, ['NOT_DECLARED']);
  assert.deepEqual(admit(one(p), 'rank').reasons, ['DECLARED_BLOCK']);
  const blocked = decision => { const q = totals({ XAA: 5 }, 5);
    q.evidence = [{ evidence_id: 'e', source_id: 'unica', edition_id: 'ed-a', theme_id: 'eletricidade', series_id: null, decision, reason: 'x' }];
    return OPERATIONS.filter(op => admit(one(q), op).reasons.includes('EVIDENCE_BLOCK')); };
  assert.deepEqual(blocked('blocked_for_map'), ['map', 'points']);
  assert.deepEqual(blocked('context_only'), OPERATIONS.filter(op => op !== 'table'));
  assert.deepEqual(blocked('supports_value'), []);
});

test('razão não se soma e unidade desconhecida não sustenta participação', () => {
  for (const [unit, reason] of [['%', 'UNIT_INTENSIVE'], ['gCO₂e/kWh', 'UNIT_INTENSIVE'], ['u. inventada', 'UNIT_UNKNOWN']]) {
    const s = one(totals({ XAA: 5, XAC: 4 }, 10, { unit }));
    assert.deepEqual(admit(s, 'sum').reasons, [reason]);
    assert.deepEqual(admit(s, 'share').reasons, [reason]);
    assert.equal(admit(s, 'rank').allowed, true);
  }
});

test('participação exige total da mesma fonte, positivo e não superado', () => {
  const why = (v, t) => admit(one(totals(v, t)), 'share').reasons;
  assert.deepEqual(why({ XAA: 5 }), ['TOTAL_MISSING']);
  assert.deepEqual(why({ XAA: 0 }, 0), ['TOTAL_INVALID']);
  assert.deepEqual(why({ XAA: 20 }, 10), ['TOTAL_EXCEEDED']);
  assert.deepEqual(why({ XAA: 100 * (1 + TOTAL_TOLERANCE / 2) }, 100), []);
  assert.deepEqual(why({ XAA: 60, XAC: 30 }, 100), []);
});

test('a participação e a interface aceitam o limite inclusivo de 0,5% e recusam o excesso', () => {
  for (const [second, allowed] of [[40.499, true], [40.5, true], [40.501, false]]) {
    const values = { XAA: 60, XAC: second };
    const slice = one(totals(values, 100));
    assert.equal(admit(slice, 'share').allowed, allowed, 'recorte ' + second);
    const layer = { coverage: { world_total: 100 }, values: {
      XAA: { value: 60, status: 'reported' }, XAC: { value: second, status: 'reported' }
    } };
    assert.equal(concentration(layer) !== null, allowed, 'interface ' + second);
  }
});

test('três maiores do mundo só com resíduo menor que o terceiro', () => {
  const c = (v, t) => concentrationSlice(one(totals(v, t)));
  assert.deepEqual(c({ XAA: 50, XAC: 30, XAD: 15 }, 100), { total: 100, residual: 5, top1: 50, top3: 95, reasons: [] });
  const open = c({ XAA: 50, XAC: 20, XAD: 5 }, 100);
  assert.equal(open.top1, 50); assert.equal(open.top3, null); assert.deepEqual(open.reasons, ['TOP_UNPROVEN']);
  assert.equal(c({ XAA: 10 }, 100).top1, null);
  assert.equal(c({ XAA: 60, XAC: 40 }, 100).top3, null, 'dois territórios não são três');
});

test('ranking e soma avisam que reúnem só os publicados', () => {
  const s = one(totals({ XAA: 5, XAC: 9, XAB: null }));
  assert.deepEqual(rankSlice(s).rows.map(r => r.entity.id), ['XAC', 'XAA']);
  assert.deepEqual(sumSlice(s), { notices: ['PARTIAL'], value: 14, count: 2 });
  assert.throws(() => sumSlice(one(totals({ XAA: null }))), code('NO_VALUES'));
});

test('poliéster: mesmo exercício e universos diferentes ficam lado a lado, sem soma nem comparação', () => {
  const p = polyester();
  const pick = (series_id, source_id, period = POLYESTER_PERIOD) => selectSlice(p, { series_id, source_id, edition_id: 'ed-a', period });
  const [sector, registered] = [pick('demo-pet-setor', 'associacao'), pick('demo-pet-registradas', 'ministerio')];
  assert.deepEqual(compareSlices(sector, registered), { comparable: false, reasons: ['DIFFERS_UNIVERSE'], notices: ['DIFFERENT_SOURCE'] });
  assert.deepEqual(compareSlices(sector, pick('demo-pet-civil', 'associacao', Y24)).reasons, ['DIFFERS_CALENDAR', 'DIFFERS_PERIOD']);
  assert.equal(compareSlices(sector, sector).comparable, true);

  const item = (id, series_id, source_id) => ({ id, label: 'Produção ' + source_id, as: 'detail', series_id, source_id, edition_id: 'ed-a', period: POLYESTER_PERIOD });
  const selection = [item('a', 'demo-pet-setor', 'associacao'), item('b', 'demo-pet-registradas', 'ministerio')];
  const out = convertEdition({ packages: [p], selection, legacy, publishers });
  assert.deepEqual(out.nationalDetails.XAA.map(d => [d.publisher_type, d.universe, d.value, d.revision_state]),
    [['sector_association', 'Setor composto fictício', 900, 'unspecified'], ['state', 'Entidades registradas fictícias', 300, 'provisional']]);
  assert.equal(new Set(out.nationalDetails.XAA.map(d => d.id)).size, 2);
  assert.deepEqual(out.tables[0].comparisons, [{ table_id: 'b', comparable: false, reasons: ['DIFFERS_UNIVERSE'], notices: ['DIFFERENT_SOURCE'] }]);
  assert.deepEqual(out.stages, []);
  assert.throws(() => convertEdition({ packages: [p], selection, legacy, publishers: [] }), code('PUBLISHER'));
});

test('silício: agregado é contexto, grau eletrônico é outra série e capacidade é da instalação', () => {
  const p = silicon();
  const pick = (series_id, source_id, period = Y24) => selectSlice(p, { series_id, source_id, edition_id: 'ed-a', period });
  const aggregate = pick('demo-si-agregado', 'geologia'), electronic = pick('demo-si-eletronico', 'fabricantes'), wafers = pick('demo-si-laminas', 'fabricantes');
  assert.deepEqual(OPERATIONS.filter(op => admit(aggregate, op).allowed), ['table']);
  assert.ok(compareSlices(aggregate, electronic).reasons.includes('DIFFERS_PRODUCT'));
  for (const op of ['map', 'rank', 'sum', 'share']) assert.ok(admit(wafers, op).reasons.includes('ENTITY_KIND'), op);
  assert.equal(admit(wafers, 'points').allowed, true);

  const site = p.entities.find(e => e.kind === 'site');
  assert.equal(siteAt(site, year(2022)).operator, 'Operadora um');
  assert.equal(siteAt(site, year(2023)), null, 'troca de operador no meio do ano');
  const item = { id: 'laminas', label: 'Lâminas', as: 'sites', series_id: 'demo-si-laminas', source_id: 'fabricantes', edition_id: 'ed-a',
    period: Y24, measure_type: 'nominal_site_capacity', coordinate_source: { source_id: 'geologia', edition_id: 'ed-a' } };
  const run = change => convertEdition({ packages: [p], selection: [{ ...item, ...change }], legacy });
  const [entry] = run({}).industrialEvidence;
  assert.deepEqual([entry.site_id, entry.producer, entry.latitude, entry.coordinate_source_id, entry.national_total], ['demo-fabrica', 'Operadora dois', -10.01, 'geologia', false]);
  assert.throws(() => run({ period: { mode: 'common', ...year(2023) } }), code('SITE_PERIOD'));
  assert.throws(() => run({ coordinate_source: undefined }), code('COORDINATE_SOURCE'));
  assert.throws(() => run({ measure_type: undefined }), code('MEASURE'));
});

test('celulose: o pacote real do ensaio vira tabela e o mapa continua bloqueado', () => {
  assert.equal(index.converter_version, CONVERTER_VERSION);
  const item = { id: 'polpa', label: 'Polpa', as: 'table', ...PULP, period: { mode: 'common', ...year(2023) } };
  const [table] = convertEdition({ packages: [pulp], selection: [item], legacy }).tables;
  assert.deepEqual(table.rows.map(r => [r.entity_id, r.mappable, r.value, r.status]),
    [['XAA', true, 1.25, 'reported'], ['XAB', false, 0, 'reported_zero'], ['XAC', true, null, 'not_available']]);
  assert.deepEqual([table.rows[0].original_value, table.rows[0].original_unit, table.unit, table.rows[0].source_flag_original], [1250, 'kg', 't', 'E']);
  assert.deepEqual([table.rows[0].value_origin, table.rows[0].upstream_value_origin], ['atlas_converted', 'estimated_by_source']);
  assert.deepEqual(table.operations.map.reasons, ['DECLARED_BLOCK']);
  assert.throws(() => convertEdition({ packages: [pulp], selection: [{ ...item, as: 'layer' }], legacy }), code('DECLARED_BLOCK'));
});

test('território sem polígono sai do mapa com aviso e permanece na tabela', () => {
  const p = structuredClone(pulp);
  p.series[0].operations = OPERATIONS.map(operation => ({ operation, allowed: true, reason: 'x' }));
  const out = convertEdition({ packages: [p], legacy, selection: [{ id: 'polpa', label: 'Polpa', as: 'layer', ...PULP, period: LATEST }] });
  const { resource_id, stage } = out.stages[0];
  assert.deepEqual([resource_id, stage.id, stage.metric], ['celulose-dissolvente', 'producao', 'dissolving_wood_pulp_production']);
  assert.deepEqual(Object.keys(stage.values).sort(), ['XAA', 'XAC']);
  assert.equal(stage.values.XAC.value, null);
  assert.deepEqual(stage.operations.map.notices.sort(), ['PERIOD_MIXED', 'TERRITORY_OFF_MAP']);
  assert.equal(stage.reference_period, '2024, com períodos anteriores indicados por território');
  assert.equal(stage.values.XAA.reference_period, '2024');
  assert.equal(stage.coverage.world_total, undefined);
  assert.ok(out.tables[0].rows.some(r => r.entity_id === 'XAB' && r.value === 0));
  const twice = ['a', 'b'].map(id => ({ id, label: 'x', as: 'layer', ...PULP, period: LATEST }));
  assert.throws(() => convertEdition({ packages: [p], legacy, selection: twice }), code('SOURCE_CHOICE'));
  assert.throws(() => convertEdition({ packages: [p], legacy, selection: [{ ...twice[0], source_id: 'beta', period: { mode: 'common', ...year(2023) } }] }), code('SOURCE_ROLE'));
});

test('camada convertida reproduz a participação calculada pela interface', () => {
  const p = totals({ XAA: 50, XAC: 30, XAD: 15 }, 100, { theme_id: 'eletricidade', indicator_id: 'electricity_generation', unit: 'TWh' });
  const [{ stage }] = convertEdition({ packages: [p], legacy, selection: [{ id: 'g', label: 'Geração', as: 'layer', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 }] }).stages;
  const c = concentration(stage);
  assert.deepEqual([c.top1, c.top3, c.proven3], [50, 95, true]);
});

test('a escala do mapa vem da grandeza da unidade, e não do indicador', () => {
  const stage = (values, unit) => convertEdition({ packages: [totals(values, undefined, { indicator_id: 'demo_inventado', unit })], legacy: [['eletricidade', 'camada', 'demo_inventado', 'energy_context']],
    selection: [{ id: 'x', label: 'X', as: 'layer', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 }] }).stages[0].stage;
  const zero = { ...row('demo-serie', 'unica', 'XAD', 0), status: 'reported_zero' };
  assert.deepEqual(stage({ XAA: 80, XAC: 25 }, '%').scale, { type: 'linear', domain: [0, 100] });
  // XAB não tem polígono, então o valor dele não define o fim da escala.
  for (const unit of ['gCO₂e/kWh', 'g CO₂/kWh', 'lb/acre']) assert.deepEqual(stage({ XAA: 640, XAB: 900, XAC: 32 }, unit).scale, { type: 'linear', domain: [0, 640] }, unit);
  for (const unit of ['TWh', 'kt', 'ha', 'u. inventada']) assert.deepEqual(stage({ XAA: 640, XAC: 32 }, unit).scale, { type: 'log1p' }, unit);
  // Sem valor acima de zero não há fim para a escala linear, e o zero continua na cor mais clara.
  const p = totals({ XAC: null }, undefined, { indicator_id: 'demo_inventado', unit: 'gCO₂e/kWh' });
  p.observations.push(zero);
  const empty = convertEdition({ packages: [p], legacy: [['eletricidade', 'camada', 'demo_inventado', 'energy_context']],
    selection: [{ id: 'x', label: 'X', as: 'layer', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 }] }).stages[0].stage;
  assert.deepEqual([empty.scale, normalizeAbsolute(0, empty, [0])], [{ type: 'log1p' }, 0]);
});

test('na escala linear, cada quarto da legenda vale 25 pontos percentuais', () => {
  const p = totals({ XAA: 25.6, XAC: 100.002, XAD: 86.9 }, undefined, { theme_id: 'eletricidade', indicator_id: 'renewable_share_electricity', unit: '%' });
  const [{ stage }] = convertEdition({ packages: [p], legacy, selection: [{ id: 'r', label: 'R', as: 'layer', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 }] }).stages;
  const values = Object.values(stage.values).map(v => v.value), at = iso => normalizeAbsolute(stage.values[iso].value, stage, values);
  assert.ok(Math.abs(at('XAA') - 0.256) < 1e-9);
  // Arredondamento da fonte pouco acima de 100% fica no limite.
  assert.equal(at('XAC'), 1);
  assert.deepEqual([10, 24.9, 25, 50, 75, 100].map(v => overlayBin(v, stage)), [1, 1, 2, 3, 4, 4]);
});

test('contexto global aceita só um agregado e nenhum território', () => {
  const p = totals({}, 100); p.sources[0].role = 'context';
  const item = { id: 'mundo', label: 'Mundo', as: 'context', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 };
  assert.equal(convertEdition({ packages: [p], legacy, selection: [item] }).globalContext[0].value, 100);
  const q = totals({ XAA: 1 }, 100); q.sources[0].role = 'context';
  assert.throws(() => convertEdition({ packages: [q], legacy, selection: [item] }), code('ENTITY_KIND'));
});

test('saída do conversor cabe na barreira de publicação, que ainda exige direitos', async () => {
  const demo = await loadDemoData(root);
  const p = polyester(), s = silicon();
  const base = { edition_id: 'ed-a' };
  const out = convertEdition({ packages: [p, s, pulp], legacy, publishers, selection: [
    { ...base, id: 'a', label: 'A', as: 'detail', series_id: 'demo-pet-setor', source_id: 'associacao', period: POLYESTER_PERIOD },
    { ...base, id: 'b', label: 'B', as: 'sites', series_id: 'demo-si-laminas', source_id: 'fabricantes', period: Y24, measure_type: 'nominal_site_capacity', coordinate_source: { source_id: 'geologia', edition_id: 'ed-a' } },
    { id: 'c', label: 'C', as: 'table', ...PULP, period: LATEST }] });
  const payload = buildPayload({ ...demo, nationalDetails: out.nationalDetails, industrialEvidence: { version: 'x', entries: out.industrialEvidence }, tables: out.tables });
  const inDemo = checkPayload(payload).map(e => e.rule);
  assert.ok(inDemo.length && inDemo.every(r => r === 'DEMO_SOURCE'), 'só a fonte é recusada; a estrutura é aceita');
  assert.equal(inDemo.length, 1 + 2 + 3);
  payload.tables[0].raw = 'x';
  assert.ok(checkPayload(payload).some(e => e.rule === 'UNDECLARED'));
  payload.catalog = { ...payload.catalog, demo_only: false }; delete payload.tables[0].raw;
  assert.ok(checkPayload(payload).some(e => e.rule === 'POLICY'));
});

test('unidades: nomes únicos, conversões conferidas e fator errado recusado', () => {
  const names = Object.entries(UNITS).flatMap(([id, u]) => [id, ...u.aliases]);
  assert.equal(new Set(names).size, names.length);
  assert.equal(unitId('mil t'), 'kt');
  assert.ok(Math.abs(conversionFactor('milhões lb', 'mil t') - 0.45359237) < 1e-12);
  assert.equal(conversionFactor('TWh', 'MW'), null);
  assert.equal(conversionFactor('g CO₂/kWh', 'gCO₂e/kWh'), null, 'CO₂ direto não é CO₂ equivalente');
  const m = { operation: 'divide', factor: 1000, input_unit: 'kg', output_unit: 't' };
  assert.equal(methodFactorMatches(m), true);
  assert.equal(methodFactorMatches({ ...m, operation: 'multiply' }), false);
  assert.equal(methodFactorMatches({ ...m, output_unit: 'MW' }), false);
  assert.equal(methodFactorMatches({ ...m, input_unit: 'u. inventada' }), null);
  for (const method of pulp.methods) assert.equal(methodFactorMatches(method), true);
  const wrong = structuredClone(pulp); wrong.methods[0].factor = 100;
  assert.throws(() => convertEdition({ packages: [wrong], selection: [], legacy }), code('UNIT_FACTOR'));
});

test('todo código de motivo tem texto, e todo texto é usado', () => {
  const src = readFileSync(root + 'src/slice.mjs', 'utf8');
  const body = src.slice(src.indexOf('export class SliceError'));
  const used = [...body.matchAll(/'([A-Z]+(?:_[A-Z]+)+)'/g)].map(m => m[1]).filter(c => !['DIFFERS_'].includes(c));
  const fields = [...body.matchAll(/: '([A-Z]+)'/g)].map(m => 'DIFFERS_' + m[1]);
  const thrownOnly = ['SOURCE_CHOICE', 'DIMENSION_CHOICE', 'PERIOD_CHOICE'];
  const expected = new Set([...used.filter(c => !thrownOnly.includes(c)), ...fields, 'PARTIAL']);
  assert.deepEqual([...expected].sort(), Object.keys(REASONS).sort());
});

// #7: o agregado "Outros" que a fonte publica para os países que não individualiza. Valores inventados.
const OTHER = { kind: 'global', id: 'outros' };
const withOther = (value = 30, extra = {}) => {
  const p = totals({ XAA: 70 }, 100, { indicator_id: 'electricity_generation', unit: 'TWh' });
  p.entities.push({ ...OTHER, name: 'Outros' });
  p.observations.push(row('demo-serie', 'unica', OTHER, value, { original_unit: 'TWh', ...extra }));
  return p;
};
const layered = (p, period = Y24) => convertEdition({ packages: [p], legacy,
  selection: [{ id: 'g', label: 'Geração', as: 'layer', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period }] });

test('Outros fica fora do mapa e do ranking, e o total mundial publicado continua o denominador', () => {
  // Com 70 + 30 = 100 e total publicado 100,4, o denominador é o publicado, e não a soma.
  const p = withOther();
  p.observations.find(x => x.entity.id === WORLD.id).original_value = 100.4;
  const result = layered(p), { stage } = result.stages[0];
  assert.deepEqual(Object.keys(stage.values), ['XAA']);
  assert.deepEqual([stage.coverage.has_other_aggregate, stage.coverage.other_value, stage.coverage.world_total], [true, 30, 100.4]);
  const inTable = result.tables[0].rows.find(x => x.entity_id === 'outros');
  assert.deepEqual([inTable.entity_kind, inTable.name, inTable.mappable, inTable.value], ['global', 'Outros', null, 30]);
  assert.deepEqual(rankSlice(one(p)).rows.map(x => x.entity.id), ['XAA']);
  const c = concentrationSlice(one(p));
  assert.equal(c.total, 100.4);
  // Outros segue no resíduo: não vira território e não muda o primeiro lugar.
  assert.ok(Math.abs(c.residual - 30.4) < 1e-9);
});

test('sem o total mundial, Outros não serve de denominador', () => {
  const p = withOther();
  p.observations = p.observations.filter(x => x.entity.id !== WORLD.id);
  assert.ok(admit(one(p), 'share').reasons.includes('TOTAL_MISSING'));
  assert.equal('world_total' in layered(p).stages[0].stage.coverage, false);
});

test('Outros sem valor publicado é anunciado sem número, e a série sem Outros não muda', () => {
  const p = withOther(null, { status: 'not_available', reason: 'Fictício.' }), { coverage } = layered(p).stages[0].stage;
  assert.deepEqual([coverage.has_other_aggregate, 'other_value' in coverage, coverage.world_total], [true, false, 100]);
  const plain = layered(totals({ XAA: 70 }, 100, { indicator_id: 'electricity_generation', unit: 'TWh' })).stages[0].stage.coverage;
  assert.deepEqual([plain.has_other_aggregate, 'other_value' in plain], [false, false]);
});

test('no último disponível, Outros de um período anterior sai do recorte', () => {
  const p = withOther();
  p.observations.push(row('demo-serie', 'unica', 'XAA', 80, { ...year(2025), original_unit: 'TWh' }),
    row('demo-serie', 'unica', WORLD, 110, { ...year(2025), original_unit: 'TWh' }));
  const result = layered(p, LATEST), { coverage } = result.stages[0].stage;
  assert.deepEqual([coverage.has_other_aggregate, 'other_value' in coverage, coverage.world_total], [false, false, 110]);
  assert.ok(result.tables[0].rows.every(x => x.entity_id !== 'outros'));
});

test('com países de períodos diferentes, Outros é anunciado sem número', () => {
  const p = withOther();
  p.observations.push(row('demo-serie', 'unica', 'XAC', 5, { ...year(2023), original_unit: 'TWh' }));
  const { coverage } = layered(p, LATEST).stages[0].stage;
  assert.deepEqual([coverage.has_other_aggregate, 'other_value' in coverage], [true, false]);
});

test('o total mundial não depende da ordem das linhas', () => {
  const p = withOther();
  p.observations.reverse();
  assert.equal(layered(p).stages[0].stage.coverage.world_total, 100);
});

test('Outros não vira contexto global', () => {
  const p = withOther();
  p.observations = p.observations.filter(x => x.entity.id === 'outros');
  p.sources[0].role = 'context';
  assert.throws(() => convertEdition({ packages: [p], legacy,
    selection: [{ id: 'c', label: 'Contexto', as: 'context', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 }] }), code('ENTITY_KIND'));
});

test('a edição com Outros passa pelos artefatos e pelo leitor, com o mesmo resultado do conversor', async () => {
  const p = withOther();
  Object.assign(p, { package_id: 'demo-outros', version: '1.0.0', state: 'synthetic' });
  const offered = [{ id: 'g', label: 'Geração', as: 'layer', series_id: 'demo-serie', source_id: 'unica', edition_id: 'ed-a', period: Y24 }];
  const rights = [{ id: 'demo-unica', source_id: 'unica', edition_id: 'ed-a', component: 'values', estado: 'verified_open',
    redistribution_allowed: true, commercial_use_allowed: true, derivatives_allowed: true }];
  const files = buildArtifacts({ releases: [{ index: { release_id: 'demo-o', contract_version: '0.1.0', converter_version: CONVERTER_VERSION,
    packages: [{ package_id: 'demo-outros', version: '1.0.0', manifest_sha256: '0'.repeat(64) }] }, packages: [p], offered }], rights, legacy });
  const reader = createReader({ fetchText: async name => files.get(name) });
  assert.deepEqual((await reader.read('demo-o', offered)).data, convertEdition({ packages: [p], selection: offered, legacy }));
});
