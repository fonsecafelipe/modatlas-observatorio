// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: gerador e edição ativa em packages/, a pasta dos dados reais. Repositório temporário, e tudo é fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maintenanceErrors, readMaintenance } from '../scripts/check-maintenance.mjs';
import { packageFolder } from '../scripts/package-folders.mjs';
import { planMaintenance } from '../src/maintenance.mjs';
import { createDraft, generateRelease, readActive, reinstateRelease, restoreRelease, usedRights, withdrawRelease } from '../src/package-store.mjs';
import { openRights, selectionFile, writeDraft } from '../fixtures/pilot-ember.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const withoutPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const put = (file, value) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); };
const code = c => e => e.code === c;
const refused = rule => e => e.code === 'INVALID' && e.errors.some(x => x.rule === rule);
const files = dir => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort() : null);
const [OPEN] = openRights();
const OTHER = { ...OPEN, id: 'outra-fonte', source_id: 'outra-fonte' };
// A terceira camada só existe no segundo rascunho.
const offer = id => selectionFile(id === 'piloto-a' ? ['intensidade-carbono', 'renovaveis'] : undefined);
const record = package_id => ({ package_id, primary: 'curadoria', backup: 'apoio', state: 'active', last_check: null, result: null, evidence: null, next_review: '2027-12-01' });

// Repositório com o inventário oficial e sem packages/.
function setup(t, rights = [OPEN, OTHER]) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-74-')), repository = path.join(base, 'repo');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const licensing = name => path.join(repository, 'docs/licensing', name + '.json');
  const setRights = list => put(licensing('component-rights'), list);
  setRights(rights);
  put(licensing('source-editions'), [{ source_id: OPEN.source_id, edition_id: OPEN.edition_id, edition_identified: true }]);
  const folder = () => packageFolder(repository, { scientific: true, checkSchemas: () => [] });
  const decision = { reason: 'Ensaio fictício', date: '2027-01-10' };
  // O rascunho do piloto fictício, apresentado como científico: endereço comum no lugar do reservado a exemplos.
  const draft = (id, change = {}) => {
    const dir = writeDraft(path.join(base, 'drafts', id), id), sources = path.join(dir, 'sources.json'), control = path.join(dir, 'draft.json');
    writeFileSync(sources, readFileSync(sources, 'utf8').replace(/https:\/\/[\w.-]+\.invalid/g, 'https://dados.example.org'));
    put(control, { ...json(control), contract_version: '0.2.0', state: 'scientific', ...change });
    return dir;
  };
  const generate = (id, options = {}) => generateRelease({ ...folder(), ...decision, release_id: id, drafts: options.drafts ?? [draft(id)], selection: offer(id), ...options });
  return { base, repository, folder, decision, draft, generate, setRights, licensing, root: path.join(repository, 'packages'),
    active: () => readActive(folder().root, folder().activeFile)?.release_id ?? null };
}

test('sem a opção, a pasta é a dos exemplos, com a edição ativa de sempre', () => {
  const f = packageFolder(project);
  assert.deepEqual([f.root, f.activeFile].map(p => path.relative(project, p).replaceAll('\\', '/')), ['fixtures/packages', 'maintenance/active-release.json']);
  assert.equal(readActive(f.root, f.activeFile).release_id, json(f.activeFile).release_id);
});

test('a primeira geração cria packages/ e a edição ativa própria, sem tocar na demonstração', t => {
  const w = setup(t);
  put(path.join(w.repository, 'maintenance/active-release.json'), { release_id: 'demo-b' });
  const result = w.generate('piloto-a');
  assert.deepEqual([result.switched, result.blocked], [true, []]);
  assert.equal(w.active(), 'piloto-a');
  assert.deepEqual(json(path.join(w.repository, 'maintenance/active-release.json')), { release_id: 'demo-b' });
  assert.deepEqual(files(path.join(w.repository, 'maintenance')), ['active-release.json', 'scientific/active-release.json']);
  w.generate('piloto-b');
  assert.equal(w.active(), 'piloto-b');
  assert.deepEqual(w.folder().check(w.root).errors, []);
  assert.deepEqual(readdirSync(w.repository).sort(), ['docs', 'maintenance', 'packages'], 'sem pasta temporária');
});

test('uma pasta packages/ vazia vale como primeira geração', t => {
  const w = setup(t);
  mkdirSync(w.root);
  w.generate('piloto-a');
  assert.equal(w.active(), 'piloto-a');
});

test('os direitos vêm do inventário, só com as fontes usadas, e acompanham a mudança dele', t => {
  const w = setup(t);
  w.generate('piloto-a');
  assert.deepEqual(json(path.join(w.root, 'rights.json')), [OPEN]);
  const newer = { ...OPEN, verified_at: '2027-01-05' };
  w.setRights([OTHER, newer]);
  w.generate('piloto-b');
  assert.deepEqual(json(path.join(w.root, 'rights.json')), [newer]);
  assert.deepEqual(json(path.join(w.root, 'releases/piloto-a/rights.json')), [OPEN], 'o corte anterior não muda');
});

test('a fonte das coordenadas também traz o registro de direitos', t => {
  const GEO = { ...OPEN, id: 'mapa', source_id: 'mapa', component: 'coordinates' }, w = setup(t, [OPEN, GEO, OTHER]), selection = offer('piloto-a');
  selection.selections[0].coordinate_source = { source_id: 'mapa', edition_id: GEO.edition_id };
  let seen;
  const check = root => { seen = ['rights.json', 'releases/nova/rights.json'].map(name => json(path.join(root, name)).map(r => r.id)); throw new Error('basta'); };
  const generate = selected => assert.throws(() => w.generate('nova', { drafts: [w.draft('piloto-a')], selection: selected, check }), /basta/);
  generate(selection);
  assert.deepEqual(seen, [[OPEN.id, 'mapa'], [OPEN.id, 'mapa']]);
  // Declarada só por uma edição já gravada, fica na cópia da pasta e fora do corte da nova.
  put(path.join(w.root, 'releases/velha/selection.json'), selection);
  generate(offer('piloto-a'));
  assert.deepEqual(seen, [[OPEN.id, 'mapa'], [OPEN.id]]);
});

test('direito fechado, edição não identificada e pacote fictício são recusados, e a pasta não fica', t => {
  const cases = [['RIGHTS_CLOSED', w => w.setRights([{ ...OPEN, estado: 'verified_conditional', redistribution_allowed: 'conditional' }])],
    ['EDITION', w => put(w.licensing('source-editions'), [])], ['RIGHTS_REFERENCE', w => w.setRights([OTHER])]];
  for (const [rule, change] of cases) {
    const w = setup(t);
    change(w);
    assert.throws(() => w.generate('piloto-a'), refused(rule), rule);
    assert.deepEqual([files(w.root), existsSync(path.join(w.repository, 'maintenance'))], [null, false], rule);
  }
  const w = setup(t);
  assert.throws(() => w.generate('piloto-a', { drafts: [writeDraft(path.join(w.base, 'ficticio'), 'piloto-a')] }), refused('STATE'));
  assert.equal(files(w.root), null);
});

test('uma interrupção em qualquer passo da primeira geração não deixa a pasta', t => {
  const steps = [], first = setup(t);
  first.generate('piloto-a', { onStep: s => steps.push(s) });
  assert.ok(steps.includes('rights.json') && steps.includes('registry.json') && steps.includes('active'));
  for (const stop of steps) {
    const w = setup(t);
    assert.throws(() => w.generate('piloto-a', { onStep: s => { if (s === stop) throw new Error('queda'); } }), /queda/);
    assert.deepEqual([files(w.root), existsSync(w.root)], [null, false], stop);
  }
});

test('depois de uma queda no meio da primeira geração, repetir o comando conclui o trabalho', t => {
  const done = setup(t);
  done.generate('piloto-a');
  const names = files(done.root), top = ['demo-eletricidade', 'releases', 'registry.json', 'rights.json'];
  for (const kept of [[], top.slice(0, 1), top.slice(0, 2), top.slice(0, 3), ['demo-eletricidade', 'releases', 'rights.json'], top]) {
    const w = setup(t);
    mkdirSync(w.root);
    for (const name of kept) copyTree(path.join(done.root, name), path.join(w.root, name));
    w.generate('piloto-a');
    assert.deepEqual([files(w.root), w.active(), w.folder().check(w.root).errors], [names, 'piloto-a', []], kept.join());
  }
});

test('arquivo estranho em packages/ é acusado pela validação e não é apagado', t => {
  const w = setup(t);
  mkdirSync(w.root);
  writeFileSync(path.join(w.root, 'notas.txt'), 'não apagar');
  assert.throws(() => w.generate('piloto-a'), refused('LAYOUT'));
  assert.deepEqual(files(w.root), ['notas.txt']);
});

test('outra geração durante a primeira é percebida', t => {
  const w = setup(t), folder = w.folder(), check = root => { const r = folder.check(root); mkdirSync(w.root); return r; };
  assert.throws(() => w.generate('piloto-a', { check }), code('CONCURRENT'));
});

test('se a edição ativa não puder ser gravada, a pasta da agenda também não fica', t => {
  const w = setup(t), dir = path.join(w.repository, 'maintenance/scientific');
  assert.throws(() => w.generate('piloto-a', { activeFile: path.join(dir, 'nome\0invalido.json') }));
  assert.deepEqual([existsSync(w.root), existsSync(dir)], [false, false]);
});

test('os direitos copiados são os da fonte na mesma edição, em todas as versões e seleções', t => {
  const w = setup(t), right = (source_id, edition_id) => ({ id: `${source_id}-${edition_id}`, source_id, edition_id });
  const all = [right('a', 'e1'), right('a', 'e2'), right('a', 'e3'), right('mapa', 'e1'), right('b', 'e1')];
  put(path.join(w.root, 'p/1.0.0/sources.json'), [{ source_id: 'a', edition_id: 'e1' }]);
  put(path.join(w.root, 'p/1.1.0/sources.json'), [{ source_id: 'a', edition_id: 'e2' }]);
  const points = { selections: [{ coordinate_source: { source_id: 'mapa', edition_id: 'e1' } }, {}] };
  assert.deepEqual(usedRights(w.root, all, [['p', '1.0.0'], ['p', '1.1.0']], [null, points]).map(r => r.id), ['a-e1', 'a-e2', 'mapa-e1']);
});

test('a cópia da pasta reúne todas as versões, e a da edição, só as fontes dela', t => {
  const w = setup(t);
  w.generate('piloto-a');
  // A versão seguinte troca de fonte.
  const dir = w.draft('piloto-b'), swap = text => text.replaceAll(OPEN.id, OTHER.id).replaceAll(`"${OPEN.source_id}"`, `"${OTHER.source_id}"`);
  for (const name of readdirSync(dir)) writeFileSync(path.join(dir, name), swap(readFileSync(path.join(dir, name), 'utf8')));
  let seen;
  const check = at => { seen = ['rights.json', 'releases/piloto-b/rights.json'].map(name => json(path.join(at, name)).map(r => r.id)); throw new Error('basta'); };
  assert.throws(() => w.generate('piloto-b', { drafts: [dir], selection: JSON.parse(swap(JSON.stringify(offer('piloto-b')))), check }), /basta/);
  assert.deepEqual(seen, [[OPEN.id, OTHER.id], [OTHER.id]]);
});

test('inventário ilegível não impede a retirada nem a leitura da agenda', async t => {
  const w = setup(t);
  w.generate('piloto-a');
  writeFileSync(w.licensing('component-rights'), '{');
  assert.throws(() => w.generate('piloto-b'), /component-rights\.json ausente ou ilegível/);
  assert.deepEqual((await readMaintenance(w.repository, { scientific: true })).errors, []);
  withdrawRelease({ ...w.folder(), ...w.decision, decided_by: 'Pessoa fictícia', release_id: 'piloto-a' });
  assert.equal(w.active(), null);
});

test('uma falha na segunda geração devolve os direitos anteriores', t => {
  const w = setup(t);
  w.generate('piloto-a');
  const before = files(w.root);
  w.setRights([{ ...OPEN, verified_at: '2027-01-05' }]);
  assert.throws(() => w.generate('piloto-b', { onStep: s => { if (s === 'active') throw new Error('queda'); } }), /queda/);
  assert.deepEqual([files(w.root), json(path.join(w.root, 'rights.json')), w.active()], [before, [OPEN], 'piloto-a']);
});

test('restaurar e desfazer a retirada conferem o inventário atual, e não a cópia', t => {
  const w = setup(t);
  w.generate('piloto-a');
  w.generate('piloto-b');
  const closed = [{ ...OPEN, estado: 'restricted', redistribution_allowed: false }];
  const restore = () => restoreRelease({ ...w.folder(), ...w.decision, release_id: 'piloto-a' });
  w.setRights(closed);
  assert.throws(restore, refused('RIGHTS_CLOSED'));
  // Sem a conferência da pasta, a comparação com o corte ainda usa o inventário.
  assert.throws(() => restoreRelease({ ...w.folder(), check: () => ({ errors: [], blocked: [] }), ...w.decision, release_id: 'piloto-a' }), code('REVOKED'));
  assert.equal(w.active(), 'piloto-b');
  w.setRights([OPEN]);
  restore();
  assert.equal(w.active(), 'piloto-a');
  const by = { decided_by: 'Pessoa fictícia' };
  withdrawRelease({ ...w.folder(), ...w.decision, ...by, release_id: 'piloto-a' });
  assert.equal(w.active(), null);
  w.setRights(closed);
  const back = () => reinstateRelease({ ...w.folder(), ...w.decision, ...by, release_id: 'piloto-a' });
  assert.throws(back, refused('RIGHTS_CLOSED'));
  assert.throws(() => reinstateRelease({ ...w.folder(), check: () => ({ errors: [], blocked: [] }), ...w.decision, ...by, release_id: 'piloto-a' }), code('REVOKED'));
  w.setRights([OPEN]);
  back();
  assert.equal(w.active(), 'piloto-a');
});

test('o rascunho seguinte parte da versão científica', t => {
  const w = setup(t), target = path.join(w.base, 'novo');
  assert.throws(() => createDraft(w.root, { package_id: 'demo-eletricidade', version: '1.0.0', target }), code('DRAFT'));
  w.generate('piloto-a');
  createDraft(w.root, { package_id: 'demo-eletricidade', version: '9.0.0', target });
  assert.deepEqual([json(path.join(target, 'draft.json')).state, json(path.join(target, 'draft.json')).contract_version], ['scientific', '0.2.0']);
});

test('a agenda científica só cobra depois do primeiro pacote', async t => {
  const w = setup(t), read = () => readMaintenance(w.repository, { scientific: true }), rules = async () => (await read()).errors.map(e => [e.file, e.rule]);
  const none = await read();
  assert.deepEqual([none.empty, none.active, none.packages, none.errors], [true, null, [], []]);
  w.generate('piloto-a');
  const m = await read();
  assert.deepEqual([m.empty, m.active.release_id, m.packages, m.errors], [false, 'piloto-a', ['demo-eletricidade'], []]);
  const dir = path.join(w.repository, 'maintenance/scientific');
  const [action] = planMaintenance({ ...m, today: '2027-02-01', issues: [] });
  assert.match(action.body, /`maintenance\/scientific\/demo-eletricidade\.json`/);
  put(path.join(dir, 'demo-eletricidade.json'), record('demo-eletricidade'));
  put(path.join(dir, 'sem-pacote.json'), record('sem-pacote'));
  assert.deepEqual(await rules(), [['maintenance/scientific/sem-pacote.json', 'MAINTENANCE_PACKAGE']]);
  rmSync(path.join(dir, 'sem-pacote.json'));
  rmSync(path.join(dir, 'active-release.json'));
  assert.deepEqual(await rules(), [['maintenance/scientific/active-release.json', 'ACTIVE']]);
  rmSync(w.root, { recursive: true });
  assert.ok((await rules()).some(([, rule]) => rule === 'ACTIVE'), 'agenda sem a pasta de pacotes é erro');
});

test('o mesmo pacote não pode estar nas duas agendas', async t => {
  const w = setup(t);
  w.generate('piloto-a');
  put(path.join(w.repository, 'maintenance/scientific/demo-eletricidade.json'), record('demo-eletricidade'));
  put(path.join(w.repository, 'maintenance/demo-eletricidade.json'), record('demo-eletricidade'));
  assert.ok((await maintenanceErrors(w.repository)).some(e => e.file === 'maintenance/scientific/demo-eletricidade.json' && e.rule === 'MAINTENANCE_DUPLICATE'));
  rmSync(path.join(w.repository, 'maintenance/demo-eletricidade.json'));
  assert.ok(!(await maintenanceErrors(w.repository)).some(e => e.rule === 'MAINTENANCE_DUPLICATE'));
  // Sem registro na agenda real, basta o pacote estar na edição ativa: os alertas se cruzariam do mesmo modo.
  rmSync(path.join(w.repository, 'maintenance/scientific/demo-eletricidade.json'));
  put(path.join(w.repository, 'maintenance/demo-eletricidade.json'), record('demo-eletricidade'));
  assert.ok((await maintenanceErrors(w.repository)).some(e => e.rule === 'MAINTENANCE_DUPLICATE'));
});

test('o Git mantém LF em packages/, porque os resumos dependem dos bytes', () => {
  const { stdout } = spawnSync('git', ['check-attr', 'text', 'eol', '--', 'packages/x/1.0.0/series.json', 'packages/rights.json'], { cwd: project, encoding: 'utf8' });
  assert.deepEqual(stdout.trim().split(/\r?\n/).map(l => l.split(': ').at(-1)), ['set', 'lf', 'set', 'lf']);
});

test('os comandos aceitam --scientific de ponta a ponta', { skip: withoutPwsh && 'requer PowerShell 7.4+ (pwsh)' }, t => {
  const w = setup(t);
  // A agenda dos dados reais fica de fora: ela aponta para packages/, que este repositório de ensaio não copia.
  for (const dir of ['src', 'scripts', 'schemas', 'maintenance', 'fixtures']) copyTree(path.join(project, dir), path.join(w.repository, dir),
    { filter: source => path.relative(project, source) !== path.join('maintenance', 'scientific') });
  copyTree(path.join(project, 'package.json'), path.join(w.repository, 'package.json'));
  const run = (script, ...args) => { const r = spawnSync(process.execPath, [`scripts/${script}.mjs`, ...args], { cwd: w.repository, encoding: 'utf8', env: { ...process.env, GITHUB_TOKEN: '', GITHUB_REPOSITORY: '', PACKAGES_BASE_SHA: '' } }); return [r.status, r.stdout + r.stderr]; };
  const includes = ([status, text], expected, ...parts) => { assert.equal(status, expected, text); for (const p of parts) assert.ok(text.includes(p), text); };
  includes(run('packages', 'status', '--scientific'), 0, 'Edição ativa: nenhuma');
  put(path.join(w.base, 'selecao.json'), offer('piloto-a'));
  includes(run('packages', 'generate', 'piloto-a', w.draft('piloto-a'), '--scientific', '--selection', path.join(w.base, 'selecao.json'), '--reason', 'Ensaio fictício'), 0,
    'Edição ativa: piloto-a', 'aprovação expressa do responsável');
  const agenda = path.join(w.repository, 'maintenance/scientific/demo-eletricidade.json');
  put(agenda, record('demo-eletricidade'));
  includes(run('packages', 'status', '--scientific'), 0, 'Edição ativa: piloto-a', 'demo-eletricidade', 'Próxima revisão: 2027-12-01');
  rmSync(agenda);
  includes(run('packages', 'status'), 0, 'Edição ativa: demo-b');
  includes(run('validate-packages'), 0, 'Edição ativa com dados reais: piloto-a', 'todos com direitos abertos');
  includes(run('check-maintenance', '--today=2027-01-01'), 0, 'demo-celulose', 'create demo-eletricidade');
  put(path.join(w.repository, 'maintenance/scientific/sem-pacote.json'), record('sem-pacote'));
  includes(run('validate-packages'), 1, '[MAINTENANCE_PACKAGE] "maintenance/scientific/sem-pacote.json"');
  rmSync(path.join(w.repository, 'maintenance/scientific/sem-pacote.json'));
  // Seleção que o conversor recusa, com os resumos refeitos.
  const release = path.join(w.root, 'releases/piloto-a'), active = path.join(w.repository, 'maintenance/scientific/active-release.json');
  const kept = [path.join(release, 'selection.json'), path.join(release, 'index.json'), active].map(file => [file, readFileSync(file)]);
  const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex'), [[selectionPath], [indexPath]] = kept, altered = json(selectionPath);
  altered.selections[0].period = { mode: 'common', start: '1999-01-01', end: '1999-12-31' };
  put(selectionPath, altered);
  put(indexPath, { ...json(indexPath), selection_sha256: sha(selectionPath) });
  put(active, { ...json(active), index_sha256: sha(indexPath) });
  includes(run('validate-packages'), 1, '[OFFER] "packages/releases/piloto-a/selection.json"');
  for (const [file, bytes] of kept) writeFileSync(file, bytes);
  // Os demais comandos também agem só em packages/.
  const demo = () => [files(path.join(w.repository, 'fixtures/packages')), readFileSync(path.join(w.repository, 'maintenance/active-release.json'), 'utf8')], before = demo();
  const why = ['--scientific', '--reason', 'Ensaio fictício'], by = ['--by', 'Pessoa fictícia'];
  includes(run('packages', 'draft', 'demo-eletricidade', '9.0.0', path.join(w.base, 'novo'), '--scientific'), 0, 'Rascunho criado');
  put(path.join(w.base, 'selecao-b.json'), offer('piloto-b'));
  includes(run('packages', 'generate', 'piloto-b', w.draft('piloto-b'), '--selection', path.join(w.base, 'selecao-b.json'), ...why), 0, 'Edição ativa: piloto-b');
  includes(run('packages', 'diff', 'piloto-a', 'piloto-b', '--scientific'), 0, 'piloto-b');
  includes(run('packages', 'restore', 'piloto-a', ...why), 0, 'Edição ativa: piloto-a');
  includes(run('packages', 'withdraw', 'piloto-a', ...why, ...by), 0, 'Edição retirada: piloto-a');
  rmSync(path.join(w.repository, 'maintenance/demo-celulose.json'));
  includes(run('check-maintenance', '--today=2027-01-01'), 0, 'piloto-a foi retirada', 'create demo-celulose');
  put(path.join(w.repository, 'maintenance/demo-celulose.json'), record('demo-celulose'));
  includes(run('packages', 'reinstate', 'piloto-a', ...why, ...by), 0, 'Edição ativa: piloto-a');
  assert.deepEqual(demo(), before);
  // Um defeito numa agenda não esconde a outra.
  rmSync(path.join(w.repository, 'maintenance/active-release.json'));
  includes(run('check-maintenance', '--today=2027-01-01'), 1, 'Edição ativa ausente ou inválida', 'create demo-eletricidade');
});
