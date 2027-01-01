// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: grava a saída web, com a página e os dados em arquivos ao lado. Nada é gravado se a barreira recusar.
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, rmdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { assertOutput, assertWebPublishable, PORTABLE_TARGET, sha256, SHARED_COMPONENTS, webDigests, WEB_FILE, WEB_TARGET } from '../src/publication-gate.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { buildShell, fontCredits, offeredStages, projectCredits } from '../src/web-shell.mjs';
import { isScientific } from '../src/edition-notices.mjs';
import { withdrawalNotice, withdrawnOnly } from '../src/withdrawal-notice.mjs';
import { placeOf } from './local-folder.mjs';
import { assembleAtlas, promote, retryBusy, withDestinationLock } from './render.mjs';

async function listFiles(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch(error => { if (error.code === 'ENOENT') return []; throw error; });
  return entries.filter(e => !e.isDirectory()).map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/'));
}

// Os dados entram antes da página. Uma falha no meio pode deixar arquivos de duas gerações, que o leitor recusa
// com INTEGRITY, pelo resumo ou pelo estado da edição, sem mostrar valor trocado nem dado sob o aviso errado. Repetir o build corrige.
async function replaceOutput({ out, html, sidecar, image = null, files, move, remove = unlink }) {
  const data = path.join(out, 'data');
  if ((await lstat(data).catch(() => null))?.isSymbolicLink()) throw new Error('[OUTPUT] A pasta de dados é um link. Troque-a por uma pasta comum.');
  const old = await listFiles(data);
  const strange = old.filter(name => name !== 'releases.json' && !WEB_FILE.test(name));
  if (strange.length) throw new Error(`[OUTPUT] Há arquivo desconhecido na pasta de dados: ${strange[0]}. Retire-o antes de repetir.`);
  // O índice vem depois dos arquivos que ele cita.
  const names = [...files.keys()].sort((a, b) => (a === 'releases.json') - (b === 'releases.json'));
  const beside = [sidecar, image].filter(Boolean);
  const writes = [...beside.map(file => [file.name, file.bytes]), ...names.map(name => ['data/' + name, files.get(name)]), ['index.html', html]];
  await mkdir(out, { recursive: true });
  const stage = await mkdtemp(path.join(path.dirname(path.resolve(out)), '.modatlas-stage-'));
  try {
    for (const [i, [name, content]] of writes.entries()) {
      const temp = path.join(stage, String(i));
      await writeFile(temp, content, { flag: 'wx' });
      if (sha256(await readFile(temp)) !== sha256(content)) throw new Error(`[OUTPUT] Falha de integridade ao gravar ${name}.`);
    }
    for (const [i, [name]] of writes.entries()) {
      const target = path.join(out, name);
      await mkdir(path.dirname(target), { recursive: true });
      await promote(path.join(stage, String(i)), target, move);
    }
  } finally { await rm(stage, { recursive: true, force: true }); }
  // Uma edição que saiu não pode continuar acessível pelo endereço antigo, nem o mapa detalhado ou a imagem do link de outra versão da página.
  // Um arquivo preso não impede a saída dos demais.
  const maps = (await readdir(out)).filter(name => /^(map-detail-[a-f0-9]{64}\.json|imagem-de-link-[a-f0-9]{64}\.jpg)$/.test(name) && !beside.some(file => file.name === name));
  const stuck = [];
  for (const name of [...old.filter(name => !files.has(name)).map(name => 'data/' + name), ...maps]) {
    try { await retryBusy(() => remove(path.join(out, name))); }
    catch (error) { if (error.code !== 'ENOENT') stuck.push(name); continue; }
    for (let dir = path.dirname(name); dir !== '.' && dir !== 'data'; dir = path.dirname(dir)) {
      try { await rmdir(path.join(out, dir)); } catch { break; } // ainda tem arquivo
    }
  }
  if (stuck.length) throw new Error(`[OUTPUT] A página nova está no lugar, mas arquivos antigos ficaram. Não foi possível apagar: ${stuck.join(', ')}. Repita o build.`);
  return { page: Buffer.byteLength(html), data: [...files.values()].reduce((sum, text) => sum + Buffer.byteLength(text), 0) };
}

// shell: buildShell. files: buildArtifacts. policy: só para edição científica, com autorizações de destino `web`.
export async function publishWeb({ root, out, shell, files, policy = null, move = undefined, remove = undefined }) {
  // Cópia antes de qualquer await, como em publishAtlas.
  const output = { shell: structuredClone(shell), files: new Map(files), policy: structuredClone(policy) };
  return withDestinationLock(out, async () => {
    assertWebPublishable({ ...output, requireAuthorization: false });
    const { html, hashes, sidecar, image } = await assembleAtlas(root, output.shell, true);
    assertWebPublishable({ ...output, artifact: hashes });
    assertOutput(html, output.shell, hashes.html_sha256);
    return replaceOutput({ out, html, sidecar, image, files: output.files, move, remove });
  });
}

// Troca o atlas pela página de aviso, quando todas as edições foram retiradas. O aviso entra antes, e os dados saem depois:
// se a limpeza falhar, o aviso já está no lugar, e repetir o build conclui. index: `releases` de releases.json.
// Fica só o índice, com identificador e data: por ele, o atlas já aberto sabe da retirada e limpa a tela (#148).
export async function publishNotice({ out, index, dois, demo, move = undefined, remove = undefined }) {
  const html = withdrawalNotice(index, { dois, demo });
  const releases = Object.fromEntries(Object.entries(index).map(([id, { withdrawn }]) => [id, { withdrawn }]));
  const files = new Map([['releases.json', JSON.stringify({ active: null, releases }) + '\n']]);
  return withDestinationLock(out, () => replaceOutput({ out, html, sidecar: null, files, move, remove }));
}

// A política da saída web, só com as autorizações deste destino. Registro malformado segue até a barreira, que o recusa com POLICY.
export async function readWebPolicy(root) {
  const read = async name => JSON.parse(await readFile(path.join(root, 'docs/licensing', name + '.json'), 'utf8'));
  const [decisions, sources, shared, authorizations] = await Promise.all(['component-rights', 'source-editions', 'shared-editions', 'release-authorizations'].map(read));
  return { decisions, editions: [...sources, ...shared], authorizations: Array.isArray(authorizations) ? authorizations.filter(a => !a?.target || a.target === WEB_TARGET) : authorizations, target: WEB_TARGET };
}

// Só a página científica leva créditos. Política malformada segue sem eles até a barreira, que a recusa com POLICY.
async function sharedCredits(root, { catalog }, policy) {
  const decisions = policy?.decisions;
  if (!isScientific(catalog) || !Array.isArray(decisions) || !decisions.every(d => d?.source_id)) return [];
  return [...projectCredits(decisions), ...fontCredits(JSON.parse(await readFile(path.join(root, 'src/fonts/fonts.json'), 'utf8')), decisions)];
}

// Prévia local de uma edição científica ainda não autorizada, para o responsável ver a página antes de decidir (#74).
// Passa pela mesma barreira, sem a autorização. Só sai com aviso na página, em pasta nova dentro de local/.
export async function previewWeb({ root, out, payload, input: { dois, ...input }, policy }) {
  if (!isScientific(payload.catalog) || !payload.catalog.notice) throw new Error('A prévia pede uma edição científica com aviso no topo.');
  if (!(await placeOf(root, out)).inLocal) throw new Error('A prévia só é gravada dentro de local/.');
  if ((await listFiles(out)).length) throw new Error('A pasta da prévia já tem arquivos. Escolha outra.');
  const files = buildArtifacts({ ...input, scientific: true });
  const shell = buildShell(payload, offeredStages(files), await sharedCredits(root, payload, policy));
  assertWebPublishable({ shell, files, policy, requireAuthorization: false });
  const { html, hashes, sidecar, image } = await assembleAtlas(root, shell, true);
  assertOutput(html, shell, hashes.html_sha256);
  return withDestinationLock(out, () => replaceOutput({ out, html, sidecar, image, files }));
}

// Rascunho da autorização de cada edição, para o responsável conferir (#74). Não grava nada, e calcular não autoriza:
// faltam `decided_by` e `decided_at`, sem os quais a barreira recusa a política.
export const prepareWebAuthorization = options => draftAuthorization(options, WEB_TARGET);
export const preparePortableAuthorization = options => draftAuthorization({ ...options, input: activeOnly(options.input) }, PORTABLE_TARGET);
async function draftAuthorization({ root, payload, input: { dois, ...input }, policy }, target) {
  if (!isScientific(payload.catalog)) throw new Error('A demonstração não pede autorização.');
  const files = buildArtifacts({ ...input, scientific: true }), web = target === WEB_TARGET;
  const shell = buildShell(payload, offeredStages(files), await sharedCredits(root, payload, policy));
  assertWebPublishable({ shell, files, policy, target, requireAuthorization: false });
  const { hashes: { assets_sha256, html_sha256 } } = await assembleAtlas(root, shell, web, web ? null : files);
  const common = policy.decisions.filter(d => SHARED_COMPONENTS.some(c => ['source_id', 'edition_id', 'component'].every(k => c[k] === d[k]))).map(d => d.id);
  const used = id => [...files].filter(([name]) => name.startsWith(`${id}/metadata/`)).flatMap(([, text]) => JSON.parse(text).rights.map(r => r.id));
  return webDigests(shell, files).map(d => ({ ...d, target, assets_sha256, html_sha256, rights_ids: [...new Set([...used(d.release_id), ...common])] }));
}

// Grava o atlas ou, quando só há edições retiradas, a página de aviso, que não pede autorização.
// payload: buildPayload. input: entrada de buildArtifacts, com a lista de dois.json em `dois`. policy: como em publishWeb. Ver readWebPolicy.
// A página científica pede edições científicas e leva o crédito dos componentes compartilhados, com a licença da decisão que está na política.
export async function publishSite({ root, out, payload, input: { dois = [], ...input }, policy = null, move = undefined, remove = undefined }) {
  const files = buildArtifacts({ ...input, scientific: isScientific(payload.catalog) }), index = JSON.parse(files.get('releases.json')).releases;
  const notice = withdrawnOnly(index);
  const written = notice ? await publishNotice({ out, index, dois, demo: !isScientific(payload.catalog), move, remove })
    : await publishWeb({ root, out, shell: buildShell(payload, offeredStages(files), await sharedCredits(root, payload, policy)), files, policy, move, remove });
  return { notice, files: notice ? 1 : files.size, ...written };
}

// #92: a cópia sem internet leva só a edição ativa. As demais, e a lista das retiradas, ficam na saída web.
// withdrawn é obrigatório: a barreira não vê retiradas neste destino, porque o arquivo não leva a lista.
function activeOnly({ releases, active, withdrawn, ...input }) {
  if (withdrawn === null || typeof withdrawn !== 'object') throw new Error('O arquivo único precisa da lista de edições retiradas.');
  const release = releases.find(r => r.index.release_id === active);
  if (!release || withdrawn[active]) throw new Error('O arquivo único precisa de uma edição ativa.');
  return { ...input, releases: [release], active, withdrawn: {} };
}

// Grava o arquivo único: a página da saída web, com o mapa detalhado e os dados da edição ativa embutidos.
// policy: só para edição científica, com autorizações de destino `html`. A da saída web não vale aqui.
export async function publishPortable({ root, out, payload, input, policy = null, move = undefined }) {
  const { dois, ...one } = activeOnly(input), rules = structuredClone(policy), target = PORTABLE_TARGET;
  const files = buildArtifacts({ ...one, scientific: isScientific(payload.catalog) });
  const shell = buildShell(payload, offeredStages(files), await sharedCredits(root, payload, rules));
  return withDestinationLock(out, async () => {
    // A gravação apaga dados e mapas antigos do destino: numa pasta da página web, apagaria os dela.
    if ((await readdir(out).catch(() => [])).some(name => name === 'data' || /^(map-detail-.*\.json|imagem-de-link-.*\.jpg)$/.test(name))) throw new Error('[OUTPUT] A pasta tem a saída web. Escolha outra para o arquivo único.');
    assertWebPublishable({ shell, files, policy: rules, target, requireAuthorization: false });
    const { html, hashes } = await assembleAtlas(root, shell, false, files);
    assertWebPublishable({ shell, files, policy: rules, target, artifact: hashes });
    return replaceOutput({ out, html, sidecar: null, files: new Map(), move });
  });
}
