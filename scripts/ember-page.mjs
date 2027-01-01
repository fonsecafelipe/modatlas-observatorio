// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: monta, só no computador, a prévia da edição privada de eletricidade e o rascunho da autorização.
// Uso: node scripts/ember-page.mjs <arquivo.csv> [pasta]. Sem pasta, local/ember, que o Git ignora.
// Não grava em packages/, não autoriza e não publica.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateRelease } from '../src/package-store.mjs';
import { editionPayload, RELEASE } from './edition-texts.mjs';
import { emberDraft, writeEmberDraft } from './ember-draft.mjs';
import { placeOf } from './local-folder.mjs';
import { packageFolder } from './package-folders.mjs';
import { prepareWebAuthorization, previewWeb, readWebPolicy } from './publish-web.mjs';
import { readRelease } from './read-release.mjs';

// sha256 só é informado nos testes. Devolve as pastas gravadas e as entradas da barreira.
export async function emberPage({ root, csv, sha256, out, date }) {
  if (!(await placeOf(root, out)).inLocal) throw new Error('A prévia só é gravada dentro de local/.');
  const draft = await emberDraft({ root, csv, sha256 });
  const written = await writeEmberDraft(out, draft);
  const folder = packageFolder(root, { scientific: true }), packages = path.join(out, 'packages');
  await mkdir(packages);
  generateRelease({ root: packages, activeFile: path.join(out, 'active-release.json'), release_id: RELEASE, drafts: [written.draft],
    selection: draft.selection, reason: 'Prévia da edição privada (#74)', date, rights: folder.rights, check: folder.check });
  const release = await readRelease(packages, RELEASE), payload = await editionPayload(root, release);
  const input = { releases: [release], rights: folder.rights(), active: RELEASE };
  const policy = await readWebPolicy(root), page = path.join(out, 'pagina'), authorization = path.join(out, 'autorizacao.json');
  await previewWeb({ root, out: page, payload, input, policy });
  await writeFile(authorization, JSON.stringify(await prepareWebAuthorization({ root, payload, input, policy }), null, 2) + '\n');
  return { page, authorization, payload, input, counts: draft.counts, held: draft.held };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [file, out = path.join(root, 'local/ember')] = process.argv.slice(2);
  if (!file) { console.error('Uso: node scripts/ember-page.mjs <arquivo.csv> [pasta]'); process.exit(2); }
  const today = new Date().toLocaleDateString('sv-SE');
  const { page, authorization, counts, held } = await emberPage({ root, csv: await readFile(file), out: path.resolve(out), date: today });
  for (const [series, n] of Object.entries(counts)) console.log(`${series}: ${n} valores`);
  console.log(`Fora desta edição: ${held.join(', ') || 'nenhum'}.`);
  console.log(`Rascunho de autorização, que não autoriza: ${authorization}`);
  console.log(`Prévia: node scripts/serve.mjs --web "${page}"`);
}
