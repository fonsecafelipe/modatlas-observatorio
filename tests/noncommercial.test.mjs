// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #8: categoria não comercial. Fontes, licenças e valores são fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blockedComponents, noncommercial, usable, useOf } from '../src/package-release.mjs';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openRights, selectionFile, writeDraft } from '../fixtures/pilot-ember.mjs';
import { generateRelease, revokedSince, withdrawRelease } from '../src/package-store.mjs';
import { checkNoncommercialPackages, checkScientificPackages } from '../src/scientific-packages.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { readRelease } from '../scripts/read-release.mjs';

const [OPEN] = openRights();
const NC = { ...OPEN, estado: 'verified_noncommercial', commercial_use_allowed: false };
const source = { source_id: NC.source_id, edition_id: NC.edition_id, rights: [{ component: 'values', rights_id: NC.id }] };
const STATES = ['verified_open', 'verified_noncommercial', 'verified_conditional', 'reference_only', 'pending_review', 'restricted', 'incompatible'];
const FLAGS = [true, false, 'conditional', null];

test('só a combinação exata entra em cada categoria', () => {
  for (const estado of STATES) for (const r of FLAGS) for (const c of FLAGS) for (const d of FLAGS) {
    const x = { ...OPEN, estado, redistribution_allowed: r, commercial_use_allowed: c, derivatives_allowed: d }, at = JSON.stringify([estado, r, c, d]);
    assert.equal(usable(x), estado === 'verified_open' && r === true && c === true && d === true, at);
    assert.equal(noncommercial(x), estado === 'verified_noncommercial' && r === true && c === false && d === true, at);
  }
});

test('evidência incompleta, NC-SA, NC-ND, componente da página e textos do ModAtlas ficam fora', () => {
  for (const change of [{ license_id: null }, { license_url: null }, { evidence_url: ' ' }, { verified_at: null }, { attribution_required: null },
    ...['CC-BY-NC-SA-4.0', 'Attribution-NonCommercial-ShareAlike 4.0', 'Atribuição-NãoComercial-CompartilhaIgual', 'CC-BY-NC-ND-4.0',
      'Attribution-NonCommercial-NoDerivatives 4.0', 'Atribuição-SemDerivações',
      'BYNCSA', 'Atribuição, uso não comercial, partilha nos mesmos termos', 'Uso não comercial, sem modificações',
      'Atribuição-Uso não-comercial-Compartilhamento pela mesma Licença', 'Atribuição-Uso não-comercial-Vedada a criação de obras derivadas', 'NonCommercial, same license', 'NC copyleft',
      'Uso não comercial, sem obras derivadas', 'Uso não comercial, vedada a adaptação', 'Uso não comercial, não permite adaptação'].map(license_id => ({ license_id })),
    { license_url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/' }, { license_url: 'endereço inválido' },
    { license_url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' },
    ...['by%2Dnc%2Dsa', '?termo=by-nc-sa', '#by-nc-nd', '%'].map(x => ({ license_url: 'https://dados.example.org/' + x })),
    { component: 'geometry' }, { component: 'icons' }, { component: 'code' }, { component: 'font' }, { component: 'editorial' }, { source_id: 'modatlas' }])
    assert.equal(noncommercial({ ...NC, ...change }), false, JSON.stringify(change));
  for (const license_id of ['CC-BY-NC-4.0', 'Atribuição-NãoComercial 4.0', 'Termos de uso, vedada a comercialização']) assert.equal(noncommercial({ ...NC, license_id }), true, license_id);
});

test('sem pedido expresso, a categoria continua bloqueada', () => {
  for (const options of [undefined, {}, { allowNoncommercial: false }, { allowNoncommercial: 1 }]) assert.equal(blockedComponents([source], [NC], options).length, 1);
  assert.deepEqual(blockedComponents([source], [NC], { allowNoncommercial: true }), []);
  assert.deepEqual([useOf([OPEN]), useOf([OPEN, NC])], ['open', 'noncommercial']);
});

test('perda de permissão depois do corte é revogação nas duas categorias', () => {
  const id = `${NC.source_id}/${NC.edition_id}/values`;
  assert.deepEqual(revokedSince([NC], [NC]), []);
  assert.deepEqual(revokedSince([NC], [OPEN]), []);
  assert.deepEqual(revokedSince([OPEN], [NC]), [id]);
  assert.deepEqual(revokedSince([NC], [{ ...NC, derivatives_allowed: false }]), [id]);
  assert.deepEqual(revokedSince([NC], [{ ...NC, estado: 'restricted' }]), [id]);
  // Mesmas permissões, mas fora da categoria.
  for (const change of [{ license_id: 'CC-BY-NC-SA-4.0' }, { evidence_url: null }]) assert.deepEqual(revokedSince([NC], [{ ...NC, ...change }]), [id]);
});

test('nenhum registro oficial usa a categoria', () => {
  const official = JSON.parse(readFileSync(new URL('../docs/licensing/component-rights.json', import.meta.url), 'utf8'));
  assert.deepEqual(official.filter(r => noncommercial(r) || r.estado === 'verified_noncommercial'), []);
  // A regra das fontes abertas, escrita de novo aqui: abrir ou revogar uma fonte não pede conserto do teste.
  const open = r => r.estado === 'verified_open' && r.redistribution_allowed === true && r.commercial_use_allowed === true && r.derivatives_allowed === true;
  assert.deepEqual(official.filter(usable), official.filter(open));
});

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const put = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const rename = text => text.replaceAll('demo-rede', 'demo-restrita').replaceAll('demo-intensidade', 'restrita-intensidade')
  .replaceAll('demo-renovaveis', 'restrita-renovaveis').replaceAll('demo-eletricidade', 'demo-restrita-eletricidade');
const NC_SOURCE = { ...NC, id: 'demo-restrita', source_id: 'demo-restrita' };
const RIGHTS = [OPEN, NC_SOURCE], EDITIONS = RIGHTS.map(({ source_id, edition_id }) => ({ source_id, edition_id, edition_identified: true }));
const STAGES = ['intensidade-carbono', 'renovaveis'];

function mixed(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-8-')), open = path.join(base, 'packages'), restricted = path.join(base, 'packages-nao-comercial');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const draft = (name, change = x => x) => {
    const dir = writeDraft(path.join(base, name), 'piloto-a');
    for (const file of ['draft.json', 'series.json', 'sources.json', 'observations.json', 'evidence.json'])
      writeFileSync(path.join(dir, file), change(readFileSync(path.join(dir, file), 'utf8')).replace(/https:\/\/[\w.-]+\.invalid/g, 'https://dados.example.org'));
    const control = path.join(dir, 'draft.json');
    put(control, { ...read(control), state: 'scientific' });
    return dir;
  };
  const options = { rights: RIGHTS, editions: EDITIONS, checkSchemas: () => [] };
  const checkOpen = root => checkScientificPackages(root, options), checkMixed = root => checkNoncommercialPackages(root, { ...options, original: open });
  const common = { reason: 'Ensaio fictício', date: '2027-01-10', rights: () => RIGHTS };
  generateRelease({ ...common, root: open, activeFile: path.join(base, 'm/open.json'), release_id: 'aberta', drafts: [draft('a')], selection: selectionFile(STAGES), check: checkOpen });
  mkdirSync(restricted);
  writeFileSync(path.join(restricted, 'README.md'), '# Uso não comercial\n');
  // A camada de intensidade vem da fonte aberta, e a de renováveis, da restrita.
  const [first] = selectionFile(STAGES).selections, other = JSON.parse(rename(JSON.stringify(selectionFile(STAGES))));
  const selection = { ...selectionFile(STAGES), selections: [first, other.selections[1]], credits: [...selectionFile(['intensidade-carbono']).credits, ...other.credits] };
  generateRelease({ ...common, root: restricted, activeFile: path.join(base, 'm/nc.json'), release_id: 'mista', drafts: [draft('b'), draft('c', rename)], selection, check: checkMixed });
  return { base, open, restricted, checkOpen, checkMixed, rules: result => [...new Set(result.errors.map(e => e.rule))] };
}

test('edição mista passa com cópia idêntica, e packages/ continua recusando a categoria', t => {
  const w = mixed(t);
  assert.deepEqual(w.checkMixed(w.restricted).errors, []);
  rmSync(path.join(w.restricted, 'README.md'));
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['REQUIRED']);
  assert.ok(w.rules(w.checkOpen(w.restricted)).includes('RIGHTS_CLOSED'));
});

const withoutPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
test('com os esquemas de verdade, só a pasta própria aceita o estado novo', { skip: withoutPwsh && 'requer PowerShell 7' }, t => {
  const w = mixed(t), real = { rights: RIGHTS, editions: EDITIONS };
  assert.deepEqual(checkNoncommercialPackages(w.restricted, { ...real, original: w.open }).errors, []);
  assert.deepEqual(checkScientificPackages(w.open, real).errors, []);
  rmSync(path.join(w.restricted, 'README.md'));
  const found = checkScientificPackages(w.restricted, real).errors.filter(e => e.rule === 'SCHEMA').map(e => e.file);
  assert.ok(found.length && found.every(file => file.endsWith('rights.json')), JSON.stringify(found));
});

test('cópia alterada, original removido e série repetida são recusados', t => {
  const w = mixed(t), dir = 'demo-eletricidade/1.0.0', original = path.join(w.open, dir), kept = path.join(w.base, 'guardado');
  copyTree(original, kept);
  writeFileSync(path.join(original, 'README.md'), 'Outro texto\n');
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['COPY']);
  rmSync(original, { recursive: true });
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['COPY']);
  copyTree(kept, original);
  const registry = path.join(w.open, 'registry.json');
  put(registry, [...read(registry), { series_id: 'restrita-renovaveis', package_id: 'outro', indicator_id: 'x', definition_version: '1.0.0' }]);
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['SERIES_DUPLICATE']);
});

const catalogOf = (files, id) => JSON.parse(files.get(`${id}/catalog.json`));

test('pacote não comercial com nome já usado em packages/ e registro sem evidência são recusados', t => {
  const w = mixed(t), twin = path.join(w.open, 'demo-restrita-eletricidade');
  mkdirSync(twin);
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['COPY']);
  rmSync(twin, { recursive: true });
  const rights = path.join(w.restricted, 'rights.json');
  put(rights, read(rights).map(r => (r.estado === 'verified_noncommercial' ? { ...r, evidence_url: null } : r)));
  assert.ok(w.rules(w.checkMixed(w.restricted)).includes('RIGHTS_EVIDENCE'));
});

test('retirada a edição mista, a pasta continua válida sem as pastas dela', t => {
  const w = mixed(t);
  withdrawRelease({ root: w.restricted, activeFile: path.join(w.base, 'm/nc.json'), release_id: 'mista', reason: 'Ensaio fictício', decided_by: 'Pessoa fictícia', date: '2027-02-10' });
  for (const dir of ['releases', 'demo-eletricidade', 'demo-restrita-eletricidade']) rmSync(path.join(w.restricted, dir), { recursive: true });
  assert.deepEqual(w.checkMixed(w.restricted).errors, []);
});

test('duas edições não podem ter o mesmo nome, nas pastas nem na montagem', async t => {
  const w = mixed(t), release = await readRelease(w.open, 'aberta');
  copyTree(path.join(w.open, 'releases/aberta'), path.join(w.open, 'releases/mista'));
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['RELEASE_DUPLICATE']);
  assert.throws(() => buildArtifacts({ releases: [release, release], rights: RIGHTS, scientific: true }), { code: 'SELECTION' });
});

test('um registro não comercial que a edição aberta não usa não impede a geração dela', { skip: withoutPwsh && 'requer PowerShell 7' }, t => {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-8-')), root = path.join(base, 'packages'), rights = [OPEN, { ...NC, id: 'demo-rede-pontos', component: 'coordinates' }];
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const dir = writeDraft(path.join(base, 'a'), 'piloto-a'), sources = path.join(dir, 'sources.json'), control = path.join(dir, 'draft.json');
  writeFileSync(sources, readFileSync(sources, 'utf8').replace(/https:\/\/[\w.-]+\.invalid/g, 'https://dados.example.org'));
  put(control, { ...read(control), state: 'scientific' });
  generateRelease({ root, activeFile: path.join(base, 'm/open.json'), release_id: 'aberta', drafts: [dir], selection: selectionFile(STAGES), reason: 'Ensaio fictício',
    date: '2027-01-10', rights: () => rights, check: x => checkScientificPackages(x, { rights, editions: EDITIONS }) });
  assert.deepEqual(read(path.join(root, 'rights.json')).map(r => r.id), [OPEN.id]);
});

test('a montagem recusa a categoria sem pedido e grava o uso calculado', async t => {
  const w = mixed(t), releases = [await readRelease(w.open, 'aberta'), await readRelease(w.restricted, 'mista')];
  const input = { releases, rights: RIGHTS, active: 'aberta', scientific: true };
  for (const noncommercial of [undefined, false, 1]) assert.throws(() => buildArtifacts({ ...input, noncommercial }), { code: 'BLOCKED' });
  const files = buildArtifacts({ ...input, noncommercial: true });
  assert.equal(catalogOf(files, 'aberta').data.use, 'open');
  assert.equal(catalogOf(files, 'mista').data.use, 'noncommercial');
  assert.deepEqual(catalogOf(files, 'mista').data.selections.map(s => s.use), ['open', 'noncommercial']);
});

test('a conferência do CI com as regras da base cobre a pasta não comercial', { skip: withoutPwsh && 'requer PowerShell 7' }, t => {
  const w = mixed(t), repository = fileURLToPath(new URL('../', import.meta.url));
  // O trecho sai do próprio ci.yml, até a aspa que o encerra no shell.
  const [, script] = readFileSync(path.join(repository, '.github/workflows/ci.yml'), 'utf8').match(/node --input-type=module -e '([^']+)'\n +fi\n/);
  copyTree(path.join(repository, 'fixtures/packages'), path.join(w.base, 'fixtures/packages'));
  mkdirSync(path.join(w.base, 'docs/licensing'), { recursive: true });
  put(path.join(w.base, 'docs/licensing/component-rights.json'), RIGHTS);
  put(path.join(w.base, 'docs/licensing/source-editions.json'), EDITIONS);
  const git = (...args) => spawnSync('git', ['-c', 'user.name=teste', '-c', 'user.email=teste@example.invalid', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...args], { cwd: w.base, encoding: 'utf8' });
  git('init', '-q'); git('add', '.'); git('commit', '-qm', 'base');
  const BASE_SHA = git('rev-parse', 'HEAD').stdout.trim();
  const run = trusted => {
    const { status, stderr } = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: w.base, encoding: 'utf8', env: { ...process.env, TRUSTED_DIR: trusted, BASE_SHA } });
    return { status, rules: [...new Set(stderr.trim().split('\n').filter(Boolean).map(line => line.split(' ')[0]))] };
  };
  assert.deepEqual(run(repository), { status: 0, rules: [] });
  // Uma base anterior à categoria não sabe conferir a pasta, então a recusa.
  const older = path.join(w.base, 'anterior'), from = name => JSON.stringify(pathToFileURL(path.join(repository, 'src', name)));
  mkdirSync(path.join(older, 'src'), { recursive: true });
  for (const name of ['package-validation.mjs', 'package-immutability.mjs']) writeFileSync(path.join(older, 'src', name), `export * from ${from(name)};\n`);
  writeFileSync(path.join(older, 'src/scientific-packages.mjs'), `export { checkScientificPackages } from ${from('scientific-packages.mjs')};\n`);
  assert.deepEqual(run(older), { status: 1, rules: ['BASE'] });
  mkdirSync(path.join(w.open, 'demo-restrita-eletricidade'));
  rmSync(path.join(w.restricted, 'README.md'));
  assert.equal(run(repository).status, 1);
  rmSync(path.join(w.open, 'demo-restrita-eletricidade'), { recursive: true });
  assert.deepEqual(run(repository), { status: 1, rules: ['REQUIRED'] });
  rmSync(w.restricted, { recursive: true });
  assert.deepEqual(run(older), { status: 0, rules: [] });
});
