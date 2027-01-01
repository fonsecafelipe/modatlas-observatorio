// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Lê um rascunho fictício do piloto como o pacote que o conversor recebe.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const FILES = ['series', 'sources', 'observations', 'entities', 'methods', 'evidence'];

export function pilotPackage(t, release, writeDraft) {
  const dir = mkdtempSync(path.join(tmpdir(), 'modatlas-leitura-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeDraft(dir, release);
  return Object.fromEntries(FILES.map(name => [name, JSON.parse(readFileSync(path.join(dir, `${name}.json`), 'utf8'))]));
}
