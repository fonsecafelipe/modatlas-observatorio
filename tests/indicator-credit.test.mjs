// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #16: crédito por indicador. A fonte tem um texto comum, e cada série pode ter uma nota. Tudo é fictício, menos a edição lida no fim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateRelease, restoreRelease } from '../src/package-store.mjs';
import { validatePackages } from '../src/package-validation.mjs';
import { diffReleases } from '../src/package-diff.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { citations, citationLayer } from '../src/citation.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { openRights, selectionFile, writeDraft } from '../fixtures/pilot-ember.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const withoutPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const needsSchema = { skip: withoutPwsh && 'requer PowerShell 7' };
const semantic = { checkSchemas: () => [] };
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const put = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const refused = rule => e => e.code === 'INVALID' && e.errors.some(x => x.rule === rule);
const NOTE = selectionFile().credits[0].notes[0].text, COMMON = selectionFile().credits[0].text;

// Com base, a pasta já traz a versão 1.0.0 do pacote, da qual a 1.1.0 do piloto-b parte.
function workspace(t, validation = semantic, base0 = true) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-16-')), folder = path.join(base, 'packages'), activeFile = path.join(base, 'ativa.json');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(folder);
  put(path.join(folder, 'rights.json'), openRights());
  const common = { root: folder, activeFile, reason: 'Ensaio fictício', date: '2027-01-05', validation };
  const draft = id => writeDraft(path.join(base, id), id);
  const generate = (release_id, selection, id = 'piloto-b') => generateRelease({ ...common, release_id, drafts: [draft(id)], selection });
  if (base0) generate('base', selectionFile(['intensidade-carbono']), 'piloto-a');
  return { folder, activeFile, common, draft, generate,
    dir: id => path.join(folder, 'releases', id), check: () => validatePackages(folder, validation).errors.map(e => e.rule) };
}
// Leva uma edição gravada ao contrato 0.3.0, como as geradas antes desta mudança.
function older(w, id, change = s => { delete s.credits[0].notes; }) {
  const selection = path.join(w.dir(id), 'selection.json'), index = path.join(w.dir(id), 'index.json'), value = read(selection);
  change(value);
  put(selection, value);
  put(index, { ...read(index), contract_version: '0.3.0', selection_sha256: digest(selection) });
}
const readerOf = files => createReader({ fetchText: async name => files.get(name) });
const creditsOf = async (reader, id) => Object.fromEntries(await Promise.all((await reader.catalog(id)).data.selections
  .map(async s => [s.stage_id, (await reader.metadata(id, s.series_id, s.source_id, s.edition_id)).data.credits])));

test('a edição guarda o texto comum e a nota, no contrato 0.4.0, e os esquemas a aceitam', needsSchema, t => {
  const w = workspace(t, {});
  w.generate('com-nota', selectionFile());
  assert.equal(read(path.join(w.dir('com-nota'), 'index.json')).contract_version, '0.4.0');
  assert.deepEqual(w.check(), []);
  // Uma edição sem valor transformado dispensa a nota.
  w.generate('sem-nota', selectionFile(['geracao']));
  assert.equal(read(path.join(w.dir('sem-nota'), 'selection.json')).credits[0].notes, undefined);
  older(w, 'com-nota');
  assert.deepEqual(w.check(), [], 'a edição 0.3.0 continua válida, mesmo com valor calculado e sem nota');
  older(w, 'com-nota', s => { s.credits[0].notes = selectionFile().credits[0].notes; });
  assert.deepEqual(w.check(), ['SCHEMA'], 'o 0.3.0 não conhece notas');
});

test('o contrato 0.4.0 da edição não abre o estado não comercial fora da pasta própria', needsSchema, t => {
  const w = workspace(t, {});
  w.generate('aberta', selectionFile());
  const file = path.join(w.dir('aberta'), 'rights.json'), index = path.join(w.dir('aberta'), 'index.json');
  put(file, read(file).map(r => ({ ...r, estado: 'verified_noncommercial', commercial_use_allowed: false })));
  put(index, { ...read(index), rights_sha256: digest(file) });
  assert.deepEqual(validatePackages(w.folder).errors.map(e => [e.file, e.rule]), [['releases/aberta/rights.json', 'SCHEMA']]);
});

test('nota mal ligada, em branco ou faltando é recusada antes de gravar', t => {
  const w = workspace(t), credit = s => s.credits[0], cases = [
    ['CREDIT', s => { delete credit(s).notes; }],
    ['CREDIT', s => { credit(s).notes = []; }],
    ['CREDIT', s => { credit(s).notes[0].text = ' '; }],
    ['CREDIT', s => { credit(s).notes[0].series_id = 'demo-ausente'; }],
    ['CREDIT', s => { credit(s).notes[0].series_id = 'demo-geracao'; }],
    ['CREDIT', s => { credit(s).notes.push({ series_id: 'demo-renovaveis', text: 'Outra nota fictícia.' }); }],
    ['MARKUP', s => { credit(s).notes[0].text = 'Nota <b>fictícia</b>'; }],
    // A série existe no pacote, mas esta edição não a oferece.
    ['CREDIT', s => { s.selections = s.selections.filter(x => x.series_id !== 'demo-renovaveis'); }]
  ];
  for (const [rule, change] of cases) {
    const selection = structuredClone(selectionFile());
    change(selection);
    assert.throws(() => w.generate('recusada', selection), refused(rule), String(change));
  }
  const extra = structuredClone(selectionFile());
  credit(extra).notes.push({ series_id: 'demo-geracao', text: 'Na geração fictícia, nada muda.' });
  w.generate('aceita', extra);
  // Sem valor transformado, a lista vazia é o único erro.
  const empty = structuredClone(selectionFile(['geracao']));
  credit(empty).notes = [];
  assert.throws(() => w.generate('vazia', empty), refused('CREDIT'));
});

test('a nota fica no crédito da fonte que oferece a série', t => {
  const w = workspace(t), other = text => text.replaceAll('demo-rede', 'demo-outra').replaceAll('demo-renovaveis', 'outra-renovaveis')
    .replaceAll('demo-intensidade', 'outra-intensidade').replaceAll('demo-eletricidade', 'demo-outra-eletricidade');
  const rights = path.join(w.folder, 'rights.json'), dir = w.draft('piloto-a');
  put(rights, [...read(rights), ...JSON.parse(other(JSON.stringify(openRights())))]);
  for (const name of ['draft', 'series', 'sources', 'observations', 'evidence']) {
    const file = path.join(dir, name + '.json');
    writeFileSync(file, other(readFileSync(file, 'utf8')));
  }
  const [first] = selectionFile(['intensidade-carbono']).credits, chosen = selectionFile(['intensidade-carbono', 'renovaveis']);
  const [second] = JSON.parse(other(JSON.stringify(chosen.credits))), renewable = JSON.parse(other(JSON.stringify(chosen.selections[1])));
  const attempt = (release_id, credits) => generateRelease({ ...w.common, release_id, drafts: [dir], selection: { ...chosen, selections: [chosen.selections[0], renewable], credits } });
  const { notes, ...bare } = second;
  assert.throws(() => attempt('trocada', [{ ...first, notes }, bare]), refused('CREDIT'));
  attempt('certa', [first, second]);
});

test('a nota é exigida por razão e por conversão de unidade, e só no recorte oferecido', t => {
  const generation = (change, edit = () => {}) => {
    const w = workspace(t), dir = w.draft('piloto-b'), rows = path.join(dir, 'observations.json'), methods = path.join(dir, 'methods.json');
    put(methods, [...read(methods), { method_id: 'demo-gwh', version: '1.0.0', operation: 'multiply', factor: 0.001, input_unit: 'GWh', output_unit: 'TWh', precision: 3, tolerance: 0, missing: 'propagate_null' }]);
    put(rows, change(read(rows)));
    const entities = path.join(dir, 'entities.json'), selection = structuredClone(selectionFile(['geracao']));
    put(entities, [...read(entities), { kind: 'global', id: 'mundo-ficticio', name: 'Mundo fictício' }]);
    edit(selection);
    return () => generateRelease({ ...w.common, release_id: 'ensaio', drafts: [dir], selection });
  };
  const convert = r => ({ ...r, original_value: r.original_value * 1000, original_unit: 'GWh', transformation: { method_id: 'demo-gwh', version: '1.0.0', value: r.original_value } });
  const own = r => r.series_id === 'demo-geracao' && r.original_value > 0;
  const one = rows => { const i = rows.findIndex(own); return rows.map((r, j) => (i === j ? convert(r) : r)); };
  generation(rows => rows)();
  assert.throws(generation(one), refused('CREDIT'));
  const table = s => { s.selections[0].as = 'table'; delete s.selections[0].layer; }, note = s => { s.credits[0].notes = [{ series_id: 'demo-geracao', text: 'Na geração fictícia, a unidade foi convertida.' }]; };
  assert.throws(generation(one, table), refused('CREDIT'), 'a tabela também mostra o valor');
  generation(one, s => { table(s); note(s); })();
  // Só o total mundial foi convertido.
  const world = rows => [...rows, { ...convert(rows.find(own)), entity: { kind: 'global', id: 'mundo-ficticio' } }];
  assert.throws(generation(world), refused('CREDIT'));
  generation(world, note)();
  // Um ano fora do recorte não aparece na edição, então não pede nota.
  generation(rows => [...rows, { ...convert(rows.find(own)), start: '2024-01-01', end: '2024-12-31' }])();
});

test('a edição 0.3.0 é lida, comparada e restaurada, e repetir a geração não muda o contrato dela', async t => {
  const w = workspace(t, semantic, false);
  w.generate('antiga', selectionFile(['intensidade-carbono', 'renovaveis'], { credits: selectionFile(['renovaveis']).credits }), 'piloto-a');
  w.generate('nova', selectionFile());
  older(w, 'antiga');
  const [antiga, nova] = await Promise.all(['antiga', 'nova'].map(id => readRelease(w.folder, id)));
  assert.equal(antiga.index.contract_version, '0.3.0');
  assert.ok(diffReleases(antiga, nova).selection.other.includes('créditos'));
  restoreRelease({ ...w.common, release_id: 'antiga' });
  const same = structuredClone(antiga.selection), before = readFileSync(path.join(w.dir('antiga'), 'index.json'), 'utf8');
  generateRelease({ ...w.common, release_id: 'antiga', drafts: [w.draft('piloto-a')], selection: same });
  assert.equal(readFileSync(path.join(w.dir('antiga'), 'index.json'), 'utf8'), before);
  // Um nome novo segue o contrato atual, que pede a nota.
  assert.throws(() => generateRelease({ ...w.common, release_id: 'outra', selection: same }), refused('CREDIT'));
});

test('a nota só chega aos metadados da própria série', async t => {
  const w = workspace(t);
  w.generate('ensaio', selectionFile());
  const credits = await creditsOf(readerOf(buildArtifacts({ releases: [await readRelease(w.folder, 'ensaio')], rights: openRights(), active: 'ensaio' })), 'ensaio');
  const { notes, ...common } = selectionFile().credits[0];
  assert.deepEqual(credits, { 'intensidade-carbono': [common], geracao: [common], renovaveis: [{ ...common, note: NOTE }] });
});

const year = { start: '2025-01-01', end: '2025-12-31' }, REDE = { source_id: 'rede', edition_id: 'ed-2026', component: 'values' };
const layer = (label, ...credits) => citationLayer({ theme: 'Eletricidade', scaleMode: 'absolute', credits, selection: { label, unit: '%', periods: [year] } });
const cite = (...layers) => citations({ app: { version: '0.1.0', year: '2026', url: 'https://atlas.example/' }, edition: { release_id: 'ensaio', date: '2027-01-05', doi: null },
  view: { layers, compared: layers.length > 1, country: null, url: 'https://atlas.example/?release=ensaio&layers=x' }, accessed: '2027-01-06', scientific: true });

test('a citação junta o texto comum, uma vez, às notas dos indicadores na tela', () => {
  const plain = layer('Geração', { ...REDE, text: 'Rede inventada, 2026.' }), noted = layer('Renováveis', { ...REDE, text: 'Rede inventada, 2026.', note: 'Nos renováveis, um valor é calculado.' });
  const other = layer('Refino', { ...REDE, source_id: 'minas', text: 'Minas inventadas, 2024.', note: 'No refino, a unidade foi convertida.' });
  const both = 'Rede inventada, 2026. Nos renováveis, um valor é calculado.', mines = 'Minas inventadas, 2024. No refino, a unidade foi convertida.';
  const cases = [[[plain], ['Rede inventada, 2026.']], [[plain, plain], ['Rede inventada, 2026.']], [[noted], [both]], [[plain, noted], [both]], [[noted, plain], [both]],
    [[noted, noted], [both]], [[noted, other], [both, mines]]];
  for (const [layers, texts] of cases) {
    const c = cite(...layers), sources = `${texts.length > 1 ? 'Fontes' : 'Fonte'} dos dados: ${texts.map(x => x.replace(/\.$/, '')).join('; ')}.`;
    assert.deepEqual(c.sources.texts, texts);
    assert.ok(c.view.text.includes(` ${sources} Disponível em:`), c.view.text);
    assert.ok(c.view.csl.note.endsWith(sources), c.view.csl.note);
  }
  const two = layer('Outro', { ...REDE, text: 'Rede inventada, 2026.', note: 'No outro, também.' });
  assert.deepEqual(cite(noted, two).sources.texts, [`${both} No outro, também.`]);
  // Cada parte termina a própria frase, para que uma não se junte à outra.
  const ends = (text, ...notes) => cite(...notes.map((note, i) => layer(`Indicador ${i}`, { ...REDE, text, note }))).sources.texts;
  assert.deepEqual(ends('Rede inventada', 'Nota A', 'Nota B'), ['Rede inventada. Nota A. Nota B.']);
  assert.deepEqual(ends('Rede inventada!', 'Nota A?'), ['Rede inventada! Nota A?']);
  for (const note of [' ', '', null, 3]) {
    const c = cite(layer('Renováveis', { ...REDE, text: 'Rede inventada, 2026.', note }));
    assert.deepEqual([c.view.missing, c.sources.missing], [['crédito da fonte'], ['crédito da fonte']], String(note));
  }
});

test('a edição com dados reais, anterior às notas, mantém o crédito aprovado nos três indicadores', async () => {
  const release = await readRelease(root + 'packages', 'eletricidade-2025'), rights = read(root + 'docs/licensing/component-rights.json');
  assert.equal(release.index.contract_version, '0.3.0');
  const files = buildArtifacts({ releases: [release], rights, active: 'eletricidade-2025', scientific: true });
  for (const [name, text] of files) if (name.includes('/metadata/')) assert.deepEqual(JSON.parse(text).credits, release.selection.credits, name);
});
