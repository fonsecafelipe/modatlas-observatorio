// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #7: monta, só no computador, a prévia da edição com eletricidade e algodão e o rascunho da autorização.
// Uso: node scripts/cotton-page.mjs <cotton.pdf> <pasta em local/>
// Parte de uma cópia de packages/, que não muda. Não autoriza e não publica.
import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { usable } from '../src/package-release.mjs';
import { generateRelease } from '../src/package-store.mjs';
import { cottonDraft, RIGHT, writeCottonDraft } from './cotton-draft.mjs';
import { COTTON_RELEASE, EDITION_TEXTS, editionPayload, RELEASE } from './edition-texts.mjs';
import { EMBER_CREDIT } from './ember-draft.mjs';
import { placeOf } from './local-folder.mjs';
import { packageFolder } from './package-folders.mjs';
import { prepareWebAuthorization, previewWeb, readWebPolicy } from './publish-web.mjs';
import { readRelease } from './read-release.mjs';

export async function cottonPage({ root, file, out, date, sha256, read, texts = EDITION_TEXTS[COTTON_RELEASE], folder = packageFolder(root, { scientific: true }) }) {
  if (!(await placeOf(root, out)).inLocal) throw new Error('A prévia só é gravada dentro de local/.');
  if (existsSync(out)) throw new Error(`A pasta ${out} já existe. Escolha outra ou mova a anterior.`);
  const release_id = texts.catalog.version;
  // Antes de gravar, para uma recusa não deixar a pasta pela metade.
  if (!usable(folder.rights().find(r => r.id === RIGHT))) throw new Error('O direito do algodão não está aberto no registro. Nada foi gravado.');
  const draft = await cottonDraft({ root, file, ...(sha256 ? { sha256 } : {}), ...(read ? { read } : {}) });
  const electricity = JSON.parse(await readFile(path.join(folder.root, 'releases', RELEASE, 'selection.json'), 'utf8'));
  await mkdir(out, { recursive: true });
  const written = await writeCottonDraft(path.join(out, 'algodao'), draft);
  const packages = path.join(out, 'packages'), activeFile = path.join(out, 'active-release.json');
  await cp(folder.root, packages, { recursive: true });
  await copyFile(folder.activeFile, activeFile);
  // Os indicadores da Ember são os mesmos. Só o crédito passa ao formato 0.4.0, com as palavras já aprovadas.
  const selection = { selections: [...electricity.selections, ...draft.selection.selections], publishers: [], credits: [EMBER_CREDIT, ...draft.selection.credits] };
  await writeFile(path.join(out, 'selecao.json'), JSON.stringify(selection, null, 2) + '\n');
  generateRelease({ root: packages, activeFile, release_id, drafts: [written.draft], selection, reason: 'Prévia com eletricidade e algodão (#7)', date,
    rights: folder.rights, check: folder.check });
  const release = await readRelease(packages, release_id);
  const payload = await editionPayload(root, release, texts);
  const input = { releases: [release], rights: folder.rights(), active: release_id }, policy = await readWebPolicy(root);
  const page = path.join(out, 'pagina'), authorization = path.join(out, 'autorizacao.json');
  await previewWeb({ root, out: page, payload, input, policy });
  await writeFile(authorization, JSON.stringify(await prepareWebAuthorization({ root, payload, input, policy }), null, 2) + '\n');
  return { page, authorization, payload, release, counts: draft.counts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [file, out] = process.argv.slice(2);
  if (!out) { console.error('Uso: node scripts/cotton-page.mjs <cotton.pdf> <pasta em local/>'); process.exit(2); }
  const { page, authorization, counts } = await cottonPage({ root, file: path.resolve(file), out: path.resolve(out),
    date: new Date().toLocaleDateString('sv-SE') });
  for (const [series, n] of Object.entries(counts)) console.log(`${series}: ${n} países`);
  console.log(`Rascunho de autorização, que não autoriza: ${authorization}`);
  console.log(`Prévia: node scripts/serve.mjs --web "${page}"`);
}
