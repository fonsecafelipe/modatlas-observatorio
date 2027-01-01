// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Cópia de arquivo ou pasta, no lugar de fs.cpSync: no Node 22 para Windows, a cópia de uma pasta derruba o processo
// (código 3221226505) quando o caminho tem acento. Uma falha aqui é um erro comum, que quem chama consegue tratar.
// Cria o que falta, sobrescreve arquivo, mantém o que já estava no destino e falha se a origem não existir.
// Atalho (link ou junction), na origem ou no destino, é recusado: gravar através dele alcançaria a pasta verdadeira,
// fora da pasta temporária que protege a instalação de pacotes.
import { copyFileSync, lstatSync, mkdirSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// filter(origem): devolve false para deixar o item de fora.
export function copyTree(from, to, { filter = () => true } = {}) {
  [from, to] = [from, to].map(x => (x instanceof URL ? fileURLToPath(x) : x));
  const inside = path.relative(real(from), real(to));
  const outside = inside === '..' || inside.startsWith(`..${path.sep}`) || path.isAbsolute(inside);
  if (!outside) throw new Error('A cópia não pode ir para dentro da própria origem.');
  copy(from, to, filter);
}

// O caminho verdadeiro, mesmo que o fim dele ainda não exista.
function real(file) {
  const full = path.resolve(file);
  try { return realpathSync.native(full); } catch (error) {
    if (error.code !== 'ENOENT' || path.dirname(full) === full) throw error;
    return path.join(real(path.dirname(full)), path.basename(full));
  }
}

function copy(from, to, filter) {
  if (!filter(from)) return;
  const found = lstatSync(from);
  const target = lstatSync(to, { throwIfNoEntry: false });
  if (found.isSymbolicLink() || target?.isSymbolicLink()) throw new Error(`A cópia não aceita atalhos: ${found.isSymbolicLink() ? from : to}.`);
  if (found.isDirectory()) {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) copy(path.join(from, name), path.join(to, name), filter);
  } else if (found.isFile()) {
    mkdirSync(path.dirname(to), { recursive: true });
    copyFileSync(from, to);
  } else throw new Error('A cópia só aceita arquivos e pastas.');
}
