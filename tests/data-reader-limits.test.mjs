// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: componentes além dos valores, paridade fora das camadas e entradas que não podem escapar sem código.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { createReader } from '../src/data-reader.mjs';
import { convertEdition, CONVERTER_VERSION } from '../src/package-converter.mjs';
import { openRights } from '../fixtures/pilot-ember.mjs';
import { pkg, polyester, publishers, POLYESTER_PERIOD, row, series, silicon, source, year } from '../fixtures/slice-cases.mjs';

const legacy = JSON.parse(readFileSync(new URL('../fixtures/packages/legacy.json', import.meta.url), 'utf8'));
const code = c => e => e.code === c;
const Y24 = { mode: 'common', ...year(2024) };
const GEO = { source_id: 'geologia', edition_id: 'ed-a' };
const LAMINAS = { id: 'laminas', label: 'Lâminas', as: 'sites', series_id: 'demo-si-laminas', source_id: 'fabricantes', edition_id: 'ed-a',
  dimensions: {}, period: Y24, measure_type: 'nominal_site_capacity', coordinate_source: GEO };
const ELECTRONIC = { id: 'eletronico', label: 'Eletrônico', as: 'table', series_id: 'demo-si-eletronico', source_id: 'fabricantes', edition_id: 'ed-a',
  dimensions: {}, period: Y24 };
const PET = { id: 'pet', label: 'PET', as: 'detail', series_id: 'demo-pet-setor', source_id: 'associacao', edition_id: 'ed-a', dimensions: {}, period: POLYESTER_PERIOD };

const grant = (source_id, component = 'values', change = {}) => ({ ...openRights()[0], id: `demo-${source_id}${component === 'values' ? '' : '-' + component}`,
  source_id, edition_id: 'ed-a', component, ...change });
const rights = (change = {}) => [grant('geologia'), grant('fabricantes'), grant('associacao'), grant('ministerio'),
  grant('geologia', 'coordinates', change)];
const owned = (package_id, p) => ({ ...p, package_id, state: 'synthetic' });
const release = (packages, offered, extra = {}) => ({ packages, offered, index: { release_id: 'demo-x', contract_version: '0.2.0',
  converter_version: CONVERTER_VERSION, packages: packages.map(p => ({ package_id: p.package_id, version: '1.0.0', manifest_sha256: 'x' })), ...extra } });
const build = (r, extra = {}) => buildArtifacts({ releases: [r], rights: rights(), legacy, publishers, ...extra });
const readerOf = files => createReader({ fetchText: async p => { if (!files.has(p)) throw new Error('404'); return files.get(p); } });
const all = files => [...files.values()].join('');

test('instalações e detalhes de dois pacotes saem iguais ao conversor, com só os pacotes usados', async () => {
  const packages = [owned('demo-silicio', silicon()), owned('demo-pet', polyester())], offered = [LAMINAS, ELECTRONIC, PET];
  const reader = readerOf(build(release(packages, offered)));
  assert.deepEqual((await reader.read('demo-x', offered)).data, convertEdition({ packages, selection: offered, legacy, publishers }));
  assert.deepEqual((await reader.read('demo-x', [PET])).packages.map(p => p.package_id), ['demo-pet']);
});

test('coordenadas sem permissão da própria fonte impedem gerar os pontos', () => {
  const r = release([owned('demo-silicio', silicon())], [LAMINAS]);
  for (const change of [{ estado: 'restricted', redistribution_allowed: false }, { derivatives_allowed: false }]) {
    assert.throws(() => build(r, { rights: rights(change) }), code('BLOCKED'));
  }
  assert.throws(() => build(r, { rights: rights().slice(0, -1) }), code('BLOCKED'));
});

test('instalação oferecida só como tabela não leva coordenadas para artefato algum', async () => {
  const table = { ...LAMINAS, as: 'table' };
  delete table.coordinate_source;
  const files = build(release([owned('demo-silicio', silicon())], [table]), { rights: rights({ estado: 'restricted', redistribution_allowed: false }) });
  assert.ok(!all(files).includes('-10.01') && !all(files).includes('-40.02'));
  assert.equal((await readerOf(files).read('demo-x', [table])).data.tables[0].operations.points.allowed, false);
});

test('a fonte das coordenadas e a medida vêm do catálogo, não de quem chama', async () => {
  const reader = readerOf(build(release([owned('demo-silicio', silicon())], [LAMINAS])));
  const { data } = await reader.read('demo-x', [{ ...LAMINAS, measure_type: 'reported_site_production', coordinate_source: { source_id: 'qualquer', edition_id: 'ed-z' } }]);
  assert.deepEqual([data.industrialEvidence[0].measure_type, data.industrialEvidence[0].coordinate_source_id], ['nominal_site_capacity', 'geologia']);
  const catalog = (await reader.catalog('demo-x')).data.selections[0];
  assert.deepEqual([catalog.measure_type, catalog.coordinate_source], ['nominal_site_capacity', GEO]);
});

test('o catálogo lista só os períodos das dimensões da seleção', async () => {
  const p = owned('demo-dim', pkg({ series: [series('demo-dim', 'eletricidade', { dimensions: ['g'] })], sources: [source('geologia')],
    observations: [row('demo-dim', 'geologia', 'XAA', 1, { dimensions: { g: 'x' } }), row('demo-dim', 'geologia', 'XAA', 2, { ...year(2030), dimensions: { g: 'y' } })] }));
  const item = { id: 'x', label: 'X', as: 'table', series_id: 'demo-dim', source_id: 'geologia', edition_id: 'ed-a', dimensions: { g: 'x' }, period: Y24 };
  const { data } = await readerOf(build(release([p], [item]))).catalog('demo-x');
  assert.deepEqual(data.selections[0].periods, [year(2024)]);
});

test('oferta que o conversor recusa não gera artefato', () => {
  const r = release([owned('demo-silicio', silicon())], [{ ...ELECTRONIC, as: 'layer' }]);
  assert.throws(() => build(r), e => typeof e.code === 'string');
});

test('chaves que colidem, conversor diferente e série em dois pacotes são recusados', async () => {
  const clash = owned('demo-clash', pkg({ series: [series('a--b', 'eletricidade'), series('a', 'eletricidade')],
    sources: [source('c'), source('b--c')], observations: [row('a--b', 'c', 'XAA', 1), row('a', 'b--c', 'XAA', 2)] }));
  const pick = (id, series_id, source_id) => ({ id, label: id, as: 'table', series_id, source_id, edition_id: 'ed-a', dimensions: {}, period: Y24 });
  assert.throws(() => build(release([clash], [pick('um', 'a--b', 'c'), pick('dois', 'a', 'b--c')]), { rights: [grant('c'), grant('b--c')] }), code('SELECTION'));
  const silicio = owned('demo-silicio', silicon());
  assert.throws(() => build(release([silicio], [ELECTRONIC], { converter_version: '9.0.0' })), code('CONVERTER'));
  assert.throws(() => build(release([silicio, owned('demo-copia', silicon())], [ELECTRONIC])), code('SERIES'));
  const files = build(release([silicio], [ELECTRONIC]));
  const catalog = JSON.parse(files.get('demo-x/catalog.json'));
  files.set('demo-x/catalog.json', JSON.stringify({ ...catalog, converter_version: '9.0.0' }));
  files.set('releases.json', JSON.stringify({ active: null, releases: { 'demo-x': { catalog_sha256: await sha(files.get('demo-x/catalog.json')) } } }));
  await assert.rejects(readerOf(files).read('demo-x', [ELECTRONIC]), code('CONVERTER'));
});

test('índice inválido, nomes de protótipo e seleção malformada saem com código', async () => {
  for (const text of ['{', '<!doctype html>', 'null', '[]', '{}', '{"active":null,"releases":{"demo-x":null}}', '{"active":"demo-y","releases":{}}']) {
    await assert.rejects(readerOf(new Map([['releases.json', text]])).catalog('demo-x'), code('INTEGRITY'), text);
  }
  const files = build(release([owned('demo-silicio', silicon())], [ELECTRONIC], { release_id: 'constructor' }));
  assert.equal((await readerOf(files).catalog('constructor')).data.selections.length, 1);
  const reader = readerOf(build(release([owned('demo-silicio', silicon())], [ELECTRONIC])));
  await assert.rejects(reader.catalog('toString'), code('RELEASE_UNKNOWN'));
  for (const bad of [undefined, 'x', [null]]) await assert.rejects(reader.read('demo-x', bad), code('SELECTION'));
});

async function sha(text) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}

test('o catálogo devolve escolhas que a leitura aceita, só com os períodos oferecidos', async () => {
  const offered = [LAMINAS, { ...LAMINAS, id: 'laminas-2022', period: { mode: 'common', ...year(2022) } }];
  const reader = readerOf(build(release([owned('demo-silicio', silicon())], offered)));
  const { selections } = (await reader.catalog('demo-x')).data;
  assert.deepEqual(selections.map(s => s.periods), [[year(2024)], [year(2022)]]);
  assert.equal((await reader.read('demo-x', selections)).data.industrialEvidence.length, 2);
  await assert.rejects(reader.read('demo-x', [{ ...LAMINAS, period: { mode: 'common', ...year(2023) } }]), code('PERIOD_CHOICE'));
});

test('curadoria que não admite pontos também tira as coordenadas dos artefatos', () => {
  const p = silicon();
  p.evidence.push({ ...p.evidence[0], evidence_id: 'demo-sem-ponto', source_id: 'fabricantes', series_id: 'demo-si-laminas', decision: 'blocked_for_map' });
  const files = build(release([owned('demo-silicio', p)], [LAMINAS]));
  assert.ok(!all(files).includes('-10.01') && !all(files).includes('-10,') && !all(files).includes('facility"'));
});

test('sem fonte de coordenadas, a instalação barrada pela curadoria sai sem local e não impede a edição', () => {
  const p = silicon(), { coordinate_source, ...item } = LAMINAS;
  p.evidence.push({ ...p.evidence[0], evidence_id: 'demo-sem-ponto', source_id: 'fabricantes', series_id: 'demo-si-laminas', decision: 'blocked_for_map' });
  assert.ok(!all(build(release([owned('demo-silicio', p)], [item]))).includes('-10.01'));
});

test('valores de fonte não oferecida e precisão retirada não vão para artefato algum', () => {
  const p = silicon();
  p.sources.push(source('outra'));
  p.observations.push(row('demo-si-eletronico', 'outra', 'XAA', 987654));
  const table = { ...LAMINAS, as: 'table' };
  delete table.coordinate_source;
  const text = all(build(release([owned('demo-silicio', p)], [ELECTRONIC, table])));
  for (const hidden of ['987654', 'outra.invalid', 'locality', 'facility']) assert.ok(!text.includes(hidden), hidden);
});

test('um pacote não fictício entre vários impede gerar', () => {
  const real = { ...owned('demo-pet', polyester()), state: 'scientific' };
  assert.throws(() => build(release([owned('demo-silicio', silicon()), real], [ELECTRONIC])), code('BLOCKED'));
});

test('metadata recusa fonte não oferecida e dimensões nulas saem com código', async () => {
  const reader = readerOf(build(release([owned('demo-silicio', silicon())], [ELECTRONIC])));
  await assert.rejects(reader.metadata('demo-x', 'demo-si-eletronico', 'geologia', 'ed-a'), code('SOURCE_CHOICE'));
  await assert.rejects(reader.read('demo-x', [{ ...ELECTRONIC, dimensions: null }]), code('SELECTION'));
});

test('o estado do pacote chega do manifesto até a trava', async () => {
  const { packages } = await readRelease('fixtures/packages', 'demo-b');
  assert.equal(packages[0].state, 'synthetic');
});

// Três instalações: X só em 2023, Y muda de operador no meio de 2023, Z só em 2024.
function plants() {
  const at = (from, to, latitude) => ({ from, to, operator: 'Operadora fictícia', territory: 'XAA', latitude, longitude: latitude, precision: 'facility' });
  const plant = (id, history) => ({ kind: 'site', id, name: 'Fábrica ' + id, history });
  const value = (id, y, extra = {}) => row('demo-si-laminas', 'fabricantes', { kind: 'site', id }, 100, { ...year(y), original_unit: 'lâminas/mês', ...extra });
  const p = silicon();
  p.entities = [...p.entities.filter(e => e.kind !== 'site'), plant('x', [at('2020-01-01', null, 11)]),
    plant('y', [at('2020-01-01', '2023-06-30', 12), at('2023-07-01', null, 13)]), plant('z', [at('2020-01-01', null, 14)])];
  p.observations = [...p.observations.filter(r => r.series_id !== 'demo-si-laminas'), value('x', 2023), value('y', 2023), value('y', 2024), value('z', 2024)];
  return p;
}

test('no último período, cada instalação mantém as coordenadas que a edição pode publicar', async () => {
  const packages = [owned('demo-silicio', plants())], latest = [{ ...LAMINAS, period: { mode: 'latest' } }];
  const files = build(release(packages, latest));
  const { data } = await readerOf(files).read('demo-x', latest);
  assert.deepEqual(data, convertEdition({ packages, selection: latest, legacy, publishers }));
  assert.deepEqual(data.industrialEvidence.map(e => e.latitude).sort(), [11, 13, 14]);
});

test('a fonte das coordenadas acompanha as dimensões da oferta, sem ambiguidade', async () => {
  const p = silicon();
  p.series.find(s => s.series_id === 'demo-si-laminas').dimensions = ['m'];
  const sites = p.observations.filter(r => r.series_id === 'demo-si-laminas');
  p.observations.push(...sites.map(r => ({ ...r, dimensions: { m: 'b' } })));
  for (const r of sites) r.dimensions = { m: 'a' };
  p.sources.push(source('mapa'));
  const offer = (m, id) => ({ ...LAMINAS, id: m, dimensions: { m }, coordinate_source: { source_id: id, edition_id: 'ed-a' } });
  const offered = [offer('a', 'geologia'), offer('b', 'mapa')], packages = [owned('demo-silicio', p)];
  const granted = { rights: [...rights(), grant('mapa', 'coordinates')] };
  const reader = readerOf(build(release(packages, offered), granted));
  assert.deepEqual((await reader.read('demo-x', [offered[1]])).data, convertEdition({ packages, selection: [offered[1]], legacy, publishers }));
  await assert.rejects(reader.read('demo-x', [offer('c', 'mapa')]), code('DIMENSION_CHOICE'));
  assert.throws(() => build(release(packages, [offered[0], { ...offer('a', 'mapa'), id: 'outra' }]), granted), code('SELECTION'));
});

test('metadata compara série, fonte e edição, não só o nome do artefato', async () => {
  const p = owned('demo-clash', pkg({ series: [series('a--b', 'eletricidade')], sources: [source('c')], observations: [row('a--b', 'c', 'XAA', 1)] }));
  const item = { id: 'um', label: 'Um', as: 'table', series_id: 'a--b', source_id: 'c', edition_id: 'ed-a', dimensions: {}, period: Y24 };
  const reader = readerOf(build(release([p], [item]), { rights: [grant('c')] }));
  await assert.rejects(reader.metadata('demo-x', 'a', 'b--c', 'ed-a'), code('SERIES'));
});

// Achados da revisão cega do PR #127.
test('último período mantém a ordem do conversor quando a linha antiga não sai da edição', async () => {
  const at = (id, y) => row('demo-ordem', 'geologia', id, y, year(y));
  const packages = [owned('demo-ordem', pkg({ series: [series('demo-ordem', 'eletricidade')], sources: [source('geologia')],
    observations: [at('XAA', 2022), at('XAC', 2024), at('XAA', 2024)] }))];
  const item = { id: 'x', label: 'X', as: 'table', series_id: 'demo-ordem', source_id: 'geologia', edition_id: 'ed-a', dimensions: {} };
  const offered = [{ ...item, period: { mode: 'latest' } }, { ...item, id: 'y', period: Y24 }];
  const reader = readerOf(build(release(packages, offered)));
  for (const selection of [offered, [offered[0]], [offered[1]]]) {
    assert.deepEqual((await reader.read('demo-x', selection)).data, convertEdition({ packages, selection, legacy, publishers }));
  }
});

test('o mesmo ponto não sai com duas fontes de coordenadas, ainda que os períodos pedidos difiram', () => {
  const p = silicon();
  p.sources.push(source('mapa'));
  const other = { ...LAMINAS, id: 'outra', period: { mode: 'latest' }, coordinate_source: { source_id: 'mapa', edition_id: 'ed-a' } };
  assert.throws(() => build(release([owned('demo-silicio', p)], [LAMINAS, other]), { rights: [...rights(), grant('mapa', 'coordinates')] }), code('SELECTION'));
});

test('local, operador e evidência de período não oferecido ficam fora dos artefatos', () => {
  const p = silicon(), proof = { ...p.evidence[0], source_id: 'fabricantes', series_id: 'demo-si-laminas', decision: 'supports_value' };
  p.evidence.push({ ...proof, evidence_id: 'velha', reason: 'Prova de 2022' }, { ...proof, evidence_id: 'nova', reason: 'Prova de 2024' });
  for (const r of p.observations.filter(r => r.series_id === 'demo-si-laminas')) r.evidence_id = { 2022: 'velha', 2024: 'nova' }[r.start.slice(0, 4)] ?? null;
  const text = all(build(release([owned('demo-silicio', p)], [LAMINAS])));
  for (const hidden of ['Operadora um', '"latitude":-10,', 'Prova de 2022']) assert.ok(!text.includes(hidden), hidden);
  for (const shown of ['Operadora dois', '-10.01', 'Prova de 2024']) assert.ok(text.includes(shown), shown);
});

test('as coordenadas de uma série não passam para outra oferecida só como tabela', async () => {
  const p = silicon(), base = p.series.find(s => s.series_id === 'demo-si-laminas');
  p.series.push({ ...base, series_id: 'demo-si-outra' });
  p.observations.push(...p.observations.filter(r => r.series_id === base.series_id).map(r => ({ ...r, series_id: 'demo-si-outra' })));
  const { coordinate_source, measure_type, ...item } = LAMINAS, table = { ...item, id: 'outra', as: 'table', series_id: 'demo-si-outra' };
  const files = build(release([owned('demo-silicio', p)], [LAMINAS, table])), reader = readerOf(files);
  assert.ok(!files.get('demo-x/observations/demo-si-outra--fabricantes--ed-a.json').includes('-10.01'));
  for (const selection of [[LAMINAS, table], [table, LAMINAS]]) {
    const { data } = await reader.read('demo-x', selection);
    assert.equal(data.industrialEvidence[0].latitude, -10.01);
    assert.equal(data.tables.find(x => x.id === 'outra').operations.points.allowed, false);
  }
});

test('duas ofertas de pontos da mesma série mantêm cada local na leitura conjunta', async () => {
  const p = silicon(), packages = [owned('demo-silicio', p)];
  const offered = [LAMINAS, { ...LAMINAS, id: 'antes', period: { mode: 'common', ...year(2022) } }];
  const { data } = await readerOf(build(release(packages, offered))).read('demo-x', offered);
  assert.deepEqual(data, convertEdition({ packages, selection: offered, legacy, publishers }));
  assert.deepEqual(data.industrialEvidence.map(x => x.latitude), [-10.01, -10]);
});
