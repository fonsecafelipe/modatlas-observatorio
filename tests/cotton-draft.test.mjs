// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #7: leitura da circular do algodão para rascunho de pacote. O arquivo, as tabelas e os valores são inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODES, cottonDraft, FACTOR, parseCotton, RIGHT, writeCottonDraft } from '../scripts/cotton-draft.mjs';
import { cottonPage } from '../scripts/cotton-page.mjs';
import { COTTON_RELEASE, EDITION_TEXTS, editionPayload } from '../scripts/edition-texts.mjs';
import { packageFolder } from '../scripts/package-folders.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { generateRelease } from '../src/package-store.mjs';
import { editionTemplate } from '../src/edition-notices.mjs';
import { conversionFactor } from '../src/units.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const converted = bales => Number((bales * FACTOR).toFixed(1));
const all = Object.entries(CODES).sort(([, a], [, b]) => (a < b ? -1 : 1));
// 64 produtores (a Indonésia só consome) e 10 consumidores, com os nomes como a circular escreve.
const producers = all.filter(([, id]) => id !== 'IDN');
const CONSUMERS = ['China', 'India', 'Pakistan', 'Vietnam', 'Bangladesh', 'Turkey', 'Uzbekistan', 'Brazil', 'Indonesia', 'United States'];
const BY_NAME = Object.fromEntries(all);
const YEARS = '2022/23   2023/24   2024/25   2025/26   Nov 2026/27   Dec 2026/27';
const thousands = n => n.toLocaleString('en-US');

// Os totais são os inventados como publicados, e não a soma das linhas.
function tables(change = () => {}) {
  const made = Object.fromEntries(producers.map(([name], i) => [name, i + 1]));
  const bales = Object.fromEntries(CONSUMERS.map((name, i) => [name, 5000 + i * 100]));
  const d = { made, bales, outros: 700, madeTotal: 9999, useTotal: 18888, uses: {} };
  change(d);
  const block = (label, rows) => `${label}\n` + rows.map(([name, n]) => `\n${name}   1   2   3   ${thousands(n)}   5   6`).join('\n');
  const summary = (unit, rows, total) => `(${unit})\n ${YEARS}\n${block('Production', [['China', d.summaryMade ?? d.made.China]])}\n Total 1 2 3 ${thousands(d.summaryTotal ?? d.madeTotal)} 5 6\n${block('Domestic Use', rows)}\n Total 1 2 3 ${thousands(total)} 5 6\nImports\n`;
  const names = [...new Set([...Object.keys(d.made), ...Object.keys(d.bales)])];
  const line = name => {
    const use = d.uses[name] ?? (name in d.bales ? Math.round(converted(d.bales[name])) : 0);
    return `${name}   7   ${thousands(d.made[name] ?? 0)}   0   ${thousands(use)}   -3   0   1`;
  };
  const closed = d.balesTotal ?? Object.values(d.bales).reduce((a, b) => a + b, d.outros);
  return { fardos: summary('1000 Bales', [...Object.entries(d.bales), ['Other', d.outros]], closed),
    resumo: summary('1000 MT', [['China', 1]], d.useTotal),
    paises: `Table 06A 2025/26\n(1,000 Metric Tons)\n Country Area Production\n${names.map(line).join('\n\n')}\nWorld\nWorld   1   ${thousands(d.madeTotal)}   1   ${thousands(d.worldUse ?? d.useTotal)}   -4   1   1\n` };
}
const FILE = Buffer.from('circular inventada'), SHA = createHash('sha256').update(FILE).digest('hex');
function source(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'modatlas-circular-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'cotton.pdf');
  writeFileSync(file, FILE);
  return file;
}
const build = (t, change) => cottonDraft({ root, file: source(t), sha256: SHA, read: async () => tables(change) });
const data = (draft, name) => JSON.parse(draft.files[name]);

test('só a circular conferida é aceita', async t => {
  await assert.rejects(cottonDraft({ root, file: source(t), read: async () => tables() }), /não é a circular de dezembro de 2026/);
});

test('o fator é o da unidade registrada', () => {
  assert.equal(FACTOR, 0.2177243376);
  assert.ok(Math.abs(FACTOR / (conversionFactor('bale_480lb', 'mil t') * 1000) - 1) < 1e-12);
  assert.equal(new Set(Object.values(CODES)).size, 65);
});

test('produção sai como publicada, e consumo, nos fardos lidos com a conversão e a evidência', async t => {
  const draft = await build(t), rows = data(draft, 'observations.json');
  assert.deepEqual(draft.counts, { 'algodao-producao': 64, 'algodao-mill-use': 10 });
  const at = (series, id) => rows.find(r => r.series_id === series && r.entity.id === id);
  const [name, id] = producers[0], made = at('algodao-producao', id), used = at('algodao-mill-use', 'CHN');
  assert.equal(name in BY_NAME, true);
  assert.deepEqual([made.original_value, made.original_unit, made.transformation, made.evidence_id], [1, 'mil t', null, null]);
  assert.deepEqual([used.original_value, used.original_unit, used.transformation.value, used.evidence_id],
    [5000, 'mil fardos de 480 lb', converted(5000), 'conversao-de-fardos']);
  assert.match(data(draft, 'evidence.json')[0].reason, /lidos em mil fardos de 480 lb na Tabela 02 e convertidos/);
  for (const [series, total] of [['algodao-producao', 9999], ['algodao-mill-use', 18888]]) {
    assert.deepEqual([at(series, 'mundo').original_value, at(series, 'mundo').original_unit, at(series, 'mundo').transformation], [total, 'mil t', null]);
  }
  assert.ok(rows.every(r => r.origin === 'estimated_by_source' && r.revision_state === 'unspecified' && r.edition_id === 'ed-2026-12'));
  const others = rows.filter(r => r.entity.id === 'outros');
  assert.deepEqual(others.map(r => [r.series_id, r.entity.kind, r.original_value, r.original_unit, r.transformation.value, r.evidence_id]),
    [['algodao-mill-use', 'global', 700, 'mil fardos de 480 lb', converted(700), 'conversao-de-fardos']]);
  assert.equal(rows.filter(r => r.original_value === 700).length, 1, 'o agregado não vira país nem total');
  const [sourced] = data(draft, 'sources.json');
  assert.match(sourced.locator, /dezembro de 2026, Tabelas 06A \(pp\. 24 a 27\), 02 \(p\. 10\) e 01 \(p\. 9\)/);
  assert.deepEqual(sourced.rights, [{ component: 'values', rights_id: RIGHT }]);
  assert.doesNotMatch(Object.values(draft.files).join(''), /agosto de 2026/);
  const { credits: [credit] } = draft.selection;
  assert.ok(sourced.url.endsWith('/2026-12/cotton.pdf') && credit.text.includes(`(${sourced.url}), edição de dezembro de 2026`));
  const estimate = 'Os valores são estimativas do USDA, e edições posteriores podem trazer revisões.';
  assert.ok(credit.text.endsWith(`ModAtlas. ${estimate}`) && credit.text.split(estimate).length === 2);
  assert.ok(credit.notes.every(n => !n.text.includes('estimativas')));
  assert.deepEqual(data(draft, 'series.json').map(s => s.operations.filter(o => !o.allowed).map(o => o.operation)), [['compare'], ['compare']]);
  const twice = tables();
  assert.throws(() => parseCotton({ ...twice, fardos: twice.fardos.replace(/\nIndia [^\n]+/, x => x + x) }), /Linha repetida no bloco Domestic Use/);
  await assert.rejects(writeCottonDraft(path.join(root, 'dist/algodao'), draft), /só dentro de local/);
  await assert.rejects(writeCottonDraft(tmpdir(), draft), /já existe/);
});

test('cabeçalho, cobertura, linha ou total diferentes interrompem, sem mostrar valores', async t => {
  const cases = [[d => { delete d.made[producers[0][0]]; }, /Número de países/], [d => { d.made.Atlantis = 5; }, /País sem código: Atlantis/],
    [d => { delete d.bales.China; }, /Número de países/], [d => { d.uses.China = 1; }, /entre as Tabelas 02 e 06A: China/],
    [d => { d.worldUse = 1; }, /difere do total da Tabela 01/], [d => { d.useTotal = 0; }, /Valor inválido/],
    [d => { d.outros = 0; }, /Valor inválido/], [d => { d.balesTotal = 1; }, /não fecham com o total da Tabela 02/], [d => { d.summaryMade = 1; }, /entre as Tabelas 01 e 06A: China/], [d => { d.summaryTotal = 1; }, /entre as Tabelas 01 e 06A: Total/]];
  for (const [change, message] of cases) await assert.rejects(build(t, change), e => message.test(e.message) && !/\d{4}/.test(e.message.replace(/06A|2025\/26/g, '')));
  for (const [page, from, to, message] of [['fardos', '1000 Bales', '1000 MT', /Cabeçalho diferente do esperado na Tabela 02/],
    ['resumo', '2025/26', '2026/27', /Cabeçalho diferente do esperado na Tabela 01/], ['paises', '2025/26', '2024/25', /Cabeçalho diferente do esperado na Tabela 06A/],
    ['fardos', 'Domestic Use', 'Uso', /Bloco Domestic Use não encontrado/], ['fardos', '\nIndia   1   2   3', '\nIndia   1   2', /Linha não lida/]]) {
    const pages = tables();
    assert.ok(pages[page].includes(from), from);
    assert.throws(() => parseCotton({ ...pages, [page]: pages[page].replace(from, to) }), message);
  }
  const doubled = tables();
  assert.throws(() => parseCotton({ ...doubled, paises: doubled.paises + 'China   7   1   0   1   0   0   1\n' }), /País repetido/);
});

test('o rascunho gera edição válida, com a nota só no consumo e o total publicado', async t => {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-algodao-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const draft = await writeCottonDraft(path.join(base, 'algodao'), await build(t));
  const folder = packageFolder(root, { scientific: true }), packages = path.join(base, 'packages');
  mkdirSync(packages);
  generateRelease({ root: packages, activeFile: path.join(base, 'active-release.json'), release_id: 'ensaio', drafts: [draft.draft], rights: folder.rights, check: folder.check,
    selection: JSON.parse(readFileSync(draft.selection, 'utf8')), reason: 'Ensaio fictício', date: '2026-12-30' });
  const release = await readRelease(packages, 'ensaio');
  const files = buildArtifacts({ releases: [release], rights: folder.rights(), active: 'ensaio', scientific: true });
  const reader = createReader({ state: 'scientific', fetchText: async file => files.get(file) });
  const { data: { selections } } = await reader.catalog('ensaio');
  const { data: { stages } } = await reader.read('ensaio', selections);
  const [made, used] = stages.map(s => s.stage);
  assert.deepEqual([made.coverage.world_total, used.coverage.world_total], [9999, 18888]);
  assert.deepEqual([made.reference_period, used.reference_period], ['safra 2025-26', 'safra 2025-26']);
  assert.deepEqual([used.values.CHN.value, used.methodology.original_unit], [converted(5000), 'mil fardos de 480 lb']);
  assert.equal(used.methodology.conversion, 'Valores lidos em mil fardos de 480 lb na Tabela 02 e convertidos para mil toneladas, com uma casa decimal.');
  assert.deepEqual([made.values.CHN.value_origin, used.values.CHN.value_origin, used.values.CHN.upstream_value_origin],
    ['estimated_by_source', 'atlas_converted', 'estimated_by_source']);
  assert.deepEqual([made.coverage.has_other_aggregate, used.coverage.has_other_aggregate, used.coverage.other_value], [false, true, converted(700)]);
  assert.equal(used.values.outros, undefined);
  const notes = [];
  for (const s of selections) notes.push((await reader.metadata('ensaio', s.series_id, s.source_id, s.edition_id)).data.credits[0].note);
  assert.equal(notes[0], undefined);
  assert.equal(notes[1], 'No consumo industrial, os valores por país e o agregado “Outros” foram convertidos pelo ModAtlas de fardos de 480 libras para mil toneladas.');

  const texts = { catalog: { version: 'ensaio', title: 'Ensaio', subtitle: 'Ensaio', demo_only: false, provenance_schema_version: 3, learn: false, notice: 'Ensaio.',
    sources_note: 'Ensaio.', families: [{ id: 'materiais', label: 'Materiais', description: 'Ensaio.' }] },
  resources: [{ id: 'algodao', label: 'Algodão', family: 'materiais', hue: 42, description: 'Ensaio.' }] };
  await assert.rejects(editionPayload(root, release), /Os textos aprovados são da edição eletricidade-2025/);
  assert.deepEqual((await editionPayload(root, release, texts)).resources[0].stages.map(s => s.id), ['producao', 'mill-use']);
  await assert.rejects(editionPayload(root, release, { ...texts, resources: [{ ...texts.resources[0], id: 'outro' }] }), /Falta o texto do tema algodao/);
});

test('a prévia reúne os dois temas, cada um com as suas etapas, e não mexe em packages/', async t => {
  mkdirSync(path.join(root, 'local'), { recursive: true });
  const dir = mkdtempSync(path.join(root, 'local', 'teste-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const release_id = 'ensaio-dois-temas', file = source(t);
  const { catalog, resources: [energy] } = EDITION_TEXTS['eletricidade-2025'];
  const texts = { catalog: { ...catalog, version: release_id, families: [...catalog.families, { id: 'materiais', label: 'Materiais', description: 'Ensaio.' }] },
    resources: [energy, { id: 'algodao', label: 'Algodão', family: 'materiais', hue: 42, description: 'Ensaio.' }] };
  // A prévia não escreve nos pacotes do repositório nem na edição ativa.
  const kept = () => [...readdirSync(path.join(root, 'packages'), { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name)),
    path.join(root, 'maintenance/scientific/active-release.json')].sort().map(f => `${f} ${createHash('sha256').update(readFileSync(f)).digest('hex')}`);
  const before = kept();
  const real = packageFolder(root, { scientific: true });
  const isolated = path.join(dir, 'packages-base');
  copyTree(path.join(root, 'packages'), isolated);
  rmSync(path.join(isolated, 'usda-algodao'), { recursive: true, force: true });
  rmSync(path.join(isolated, 'releases', COTTON_RELEASE), { recursive: true, force: true });
  rmSync(path.join(isolated, 'dois.json')); // O DOI é da edição retirada desta cópia.
  const folder = { ...real, root: isolated, activeFile: path.join(dir, 'active.json') };
  writeFileSync(folder.activeFile, JSON.stringify({ release_id: 'eletricidade-2025', index_sha256: createHash('sha256').update(readFileSync(path.join(isolated, 'releases/eletricidade-2025/index.json'))).digest('hex'), previous_release_id: null, decided_on: '2026-12-29', reason: 'Ensaio', reference: null }));
  const make = (out, options = {}) => cottonPage({ root, file, sha256: SHA, read: async () => tables(), texts, out, date: '2026-12-30', folder, ...options });
  const made = await make(path.join(dir, 'a'));
  assert.deepEqual(made.payload.resources.map(r => [r.id, r.stages.map(s => s.id)]),
    [['eletricidade', ['geracao', 'intensidade-carbono', 'renovaveis']], ['algodao', ['producao', 'mill-use']]]);
  assert.equal(made.payload.resources[0].description, energy.description);
  assert.deepEqual(made.release.selection.credits.map(c => c.notes.map(n => n.series_id)), [['eletricidade-renovaveis'], ['algodao-mill-use']]);
  const [draft] = JSON.parse(readFileSync(made.authorization, 'utf8'));
  assert.ok(draft.release_id === release_id && !('decided_by' in draft));
  assert.deepEqual(kept(), before);

  await assert.rejects(make(path.join(dir, 'a')), /já existe/);
  await assert.rejects(make(path.join(root, 'dist/x')), /só é gravada dentro de local/);
  const closed = { ...folder, rights: () => real.rights().map(r => (r.id === RIGHT ? { ...r, estado: 'pending_review' } : r)) };
  await assert.rejects(make(path.join(dir, 'b'), { folder: closed }), /não está aberto no registro/);
  assert.ok(!existsSync(path.join(dir, 'b')));
  const empty = { ...EDITION_TEXTS['eletricidade-2025'], catalog: { ...catalog, version: release_id }, resources: [energy, texts.resources[1], { ...energy, id: 'vazio' }] };
  await assert.rejects(editionPayload(root, made.release, empty), /O tema vazio não tem camada/);
  await assert.rejects(editionPayload(root, made.release, { ...empty, catalog }), /Os textos são de eletricidade-2025/);
});

test('os textos aceitos: os de eletricidade-2025 não mudam, e os da edição com algodão citam a circular de dezembro', () => {
  assert.equal(createHash('sha256').update(JSON.stringify(EDITION_TEXTS['eletricidade-2025'])).digest('hex'), '83b8b6bca3d923676b1b67c0b777b89db8b30f6e2ad146366a03d3aab3c9bac9');
  assert.ok(EDITION_TEXTS[COTTON_RELEASE].resources.some(t => t.description?.includes('e o consumo traz o agregado “Outros”. Eles não descrevem')));
  assert.deepEqual(Object.keys(EDITION_TEXTS), ['eletricidade-2025', COTTON_RELEASE]);
  const { catalog, resources } = EDITION_TEXTS[COTTON_RELEASE];
  assert.equal(COTTON_RELEASE, 'eletricidade-2025-algodao-2025-26');
  assert.deepEqual([catalog.version, catalog.families.map(f => f.id), resources.map(r => r.id)], [COTTON_RELEASE, ['energia', 'materiais'], ['eletricidade', 'algodao']]);
  assert.match(catalog.sources_note, /USDA, na edição de dezembro de 2026\..*estimativas do USDA na edição de dezembro de 2026/);
  assert.doesNotMatch(catalog.sources_note, /agosto de 2026/);
  assert.deepEqual([catalog.opening, EDITION_TEXTS['eletricidade-2025'].catalog.opening], [true, undefined]);
  assert.equal(catalog.notice, 'Primeira edição aberta do ModAtlas. Novos temas entram aos poucos.');
  const template = readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
  assert.deepEqual([EDITION_TEXTS['eletricidade-2025'].catalog.learn, catalog.learn], [false, true]);
  assert.doesNotMatch(editionTemplate(template, EDITION_TEXTS['eletricidade-2025'].catalog), /href="#aprender"/);
  assert.match(editionTemplate(template, catalog), /href="#aprender"/);
});
