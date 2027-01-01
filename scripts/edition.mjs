// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: monta a página da edição ativa a partir de packages/. Uso em docs/HOSPEDAGEM.md.
// `draft` grava só em local/ e não autoriza. `build` grava em dist/edicao, e só com a autorização registrada.
// Nenhum dos dois envia arquivos a servidor.
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validDois } from '../src/package-validation.mjs';
import { readActive, withdrawnDates } from '../src/package-store.mjs';
import { EDITION_TEXTS, editionPayload, hasTexts } from './edition-texts.mjs';
import { placeOf } from './local-folder.mjs';
import { packageFolder } from './package-folders.mjs';
import { prepareWebAuthorization, previewWeb, publishSite, readWebPolicy } from './publish-web.mjs';
import { readRelease } from './read-release.mjs';

const real = root => packageFolder(root, { scientific: true });

// Sem saber qual é a edição ativa, nem o atlas nem o aviso podem sair.
function activeOf({ root, activeFile, schedule }) {
  try { return readActive(root, activeFile); }
  catch (error) {
    if (!(error instanceof SyntaxError || error instanceof TypeError)) throw error;
    throw new Error(`Registro ilegível em ${schedule}/active-release.json ou packages/withdrawals.json. Recupere-o pelo Git e repita: a saída anterior não mudou.`);
  }
}

function readDois(root) {
  const file = path.join(root, 'dois.json');
  if (!existsSync(file)) return [];
  let dois = null;
  try { dois = JSON.parse(readFileSync(file, 'utf8')); } catch { /* recusado abaixo */ }
  if (!validDois(dois)) throw new Error('dois.json ilegível ou fora do formato. Recupere-o pelo Git.');
  return dois;
}

// A edição ativa, conferida como em npm run validate:packages, com a página que a mostra.
// Só a ativa sai: outra edição guardada na pasta não vai para a página.
async function openEdition(root, folder, active) {
  if (!hasTexts(active.release_id)) throw new Error(`A edição ativa é ${active.release_id}, e só ${Object.keys(EDITION_TEXTS).join(', ')} tem textos de página aprovados.`);
  const { errors } = folder.check(folder.root);
  if (errors.length) throw Object.assign(new Error('Pacotes recusados. Rode npm run validate:packages.'), { errors });
  const release = await readRelease(folder.root, active.release_id);
  return { payload: await editionPayload(root, release),
    input: { releases: [release], rights: folder.rights(), active: active.release_id, withdrawn: withdrawnDates(folder.root) } };
}

// O registro já tem uma autorização para estes arquivos exatos? Só informa: quem decide a gravação é a barreira, no build.
const isAuthorized = (draft, authorizations) => draft.every(d => authorizations.some(a => d.rights_ids.every(id => a.rights_ids.includes(id)) &&
  ['release_id', 'target', 'use', 'data_sha256', 'payload_sha256', 'assets_sha256', 'html_sha256'].every(k => a[k] === d[k])));

// Página para conferência e rascunho da autorização, com os resumos do que está em packages/.
// Sem `decided_by` e `decided_at`, a barreira recusa o rascunho.
// policy só é informada nos testes.
export async function draftEdition({ root, out, folder = real(root), policy }) {
  if (!(await placeOf(root, out)).inLocal) throw new Error('O rascunho só é gravado dentro de local/.');
  const active = activeOf(folder);
  if (!active) throw new Error('Não há edição ativa em packages/.');
  const { payload, input } = await openEdition(root, folder, active);
  policy ??= await readWebPolicy(root);
  const page = path.join(out, 'pagina'), authorization = path.join(out, 'autorizacao.json');
  await previewWeb({ root, out: page, payload, input, policy });
  const draft = await prepareWebAuthorization({ root, payload, input, policy });
  await writeFile(authorization, JSON.stringify(draft, null, 2) + '\n');
  return { release: active.release_id, page, authorization, authorized: isAuthorized(draft, policy.authorizations) };
}

// Saída que pode ir ao endereço. Sem edição ativa e com retirada registrada, grava a página de aviso,
// que não depende da validação dos pacotes, porque a retirada pode ser urgente.
// policy só é informada nos testes.
export async function buildEdition({ root, out, folder = real(root), policy }) {
  const active = activeOf(folder), dois = readDois(folder.root);
  if (active) {
    const { payload, input } = await openEdition(root, folder, active);
    return publishSite({ root, out, payload, input: { ...input, dois }, policy: policy ?? await readWebPolicy(root) });
  }
  const withdrawn = withdrawnDates(folder.root);
  if (!Object.keys(withdrawn).length) throw new Error('Não há edição ativa nem retirada registrada em packages/.');
  return publishSite({ root, out, payload: { catalog: { demo_only: false } }, input: { releases: [], rights: [], withdrawn, dois } });
}

async function run() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [command, folder, ...rest] = process.argv.slice(2);
  if (command === 'draft' && !rest.length) {
    const { release, page, authorization, authorized } = await draftEdition({ root, out: path.resolve(folder ?? path.join(root, 'local/edicao')) });
    console.log(`Edição ${release}, montada a partir de packages/. Este comando não autoriza nem publica.`);
    console.log(authorized ? 'Já autorizada: o registro tem estes arquivos exatos.' : 'Ainda não autorizada: o registro não tem estes arquivos exatos.');
    console.log(`Rascunho de autorização, que não autoriza: ${authorization}`);
    console.log(`Conferência: node scripts/serve.mjs --web "${page}"`);
  } else if (command === 'build' && folder === undefined) {
    const { notice, files, data } = await buildEdition({ root, out: path.join(root, 'dist/edicao') });
    console.log(notice ? 'Não há edição ativa: dist/edicao tem a página de aviso e o índice das retiradas.'
      : `Edição autorizada em dist/edicao: página e ${files} arquivos de dados (${Math.round(data / 1024)} KiB).`);
    console.log('Nada foi enviado. O envio segue docs/HOSPEDAGEM.md.');
  } else {
    console.error('Uso: npm run edition -- draft [pasta em local/]\n     npm run edition -- build');
    process.exitCode = 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => {
    for (const e of error.errors ?? []) console.error(`[${e.rule}] ${JSON.stringify(e.file)}${e.row ? ' · registro ' + e.row : ''}`);
    console.error(error.message);
    process.exitCode = 1;
  });
}
