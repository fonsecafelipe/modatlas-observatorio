// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: onde dados reais ainda não autorizados podem ser gravados. A conferência segue os caminhos reais,
// porque um atalho de pasta (junção ou link) levaria a outro lugar.
import { realpath } from 'node:fs/promises';
import path from 'node:path';

// Caminho real, mesmo que o final ainda não exista.
async function actual(target) {
  const full = path.resolve(target);
  try { return await realpath(full); }
  catch (error) {
    if (error.code !== 'ENOENT' || path.dirname(full) === full) throw error;
    return path.join(await actual(path.dirname(full)), path.basename(full));
  }
}

const below = (base, target) => {
  const rest = path.relative(base, target);
  return rest !== '' && rest !== '..' && !rest.startsWith('..' + path.sep) && !path.isAbsolute(rest);
};

// inLocal: abaixo de local/, que o Git ignora. inRepository: na raiz do repositório ou abaixo dela.
export async function placeOf(root, out) {
  const [base, local, target] = await Promise.all([actual(root), actual(path.join(root, 'local')), actual(out)]);
  // Um local/ trocado por atalho para outra pasta do repositório não vale.
  const ownLocal = !below(base, local) && local !== base || path.relative(path.join(base, 'local'), local) === '';
  return { inLocal: ownLocal && below(local, target), inRepository: target === base || below(base, target) };
}
