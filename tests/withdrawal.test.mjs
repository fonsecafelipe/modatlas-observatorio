// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #119: retirada de edição, com registro e sem substituição silenciosa. Tudo é fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateRelease, readActive, readLast, reinstateRelease, restoreRelease, withdrawnDates, withdrawRelease } from '../src/package-store.mjs';
import { validatePackages } from '../src/package-validation.mjs';
import { withdrawalErrors } from '../src/package-release.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { maintenanceMessage, readMaintenance } from '../scripts/check-maintenance.mjs';
import { openRights, selectionFile, writeDraft } from '../fixtures/pilot-ember.mjs';

const code = c => e => e.code === c;
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const put = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const tree = root => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.join(e.parentPath, e.name)).sort().map(f => [path.relative(root, f), readFileSync(f, 'utf8')]));
const REF = 'https://github.com/exemplo/exemplo/issues/1';
const WHY = { reason: 'Erro fictício na fonte', decided_by: 'Pessoa fictícia', date: '2027-01-10', reference: REF };

// Duas edições fictícias no contrato 0.3.0. A segunda é a ativa.
function setup(t, { state } = {}) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-119-')), root = path.join(base, 'packages'), activeFile = path.join(base, 'active-release.json');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(root);
  put(path.join(root, 'rights.json'), openRights());
  const validation = { checkSchemas: () => [], ...(state ? { allowScientific: true } : {}) };
  const args = { root, activeFile, reason: 'Ensaio fictício', date: '2026-12-23', validation };
  const draft = id => {
    const dir = writeDraft(path.join(base, 'drafts', id), id);
    if (state) {
      put(path.join(dir, 'draft.json'), { ...json(path.join(dir, 'draft.json')), state });
      put(path.join(dir, 'sources.json'), json(path.join(dir, 'sources.json')).map(s => ({ ...s, url: 'https://dados.example.org/x' })));
    }
    return dir;
  };
  const f = { base, root, activeFile, validation, draft, file: path.join(root, 'withdrawals.json'),
    generate: (release_id, extra) => generateRelease({ ...args, release_id, ...extra }),
    restore: release_id => restoreRelease({ ...args, release_id, date: '2027-02-01' }),
    withdraw: (release_id, extra) => withdrawRelease({ root, activeFile, release_id, ...WHY, ...extra }),
    reinstate: (release_id, extra) => reinstateRelease({ root, activeFile, release_id, validation, ...WHY, reason: 'Causa resolvida', date: '2027-02-01', ...extra }),
    active: () => readActive(root, activeFile)?.release_id ?? null, rules: () => validatePackages(root, validation).errors.map(e => e.rule) };
  f.generate('piloto-a', { drafts: [draft('piloto-a')], selection: selectionFile(['intensidade-carbono', 'renovaveis']) });
  f.generate('piloto-b', { drafts: [draft('piloto-b')], selection: selectionFile() });
  return f;
}

test('a retirada registra data, motivo e responsável e não apaga nem promove nada', t => {
  const f = setup(t), before = tree(f.base);
  assert.deepEqual(f.withdraw('piloto-b'), { was_active: true, shared: [] });
  const index = json(path.join(f.root, 'releases/piloto-b/index.json'));
  assert.equal(f.active(), null);
  assert.deepEqual(json(f.file), [{ release_id: 'piloto-b', index_sha256: json(f.activeFile).index_sha256,
    packages: index.packages, selection_sha256: index.selection_sha256,
    series: json(path.join(f.root, 'releases/piloto-b/registry.json')).map(x => x.series_id), doi: null, withdrawn_on: '2027-01-10',
    reason: WHY.reason, decided_by: WHY.decided_by, reference: REF, reinstated: null }]);
  const after = tree(f.base);
  delete after[path.join('packages', 'withdrawals.json')];
  assert.deepEqual(after, before);
  assert.deepEqual(f.rules(), []);
});

test('sem motivo, responsável, data ou edição válida, nada é gravado', t => {
  const f = setup(t);
  assert.throws(() => f.withdraw('piloto-b', { reason: ' ' }), code('REASON'));
  assert.throws(() => f.withdraw('piloto-b', { decided_by: undefined }), code('DECIDED_BY'));
  assert.throws(() => f.withdraw('piloto-b', { date: '2027-02-31' }), code('DATE'));
  assert.throws(() => f.withdraw('piloto-b', { reference: 'nota solta' }), code('REFERENCE'));
  assert.throws(() => f.withdraw('piloto-b', { reason: 'x <b>y</b>' }), code('REASON'));
  for (const id of ['piloto-z', '../piloto-b', undefined]) assert.throws(() => f.withdraw(id), code('RELEASE'));
  assert.equal(existsSync(f.file), false);
  assert.equal(f.active(), 'piloto-b');
  f.withdraw('piloto-b');
  const once = readFileSync(f.file, 'utf8');
  assert.throws(() => f.withdraw('piloto-b'), code('WITHDRAWN'));
  assert.equal(readFileSync(f.file, 'utf8'), once);
});

test('a retirada funciona mesmo com a pasta de pacotes inválida', t => {
  const f = setup(t);
  writeFileSync(path.join(f.root, 'sobra.txt'), 'x');
  assert.ok(f.rules().includes('LAYOUT'));
  f.withdraw('piloto-b');
  assert.equal(f.active(), null);
});

test('o leitor responde WITHDRAWN com a data, sem motivo nem responsável, e nenhuma edição toma o lugar', async t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  const releases = [await readRelease(f.root, 'piloto-a'), await readRelease(f.root, 'piloto-b')];
  const files = buildArtifacts({ releases, rights: openRights(), active: f.active(), withdrawn: withdrawnDates(f.root) });
  const reader = createReader({ fetchText: async p => files.get(p) });
  await assert.rejects(reader.catalog('piloto-b'), e => e.code === 'WITHDRAWN' && e.date === '2027-01-10');
  assert.equal((await reader.releases()).data.active, null);
  assert.equal((await reader.catalog('piloto-a')).release_id, 'piloto-a');
  assert.doesNotMatch([...files.values()].join(''), /Erro fictício na fonte|Pessoa fictícia/);
});

test('retirar uma edição que não é a ativa mantém a ativa', t => {
  const f = setup(t);
  assert.equal(f.withdraw('piloto-a').was_active, false);
  assert.equal(f.active(), 'piloto-b');
  assert.throws(() => f.restore('piloto-a'), code('WITHDRAWN'));
});

test('depois da retirada, outra edição só entra por ação expressa', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  assert.equal(f.active(), null);
  assert.equal(f.restore('piloto-a').previous, 'piloto-b');
  assert.equal(f.active(), 'piloto-a');
  assert.throws(() => f.restore('piloto-b'), code('WITHDRAWN'));
  assert.equal(f.active(), 'piloto-a');
});

test('o gerador não reativa a edição retirada nem a repete com outro nome', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  const same = { drafts: [f.draft('piloto-b')], selection: selectionFile() }, before = tree(f.base);
  assert.throws(() => f.generate('piloto-b', same), code('WITHDRAWN'));
  assert.throws(() => f.generate('piloto-c', { selection: selectionFile() }), code('WITHDRAWN'));
  assert.deepEqual(tree(f.base), before);
  // A correção parte dos pacotes da edição retirada, e isso é informado.
  const r = f.generate('piloto-c', { selection: selectionFile(['geracao']) });
  assert.deepEqual([r.previous, r.from_withdrawn, f.active()], ['piloto-b', true, 'piloto-c']);
});

test('a volta exige decisão registrada, direitos vigentes e o mesmo conversor', t => {
  const f = setup(t);
  assert.throws(() => f.reinstate('piloto-b'), code('RELEASE'));
  f.withdraw('piloto-b');
  const closed = readFileSync(f.file, 'utf8');
  assert.throws(() => f.reinstate('piloto-b', { reason: '' }), code('REASON'));
  assert.throws(() => f.reinstate('piloto-b', { decided_by: '' }), code('DECIDED_BY'));
  assert.throws(() => f.reinstate('piloto-b', { date: '2027-01-09' }), code('DATE'));
  put(path.join(f.root, 'rights.json'), openRights({ derivatives_allowed: false }));
  assert.throws(() => f.reinstate('piloto-b'), code('REVOKED'));
  put(path.join(f.root, 'rights.json'), openRights());
  assert.equal(readFileSync(f.file, 'utf8'), closed);
  assert.equal(f.active(), null);
  f.reinstate('piloto-b');
  assert.equal(f.active(), 'piloto-b');
  const [record] = json(f.file);
  assert.deepEqual(record.reinstated, { decided_on: '2027-02-01', reason: 'Causa resolvida', decided_by: WHY.decided_by, reference: REF });
  assert.equal(record.reason, WHY.reason);
  assert.deepEqual(withdrawnDates(f.root), {});
  // Nova retirada é outra linha.
  assert.throws(() => f.withdraw('piloto-b', { date: '2027-01-31' }), code('DATE'));
  f.withdraw('piloto-b', { date: '2027-03-01' });
  assert.equal(json(f.file).length, 2);
  assert.deepEqual(withdrawnDates(f.root), { 'piloto-b': '2027-03-01' });
  assert.deepEqual(f.rules(), []);
});

test('a volta troca a edição ativa, e uma falha na troca devolve o registro da retirada', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  f.restore('piloto-a');
  const before = tree(f.base);
  assert.throws(() => f.reinstate('piloto-b', { onStep: step => { if (step === 'active') throw new Error('queda'); } }), /queda/);
  assert.deepEqual(tree(f.base), before);
  assert.equal(f.reinstate('piloto-b').previous, 'piloto-a');
  assert.equal(f.active(), 'piloto-b');
});

test('falha ou interrupção na gravação preserva um estado íntegro', t => {
  const f = setup(t), before = tree(f.base);
  assert.throws(() => f.withdraw('piloto-b', { onStep: () => { throw new Error('queda'); } }), /queda/);
  assert.deepEqual(tree(f.base), before);
  assert.equal(f.active(), 'piloto-b');
  // Interrupção sem limpeza: sobra só o temporário, fora da pasta dos pacotes, e repetir conclui.
  writeFileSync(path.join(f.base, 'withdrawals.json.999.tmp'), '[{');
  assert.deepEqual(f.rules(), []);
  f.withdraw('piloto-b');
  assert.equal(f.active(), null);
});

test('registro de retiradas ilegível ou adulterado não devolve edição alguma', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  const [record] = json(f.file);
  for (const text of ['', '{', 'null', '{}', '[null]', JSON.stringify([{ ...record, withdrawn_on: 'ontem' }]), JSON.stringify([record, record]),
    JSON.stringify([{ ...record, extra: 1 }]), JSON.stringify([{ ...record, reinstated: {} }])]) {
    writeFileSync(f.file, text);
    for (const act of [f.active, () => withdrawnDates(f.root), () => f.withdraw('piloto-a'), () => f.reinstate('piloto-b'), () => f.restore('piloto-a')]) {
      assert.throws(act, code('WITHDRAWALS'), text);
    }
    assert.ok(f.rules().includes('WITHDRAWAL'), text);
  }
  put(f.file, [{ ...record, index_sha256: '0'.repeat(64) }]);
  assert.ok(f.rules().includes('WITHDRAWAL'), 'resumo de outra edição');
  put(f.file, [{ ...record, release_id: 'piloto-z', reinstated: { decided_on: '2027-02-01', reason: 'x', decided_by: 'y', reference: null } }]);
  assert.ok(f.rules().includes('WITHDRAWAL'), 'volta de edição sem pasta');
});

test('regras do registro, uma a uma', () => {
  const record = { release_id: 'x', index_sha256: 'a'.repeat(64), packages: [{ package_id: 'p', version: '1.0.0', manifest_sha256: 'b'.repeat(64) }], selection_sha256: null, series: ['s'], doi: null, withdrawn_on: '2027-01-10', reason: 'x', decided_by: 'y', reference: null, reinstated: null };
  const back = { decided_on: '2027-02-01', reason: 'x', decided_by: 'y', reference: REF };
  assert.deepEqual(withdrawalErrors([]), []);
  assert.deepEqual(withdrawalErrors([{ ...record, reinstated: back }, { ...record, withdrawn_on: '2027-02-01' }]), []);
  for (const bad of [{ release_id: 'X' }, { index_sha256: 'a' }, { series: [] }, { series: ['S'] }, { selection_sha256: '' }, { packages: [] }, { packages: [null] }, { packages: [{ package_id: 'p', version: '1', manifest_sha256: 'b'.repeat(64) }] }, { doi: '' }, { doi: 'https://doi.org/10.1234/x' }, { reason: ' ' }, { decided_by: null }, { reference: 'x' },
    { reinstated: { ...back, decided_on: '2027-01-09' } }, { reinstated: { ...back, reason: '' } }, { reason: '<img src=x>' }]) {
    assert.deepEqual(withdrawalErrors([{ ...record, ...bad }]), [1], JSON.stringify(bad));
  }
  assert.deepEqual(withdrawalErrors([record, { ...record, withdrawn_on: '2027-03-01' }]), [2]);
  assert.deepEqual(withdrawalErrors([{ ...record, reinstated: back }, { ...record, withdrawn_on: '2027-01-20' }]), [2]);
});

test('a edição retirada mantém o DOI, mesmo que a pasta seja removida à parte', t => {
  const f = setup(t, { state: 'scientific' }), dois = path.join(f.root, 'dois.json');
  put(dois, [{ release_id: 'piloto-a', doi: '10.1234/Exemplo', registered_on: '2027-01-02', reference: REF }]);
  assert.deepEqual(f.rules(), []);
  f.withdraw('piloto-a');
  assert.equal(json(f.file)[0].doi, '10.1234/Exemplo');
  assert.deepEqual(f.rules(), []);
  rmSync(path.join(f.root, 'releases/piloto-a'), { recursive: true });
  assert.ok(!f.rules().includes('DOI') && !f.rules().includes('WITHDRAWAL'), f.rules().join());
  assert.throws(() => f.reinstate('piloto-a'), code('RELEASE'));
  // Sem a retirada registrada, ou com outro DOI nela, o validador continua recusando.
  put(f.file, [{ ...json(f.file)[0], doi: '10.1234/outro' }]);
  assert.ok(f.rules().includes('DOI'));
  rmSync(f.file);
  assert.ok(f.rules().includes('DOI'));
});

// Direito revogado obriga a remover os arquivos. O que sobra precisa continuar válido.
const remove = (f, ids, versions) => {
  for (const id of ids) rmSync(path.join(f.root, 'releases', id), { recursive: true });
  for (const v of versions) rmSync(path.join(f.root, 'demo-eletricidade', v), { recursive: true });
};
test('a versão antiga pode ser removida depois da retirada, e a edição que fica continua válida', t => {
  const f = setup(t);
  f.withdraw('piloto-a');
  remove(f, ['piloto-a'], ['1.0.0']);
  assert.deepEqual(f.rules(), []);
  assert.equal(f.active(), 'piloto-b');
  // Sem a retirada, as mesmas ausências são recusadas.
  rmSync(f.file);
  assert.ok(f.rules().includes('HISTORY'));
});
test('a versão nova pode ser removida, e a antiga volta por ação expressa', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  remove(f, ['piloto-b'], ['1.1.0']);
  assert.deepEqual(f.rules(), []);
  f.restore('piloto-a');
  assert.equal(f.active(), 'piloto-a');
  rmSync(f.file);
  assert.ok(f.rules().includes('REGISTRY'));
});
test('todas as edições podem ser removidas, e a pasta aceita uma edição nova', t => {
  const f = setup(t);
  f.withdraw('piloto-a');
  f.withdraw('piloto-b');
  remove(f, ['piloto-a', 'piloto-b'], ['1.0.0', '1.1.0']);
  assert.deepEqual(f.rules(), []);
  // O Git não guarda pastas vazias.
  for (const dir of ['releases', 'demo-eletricidade']) rmSync(path.join(f.root, dir), { recursive: true });
  assert.deepEqual(f.rules(), []);
  // Uma versão removida não pode reaparecer com outro conteúdo.
  const dir = f.draft('piloto-a');
  writeFileSync(path.join(dir, 'README.md'), 'Outro conteúdo fictício\n');
  assert.throws(() => f.generate('piloto-c', { drafts: [dir], selection: selectionFile(['renovaveis', 'intensidade-carbono']) }),
    e => e.code === 'INVALID' && e.errors.some(x => x.rule === 'WITHDRAWAL'));
  put(path.join(dir, 'draft.json'), { ...json(path.join(dir, 'draft.json')), version: '2.0.0' });
  f.generate('piloto-c', { drafts: [dir], selection: selectionFile(['renovaveis', 'intensidade-carbono']) });
  assert.equal(f.active(), 'piloto-c');
  rmSync(f.file);
  remove(f, ['piloto-c'], ['2.0.0']);
  assert.ok(f.rules().includes('EMPTY'));
});
test('remover um pacote usado por outra edição, ou antes da retirada, é recusado', t => {
  const f = setup(t);
  f.withdraw('piloto-a');
  remove(f, [], ['1.0.0']);
  assert.ok(f.rules().length, 'a pasta da edição continua, sem o pacote');
  remove(f, ['piloto-a'], ['1.1.0']);
  assert.ok(f.rules().includes('PACKAGE') || f.rules().includes('EMPTY'));
});
test('o registro não pode citar pacotes que a edição não tem', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  const [x] = json(f.file);
  put(f.file, [{ ...x, packages: [{ ...x.packages[0], version: '1.0.0' }] }]);
  assert.ok(f.rules().includes('WITHDRAWAL'));
});

test('a ativa retirada cuja pasta foi removida continua retirada', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  rmSync(path.join(f.root, 'releases/piloto-b'), { recursive: true });
  assert.equal(f.active(), null);
  assert.equal(readLast(f.root, f.activeFile).index, null);
  assert.deepEqual(withdrawnDates(f.root), { 'piloto-b': '2027-01-10' });
  assert.throws(() => f.generate('piloto-b', { drafts: [f.draft('piloto-b')], selection: selectionFile() }), code('WITHDRAWN'), 'o nome não é reutilizado');
});

test('a agenda reconhece a retirada e não a trata como erro', async t => {
  const f = setup(t), repository = path.join(f.base, 'repo');
  mkdirSync(path.join(repository, 'fixtures'), { recursive: true });
  mkdirSync(path.join(repository, 'maintenance'));
  const copy = () => { copyTree(f.root, path.join(repository, 'fixtures/packages')); copyTree(f.activeFile, path.join(repository, 'maintenance/active-release.json')); };
  copy();
  assert.deepEqual((await readMaintenance(repository)).packages, ['demo-eletricidade']);
  f.withdraw('piloto-b');
  copy();
  const m = await readMaintenance(repository);
  assert.deepEqual([m.active, m.packages, m.errors], [null, [], []]);
  assert.match(maintenanceMessage(m), /piloto-b.*2027-01-10/);
  rmSync(path.join(repository, 'maintenance/active-release.json'));
  assert.deepEqual((await readMaintenance(repository)).errors.map(e => e.rule), ['ACTIVE']);
});

test('o repositório não tem retirada registrada', () => {
  assert.deepEqual(withdrawnDates(fileURLToPath(new URL('../fixtures/packages', import.meta.url))), {});
});

// ---- achados da revisão cega ----

test('retirar, voltar, retirar de novo e remover deixa a pasta válida', t => {
  const f = setup(t);
  f.withdraw('piloto-a');
  f.reinstate('piloto-a');
  f.withdraw('piloto-a', { date: '2027-03-01' });
  f.restore('piloto-b');
  remove(f, ['piloto-a'], ['1.0.0']);
  assert.deepEqual(f.rules(), []);
});
test('depois da remoção, o mesmo conteúdo não volta com outro nome', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  remove(f, ['piloto-b'], ['1.1.0']);
  f.restore('piloto-a');
  assert.throws(() => f.generate('piloto-c', { drafts: [f.draft('piloto-b')], selection: selectionFile() }), code('WITHDRAWN'));
});
test('índice adulterado da ativa não entra no registro, e a retirada aberta vale sobre a divergência', t => {
  const f = setup(t), index = path.join(f.root, 'releases/piloto-b/index.json'), good = readFileSync(index);
  put(index, { ...json(index), date: '2026-12-24' });
  assert.throws(() => f.withdraw('piloto-b'), code('ACTIVE'));
  assert.equal(existsSync(f.file), false);
  writeFileSync(index, good);
  f.withdraw('piloto-b');
  put(index, { ...json(index), date: '2026-12-24' });
  assert.equal(f.active(), null);
  assert.ok(f.rules().includes('WITHDRAWAL'));
});
test('versão nova não pode citar como anterior uma versão removida', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  remove(f, ['piloto-b'], ['1.1.0']);
  f.restore('piloto-a');
  const dir = f.draft('piloto-b'), draft = path.join(dir, 'draft.json');
  put(draft, { ...json(draft), version: '1.3.0', history: { previous: '1.1.0' } });
  assert.throws(() => f.generate('piloto-c', { drafts: [dir], selection: selectionFile() }), code('VERSION'));
});
test('a remoção não encobre série inventada nem decisão falsa', t => {
  const f = setup(t), registry = path.join(f.root, 'registry.json'), revisions = path.join(f.root, 'revisions.json');
  f.withdraw('piloto-a');
  remove(f, ['piloto-a'], ['1.0.0']);
  const good = json(registry);
  put(registry, [...good, { ...good[0], series_id: 'inventada' }]);
  assert.ok(f.rules().includes('REGISTRY'));
  put(registry, good);
  put(revisions, [{ package_id: 'demo-eletricidade', version: '1.1.0', type: 'entity_renamed', entity: { kind: 'territory', id: 'ZZZ' },
    previous_name: 'Antigo', name: 'Novo', decided_on: '2027-01-01', reason: 'x', reference: REF }]);
  assert.ok(f.rules().includes('REVISION_RECORD'));
});
test('o DOI não muda nem some depois da retirada', t => {
  const f = setup(t, { state: 'scientific' }), dois = path.join(f.root, 'dois.json');
  const entry = { release_id: 'piloto-a', doi: '10.1234/exemplo', registered_on: '2027-01-02', reference: REF };
  f.withdraw('piloto-a');
  put(dois, [entry]);
  assert.ok(f.rules().includes('DOI'), 'DOI novo em edição retirada');
  rmSync(f.file);
  f.withdraw('piloto-a');
  assert.deepEqual(f.rules(), []);
  rmSync(dois);
  assert.ok(f.rules().includes('DOI'), 'DOI apagado');
});
test('sem a pasta da última edição, gerar exige escolher antes a base', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  remove(f, ['piloto-b'], ['1.1.0']);
  assert.throws(() => f.generate('piloto-c', { drafts: [f.draft('piloto-b')], selection: selectionFile(['geracao']) }), code('ACTIVE'));
});
test('a retirada aponta as outras edições que usam os mesmos pacotes', t => {
  const f = setup(t);
  f.generate('piloto-c', { selection: selectionFile(['geracao']) });
  assert.deepEqual(f.withdraw('piloto-b').shared, ['piloto-c']);
});
test('registro com marca de ordem de bytes é recusado também pelo validador', t => {
  const f = setup(t);
  f.withdraw('piloto-b');
  writeFileSync(f.file, '\ufeff' + readFileSync(f.file, 'utf8'));
  assert.throws(f.active, code('WITHDRAWALS'));
  assert.ok(f.rules().includes('WITHDRAWAL'));
});
