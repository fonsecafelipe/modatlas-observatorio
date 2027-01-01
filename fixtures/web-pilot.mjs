// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: o mesmo ensaio do piloto Ember, com países do mapa para a saída web.
// Os códigos são reais; nomes, valores, fonte e licença são inventados.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateRelease, readActive, withdrawnDates } from '../src/package-store.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { openRights, selectionFile, writeDraft } from './pilot-ember.mjs';

const COUNTRY = { XAA: 'BRA', XAB: 'URY', XAC: 'ARG', XAE: 'CHL' };
// XAD continua inventado: é o território sem polígono do ensaio.
const code = id => COUNTRY[id] ?? id;

function rewrite(dir, name, change) {
  const file = path.join(dir, name);
  writeFileSync(file, JSON.stringify(JSON.parse(readFileSync(file, 'utf8')).map(change), null, 2) + '\n');
}

export function writeWebDraft(dir, release) {
  writeDraft(dir, release);
  rewrite(dir, 'observations.json', row => ({ ...row, entity: { ...row.entity, id: code(row.entity.id) } }));
  rewrite(dir, 'entities.json', e => ({ ...e, id: code(e.id), name: 'Território fictício ' + code(e.id) }));
  return dir;
}

const STAGES = { 'piloto-a': ['intensidade-carbono', 'renovaveis'], 'piloto-b': ['intensidade-carbono', 'renovaveis', 'geracao'] };

// As duas edições passam pelo gerador e pela leitura de disco de uma edição real, em pasta temporária.
// Os esquemas pedem PowerShell 7 e são conferidos no CI, por tests/pilot-ember.test.mjs. Devolve a entrada de buildArtifacts.
export async function loadWebPilot() {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-piloto-')), root = path.join(base, 'packages'), rights = openRights();
  const activeFile = path.join(base, 'active-release.json');
  try {
    mkdirSync(root);
    writeFileSync(path.join(root, 'rights.json'), JSON.stringify(rights, null, 2) + '\n');
    const releases = [];
    for (const [release_id, stages] of Object.entries(STAGES)) {
      generateRelease({ root, activeFile, release_id, reason: 'Ensaio fictício', date: '2026-12-23',
        drafts: [writeWebDraft(path.join(base, release_id), release_id)], selection: selectionFile(stages), validation: { checkSchemas: () => [] } });
      releases.push(await readRelease(root, release_id));
    }
    return { releases, rights, active: readActive(root, activeFile)?.release_id ?? null, withdrawn: withdrawnDates(root) };
  } finally { rmSync(base, { recursive: true, force: true }); }
}
