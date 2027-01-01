// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, open, readdir, readFile, rm, writeFile, rename, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { buildPayload, promote, publishAtlas, withDestinationLock } from '../scripts/render.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const fail = code => { throw Object.assign(new Error(code), { code }); };

async function workspace(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'modatlas-promote-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const target = path.join(dir, 'index.html');
  await writeFile(target, 'antiga');
  return { dir, target };
}

const failing = (code, times) => {
  const calls = { n: 0 };
  calls.rename = async () => { if (calls.n++ < times) fail(code); };
  return calls;
};

test('promoção insiste enquanto o destino está ocupado', async t => {
  const { target } = await workspace(t);
  for (const code of ['EPERM', 'EACCES', 'EBUSY']) {
    const fake = failing(code, 3);
    await promote('nova', target, fake.rename);
    assert.equal(fake.n, 4, code);
  }
});

test('promoção desiste no prazo e devolve o erro original', async t => {
  const { target } = await workspace(t);
  const fake = failing('EPERM', Infinity);
  const start = performance.now();
  await assert.rejects(promote('nova', target, fake.rename, 200), { code: 'EPERM' });
  assert.ok(performance.now() - start >= 200);
  assert.ok(fake.n > 1);
});

test('promoção não insiste em outros erros', async t => {
  const { target } = await workspace(t);
  const fake = failing('ENOENT', Infinity);
  await assert.rejects(promote('nova', target, fake.rename), { code: 'ENOENT' });
  assert.equal(fake.n, 1);
});

test('com uma publicação em curso, a segunda falha sem rodar', async t => {
  const { dir, target } = await workspace(t);
  let finish, ran = 0;
  const first = withDestinationLock(target, () => new Promise(resolve => { finish = resolve; }));
  while (!finish) await pause(5);
  await assert.rejects(withDestinationLock(target, async () => { ran++; }), /Outra publicação em curso/);
  assert.equal(ran, 0);
  finish();
  await first;
  await withDestinationLock(target, async () => { ran++; });
  assert.equal(ran, 1);
  assert.deepEqual(await readdir(dir), ['index.html']);
});

test('a trava é liberada quando a publicação falha', async t => {
  const { dir, target } = await workspace(t);
  await assert.rejects(withDestinationLock(target, async () => fail('ENOENT')), { code: 'ENOENT' });
  assert.deepEqual(await readdir(dir), ['index.html']);
});

test('falha ao liberar a trava não troca o resultado', async t => {
  const { target } = await workspace(t);
  const warn = t.mock.method(console, 'warn', () => {});
  const result = await withDestinationLock(target, async () => {
    await writeFile(path.join(target + '.lock', 'intruso'), '');
    return 'publicado';
  });
  assert.equal(result, 'publicado');
  assert.equal(warn.mock.callCount(), 1);
});

const root = fileURLToPath(new URL('../', import.meta.url));
const demo = async () => buildPayload(await loadDemoData(root));

// Destino temporário que já tem uma edição ativa.
async function activeEdition(t) {
  const { dir } = await workspace(t);
  const out = path.join(dir, 'dist'), target = path.join(out, 'index.html');
  await mkdir(out);
  await writeFile(target, 'antiga');
  return { dir, out, target };
}

test('publishAtlas recusa destino travado sem tocar a edição ativa', async t => {
  const { out, target } = await activeEdition(t);
  await mkdir(out + '.lock');
  await assert.rejects(publishAtlas({ root, out, payload: await demo() }), /Outra publicação em curso/);
  assert.equal(await readFile(target, 'utf8'), 'antiga');
});

test('um atalho para o destino cai na mesma trava', async t => {
  const { dir, out } = await activeEdition(t);
  const alias = path.join(dir, 'atalho');
  await symlink(out, alias, 'junction');
  await withDestinationLock(out, async () => {
    await assert.rejects(withDestinationLock(alias, async () => {}), /Outra publicação em curso/);
  });
});

test('publishAtlas espera um leitor soltar a edição ativa', async t => {
  const { out, target } = await activeEdition(t);
  const payload = await demo();
  const reader = await open(target, 'r');
  const release = pause(600).then(() => reader.close());
  await publishAtlas({ root, out, payload });
  await release;
  assert.match(await readFile(target, 'utf8'), /demo-notice/);
});

test('publishAtlas publica o conteúdo recebido na chamada', async t => {
  const { out, target } = await activeEdition(t);
  const payload = await demo();
  const running = publishAtlas({ root, out, payload });
  payload.catalog.title = 'ALTERADO DEPOIS DA CHAMADA';
  await running;
  assert.doesNotMatch(await readFile(target, 'utf8'), /ALTERADO DEPOIS DA CHAMADA/);
});

test('promoção troca o arquivo mesmo com um leitor aberto por instantes', async t => {
  const { dir, target } = await workspace(t);
  const next = path.join(dir, 'next.html');
  await writeFile(next, 'nova');
  const reader = await open(target, 'r');
  let attempts = 0;
  // O leitor sai na primeira recusa, e não por tempo: com o computador ocupado, um prazo vence antes da primeira tentativa.
  await promote(next, target, async (from, to) => {
    attempts++;
    try { await rename(from, to); } catch (error) { await reader.close(); throw error; }
  });
  await reader.close();
  assert.equal(await readFile(target, 'utf8'), 'nova');
  // Só o Windows recusa a troca com o destino aberto; no Linux ela passa de primeira.
  if (process.platform === 'win32') assert.ok(attempts > 1);
});
