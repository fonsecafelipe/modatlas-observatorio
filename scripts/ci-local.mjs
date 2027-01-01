// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Repete neste computador os passos do CI, lidos do próprio ci.yml, sobre a junção da branch com a main.
// Uso: npm run ci:local. Não envia nada. Trabalha em uma cópia temporária e não testa o que não está em commit.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, renameSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';

const BASE_SHA = '${{ github.event.pull_request.base.sha }}';
// Presas ao commit (#47). A versão fica em comentário no ci.yml. Ao atualizar, mude os dois.
const ACTIONS = ['actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020'];
const TOP = ['name', 'on', 'concurrency', 'permissions', 'jobs'];
// Variáveis GIT_* herdadas, como as de um hook, fariam os comandos agir no repositório de origem em vez da cópia.
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
const unquote = text => text.replace(/^(['"])(.*)\1$/, '$2');

// Lê só o que o ci.yml usa hoje. Qualquer construção nova para o comando, em vez de deixar um passo de fora.
export function readSteps(yaml) {
  const lines = yaml.replace(/\r\n/g, '\n').split('\n');
  const fail = (line, why) => { throw new Error(`ci.yml, linha ${line + 1}: ${why}. Atualize scripts/ci-local.mjs.`); };
  lines.forEach((l, i) => { const key = l.match(/^([\w-]+):/)?.[1]; if (key && !TOP.includes(key)) fail(i, `campo "${key}" desconhecido`); });
  const jobs = lines.indexOf('jobs:');
  if (jobs < 0) fail(0, 'não há jobs');
  const names = lines.flatMap((l, i) => (i > jobs && /^ {2}[^\s#]/.test(l) ? [i] : []));
  if (names.length !== 1) fail(names[1] ?? jobs, 'o comando só conhece um job');
  const start = lines.indexOf('    steps:', jobs);
  if (start < 0) fail(jobs, 'o job não tem passos');
  let minutes = 20;
  for (let i = names[0] + 1; i < start; i++) {
    const [, key, value] = lines[i].match(/^ {4}([\w-]+):\s*(.*)$/) ?? [];
    if (key === 'timeout-minutes' && Number(value) > 0) minutes = Number(value);
    else if (key && key !== 'if' && !(key === 'runs-on' && value === 'ubuntu-latest')) fail(i, `campo "${key}" do job desconhecido`);
  }
  const steps = [];
  let node = null, step = null, group = null;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const entry = line.match(/^ {6}(- | {2})([\w-]+):\s*(.*)$/);
    if (entry) {
      const [, dash, key, raw] = entry;
      // Só a linha da ação aceita comentário no fim, com a versão.
      const value = key === 'uses' ? raw.replace(/\s+#.*$/, '') : raw;
      if (/\s#/.test(value)) fail(i, 'comentário no fim do valor');
      if (dash === '- ') steps.push(step = { env: {}, line: i });
      if (!step) fail(i, 'passo sem início');
      group = null;
      if (key === 'name') step.name = unquote(value);
      else if (key === 'uses') { if (!ACTIONS.includes(value)) fail(i, `ação "${value}" desconhecida`); step.uses = value; }
      else if (key === 'if') { if (value !== "github.event_name != 'workflow_dispatch'") fail(i, 'condição desconhecida'); }
      // Em linha, as opções escapariam da conferência abaixo.
      else if ((key === 'env' || key === 'with') && !value) group = key;
      else if (key === 'run' && value === '|') {
        const block = [];
        while (i + 1 < lines.length && (!lines[i + 1].trim() || lines[i + 1].startsWith(' '.repeat(10)))) block.push(lines[++i].slice(10));
        step.run = block.join('\n').trimEnd() + '\n';
      } else if (key === 'run' && value && !/^[>|]/.test(value)) step.run = value + '\n';
      else fail(i, `campo "${key}" do passo desconhecido`);
      continue;
    }
    const pair = group && line.match(/^ {10}([\w-]+):\s*(.*)$/);
    if (!pair) fail(i, 'linha não reconhecida');
    if (/\s#/.test(pair[2])) fail(i, 'comentário no fim do valor');
    if (group === 'env') step.env[pair[1]] = unquote(pair[2]);
    else if (pair[1] === 'node-version') node = Number(unquote(pair[2]));
    else if (pair[1] !== 'fetch-depth' && !(pair[1] === 'persist-credentials' && pair[2] === 'false')) fail(i, `opção "${pair[1]}" desconhecida`);
  }
  for (const s of steps) {
    if (!s.run && !s.uses) fail(s.line, 'passo sem comando');
    if ([s.run ?? '', ...Object.values(s.env)].some(text => text.replaceAll(BASE_SHA, '').includes('${{'))) fail(s.line, 'expressão do GitHub desconhecida');
  }
  if (!Number.isInteger(node)) fail(start, 'falta a versão do Node');
  return { node, minutes, steps: steps.filter(s => s.run).map(({ name, run, env }) => ({ name: name ?? run.trim(), run, env })) };
}

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, env: cleanEnv(), encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args[0]} falhou: ${(r.stderr || r.stdout || r.error?.message || '').trim()}`);
  return r.stdout.trim();
}

// O GitHub testa a junção da branch com a main, e não a branch sozinha. O conteúdo sai do Git, com fim de linha como no Linux.
export function checkoutMerge({ root, base, head, target }) {
  git(root, 'clone', '-q', '--shared', '--no-checkout', '-c', 'core.autocrlf=false', '-c', 'core.longpaths=true', root, target);
  git(target, 'checkout', '-q', '--detach', base);
  const who = ['-c', 'user.name=CI local', '-c', 'user.email=ci-local@localhost', '-c', 'commit.gpgsign=false'];
  git(target, ...who, 'merge', '-q', '--no-ff', '-m', 'Junção de teste', head);
  return git(target, 'rev-parse', 'HEAD^{tree}');
}

// No Windows, "bash" pode ser o do WSL. O do Git vem junto com o git que já está em uso.
export function bashPath() {
  if (process.platform !== 'win32') return 'bash';
  const file = path.resolve(git('.', '--exec-path'), '../../../bin/bash.exe');
  if (!existsSync(file)) throw new Error('Não encontrei o bash do Git para Windows.');
  return file;
}

// Node da mesma versão principal do CI. Se o instalado for outro, baixa o oficial uma vez e confere a soma publicada.
export async function nodeFor(major, folder, { current = process.versions.node, get = fetch } = {}) {
  if (Number(current.split('.')[0]) === major) return process.execPath;
  if (process.platform !== 'win32') throw new Error(`O CI usa o Node ${major}, e este é o ${current}. Rode o comando com o Node ${major}.`);
  const file = path.join(folder, 'node.exe');
  const matches = () => Number(spawnSync(file, ['--version'], { encoding: 'utf8' }).stdout?.match(/^v(\d+)\./)?.[1]) === major;
  if (existsSync(file) && matches()) return file;
  const site = `https://nodejs.org/dist/latest-v${major}.x/`, name = `win-${process.arch}/node.exe`;
  const read = async url => { const r = await get(url); if (!r.ok) throw new Error(`${url} respondeu ${r.status}.`); return Buffer.from(await r.arrayBuffer()); };
  const expected = (await read(site + 'SHASUMS256.txt')).toString().split('\n').map(l => l.trim().split(/\s+/)).find(([, f]) => f === name)?.[0];
  console.log(`Baixando o Node ${major} de nodejs.org, só na primeira vez...`);
  const bytes = await read(site + name);
  if (!expected || createHash('sha256').update(bytes).digest('hex') !== expected) throw new Error('A soma do Node baixado não confere com a publicada. Nada foi gravado.');
  mkdirSync(folder, { recursive: true });
  const partial = `${file}.${process.pid}.parcial`;
  writeFileSync(partial, bytes);
  renameSync(partial, file);
  return file;
}

// Encerra o passo e o que ele abriu, quando passa do tempo do job.
function stop(child) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F']);
  else { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* já terminou */ } }
}

export function run(command, args, { cwd, env, log, limit }) {
  const out = openSync(log, 'w');
  let timer;
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env, stdio: ['ignore', out, out], detached: process.platform !== 'win32' });
    timer = setTimeout(() => { writeSync(out, '\nO passo passou do tempo limite do job e foi encerrado.\n'); stop(child); }, Math.max(0, limit));
    child.on('error', reject);
    child.on('close', code => resolve(code));
  }).finally(() => { clearTimeout(timer); closeSync(out); });
}

export async function ciLocal({ root, node, fetchMain = true, print = console.log }) {
  if (git(root, 'status', '--porcelain', '--untracked-files=no')) throw new Error('Há mudanças sem commit, e elas não seriam testadas. Faça o commit antes.');
  if (fetchMain) git(root, 'fetch', '-q', 'origin', 'main');
  const base = git(root, 'rev-parse', 'refs/remotes/origin/main'), head = git(root, 'rev-parse', 'HEAD');
  if (spawnSync('git', ['merge-base', '--is-ancestor', head, base], { cwd: root, env: cleanEnv() }).status === 0) throw new Error('Esta branch não tem commit novo em relação à main do GitHub.');
  const work = mkdtempSync(path.join(tmpdir(), 'modatlas-ci-')), copy = path.join(work, 'copia'), results = [];
  // Ctrl+C encerra o passo em curso; o comando ainda apaga a cópia antes de sair.
  let interrupted = false;
  const onInterrupt = () => { interrupted = true; };
  process.once('SIGINT', onInterrupt);
  try {
    const tree = checkoutMerge({ root, base, head, target: copy });
    // Os passos são os da junção: uma branch que muda o ci.yml é testada com a versão nova, como no GitHub.
    const ci = readSteps(readFileSync(path.join(copy, '.github/workflows/ci.yml'), 'utf8'));
    // Em local/ do clone principal, para as pastas de trabalho usarem o mesmo arquivo.
    const main = path.dirname(git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir'));
    const bin = node ?? await nodeFor(ci.node, path.join(main, 'local', `node-${ci.node}`));
    const version = spawnSync(bin, ['--version'], { encoding: 'utf8' }).stdout.trim(), bash = bashPath();
    const inherited = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH' && !/^(npm_|NODE_|GIT_)/i.test(k)));
    const PATH = [path.dirname(bin), process.env.PATH ?? process.env.Path].join(path.delimiter);
    print(`Branch ${head.slice(0, 7)} sobre a main ${base.slice(0, 7)}, com Node ${version}.`);
    let ok = true;
    const deadline = Date.now() + ci.minutes * 60_000;
    for (const [i, step] of ci.steps.entries()) {
      const script = path.join(work, `${i + 1}.sh`), log = path.join(work, `${i + 1}.log`), began = Date.now();
      writeFileSync(script, step.run);
      const env = { ...inherited, PATH, CI: 'true', GITHUB_ACTIONS: '', ...Object.fromEntries(Object.entries(step.env).map(([k, v]) => [k, v.replaceAll(BASE_SHA, base)])) };
      const code = await run(bash, ['-e', script.replaceAll('\\', '/')], { cwd: copy, env, log, limit: deadline - Date.now() });
      results.push({ name: step.name, code, seconds: Math.round((Date.now() - began) / 1000) });
      print(`${code === 0 ? 'passou' : 'FALHOU'} · ${step.name} · ${results.at(-1).seconds} s`);
      if (code !== 0 || interrupted) {
        ok = false;
        print(readFileSync(log, 'utf8').split('\n').slice(-80).join('\n'));
        break;
      }
    }
    const summary = `CI local ${ok ? 'aprovado' : 'com falha'}: ${head} sobre a main ${base}, árvore ${tree.slice(0, 12)}, Node ${version}, ${process.platform}. `
      + `${results.filter(r => r.code === 0).length} de ${ci.steps.length} passos do ci.yml passaram.`;
    print(summary);
    return { ok, base, head, tree, results, summary };
  } finally {
    process.removeListener('SIGINT', onInterrupt);
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { ok } = await ciLocal({ root: git(process.cwd(), 'rev-parse', '--show-toplevel') });
    if (!ok) process.exitCode = 1;
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
