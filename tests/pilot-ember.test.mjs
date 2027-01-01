// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Ensaio do piloto da Ember (#74) com dados fictícios, em pasta temporária e fora do build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateRelease, readActive, restoreRelease } from '../src/package-store.mjs';
import { convertEdition } from '../src/package-converter.mjs';
import { blockedComponents } from '../src/package-release.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { LAYERS, openRights, writeDraft } from '../fixtures/pilot-ember.mjs';

// Sem PowerShell 7 rodam só as regras semânticas. No CI, também os esquemas.
const semanticOnly = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const validation = semanticOnly ? { checkSchemas: () => [] } : {};
const legacy = JSON.parse(readFileSync(fileURLToPath(new URL('../fixtures/packages/legacy.json', import.meta.url)), 'utf8'));
const code = c => e => e.code === c;
const TWO = [LAYERS['intensidade-carbono'], LAYERS.renovaveis], THREE = [...TWO, LAYERS.geracao];

function setup(t, releases = ['piloto-a', 'piloto-b']) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-d07-')), root = path.join(base, 'packages'), activeFile = path.join(base, 'active-release.json');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(root);
  const rights = change => writeFileSync(path.join(root, 'rights.json'), JSON.stringify(openRights(change), null, 2) + '\n');
  rights();
  const args = { root, activeFile, reason: 'Ensaio fictício', date: '2026-12-23', validation };
  const generate = (release_id, extra) => generateRelease({ ...args, release_id, drafts: [writeDraft(path.join(base, 'drafts', release_id), release_id)], ...extra });
  releases.forEach(r => generate(r));
  return { root, rights, generate, active: () => readActive(root, activeFile).release_id,
    restore: release_id => restoreRelease({ ...args, release_id }),
    open: async (release, selection) => convertEdition({ packages: (await readRelease(root, release)).packages, selection, legacy }) };
}
const tree = root => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.join(e.parentPath, e.name)).sort().map(f => [path.relative(root, f), readFileSync(f, 'utf8')]));
const stageOf = (out, id) => out.stages.find(s => s.stage.id === id).stage;

test('piloto: as três camadas saem de uma edição, com unidade, período e fonte próprios', async t => {
  const f = setup(t), out = await f.open('piloto-b', THREE);
  assert.deepEqual(out.stages.map(s => [s.resource_id, s.stage.id, s.stage.unit]), [['eletricidade', 'intensidade-carbono', 'gCO₂e/kWh'],
    ['eletricidade', 'renovaveis', '%'], ['eletricidade', 'geracao', 'TWh']]);
  for (const { stage } of out.stages) {
    assert.equal(stage.reference_period, '2025');
    assert.deepEqual([stage.source.source_id, stage.source.edition_id], ['demo-rede', 'ed-2026']);
    assert.equal(stage.coverage.complete, false);
  }
  // Proporções não se somam. Só a geração, em TWh, admite soma.
  assert.deepEqual(out.stages.map(s => s.stage.operations.sum.allowed), [false, false, true]);
});

test('piloto: ausência, zero, território sem polígono e percentual acima de 100 continuam distintos', async t => {
  const f = setup(t), out = await f.open('piloto-b', THREE);
  const intensity = stageOf(out, 'intensidade-carbono'), share = stageOf(out, 'renovaveis');
  assert.deepEqual([intensity.values.XAE.value, intensity.values.XAE.status], [null, 'not_available']);
  assert.deepEqual([share.values.XAC.value, share.values.XAC.status], [0, 'reported_zero']);
  assert.ok(!('XAE' in share.values), 'sem registro não vira zero');
  assert.equal(share.values.XAB.value, 100);
  const table = out.tables.find(x => x.id === 'renovaveis').rows;
  assert.equal(table.find(r => r.entity_id === 'XAB').original_value, 100.004);
  assert.ok(!('XAD' in share.values));
  assert.equal(table.find(r => r.entity_id === 'XAD').value, 12, 'fora do mapa, continua na tabela');
});

test('piloto: camada ausente da edição é recusada, sem buscar em outra, e as demais continuam legíveis', async t => {
  const f = setup(t);
  await assert.rejects(f.open('piloto-a', THREE), code('SERIES'));
  assert.equal((await f.open('piloto-a', TWO)).stages.length, 2);
  await assert.rejects(f.open('piloto-a', [{ ...LAYERS.renovaveis, edition_id: 'ed-2027' }]), code('SOURCE_CHOICE'));
  await assert.rejects(f.open('piloto-a', [{ ...LAYERS.renovaveis, period: { mode: 'common', start: '2019-01-01', end: '2019-12-31' } }]), code('EMPTY'));
  await assert.rejects(f.open('piloto-z', TWO), code('ENOENT'));
});

test('piloto: a mesma entrada reproduz a edição byte a byte em outra pasta', t => {
  assert.deepEqual(tree(setup(t).root), tree(setup(t).root));
});

test('piloto: trocar de edição e voltar devolve o mesmo resultado e não altera arquivos', async t => {
  const f = setup(t), before = tree(f.root), read = () => f.open(f.active(), TWO);
  f.restore('piloto-a');
  const first = await read();
  assert.equal(stageOf(first, 'intensidade-carbono').values.XAA.value, 310);
  f.restore('piloto-b');
  assert.equal(stageOf(await read(), 'intensidade-carbono').values.XAA.value, 305);
  f.restore('piloto-a');
  assert.deepEqual(await read(), first);
  assert.deepEqual(tree(f.root), before);
});

test('piloto: falha na troca mantém a edição anterior ativa e legível', async t => {
  const f = setup(t, ['piloto-a']), before = tree(f.root);
  for (const stop of ['demo-eletricidade/1.1.0', 'releases/piloto-b', 'registry.json', 'active']) {
    assert.throws(() => f.generate('piloto-b', { onStep: s => { if (s === stop) throw new Error('queda'); } }), /queda/, stop);
    assert.equal(f.active(), 'piloto-a', stop);
    assert.deepEqual(tree(f.root), before, stop);
  }
  assert.equal((await f.open(f.active(), TWO)).stages.length, 2);
});

test('piloto: permissão retirada bloqueia os componentes e impede restaurar a edição', async t => {
  const f = setup(t), { packages } = await readRelease(f.root, 'piloto-a');
  assert.deepEqual(blockedComponents(packages[0].sources, openRights()), []);
  const revoked = { estado: 'restricted', redistribution_allowed: false };
  f.rights(revoked);
  assert.deepEqual(blockedComponents(packages[0].sources, openRights(revoked)), ['demo-rede/ed-2026/values']);
  assert.throws(() => f.restore('piloto-a'), code('REVOKED'));
  assert.equal(f.active(), 'piloto-b');
});

test('piloto: perder o uso comercial ou a adaptação também impede restaurar a edição', t => {
  const f = setup(t);
  for (const lost of ['commercial_use_allowed', 'derivatives_allowed']) {
    f.rights({ [lost]: false });
    assert.throws(() => f.restore('piloto-a'), code('REVOKED'), lost);
    assert.equal(f.active(), 'piloto-b', lost);
  }
});

test('piloto: permissão parcial no corte, depois retirada, impede restaurar; inalterada, não', t => {
  const partial = { commercial_use_allowed: false };
  const f = setup(t, []);
  f.rights(partial);
  f.generate('piloto-a'); f.generate('piloto-b');
  f.restore('piloto-a');
  f.restore('piloto-b');
  f.rights({ ...partial, estado: 'restricted', redistribution_allowed: false, derivatives_allowed: false });
  assert.throws(() => f.restore('piloto-a'), code('REVOKED'));
  assert.equal(f.active(), 'piloto-b');
});

test('piloto: identificador de direito reaproveitado em outro componente não vale como permissão', t => {
  const f = setup(t);
  f.rights({ component: 'geometry' });
  assert.throws(() => f.restore('piloto-a'), code('REVOKED'));
  assert.equal(f.active(), 'piloto-b');
});

test('piloto: rebaixar só o estado, com as três permissões intactas, impede restaurar', t => {
  const f = setup(t);
  f.rights({ estado: 'verified_conditional' });
  assert.throws(() => f.restore('piloto-a'), code('REVOKED'));
});

test('piloto: identificador de direito que passa a outra fonte ou edição conta como retirada', t => {
  const f = setup(t);
  for (const change of [{ source_id: 'demo-outra' }, { edition_id: 'ed-2027' }]) {
    f.rights(change);
    assert.throws(() => f.restore('piloto-a'), code('REVOKED'), JSON.stringify(change));
  }
});

test('piloto: período mais recente mistura anos, avisa e guarda as datas de cada linha', async t => {
  const f = setup(t), out = await f.open('piloto-b', [{ ...LAYERS['intensidade-carbono'], period: { mode: 'latest' } }]);
  const [table] = out.tables;
  assert.match(table.reference_period, /períodos anteriores/);
  assert.ok(table.operations.table.notices.includes('PERIOD_MIXED'));
  const dated = table.rows.filter(r => r.value !== null);
  assert.deepEqual([dated.map(r => r.start).sort()[0], dated.map(r => r.end).sort().at(-1)], ['2024-01-01', '2025-12-31']);
});

// Limite das edições anteriores ao 0.3.0. Com a seleção guardada na edição, ver package-selection.test.mjs.
test('piloto: a mesma edição 0.2.0 gera mapas diferentes conforme a seleção informada', async t => {
  const f = setup(t), { index } = await readRelease(f.root, 'piloto-b');
  assert.ok(!('selection' in index));
  const latest = { ...LAYERS['intensidade-carbono'], period: { mode: 'latest' } };
  const [a, b] = [await f.open('piloto-b', [LAYERS['intensidade-carbono']]), await f.open('piloto-b', [latest])];
  assert.notDeepEqual(a.tables[0].rows, b.tables[0].rows);
});
