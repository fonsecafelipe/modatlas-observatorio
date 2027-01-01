// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: as duas pastas de pacotes, cada uma com a sua edição ativa e a sua agenda (docs/DATA-MAINTENANCE.md).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { validatePackages } from '../src/package-validation.mjs';
import { checkScientificPackages, SCIENTIFIC_ROOT } from '../src/scientific-packages.mjs';

// Inventário oficial em docs/licensing. Ausente ou ilegível, nada passa.
export function licensing(repository, name) {
  const file = `docs/licensing/${name}.json`;
  try { return JSON.parse(readFileSync(path.join(repository, file), 'utf8')); }
  catch { throw new Error(`${file} ausente ou ilegível. Recupere-o pelo Git.`); }
}

// Sem scientific, a pasta dos exemplos fictícios. rights lê o inventário oficial, só para dados reais e só quando chamado:
// a retirada e a agenda não dependem dele.
// O retorno serve de argumento para as funções de src/package-store.mjs.
export function packageFolder(repository, { scientific = false, ...validation } = {}) {
  const name = scientific ? SCIENTIFIC_ROOT : 'fixtures/packages', schedule = scientific ? 'maintenance/scientific' : 'maintenance';
  const dir = path.join(repository, schedule);
  const folder = { name, schedule, dir, root: path.join(repository, name), activeFile: path.join(dir, 'active-release.json') };
  if (!scientific) return { ...folder, check: root => validatePackages(root, validation) };
  const rights = () => licensing(repository, 'component-rights');
  return { ...folder, rights, check: root => checkScientificPackages(root, { rights: rights(), editions: licensing(repository, 'source-editions'), ...validation }) };
}
