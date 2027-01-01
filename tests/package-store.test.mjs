// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDraft, generateRelease, readActive, restoreRelease, versionsOf } from '../src/package-store.mjs';
import { diffMarkdown, diffReleases } from '../src/package-diff.mjs';
import { validatePackages } from '../src/package-validation.mjs';
import { readRelease } from '../scripts/read-release.mjs';

const semanticOnly = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const validation = semanticOnly ? { checkSchemas: () => [] } : {};
const repository = fileURLToPath(new URL('../', import.meta.url)), original = path.join(repository, 'fixtures/packages');
const code = c => e => e.code === c;
const hasRule = rule => e => e.code === 'INVALID' && e.errors.some(x => x.rule === rule);
const REF = 'https://github.com/exemplo/exemplo/issues/1';

function setup(t, { empty = false } = {}) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-d05-')), root = path.join(base, 'packages'), activeFile = path.join(base, 'maintenance/active-release.json');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  if (empty) { mkdirSync(root); copyTree(path.join(original, 'rights.json'), path.join(root, 'rights.json')); }
  else { copyTree(original, root); mkdirSync(path.dirname(activeFile)); copyTree(path.join(repository, 'maintenance/active-release.json'), activeFile); }
  const args = { root, activeFile, reason: 'Teste', date: '2027-01-20', validation };
  const json = f => JSON.parse(readFileSync(f, 'utf8'));
  const edit = (dir, name, fn) => { const f = path.join(dir, name), x = json(f); writeFileSync(f, JSON.stringify(fn(x) ?? x, null, 2) + '\n'); };
  const draft = (version = '1.2.0', name = version) => { const target = path.join(base, 'drafts', name); createDraft(root, { package_id: 'demo-celulose', version, target }); return target; };
  // Acrescenta 2025 sem tocar nos períodos anteriores.
  const nextYear = dir => edit(dir, 'observations.json', rows => { const r = structuredClone(rows.at(-1)); r.start = '2025-01-01'; r.end = '2025-12-31'; r.correction = null; rows.push(r); });
  return { base, root, activeFile, args, edit, draft, nextYear, json,
    generate: (release_id, drafts, extra) => generateRelease({ ...args, release_id, drafts: [drafts].flat(), ...extra }),
    restore: (release_id, extra) => restoreRelease({ ...args, release_id, ...extra }) };
}
const tree = root => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.join(e.parentPath, e.name)).sort().map(f => [path.relative(root, f), readFileSync(f, 'utf8')]));

test('uma falha no meio da cópia deixa a pasta de pacotes como estava', t => {
  const f = setup(t), dir = f.draft();
  f.nextYear(dir);
  const before = tree(f.root), real = fs.copyFileSync;
  let copies = 0;
  t.after(() => { fs.copyFileSync = real; syncBuiltinESMExports(); });
  fs.copyFileSync = (...args) => { if (++copies === 3) throw new Error('disco cheio'); return real(...args); };
  syncBuiltinESMExports();
  assert.throws(() => f.generate('demo-c', dir), /disco cheio/);
  fs.copyFileSync = real;
  syncBuiltinESMExports();
  assert.deepEqual(tree(f.root), before);
  assert.deepEqual(readdirSync(f.base).filter(name => name.startsWith('.packages-staging-')), []);
  assert.deepEqual(f.generate('demo-c', dir).created.includes('releases/demo-c'), true);
});

test('as duas edições do ensaio se reproduzem byte a byte a partir de uma pasta limpa', t => {
  const f = setup(t, { empty: true });
  for (const [version, release] of [['1.0.0', 'demo-a'], ['1.1.0', 'demo-b']]) {
    const dir = path.join(f.base, 'drafts', version), from = path.join(original, 'demo-celulose', version);
    copyTree(from, dir);
    const { package_id, history, maintainers, cadence, first_review } = f.json(path.join(from, 'manifest.json'));
    rmSync(path.join(dir, 'manifest.json'));
    writeFileSync(path.join(dir, 'draft.json'), JSON.stringify({ package_id, version, history, maintainers, cadence, first_review }));
    // Quem gera no Windows pode ter CRLF no disco.
    writeFileSync(path.join(dir, 'README.md'), readFileSync(path.join(from, 'README.md'), 'utf8').replaceAll('\r\n', '\n').replaceAll('\n', '\r\n'));
    f.generate(release, dir);
  }
  const lf = x => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v.replaceAll('\r\n', '\n')]));
  const expected = lf(tree(original));
  for (const name of ['.gitattributes', 'legacy.json', 'incompatibilities.json']) delete expected[name];
  assert.deepEqual(lf(tree(f.root)), expected);
});

test('nova versão preserva as anteriores e troca a edição ativa', t => {
  const f = setup(t), before = tree(f.root), dir = f.draft();
  f.nextYear(dir);
  const r = f.generate('demo-c', dir);
  assert.deepEqual(r.created, ['demo-celulose/1.2.0', 'releases/demo-c']);
  assert.equal(r.blocked[0].components, 2, 'gerar não concede permissão');
  const active = readActive(f.root, f.activeFile);
  assert.deepEqual([active.release_id, active.previous_release_id], ['demo-c', 'demo-b']);
  const after = tree(f.root);
  for (const [k, v] of Object.entries(before)) assert.equal(after[k], v, k);
  assert.ok(!readdirSync(f.base).some(n => n.startsWith('.packages-staging')));
});

test('repetição idêntica não faz nada e conteúdo diferente sob o mesmo nome é recusado', t => {
  const f = setup(t), dir = f.draft();
  f.nextYear(dir);
  f.generate('demo-c', dir);
  const done = tree(f.base);
  assert.deepEqual([f.generate('demo-c', dir).created, f.generate('demo-c', dir).switched], [[], false]);
  assert.deepEqual(tree(f.base), done);
  writeFileSync(path.join(dir, 'CHANGELOG.md'), '# Outro texto fictício\n');
  assert.throws(() => f.generate('demo-c', dir), code('CONFLICT'));
  assert.throws(() => f.generate('demo-d', dir), code('CONFLICT'));
});

test('falha em qualquer passo devolve a pasta ao estado anterior', t => {
  const f = setup(t), dir = f.draft();
  f.nextYear(dir);
  f.edit(dir, 'series.json', rows => { rows.push({ ...structuredClone(rows[0]), series_id: 'demo-polpa-dois', indicator_id: 'demo_polpa_dois' }); });
  const before = tree(f.base), steps = [];
  for (const stop of ['demo-celulose/1.2.0', 'releases/demo-c', 'registry.json', 'active']) {
    assert.throws(() => f.generate('demo-c', dir, { onStep: s => { steps.push(s); if (s === stop) throw new Error('queda'); } }), /queda/);
    assert.deepEqual(tree(f.base), before, stop);
  }
  assert.equal(steps.at(-1), 'active');
  f.generate('demo-c', dir);
  assert.equal(readActive(f.root, f.activeFile).release_id, 'demo-c');
});

test('interrupção sem limpeza mantém a edição ativa legível e a repetição conclui', async t => {
  const f = setup(t), dir = f.draft();
  f.nextYear(dir);
  f.generate('demo-c', dir);
  // Estado de um processo morto depois de mover só a pasta da versão.
  rmSync(path.join(f.root, 'releases/demo-c'), { recursive: true });
  copyTree(path.join(repository, 'maintenance/active-release.json'), f.activeFile);
  assert.equal((await readRelease(f.root, readActive(f.root, f.activeFile).release_id)).packages[0].version, '1.1.0');
  assert.deepEqual(f.generate('demo-c', dir).created, ['releases/demo-c']);
});

test('base alterada por outra pessoa durante a geração é recusada', t => {
  const f = setup(t), dir = f.draft();
  f.nextYear(dir);
  const checkSchemas = () => { f.edit(f.root, 'rights.json', x => { x[0].notes = 'Mudança concorrente fictícia'; }); return []; };
  assert.throws(() => f.generate('demo-c', dir, { validation: { checkSchemas } }), code('CONCURRENT'));
  assert.deepEqual(versionsOf(f.root, 'demo-celulose'), ['1.0.0', '1.1.0']);
});

test('dados inválidos, rascunho estranho e decisão sem motivo não chegam à pasta', t => {
  const f = setup(t), dir = f.draft(), before = tree(f.root);
  f.edit(dir, 'observations.json', rows => { rows[0].original_value += 1; });
  assert.throws(() => f.generate('demo-c', dir), hasRule('CORRECTION'));
  assert.throws(() => f.generate('demo-c', dir, { reason: ' ' }), code('REASON'));
  assert.throws(() => f.generate('demo-c', dir, { date: '2027-02-31' }), code('DATE'));
  assert.throws(() => f.generate('../fora', dir), code('RELEASE'));
  writeFileSync(path.join(dir, 'script.js'), '');
  assert.throws(() => f.generate('demo-c', dir), code('DRAFT'));
  assert.throws(() => f.draft('1.1.0', 'x'), code('VERSION'));
  assert.throws(() => f.draft('1.2.0'), code('DRAFT'), 'não sobrescreve o rascunho existente');
  assert.deepEqual(tree(f.root), before);
});

test('restaurar só muda a seleção, e a próxima versão segue a mais recente', t => {
  const f = setup(t), before = tree(f.root);
  assert.equal(f.restore('demo-a').previous, 'demo-b');
  assert.equal(readActive(f.root, f.activeFile).index.packages[0].version, '1.0.0');
  assert.deepEqual(tree(f.root), before);
  assert.throws(() => f.restore('demo-a'), code('RELEASE'));
  assert.throws(() => f.restore('demo-z'), code('RELEASE'));
  assert.throws(() => f.restore('demo-b', { reason: '' }), code('REASON'));
  assert.equal(createDraft(f.root, { package_id: 'demo-celulose', version: '1.2.0', target: path.join(f.base, 'novo') }).previous, '1.1.0');
});

test('permissão revogada depois do corte impede a restauração', t => {
  const f = setup(t), grant = allowed => f.edit(f.root, 'rights.json', rows => { rows[0].estado = allowed ? 'verified_open' : 'restricted'; rows[0].redistribution_allowed = rows[0].commercial_use_allowed = rows[0].derivatives_allowed = allowed;
    Object.assign(rows[0], { license_id: 'demo', license_url: 'https://alfa.invalid/licenca', evidence_url: 'https://alfa.invalid/evidencia', verified_at: '2026-01-15' }); });
  grant(true);
  const first = f.draft('1.2.0'); f.nextYear(first); f.generate('demo-c', first);
  const second = f.draft('1.3.0'); f.generate('demo-d', second);
  grant(false);
  assert.throws(() => f.restore('demo-c'), code('REVOKED'));
  assert.equal(readActive(f.root, f.activeFile).release_id, 'demo-d');
});

test('índice adulterado e conversor diferente impedem o uso', t => {
  const f = setup(t);
  const strange = path.join(f.root, 'releases/demo-a/index.json'), x = f.json(strange);
  writeFileSync(strange, JSON.stringify({ ...x, converter_version: '9.0.0' }));
  assert.throws(() => f.restore('demo-a'), code('CONVERTER'));
  f.edit(path.join(f.root, 'releases/demo-b'), 'index.json', i => { i.packages[0].version = '1.0.0'; });
  assert.throws(() => readActive(f.root, f.activeFile), code('ACTIVE'));
});

test('retirada e correção de nome exigem decisão registrada e correspondente', async t => {
  const f = setup(t), dir = f.draft();
  const gone = f.json(path.join(dir, 'observations.json'))[1];
  f.edit(dir, 'observations.json', rows => rows.filter((_, i) => i !== 1));
  f.edit(dir, 'entities.json', rows => { rows[0].name = 'Nome corrigido'; });
  assert.throws(() => f.generate('demo-c', dir), e => hasRule('CORRECTION')(e) && hasRule('REVISION')(e));
  const { series_id, source_id, edition_id, entity, start, end, dimensions } = gone, common = { decided_on: '2027-01-20', reason: 'Fonte retirou o quadro fictício', reference: REF };
  const old = f.json(path.join(f.root, 'demo-celulose/1.1.0/entities.json'))[0];
  const withdrawal = { ...common, type: 'observation_withdrawn', observation: { series_id, source_id, edition_id, entity, start, end, dimensions } };
  const rename = { ...common, type: 'entity_renamed', entity: { kind: old.kind, id: old.id }, previous_name: old.name, name: 'Nome corrigido' };
  const put = list => writeFileSync(path.join(dir, 'revisions.json'), JSON.stringify(list));
  put([withdrawal, withdrawal, rename]);
  assert.throws(() => f.generate('demo-c', dir), hasRule('REVISION_RECORD'));
  put([withdrawal, { ...rename, previous_name: 'Outro' }]);
  assert.throws(() => f.generate('demo-c', dir), hasRule('REVISION_RECORD'));
  put([{ ...withdrawal, version: '1.0.0' }, rename]);
  assert.throws(() => f.generate('demo-c', dir), code('DRAFT'));
  put([withdrawal, rename]);
  f.generate('demo-c', dir);
  assert.deepEqual(f.generate('demo-c', dir).created, []);
  assert.ok(existsSync(path.join(f.root, 'demo-celulose/1.0.0/observations.json')));
  const next = f.draft('1.3.0'); f.nextYear(next); f.generate('demo-d', next);
  assert.deepEqual(validatePackages(f.root, validation).errors, []);
  const d = diffReleases(await readRelease(f.root, 'demo-b'), await readRelease(f.root, 'demo-c'));
  assert.deepEqual([d.packages[0].rows.withdrawn.length, d.packages[0].entities], [1, [old.id]]);
  assert.ok(d.reasons.includes('registro retirado') && d.reasons.includes('entidade corrigida'));
});

test('esquema recusa decisão sem referência', { skip: semanticOnly && 'requer PowerShell 7.4+ (pwsh)' }, t => {
  const f = setup(t);
  writeFileSync(path.join(f.root, 'revisions.json'), JSON.stringify([{ package_id: 'demo-celulose', version: '1.1.0', type: 'entity_renamed', entity: { kind: 'territory', id: 'XAA' }, previous_name: 'a', name: 'b', decided_on: '2027-01-20', reason: 'x' }]));
  assert.ok(validatePackages(f.root).errors.some(e => e.rule === 'SCHEMA' && e.file === 'revisions.json'));
});

test('relatório separa acréscimo de correção e não mostra valores', async t => {
  const f = setup(t);
  const routine = diffReleases(await readRelease(f.root, 'demo-a'), await readRelease(f.root, 'demo-b'));
  assert.equal(routine.review, 'routine');
  assert.deepEqual([routine.packages[0].rows.added.length, routine.packages[0].rows.unchanged], [1, 4]);
  const dir = f.draft();
  f.edit(dir, 'observations.json', rows => { rows[0].original_value = 987654; rows[0].transformation.value = 987.654;
    rows[0].correction = { previous_version: '1.1.0', previous_value: 1250, previous_status: rows[0].status, reason: 'De 1250 para 987654' }; });
  f.edit(dir, 'series.json', rows => { rows[0].operations[0].reason = 'Outro motivo | < 0,5'; });
  f.generate('demo-c', dir);
  const d = diffReleases(await readRelease(f.root, 'demo-b'), await readRelease(f.root, 'demo-c'));
  assert.deepEqual([d.review, d.reasons], ['extended', ['revisão retroativa', 'série criada, retirada ou alterada']]);
  assert.deepEqual(d.packages[0].rows.corrected[0].fields, ['original_value', 'transformation']);
  const text = diffMarkdown(d);
  assert.doesNotMatch(text, /987|1250/);
  assert.match(text, /Revisão ampliada/);
});

test('mudança só nos direitos exige revisão ampliada', async t => {
  const f = setup(t), a = await readRelease(f.root, 'demo-b'), b = structuredClone(a);
  b.rights[0].estado = 'restricted'; b.rights[0].redistribution_allowed = false;
  const d = diffReleases(a, b);
  assert.deepEqual([d.review, d.reasons, d.rights.length], ['extended', ['direitos alterados'], 1]);
});
