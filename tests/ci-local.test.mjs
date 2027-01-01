// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ciLocal, nodeFor, readSteps } from '../scripts/ci-local.mjs';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const major = Number(process.versions.node.split('.')[0]);
const small = steps => `name: x\non:\n  pull_request:\njobs:\n  um:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0\n        with:\n          fetch-depth: 0\n          persist-credentials: false\n      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020\n        with:\n          node-version: ${major}\n${steps}`;

function repository(t, steps) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-cilocal-')), root = path.join(base, 'repo');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(path.join(root, '.github/workflows'), { recursive: true });
  const git = (...args) => { const r = spawnSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const write = (name, text) => writeFileSync(path.join(root, name), text);
  const commit = message => { git('add', '-A'); git('commit', '-qm', message); return git('rev-parse', 'HEAD'); };
  git('init', '-q');
  write('.github/workflows/ci.yml', small(steps));
  write('arquivo.txt', 'a\n');
  const main = commit('base');
  git('update-ref', 'refs/remotes/origin/main', main);
  return { root, git, write, commit, main };
}
const quiet = root => { const lines = []; return { lines, options: { root, node: process.execPath, fetchMain: false, print: l => lines.push(l) } }; };

test('todos os passos do ci.yml entram no CI local', () => {
  const { node, steps } = readSteps(workflow);
  assert.equal(node, 22);
  assert.equal(steps.length, workflow.match(/^ +(- )?run:/gm).length);
  for (const command of ['npm run validate', 'npm run validate:packages', 'npm test', 'npm run build', 'npm run build:web']) assert.ok(steps.some(s => s.run === command + '\n'), command);
  assert.ok(steps.some(s => s.run.includes('git diff --exit-code')));
  assert.ok(steps.some(s => s.env.PACKAGES_BASE_SHA));
});

test('os dois fluxos prendem as ações ao commit e não guardam a credencial', () => {
  for (const name of ['ci.yml', 'maintenance.yml']) {
    const text = readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8');
    for (const [, used] of text.matchAll(/\buses:\s*(\S+)/g)) assert.match(used, /^actions\/[\w-]+@[0-9a-f]{40}$/, name);
    // Cada checkout, até o passo seguinte, precisa da sua própria linha.
    for (const step of text.split(/^ {6}- /m).filter(s => s.includes('actions/checkout@'))) assert.match(step, /^ {10}persist-credentials: false\r?$/m, name);
  }
});

test('construção desconhecida no ci.yml para o comando em vez de pular o passo', () => {
  const ok = '      - run: npm test\n';
  assert.equal(readSteps(small(ok)).steps.length, 1);
  for (const [what, text] of Object.entries({
    acao: small('      - uses: outra/acao@v1\n'), etiqueta: small('      - uses: actions/checkout@v4\n'), credencial: small(ok).replace('persist-credentials: false', 'persist-credentials: true'), condicao: small('      - run: a\n        if: failure()\n'),
    campo: small('      - run: a\n        continue-on-error: true\n'), expressao: small('      - run: echo ${{ github.actor }}\n'),
    dobra: small('      - run: >\n          a\n'), job: small(ok) + '  dois:\n    runs-on: x\n', ambiente: 'env:\n  X: 1\n' + small(ok), padrao: 'defaults:\n  run:\n    shell: sh\n' + small(ok), sistema: small(ok).replace('ubuntu-latest', 'windows-latest'),
    emLinha: small('      - run: a\n').replace(/with:\n          fetch-depth: 0\n          persist-credentials: false/, 'with: { persist-credentials: true }'),
    comentario: small('      - run: a\n        env:\n          X: abc # x\n'), matriz: small(ok).replace('    steps:', '    strategy:\n      x: 1\n    steps:'),
  })) assert.throws(() => readSteps(text), /ci\.yml, linha \d+/, what);
});

test('testa a junção com a main, em cópia limpa, e informa o resultado', async t => {
  const r = repository(t, '      - name: Junta\n        env:\n          B: ${{ github.event.pull_request.base.sha }}\n        run: |\n          test -f da-main.txt\n          test -f da-branch.txt\n          test ! -e solto.txt\n          test "$B" = "$(git rev-parse HEAD^1)"\n');
  r.git('checkout', '-qb', 'trabalho');
  r.write('da-branch.txt', 'x\n');
  const head = r.commit('branch');
  r.git('checkout', '-q', '--detach', r.main);
  r.write('da-main.txt', 'x\n');
  r.git('update-ref', 'refs/remotes/origin/main', r.commit('main'));
  r.git('checkout', '-q', 'trabalho');
  r.write('solto.txt', 'fora do commit\n');
  const { lines, options } = quiet(r.root), temporary = path.join(r.root, '../temporaria'), kept = { TEMP: process.env.TEMP, TMPDIR: process.env.TMPDIR };
  mkdirSync(temporary);
  process.env.TEMP = process.env.TMPDIR = temporary;
  t.after(() => { for (const [k, v] of Object.entries(kept)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
  const result = await ciLocal(options);
  assert.equal(result.ok, true, lines.join('\n'));
  assert.equal(result.head, head);
  assert.match(result.summary, /aprovado.*1 de 1 passos/);
  assert.equal(r.git('rev-parse', 'HEAD'), head);
  assert.deepEqual(readdirSync(temporary), [], 'a cópia temporária é apagada');
});

test('um passo com falha interrompe os seguintes e reprova', async t => {
  const r = repository(t, '      - name: Quebra\n        run: |\n          echo motivo\n          false\n          echo depois\n      - run: echo nunca\n');
  r.write('arquivo.txt', 'b\n');
  r.commit('muda');
  const { lines, options } = quiet(r.root), result = await ciLocal(options), output = lines.join('\n');
  assert.equal(result.ok, false);
  assert.equal(result.results.length, 1);
  assert.match(output, /FALHOU · Quebra/);
  assert.match(output, /motivo/);
  assert.doesNotMatch(output, /depois|nunca/);
  assert.match(result.summary, /com falha.*0 de 2 passos/);
});

test('recusa mudança sem commit, branch sem novidade e conflito com a main', async t => {
  const r = repository(t, '      - run: true\n'), { options } = quiet(r.root);
  await assert.rejects(ciLocal(options), /não tem commit novo/);
  r.write('arquivo.txt', 'b\n');
  await assert.rejects(ciLocal(options), /sem commit/);
  const head = r.commit('branch');
  r.git('checkout', '-q', '--detach', r.main);
  r.write('arquivo.txt', 'c\n');
  r.git('update-ref', 'refs/remotes/origin/main', r.commit('main'));
  r.git('checkout', '-q', '--detach', head);
  await assert.rejects(ciLocal(options), /git .*falhou/);
});

test('o Node baixado só é gravado quando a soma confere', { skip: process.platform !== 'win32' && 'só o Windows baixa o Node' }, async t => {
  const folder = mkdtempSync(path.join(tmpdir(), 'modatlas-node-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const body = Buffer.from('programa'), sum = createHash('sha256').update(body).digest('hex');
  const site = hash => async url => new Response(url.endsWith('.txt') ? `${hash}  win-${process.arch}/node.exe\n` : body);
  assert.equal(await nodeFor(major, folder), process.execPath);
  await assert.rejects(nodeFor(22, folder, { current: '1.0.0', get: site('0'.repeat(64)) }), /soma/);
  assert.deepEqual(readdirSync(folder), []);
  // O arquivo guardado só serve se for a versão pedida; este não é um programa, então seria baixado de novo.
  const file = await nodeFor(22, folder, { current: '1.0.0', get: site(sum) });
  assert.ok(existsSync(file));
  await assert.rejects(nodeFor(22, folder, { current: '1.0.0', get: async () => { throw new Error('baixou'); } }), /baixou/);
  copyFileSync(process.execPath, file);
  assert.equal(await nodeFor(major, folder, { current: '1.0.0', get: () => assert.fail('não deveria baixar de novo') }), file);
  assert.deepEqual(readdirSync(folder), ['node.exe']);
});

test('variáveis do Git herdadas de um hook não levam o comando ao repositório de origem', async t => {
  const r = repository(t, '      - run: true\n');
  r.git('checkout', '-qb', 'trabalho');
  r.write('arquivo.txt', 'b\n');
  const head = r.commit('muda');
  process.env.GIT_DIR = path.join(r.root, '.git');
  t.after(() => { delete process.env.GIT_DIR; });
  const { options } = quiet(r.root), result = await ciLocal(options);
  delete process.env.GIT_DIR;
  assert.equal(result.ok, true);
  assert.equal(r.git('symbolic-ref', '--short', 'HEAD'), 'trabalho');
  assert.equal(r.git('rev-parse', 'HEAD'), head);
});

test('passo além do tempo limite é encerrado e reprova', async t => {
  const r = repository(t, '      - run: node -e "setTimeout(() => {}, 60000)"\n');
  r.write('.github/workflows/ci.yml', readFileSync(path.join(r.root, '.github/workflows/ci.yml'), 'utf8').replace('    steps:', '    timeout-minutes: 0.03\n    steps:'));
  r.commit('limite');
  const { lines, options } = quiet(r.root), result = await ciLocal(options);
  assert.equal(result.ok, false);
  assert.match(lines.join('\n'), /tempo limite/);
});
