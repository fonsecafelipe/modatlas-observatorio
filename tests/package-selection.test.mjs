// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #118: contrato das edições (0.3.0 e 0.4.0), com a seleção de camadas guardada na edição. Tudo é fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateRelease, readActive, restoreRelease } from '../src/package-store.mjs';
import { validatePackages } from '../src/package-validation.mjs';
import { diffMarkdown, diffReleases } from '../src/package-diff.mjs';
import { checkNoncommercialPackages, checkScientificPackages } from '../src/scientific-packages.mjs';
import { assertOffers, converterInputs, offerErrors } from '../src/package-selection.mjs';
import { convertEdition } from '../src/package-converter.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { LAYERS, openRights, selectionFile, writeDraft } from '../fixtures/pilot-ember.mjs';
import { polyester, POLYESTER_PERIOD, publishers, series, silicon, year } from '../fixtures/slice-cases.mjs';

const semanticOnly = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const validation = semanticOnly ? { checkSchemas: () => [] } : {};
const needsSchema = { skip: semanticOnly && 'requer PowerShell 7.4+ (pwsh)' };
const noSchema = { checkSchemas: () => [] };
const code = c => e => e.code === c;
const refused = (rule, row) => e => e.code === 'INVALID' && e.errors.some(x => x.rule === rule && (row === undefined || x.row === row));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const put = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const tree = root => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.join(e.parentPath, e.name)).sort().map(f => [path.relative(root, f), readFileSync(f, 'utf8')]));

function workspace(t, rights = openRights()) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-118-')), root = path.join(base, 'packages'), activeFile = path.join(base, 'active-release.json');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(root);
  put(path.join(root, 'rights.json'), rights);
  const args = { root, activeFile, reason: 'Ensaio fictício', date: '2026-12-23', validation };
  return { base, root, activeFile, args, dir: id => path.join(root, 'releases', id),
    generate: (release_id, extra) => generateRelease({ ...args, release_id, ...extra }),
    restore: release_id => restoreRelease({ ...args, release_id }) };
}
function pilot(t, releases = { 'piloto-a': ['intensidade-carbono', 'renovaveis'], 'piloto-b': undefined }) {
  const w = workspace(t), draft = id => writeDraft(path.join(w.base, 'drafts', id), id);
  for (const [id, stages] of Object.entries(releases)) w.generate(id, { drafts: [draft(id)], selection: selectionFile(stages) });
  return { ...w, draft };
}
const readerOf = files => createReader({ fetchText: async p => { if (!files.has(p)) throw new Error('404'); return files.get(p); } });
const load = async (w, ...ids) => Promise.all(ids.map(id => readRelease(w.root, id)));

test('edição só com pacotes 0.2.0 guarda a seleção em arquivo próprio, com resumo e data no índice', t => {
  const w = pilot(t), index = json(path.join(w.dir('piloto-b'), 'index.json'));
  assert.deepEqual([index.contract_version, index.converter_version, index.date], ['0.4.0', '0.1.0', '2026-12-23']);
  assert.match(index.selection_sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(json(path.join(w.dir('piloto-b'), 'selection.json')), selectionFile());
  assert.equal(json(path.join(w.root, 'demo-eletricidade/1.1.0/manifest.json')).contract_version, '0.2.0');
  assert.deepEqual(validatePackages(w.root, validation).errors, []);
  assert.deepEqual(offerErrors(w.root), []);
});

test('a edição se lê sozinha: camada, publicador, crédito, data e DOI vêm dela', async t => {
  const w = pilot(t), releases = await load(w, 'piloto-a', 'piloto-b');
  const reader = readerOf(buildArtifacts({ releases, rights: openRights(), active: 'piloto-b' }));
  for (const release of releases) {
    const id = release.index.release_id, { data } = await reader.catalog(id);
    assert.deepEqual([data.date, data.doi], ['2026-12-23', null]);
    const answer = await reader.read(id, data.selections);
    assert.deepEqual(answer.data, convertEdition({ packages: release.packages, ...converterInputs(release.selection, release.packages) }));
    assert.deepEqual(answer.data.stages.map(s => s.stage.selection_id), release.selection.selections.map(s => s.id));
  }
  const { data } = await reader.metadata('piloto-b', 'demo-geracao', 'demo-rede', 'ed-2026');
  const { notes, ...credit } = selectionFile().credits[0];
  assert.deepEqual(data.credits, [credit]);
});

test('o leitor informa a edição ativa e as retiradas', async t => {
  const w = pilot(t), releases = await load(w, 'piloto-a', 'piloto-b');
  const active = readActive(w.root, w.activeFile).release_id, args = { releases, rights: openRights() };
  const { data } = await readerOf(buildArtifacts({ ...args, active, withdrawn: { 'piloto-a': '2027-01-10' } })).releases();
  assert.deepEqual(data, { active: 'piloto-b', releases: [{ release_id: 'piloto-a', withdrawn: '2027-01-10' }, { release_id: 'piloto-b' }] });
  assert.equal((await readerOf(buildArtifacts(args)).releases()).data.active, null);
  assert.throws(() => buildArtifacts({ ...args, active: 'piloto-z' }), code('RELEASE_UNKNOWN'));
  assert.throws(() => buildArtifacts({ ...args, active: 'piloto-a', withdrawn: { 'piloto-a': '2027-01-10' } }), code('WITHDRAWN'));
});

test('a leitura recusa recorte não oferecido, mesmo da mesma série, e os artefatos não o trazem', async t => {
  const w = pilot(t), files = buildArtifacts({ releases: await load(w, 'piloto-b'), rights: openRights() }), reader = readerOf(files);
  const item = LAYERS['intensidade-carbono'];
  for (const period of [{ mode: 'latest' }, { mode: 'common', ...year(2024) }, undefined]) {
    for (const as of ['layer', 'table']) await assert.rejects(reader.read('piloto-b', [{ ...item, as, period }]), code('PERIOD_CHOICE'));
  }
  await assert.rejects(reader.read('piloto-b', [{ ...item, dimensions: { grade: 'x' } }]), code('DIMENSION_CHOICE'));
  await assert.rejects(reader.read('piloto-b', [{ ...item, as: 'detail' }]), code('SELECTION'));
  assert.equal((await reader.read('piloto-b', [{ ...item, as: 'table' }])).data.tables.length, 1);
  // A série tem um registro de 2024, que a edição não oferece.
  const stored = JSON.parse(files.get('piloto-b/observations/demo-intensidade--demo-rede--ed-2026.json')).observations;
  assert.deepEqual([...new Set(stored.map(r => r.start))], ['2025-01-01']);
});

test('seleção que não corresponde à edição é recusada antes de gravar', t => {
  const w = pilot(t, { 'piloto-a': ['renovaveis'] }), draft = w.draft('piloto-b'), before = tree(w.base);
  const cases = [
    ['REFERENCE', 2, s => { s.selections[1].series_id = 'demo-ausente'; }],
    ['REFERENCE', 1, s => { s.selections[0].edition_id = 'ed-2027'; }],
    ['DUPLICATE', 2, s => { s.selections[1].id = s.selections[0].id; }],
    ['DUPLICATE', 4, s => { s.selections.push({ ...s.selections[0], id: 'outra' }); }],
    ['DUPLICATE', 5, s => { for (const id of ['t1', 't2']) s.selections.push({ ...LAYERS.geracao, id, as: 'table' }); }],
    ['DIMENSIONS', 1, s => { s.selections[0].dimensions = { grade: 'x' }; }],
    ['DATE', 1, s => { s.selections[0].period.end = '2025-02-31'; }],
    ['PERIOD', 1, s => { s.selections[0].period.end = '2024-12-31'; }],
    ['LAYER', 1, s => { s.selections[0].layer.stage_id = 'geracao'; }],
    ['LAYER', 1, s => { delete s.selections[0].layer; }],
    ['LAYER', 1, s => { s.selections[0].as = 'table'; }],
    ['PUBLISHER', undefined, s => { s.publishers = [{ source_id: 'demo-rede', publisher_type: 'state', publisher_territory: null }]; }],
    ['CREDIT', undefined, s => { s.credits = []; }],
    ['CREDIT', undefined, s => { s.credits.push({ ...s.credits[0], component: 'coordinates' }); }],
    ['CREDIT', undefined, s => { s.credits[0].text = ' '; }],
    ['DUPLICATE', 2, s => { s.credits.push(s.credits[0]); }],
    ['MARKUP', undefined, s => { s.credits[0].text = 'Crédito <b>fictício</b>'; }],
    ['OFFER', 2, s => { s.selections[1].period = { mode: 'common', ...year(2024) }; }]
  ];
  for (const [rule, row, change] of cases) {
    const selection = structuredClone(selectionFile());
    change(selection);
    assert.throws(() => w.generate('piloto-b', { drafts: [draft], selection, validation: noSchema }), refused(rule, row), rule + ' ' + change);
    assert.deepEqual(tree(w.base), before, rule);
  }
  w.generate('piloto-b', { drafts: [draft], selection: selectionFile() });
});

test('detalhe nacional e pontos exigem publicador, crédito e direito da fonte das coordenadas', async t => {
  const right = (source_id, component = 'values') => ({ ...openRights()[0], id: `demo-${source_id}${component === 'values' ? '' : '-coordenadas'}`,
    source_id, edition_id: 'ed-a', component });
  const rights = [...['geologia', 'fabricantes', 'associacao', 'ministerio'].map(s => right(s)), right('mapa', 'coordinates'), right('atlas', 'coordinates')];
  const w = workspace(t, rights), theme = x => JSON.parse(JSON.stringify(x).replaceAll('"silicio"', '"poliester"'));
  const drafts = Object.entries({ 'demo-silicio': theme(silicon()), 'demo-pet': polyester() }).map(([package_id, files]) => {
    const dir = path.join(w.base, package_id);
    mkdirSync(dir);
    for (const [name, rows] of Object.entries(files)) if (rows.length) put(path.join(dir, name + '.json'), rows);
    for (const name of ['README.md', 'CHANGELOG.md']) writeFileSync(path.join(dir, name), 'Exemplo inventado.\n');
    put(path.join(dir, 'draft.json'), { package_id, version: '1.0.0', history: { debut_reason: 'Ensaio' },
      maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-12-01' });
    return dir;
  });
  const credit = (source_id, component = 'values') => ({ source_id, edition_id: 'ed-a', component, text: `Crédito fictício de ${source_id}.` });
  const GEO = { source_id: 'mapa', edition_id: 'ed-a' };
  const file = () => ({
    selections: [
      { id: 'laminas', label: 'Lâminas', as: 'sites', series_id: 'demo-si-laminas', source_id: 'fabricantes', edition_id: 'ed-a', dimensions: {},
        period: { mode: 'common', ...year(2024) }, measure_type: 'nominal_site_capacity', coordinate_source: { ...GEO } },
      { id: 'pet', label: 'PET', as: 'detail', series_id: 'demo-pet-setor', source_id: 'associacao', edition_id: 'ed-a', dimensions: {}, period: POLYESTER_PERIOD }],
    publishers: [publishers[0]], credits: [credit('fabricantes'), credit('associacao'), credit('mapa', 'coordinates')] });
  const attempt = change => () => { const s = file(); change(s); w.generate('demo-x', { drafts, selection: s, validation: noSchema }); };
  assert.throws(attempt(s => { s.publishers = []; }), refused('PUBLISHER'));
  assert.throws(attempt(s => { s.credits.pop(); }), refused('CREDIT'));
  assert.throws(attempt(s => { s.selections[0].coordinate_source.edition_id = s.credits[2].edition_id = 'ed-b'; }), refused('RIGHTS_REFERENCE', 1));
  assert.throws(attempt(s => { delete s.selections[0].coordinate_source; s.credits.pop(); }), refused('OFFER', 1));
  assert.throws(attempt(s => { delete s.selections[0].measure_type; }), refused('OFFER', 1));

  // Uma edição gravada precisa poder ser emitida: a mesma regra vale antes de gravar.
  assert.throws(attempt(s => {
    s.selections.push({ ...s.selections[0], id: 'ultimo', period: { mode: 'latest' }, coordinate_source: { source_id: 'atlas', edition_id: 'ed-a' } });
    s.credits.push(credit('atlas', 'coordinates'));
  }), refused('OFFER'));

  w.generate('demo-x', { drafts, selection: file() });
  const releases = await load(w, 'demo-x'), reader = readerOf(buildArtifacts({ releases, rights }));
  const { data } = await reader.read('demo-x', (await reader.catalog('demo-x')).data.selections);
  assert.equal(data.nationalDetails.XAA[0].publisher_type, 'sector_association');
  assert.equal(data.industrialEvidence[0].coordinate_source_id, 'mapa');
  const meta = (await reader.metadata('demo-x', 'demo-si-laminas', 'fabricantes', 'ed-a')).data;
  assert.deepEqual(meta.credits.map(c => [c.source_id, c.component]), [['fabricantes', 'values'], ['mapa', 'coordinates']]);
  assert.deepEqual(meta.rights.map(r => r.component), ['values', 'coordinates']);
  // Perder o direito das coordenadas aparece no aviso e impede a saída.
  const lost = rights.map(r => (r.source_id === 'mapa' ? { ...r, estado: 'restricted', redistribution_allowed: false } : r));
  put(path.join(w.root, 'rights.json'), lost);
  assert.deepEqual(validatePackages(w.root, validation).blocked, [{ release: 'demo-x', package: 'coordinates', components: 1 }]);
  assert.throws(() => buildArtifacts({ releases, rights: lost }), code('BLOCKED'));
});

test('mudar só a seleção gera outra edição, sem pacote novo, e aparece no relatório', async t => {
  const w = pilot(t), before = tree(w.root);
  assert.throws(() => w.generate('piloto-c', { drafts: [] }), code('DRAFT'));
  const r = w.generate('piloto-c', { drafts: [], selection: selectionFile(['geracao', 'renovaveis']) });
  assert.deepEqual(r.created, ['releases/piloto-c']);
  for (const [k, v] of Object.entries(before)) assert.equal(tree(w.root)[k], v, k);
  const d = diffReleases(...await load(w, 'piloto-b', 'piloto-c'));
  assert.deepEqual([d.review, d.reasons], ['extended', ['seleção de camadas alterada']]);
  assert.deepEqual(d.selection, { added: [], removed: ['intensidade'], changed: [], other: ['ordem'] });
  assert.match(diffMarkdown(d), /intensidade/);
  const same = diffReleases(...await load(w, 'piloto-b', 'piloto-b'));
  assert.equal(same.selection, null);
});

test('repetir a geração em outro dia não conflita, e a data da edição não muda', t => {
  const w = pilot(t, { 'piloto-a': ['renovaveis'] }), before = tree(w.root), draft = path.join(w.base, 'drafts/piloto-a');
  assert.deepEqual(w.generate('piloto-a', { drafts: [draft], selection: selectionFile(['renovaveis']), date: '2027-01-05' }).created, []);
  assert.deepEqual(tree(w.root), before);
  assert.throws(() => w.generate('piloto-a', { drafts: [draft], selection: selectionFile(['intensidade-carbono']) }), code('CONFLICT'));
});

test('a edição que sucede outra com seleção não pode perdê-la em silêncio', t => {
  const w = pilot(t, { 'piloto-a': ['renovaveis'] });
  assert.throws(() => w.generate('piloto-b', { drafts: [w.draft('piloto-b')] }), code('SELECTION'));
});

test('exemplos 0.1.0 e edição 0.2.0 convivem com a 0.4.0 e continuam restauráveis', async t => {
  const w = workspace(t), draft = id => writeDraft(path.join(w.base, 'drafts', id), id);
  w.generate('piloto-a', { drafts: [draft('piloto-a')] });
  const old = tree(w.dir('piloto-a'));
  assert.deepEqual(Object.keys(old), ['index.json', 'registry.json', 'rights.json']);
  assert.equal(JSON.parse(old['index.json']).contract_version, '0.2.0');
  w.generate('piloto-b', { drafts: [draft('piloto-b')], selection: selectionFile() });
  w.restore('piloto-a');
  assert.deepEqual(tree(w.dir('piloto-a')), old);
  assert.equal((await readRelease(w.root, 'piloto-a')).selection, null);
  w.restore('piloto-b');
  assert.equal(readActive(w.root, w.activeFile).release_id, 'piloto-b');

  // Os exemplos do repositório recebem uma edição 0.4.0 ao lado, com o mesmo pacote 0.1.0.
  const repo = path.resolve(import.meta.dirname, '..'), base = path.join(w.base, 'demo'), root = path.join(base, 'packages'), activeFile = path.join(base, 'active.json');
  copyTree(path.join(repo, 'fixtures/packages'), root);
  copyTree(path.join(repo, 'maintenance/active-release.json'), activeFile);
  const args = { root, activeFile, reason: 'Ensaio fictício', date: '2026-12-23', validation };
  const selection = { selections: [{ id: 'polpa', label: 'Polpa fictícia', as: 'table', series_id: 'demo-polpa', source_id: 'alfa', edition_id: 'ed-a',
    dimensions: { grade: 'demo', form: 'fibra' }, period: { mode: 'common', ...year(2023) } }], publishers: [],
  credits: [{ source_id: 'alfa', edition_id: 'ed-a', component: 'values', text: 'Crédito fictício.', notes: [{ series_id: 'demo-polpa', text: 'Na polpa fictícia, a unidade foi convertida.' }] }] };
  generateRelease({ ...args, release_id: 'demo-c', drafts: [], selection });
  for (const id of ['demo-a', 'demo-b', 'demo-c']) {
    if (id !== readActive(root, activeFile).release_id) restoreRelease({ ...args, release_id: id });
    assert.equal(readActive(root, activeFile).release_id, id);
  }
});

test('índice e seleção andam juntos: arquivo ausente, sobrando ou adulterado é recusado', async t => {
  const rules = root => validatePackages(root, noSchema).errors.map(e => e.rule);
  const w = pilot(t, { 'piloto-a': ['renovaveis'] }), file = path.join(w.dir('piloto-a'), 'selection.json'), original = readFileSync(file);
  put(file, selectionFile(['intensidade-carbono']));
  assert.ok(rules(w.root).includes('DIGEST'));
  await assert.rejects(readRelease(w.root, 'piloto-a'), /[Ss]eleção/);
  rmSync(file);
  assert.deepEqual(rules(w.root), ['REQUIRED']);
  await assert.rejects(readRelease(w.root, 'piloto-a'));
  writeFileSync(file, original);
  const index = path.join(w.dir('piloto-a'), 'index.json');
  put(index, { ...json(index), contract_version: '0.2.0' });
  assert.deepEqual(rules(w.root), ['LAYOUT']);
});

test('pacote não usa os contratos 0.3.0 e 0.4.0, que só mudam a edição', t => {
  for (const contract_version of ['0.3.0', '0.4.0']) {
    const w = workspace(t), dir = writeDraft(path.join(w.base, 'draft'), 'piloto-a'), control = json(path.join(dir, 'draft.json'));
    put(path.join(dir, 'draft.json'), { ...control, contract_version });
    assert.throws(() => w.generate('piloto-a', { drafts: [dir], selection: selectionFile(['renovaveis']) }), refused('CONTRACT'));
  }
});

test('buildArtifacts não aceita seleção declarada por fora quando a edição guarda a sua', async t => {
  const w = pilot(t), [release] = await load(w, 'piloto-a');
  assert.throws(() => buildArtifacts({ releases: [{ ...release, offered: [LAYERS.renovaveis] }], rights: openRights() }), code('SELECTION'));
});

const scientific = (t, options = {}) => {
  const w = workspace(t), dir = writeDraft(path.join(w.base, 'draft'), 'piloto-a'), control = json(path.join(dir, 'draft.json'));
  put(path.join(dir, 'draft.json'), { ...control, state: 'scientific' });
  put(path.join(dir, 'sources.json'), json(path.join(dir, 'sources.json')).map(s => ({ ...s, url: 'https://dados.example.org/serie' })));
  const allow = { ...validation, allowScientific: true };
  return { ...w, allow, make: selection => w.generate('piloto-a', { drafts: [dir], selection, validation: allow, ...options }) };
};

test('edição científica sem seleção é recusada, mesmo só com pacotes 0.2.0', async t => {
  const w = scientific(t);
  assert.throws(() => w.make(), refused('SELECTION'));
  assert.ok(!existsSync(w.activeFile));
  w.make(selectionFile(['renovaveis']));
  assert.equal((await readRelease(w.root, 'piloto-a')).selection.selections.length, 1);
  // Alguém que rebaixe a edição à mão também é barrado, na validação e na leitura.
  const file = path.join(w.dir('piloto-a'), 'index.json'), { date, selection_sha256, ...index } = json(file);
  put(file, { ...index, contract_version: '0.2.0' });
  rmSync(path.join(w.dir('piloto-a'), 'selection.json'));
  assert.ok(validatePackages(w.root, w.allow).errors.some(e => e.rule === 'SELECTION'));
  await assert.rejects(readRelease(w.root, 'piloto-a'), /seleção/);
});

test('DOI fica fora da pasta da edição, só para edição científica existente', async t => {
  const w = scientific(t), file = path.join(w.root, 'dois.json');
  w.make(selectionFile(['renovaveis']));
  const entry = { release_id: 'piloto-a', doi: '10.1234/exemplo.1', registered_on: '2027-02-01', reference: 'https://github.com/exemplo/exemplo/issues/1' };
  const errors = (list, options = w.allow) => { put(file, list); return validatePackages(w.root, options).errors; };
  const before = tree(w.dir('piloto-a'));
  assert.deepEqual(errors([entry]), []);
  assert.deepEqual(tree(w.dir('piloto-a')), before);
  const release = await readRelease(w.root, 'piloto-a');
  assert.equal(release.doi, entry.doi);
  const loose = { ...w.allow, ...noSchema }, rules = (...list) => errors(list, loose).map(e => e.rule);
  assert.deepEqual(rules({ ...entry, release_id: 'piloto-z' }), ['DOI']);
  assert.deepEqual(rules({ ...entry, doi: 'https://doi.org/10.1234/exemplo.1' }), ['DOI']);
  assert.deepEqual(rules({ ...entry, registered_on: '2027-02-31' }), ['DATE']);
  assert.deepEqual(rules(entry, { ...entry, doi: '10.1234/outro' }), ['DUPLICATE']);
  const fake = pilot(t);
  put(path.join(fake.root, 'dois.json'), [entry]);
  assert.deepEqual(validatePackages(fake.root, validation).errors.map(e => e.rule), ['DOI']);
  // A montagem repassa o DOI. A edição científica em si continua barrada na saída web.
  const [demo] = await load(pilot(t), 'piloto-a');
  const reader = readerOf(buildArtifacts({ releases: [{ ...demo, doi: entry.doi }], rights: openRights() }));
  assert.equal((await reader.catalog('piloto-a')).data.doi, entry.doi);
  assert.throws(() => buildArtifacts({ releases: [release], rights: openRights() }), code('BLOCKED'));
});

test('esquemas da edição recusam campo desconhecido, lista vazia e campo do destino errado', needsSchema, t => {
  const w = pilot(t, { 'piloto-a': ['renovaveis'] }), draft = w.draft('piloto-b');
  const cases = [s => { s.extra = 1; }, s => { s.selections = []; }, s => { s.selections[0].as = 'mapa'; }, s => { delete s.selections[0].layer; },
    s => { s.selections[0].measure_type = 'nominal_site_capacity'; }, s => { s.selections[0].period = { mode: 'latest', start: '2025-01-01' }; },
    s => { s.selections[0].period = { mode: 'common' }; }, s => { delete s.credits; }, s => { s.credits[0].component = 'audit'; },
    s => { s.publishers = [{ source_id: 'x', publisher_type: 'inventado', publisher_territory: null }]; }, s => { s.selections[0].layer.metric = 'x'; },
    s => { s.credits[0].notes = []; }, s => { s.credits[0].notes[0].extra = 1; }, s => { s.credits[0].notes[0].text = ' '; },
    s => { s.credits.push({ source_id: 'x', edition_id: 'x', component: 'coordinates', text: 'x', notes: s.credits[0].notes }); }];
  for (const change of cases) {
    const selection = structuredClone(selectionFile());
    change(selection);
    assert.throws(() => w.generate('piloto-b', { drafts: [draft], selection }), refused('SCHEMA'), String(change));
  }
});

test('séries que gerariam o mesmo nome de artefato são recusadas antes de gravar', () => {
  const pick = (id, series_id, source_id) => ({ id, as: 'table', series_id, source_id, edition_id: 'ed-a', dimensions: {}, period: { mode: 'latest' } });
  assert.throws(() => assertOffers([pick('um', 'a--b', 'c'), pick('dois', 'a', 'b--c')]), code('SELECTION'));
});

test('em packages/, a fonte das coordenadas também precisa de direito aberto e edição identificada no inventário', t => {
  const w = workspace(t, [openRights()[0], { ...openRights()[0], id: 'demo-mapa', source_id: 'mapa', component: 'coordinates' }]);
  const dir = path.join(w.base, 'draft'), SRC = { source_id: 'demo-rede', edition_id: 'ed-2026' }, GEO = { source_id: 'mapa', edition_id: 'ed-2026' };
  mkdirSync(dir);
  const p = JSON.parse(JSON.stringify(silicon()).replaceAll('"silicio"', '"poliester"').replaceAll('"fabricantes"', '"demo-rede"').replaceAll('"ed-a"', '"ed-2026"'));
  p.series = p.series.filter(s => s.series_id === 'demo-si-laminas');
  p.observations = p.observations.filter(r => r.series_id === 'demo-si-laminas');
  p.sources = p.sources.filter(s => s.source_id === 'demo-rede').map(s => ({ ...s, url: 'https://dados.example.org/x', rights: [{ component: 'values', rights_id: 'demo-rede' }] }));
  for (const name of ['series', 'sources', 'observations', 'entities']) put(path.join(dir, name + '.json'), p[name]);
  for (const name of ['README.md', 'CHANGELOG.md']) writeFileSync(path.join(dir, name), 'Exemplo inventado.\n');
  put(path.join(dir, 'draft.json'), { package_id: 'demo-silicio', version: '1.0.0', history: { debut_reason: 'Ensaio' }, contract_version: '0.2.0', state: 'scientific',
    maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-12-01' });
  const item = { id: 'laminas', label: 'Lâminas', series_id: 'demo-si-laminas', ...SRC, dimensions: {}, period: { mode: 'common', ...year(2024) } };
  const credits = [{ ...SRC, component: 'values', text: 'Crédito fictício.' }], allow = { ...validation, allowScientific: true };
  const make = (id, extra, more = []) => w.generate(id, { drafts: [dir], validation: allow,
    selection: { selections: [{ ...item, ...extra }], publishers: [], credits: [...credits, ...more] } });
  const official = json(path.join(w.root, 'rights.json')), known = [SRC, GEO].map(x => ({ ...x, edition_identified: true }));
  const errors = (rights = official, editions = known) => checkScientificPackages(w.root, { ...validation, rights, editions }).errors.map(e => [e.file, e.rule]);
  make('so-tabela', { as: 'table' });
  assert.deepEqual(errors(), [['demo-silicio/1.0.0/entities.json', 'RIGHTS_CLOSED']], 'coordenada sem fonte declarada');
  make('com-pontos', { as: 'sites', measure_type: 'nominal_site_capacity', coordinate_source: GEO }, [{ ...GEO, component: 'coordinates', text: 'Crédito fictício.' }]);
  assert.deepEqual(errors(), []);
  const file = 'releases/com-pontos/selection.json';
  assert.deepEqual(errors(official.slice(0, 1)), [[file, 'RIGHTS_CLOSED']]);
  assert.deepEqual(errors(official.map(r => (r.source_id === 'mapa' ? { ...r, estado: 'restricted' } : r))), [[file, 'RIGHTS_CLOSED']]);
  assert.deepEqual(errors(official, known.slice(0, 1)), [[file, 'EDITION']]);
  // #8: a coordenada não comercial leva o pacote para a pasta própria, mesmo com valores abertos.
  const rights = official.map(r => (r.source_id === 'mapa' ? { ...r, estado: 'verified_noncommercial', commercial_use_allowed: false } : r)), original = path.join(w.base, 'abertos');
  put(path.join(w.root, 'rights.json'), rights);
  assert.ok(errors(rights).some(([, rule]) => rule === 'RIGHTS_CLOSED' || rule === 'SCHEMA'));
  writeFileSync(path.join(w.root, 'README.md'), '# Uso não comercial\n');
  const mixed = () => checkNoncommercialPackages(w.root, { ...validation, rights, editions: known, original }).errors.map(e => [e.file, e.rule]);
  assert.deepEqual(mixed(), []);
  copyTree(path.join(w.root, 'demo-silicio'), path.join(original, 'demo-silicio'));
  assert.deepEqual(mixed(), [['demo-silicio/1.0.0', 'COPY']]);
});

// Cada instalação: [id, série, linhas, histórico], com linhas { ano: valor }. offers: séries oferecidas como pontos ou tabela.
function plants(t) {
  const GEO = { source_id: 'mapa', edition_id: 'ed-2026' }, SRC = { source_id: 'demo-rede', edition_id: 'ed-2026' };
  const w = workspace(t, [openRights()[0], { ...openRights()[0], id: 'demo-mapa', source_id: 'mapa', component: 'coordinates' }]);
  const rights = json(path.join(w.root, 'rights.json')), editions = [SRC, GEO].map(x => ({ ...x, edition_identified: true }));
  const base = JSON.parse(JSON.stringify(silicon()).replaceAll('"silicio"', '"poliester"').replaceAll('"fabricantes"', '"demo-rede"').replaceAll('"ed-a"', '"ed-2026"'));
  const series = base.series.find(s => s.series_id === 'demo-si-laminas'), row = base.observations.find(r => r.series_id === series.series_id), site = base.entities.find(e => e.kind === 'site');
  const generate = (id, version, sites, offers, change = {}) => {
    const dir = path.join(w.base, id), names = [...new Set(sites.map(([, s]) => s))];
    mkdirSync(dir);
    put(path.join(dir, 'series.json'), names.map(series_id => ({ ...series, series_id, indicator_id: series_id.replaceAll('-', '_'), ...change })));
    put(path.join(dir, 'sources.json'), base.sources.filter(s => s.source_id === 'demo-rede').map(s => ({ ...s, url: 'https://dados.example.org/x', rights: [{ component: 'values', rights_id: 'demo-rede' }] })));
    put(path.join(dir, 'observations.json'), sites.flatMap(([site_id, series_id, years]) => Object.entries(years).map(([y, value]) => ({ ...row, ...year(y), series_id,
      entity: { kind: 'site', id: site_id }, original_value: value, status: value === null ? 'not_available' : 'reported', reason: value === null ? 'Sem informação fictícia' : null }))));
    put(path.join(dir, 'entities.json'), [...new Map(sites.map(([s, , , history = site.history]) => [s, { ...site, id: s, name: 'Fábrica fictícia ' + s, history }])).values(), ...base.entities.filter(e => e.kind === 'territory')]);
    for (const name of ['README.md', 'CHANGELOG.md']) writeFileSync(path.join(dir, name), 'Exemplo inventado.\n');
    put(path.join(dir, 'draft.json'), { package_id: 'demo-silicio', version, history: version === '1.0.0' ? { debut_reason: 'Ensaio' } : { previous: '1.0.0' }, contract_version: '0.2.0', state: 'scientific',
      maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-12-01' });
    select(id, offers, [dir]);
  };
  const select = (id, offers, drafts) => w.generate(id, { drafts, validation: { ...validation, allowScientific: true }, selection: {
    selections: offers.map(([series_id, as, period = { mode: 'common', ...year(2024) }], i) => ({ id: 'oferta-' + i, label: 'Oferta', as, series_id, ...SRC, dimensions: {}, period,
      ...(as === 'sites' ? { measure_type: 'nominal_site_capacity', coordinate_source: GEO } : {}) })), publishers: [],
    credits: [{ ...SRC, component: 'values', text: 'Crédito fictício.' }, ...(offers.some(o => o[1] === 'sites') ? [{ ...GEO, component: 'coordinates', text: 'Crédito fictício.' }] : [])] } });
  const tamper = (id, change) => {
    const file = path.join(w.dir(id), 'selection.json'), indexFile = path.join(w.dir(id), 'index.json'), value = json(file);
    change(value);
    put(file, value);
    put(indexFile, { ...json(indexFile), selection_sha256: createHash('sha256').update(readFileSync(file)).digest('hex') });
  };
  return { generate, select, tamper, errors: () => checkScientificPackages(w.root, { ...validation, rights, editions }).errors.map(e => [e.file, e.rule, e.row]) };
}
const home = { from: '2023-07-01', to: null, operator: 'Operadora dois', territory: 'XAA', latitude: -10.01, longitude: -40.02, precision: 'facility' };
const closed = row => ['demo-silicio/1.0.0/entities.json', 'RIGHTS_CLOSED', row];

test('em packages/, cada instalação com coordenada precisa estar em uma oferta de pontos', t => {
  const w = plants(t);
  w.generate('so-primeira', '1.0.0', [['um', 'demo-a', { 2024: 5 }], ['dois', 'demo-b', { 2024: 7 }]], [['demo-a', 'sites']]);
  assert.deepEqual(w.errors(), [closed(2)]);
  w.select('segunda-em-tabela', [['demo-a', 'sites'], ['demo-b', 'table']]);
  assert.deepEqual(w.errors(), [closed(2)], 'a tabela não declara a fonte das coordenadas');
  w.select('segunda-em-pontos', [['demo-b', 'sites']]);
  assert.deepEqual(w.errors(), [], 'a declaração pode vir de outra edição com a mesma versão do pacote');
});

test('instalação sem valor no período oferecido não conta como oferecida', t => {
  const w = plants(t);
  w.generate('periodo', '1.0.0', [['um', 'demo-a', { 2024: 5 }], ['dois', 'demo-a', { 2022: 7 }], ['tres', 'demo-a', { 2024: null }]], [['demo-a', 'sites']]);
  assert.deepEqual(w.errors(), [closed(2), closed(3)]);
  w.select('ultimo', [['demo-a', 'sites', { mode: 'latest' }]]);
  assert.deepEqual(w.errors(), [closed(3)]);
});

test('versão nova pode repetir coordenada já declarada, mas um local novo pede outra declaração', t => {
  const w = plants(t), years = { 2024: 5 };
  w.generate('antes', '1.0.0', [['um', 'demo-a', years], ['dois', 'demo-a', years]], [['demo-a', 'sites']]);
  assert.deepEqual(w.errors(), []);
  const only2025 = [['demo-a', 'sites', { mode: 'common', ...year(2025) }]];
  w.generate('depois', '1.1.0', [['um', 'demo-a', { ...years, 2025: 6 }], ['dois', 'demo-a', years]], only2025);
  assert.deepEqual(w.errors(), [], 'a segunda fechou, e o histórico dela não pode ser apagado');
  for (const change of [{ latitude: -11 }, { longitude: -41 }, { precision: 'locality' }]) {
    const other = plants(t), moved = [{ ...home, to: '2024-12-31' }, { ...home, from: '2025-01-01', ...change }];
    other.generate('antes', '1.0.0', [['um', 'demo-a', years, [{ ...home }]], ['dois', 'demo-a', years, [{ ...home }]]], [['demo-a', 'sites']]);
    other.generate('depois', '1.1.0', [['um', 'demo-a', { ...years, 2025: 6 }, [{ ...home }]], ['dois', 'demo-a', years, moved]], only2025);
    assert.deepEqual(other.errors(), [['demo-silicio/1.1.0/entities.json', 'RIGHTS_CLOSED', 2]], JSON.stringify(change));
  }
});

test('só conta como mostrada a instalação com coordenada em vigor, em série que admite pontos', t => {
  const past = [{ ...home, from: '2020-01-01', to: '2023-06-30' }, { ...home, latitude: null, longitude: null, precision: null }];
  const w = plants(t);
  w.generate('trechos', '1.0.0', [['um', 'demo-a', { 2024: 5 }], ['dois', 'demo-a', { 2024: 5 }, past]], [['demo-a', 'sites']]);
  assert.deepEqual(w.errors(), [closed(2)]);
  const equator = plants(t);
  equator.generate('linha-do-equador', '1.0.0', [['um', 'demo-a', { 2024: 5 }, [{ ...home, latitude: 0 }]]], [['demo-a', 'table']]);
  assert.deepEqual(equator.errors(), [closed(1)], 'latitude zero é coordenada');
  // Depois de gerada, uma oferta adulterada não declara nada nem derruba a conferência.
  const forged = plants(t);
  forged.generate('adulterada', '1.0.0', [['um', 'demo-a', { 2024: 5 }]], [['demo-a', 'sites']]);
  assert.deepEqual(forged.errors(), []);
  forged.tamper('adulterada', s => { s.selections[0].period = { mode: 'common', ...year(2019) }; });
  assert.deepEqual(forged.errors(), [closed(1)]);
  const barred = plants(t);
  barred.generate('barrada', '1.0.0', [['um', 'demo-a', { 2024: 5 }]], [['demo-a', 'table']], { operations: series('x', 'y').operations.map(o => ({ ...o, allowed: o.operation !== 'points' })) });
  barred.tamper('barrada', s => { Object.assign(s.selections[0], { as: 'sites', measure_type: 'nominal_site_capacity', coordinate_source: { source_id: 'mapa', edition_id: 'ed-2026' } });
    s.credits.push({ source_id: 'mapa', edition_id: 'ed-2026', component: 'coordinates', text: 'Crédito fictício.' }); });
  assert.deepEqual(barred.errors(), [closed(1)]);
});

test('dois.json ilegível ou fora do formato tem erro próprio ao ler a edição e na validação', async t => {
  const w = pilot(t), file = path.join(w.root, 'dois.json');
  for (const text of ['', 'null', '{', '{}', '[null]', '[1]', '"x"']) {
    writeFileSync(file, text);
    await assert.rejects(readRelease(w.root, 'piloto-a'), { name: 'Error', message: 'dois.json ilegível ou fora do formato. Recupere-o pelo Git.' }, text);
    const { errors } = validatePackages(w.root, { ...validation, ...noSchema });
    assert.ok(errors.length && errors.every(e => e.file === 'dois.json'), `${text}: ${JSON.stringify(errors)}`);
  }
  writeFileSync(file, '\ufeff[]\n');
  assert.equal((await readRelease(w.root, 'piloto-a')).doi, null, 'a marca de ordem de bytes é aceita, como na validação');
  assert.deepEqual(validatePackages(w.root, { ...validation, ...noSchema }).errors, []);
  writeFileSync(file, '[]\n');
  assert.equal((await readRelease(w.root, 'piloto-a')).doi, null);
});
