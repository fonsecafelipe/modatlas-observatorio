// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Exceção única de migração do piloto D01 para D02, conforme revisão do PR #46.
// A base e os bytes aprovados em 596698e são fixos. Não vale para futuras bases.
const BOOTSTRAP_BASE = '919bf2d20660b596d171b2ee32a150f616f57043';
const BOOTSTRAP_FILES = new Map(Object.entries({
  "fixtures/packages/demo-celulose/1.0.0/evidence.json": "879b771ae8c346f6b49516f7870c5779db50c2911f8f7d6cd551d4630f5e187c",
  "fixtures/packages/demo-celulose/1.0.0/manifest.json": "be4d3ff40d1dfddaf086fc1cd872d6d8128579b8a71c37377fba39e7f0ab21f7",
  "fixtures/packages/demo-celulose/1.0.0/observations.json": "eee5a1fc69c52ab27cf09230296d03b13add1bfc632774bb721f374b0172b7ec",
  "fixtures/packages/demo-celulose/1.1.0/evidence.json": "879b771ae8c346f6b49516f7870c5779db50c2911f8f7d6cd551d4630f5e187c",
  "fixtures/packages/demo-celulose/1.1.0/manifest.json": "0e7dbc3d88ff4919a2f1bc70e906692efd429b09723e71455d8f8cd39aec1303",
  "fixtures/packages/demo-celulose/1.1.0/observations.json": "d25d816a47dff095e73da5e0d72206a57cbf2725213199d54e0b0c1aa8ea56b0",
  "fixtures/packages/releases/demo-a/index.json": "1cc7c845bf287e5a268878d60defad6695e95e01ed2d840927d96d3b3365f168",
  "fixtures/packages/releases/demo-b/index.json": "e71b4a736b1e717097d0a5e812736bb73bc2f2f48e85e2514a3fb63772259f5c"
}));

export function isBootstrapChange(base, file, bytes) {
  return base === BOOTSTRAP_BASE && BOOTSTRAP_FILES.has(file) &&
    createHash('sha256').update(bytes).digest('hex') === BOOTSTRAP_FILES.get(file);
}

// Versões e índices incorporados não mudam, mesmo quando a base não contém o validador.
export function checkImmutability(repository, base) {
  const git = (...args) => spawnSync('git', args, { encoding: 'utf8', cwd: repository });
  const unavailable = [{ file: 'fixtures/packages', rule: 'BASE' }];
  if (!/^[0-9a-f]{40}$/.test(base) || git('cat-file', '-e', base + '^{commit}').status !== 0) return unavailable;
  const scope = ['--', 'fixtures/packages/', 'packages/', 'packages-nao-comercial/'];
  const tree = git('ls-tree', '-r', '--name-only', '-z', base, ...scope);
  const diff = git('diff', '--no-renames', '--name-only', '-z', base, ...scope);
  const untracked = git('ls-files', '--others', '--exclude-standard', '-z', ...scope);
  if ([tree, diff, untracked].some(r => r.status !== 0)) return unavailable;
  const names = r => r.stdout.split('\0').filter(Boolean);
  const prefix = p => p.split('/').slice(0, p.startsWith('fixtures/') ? 4 : 3).join('/') + '/';
  // Dados reais podem ser retirados por inteiro quando a fonte muda de condição. O conteúdo não muda.
  const withdrawn = p => /^packages(-nao-comercial)?\//.test(p) && !existsSync(join(repository, prefix(p)));
  const prior = new Set(names(tree).filter(p => /^((fixtures\/)?packages|packages-nao-comercial)\/[^/]+\/[^/]+\//.test(p)).map(prefix));
  const approved = file => {
    if (base !== BOOTSTRAP_BASE || !BOOTSTRAP_FILES.has(file)) return false;
    try {
      const path = join(repository, file);
      const stat = lstatSync(path);
      return stat.isFile() && !stat.isSymbolicLink() && isBootstrapChange(base, file, readFileSync(path));
    } catch { return false; }
  };
  return [...new Set([...names(diff), ...names(untracked)])]
    .filter(p => prior.has(prefix(p)) && !approved(p) && !withdrawn(p))
    .map(file => ({ file, rule: 'IMMUTABLE' }));
}
