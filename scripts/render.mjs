// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { readFile, writeFile, mkdir, mkdtemp, rename, unlink, rmdir, realpath, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { applyResourceLabelOverrides } from '../src/resource-labels.mjs';
import { bundleModules, cssWithoutComments } from './bundle.mjs';
import { assertEditionTexts, editionTemplate, isOpening, isScientific, linkPreview, portableTemplate, PREVIEW_MARK } from '../src/edition-notices.mjs';
import { assertEmbedded, assertPublishable, assertOutput, serializeFiles, serializePayload, payloadDigest, sha256 } from '../src/publication-gate.mjs';

// photos: ids com foto embutida; recurso com camada e ainda sem foto mostra o próprio ícone na lateral.
export function buildPayload(data) {
  const { catalog, countries, resources, sourceRegistry, nationalDetails, auditFindings, globalContext, industrialEvidence, comparabilityAudits } = data;
  return { catalog, countries, resources: applyResourceLabelOverrides(resources), sourceRegistry, nationalDetails, auditFindings,
    globalContext, industrialEvidence, comparabilityAudits, ...(data.tables?.length ? { tables: data.tables } : {}), photos: [] };
}

// Ordem de montagem: cada módulo só importa os que vêm antes.
export const APP_MODULES = ['units.mjs', 'package-identity.mjs', 'slice.mjs', 'package-converter.mjs', 'data-reader.mjs', 'portable-reader.mjs', 'web-entry.mjs', 'ui/view-read.mjs',
  'logic.mjs', 'legend-scale.mjs', 'state.mjs', 'view-address.mjs', 'citation.mjs', 'provenance.mjs', 'visibility.mjs', 'comparability.mjs',
  'industrial-points.mjs', 'html.mjs', 'view-image.mjs', 'ui/store.mjs', 'ui/web-view.mjs', 'ui/dom.mjs', 'ui/edition.mjs', 'ui/format.mjs', 'ui/sources.mjs', 'ui/legend.mjs', 'ui/gestures.mjs', 'ui/map-zoom.mjs', 'ui/map.mjs',
  'ui/catalog.mjs', 'ui/reading.mjs', 'ui/analysis.mjs', 'ui/tooltip.mjs', 'ui/inspect.mjs', 'ui/image.mjs', 'ui/share.mjs', 'ui/drawer.mjs', 'ui/lessons.mjs', 'ui/pages.mjs', 'ui/main.mjs'];

// Fontes da DDR-022, embutidas em base64: as fontes não exigem rede. Os recortes vêm de
// scripts/subset-fonts.py, e os avisos e textos de licença acompanham o HTML.
async function assembleFonts(readBytes, readAsset) {
  const rules = [];
  for (const { file, family, weight } of JSON.parse(await readAsset('fonts/fonts.json')).fonts) {
    const data = (await readBytes('fonts/' + file)).toString('base64');
    rules.push(`@font-face { font-family: '${family}'; font-weight: ${weight}; font-style: normal; font-display: block; src: url(data:font/woff2;base64,${data}) format('woff2'); }`);
  }
  const text = async name => (await readAsset('fonts/' + name)).replaceAll('\r\n', '\n').trim();
  const ofl = await text('licenses/OFL-Saira.txt');
  const fontLicenses = [await text('NOTICE.txt'), ofl.slice(ofl.indexOf('-----')), await text('licenses/UFL.txt')].join('\n\n');
  return { fontStyles: rules.join('\n'), fontLicenses };
}

// Lê uma única vez os bytes usados na montagem e registra os hashes desses mesmos bytes.
function escapeGeometry(bytes) { return bytes.toString('utf8').replaceAll('&','&amp;').replaceAll('<','&lt;'); }

// O que a citação do software precisa, do CITATION.cff. Sem date-released, a versão ainda não foi lançada, e vale o ano do copyright.
const COPYRIGHT_YEAR = '2026';
export function appInfo(cff) {
  // Só o valor simples, com ou sem aspas. Qualquer outra forma é recusada, para não chegar à citação.
  const field = (name, form) => {
    const line = new RegExp(`^${name}:(.*)$`, 'm').exec(cff.replaceAll('\r\n', '\n'))?.[1].trim();
    if (line === undefined) return null;
    const value = /^(["'])(.*)\1$/.exec(line)?.[2] ?? line;
    if (!form.test(value)) throw new Error(`CITATION.cff com ${name} em formato inesperado.`);
    return value;
  };
  const version = field('version', /^\d+\.\d+\.\d+$/), released = field('date-released', /^\d{4}-\d{2}-\d{2}$/);
  if (!version) throw new Error('CITATION.cff sem a versão do software.');
  return { version, year: released?.slice(0, 4) ?? COPYRIGHT_YEAR, released: !!released, doi: field('doi', /^10\.\d{4,9}\/\S+$/) };
}

// Só rodam os scripts da própria página, pelo resumo de cada um, e nada vem de outro endereço (#47). As cores e posições do mapa
// usam estilo no elemento, por isso 'unsafe-inline' nos estilos. Quem pode exibir a página em moldura só se define no servidor.
const POLICY_MARK = '<!-- politica-de-conteudo -->\n';
export function withPolicy(html) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => `'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`);
  const policy = ["default-src 'none'", `script-src ${scripts.join(' ')}`, "style-src 'unsafe-inline'", 'font-src data:', 'img-src data: blob:',
    "connect-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');
  return html.replace(POLICY_MARK, () => `<meta http-equiv="Content-Security-Policy" content="${policy}">\n`);
}

// embedded: dados de uma edição, para o arquivo único (#92). Map de buildArtifacts.
export async function assembleAtlas(root, payload, web = false, embedded = null) {
  const assetHashes = [];
  const readBytes = async name => {
    const bytes = await readFile(path.join(root,'src',name));
    assetHashes.push(['src/'+name,sha256(bytes)]);
    return bytes;
  };
  const readAsset = async name => (await readBytes(name)).toString('utf8');
  assertEditionTexts(payload);
  const page = editionTemplate(await readAsset('index.template.html'), payload.catalog);
  const template = embedded ? portableTemplate(page, embedded, payload.resources) : page;
  const resourceIcons = await readAsset('resource-icons.svg');
  const styles = await readAsset('styles.css');
  const appStyles = await readAsset('app.css');
  // Fotos ficam fora até a revisão de direitos.
  const photoStyles = '';
  const {fontStyles, fontLicenses} = await assembleFonts(readBytes, readAsset);
  const citation = await readFile(path.join(root,'CITATION.cff'));
  assetHashes.push(['CITATION.cff',sha256(citation)]);
  // Parte dos nomes de países vem do Unicode CLDR 48, e a licença pede que o texto dela acompanhe as cópias (#9).
  const cldr = await readFile(path.join(root,'LICENSES/Unicode-3.0.txt'));
  assetHashes.push(['LICENSES/Unicode-3.0.txt',sha256(cldr)]);
  const modules = [];
  for (const name of APP_MODULES) modules.push({ name, code: await readAsset(name) });
  const map = await readAsset('map.svg');
  const zoomStyles = await readAsset('map-zoom.css');
  const detail = await readBytes('map-detail.json');
  const digest = sha256(detail);
  if (digest !== '7b19bd55c5f70aa04fdb979ecc69be3039f262c1c714df817d4525cc01d2c06e') throw new Error('[MAP] Geometria integral divergente.');
  // Na web, a página abre sem esperar o detalhe, que só é pedido na primeira ampliação (#47). A versão portátil leva tudo.
  const detailSource = '<template id="mapDetail" data-sha256="' + digest + '">' +
    (web ? '' : escapeGeometry(detail)) + '</template>';

  const mapIds = new Set([...map.matchAll(/<path\s+id=["']([A-Z]{3})["'][^>]*class=["'][^"']*country/g)].map(match => match[1]));
  const dataIds = new Set(payload.resources.flatMap(resource => (resource.stages || []).flatMap(layer => Object.keys(layer.values || {}))));
  const missingMapIds = [...dataIds].filter(id => !mapIds.has(id));
  if (missingMapIds.length) throw new Error(`Dados referenciam países ausentes do SVG: ${missingMapIds.join(', ')}`);

  // Os ícones dos recursos entram no ponto que o modelo marca. O texto vai por função, para "$" não virar substituição.
  const iconsMark = '    <!-- icones-de-recursos -->';
  if (template.split(iconsMark).length !== 2) throw new Error('Ponto dos ícones de recursos ausente ou repetido no modelo.');
  const templateWithIcons = template.replace(iconsMark, () => resourceIcons.trimEnd());

  const escapeText = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const replacements = {
    '{{TITLE}}': escapeText(payload.catalog.title),
    '{{SUBTITLE}}': escapeText(payload.catalog.subtitle),
    '{{APP_INFO}}': escapeText(JSON.stringify(appInfo(citation.toString('utf8')))).replaceAll('"','&quot;'),
    '{{STYLES}}': fontStyles + '\n' + cssWithoutComments(`${styles}\n${appStyles}\n${zoomStyles}\n${photoStyles}`),
    '{{MAP}}': detailSource + map,
    '{{FONT_LICENSES}}': escapeText(fontLicenses),
    '{{CLDR_LICENSE}}': escapeText(cldr.toString('utf8').replaceAll('\r\n','\n').trim()),
    '{{DATA}}': serializePayload(payload),
    '{{APP}}': (embedded ? `window.__ATLAS_FILES__=${serializeFiles(embedded)};\n` : '') + bundleModules(modules)
  };

  let output = templateWithIcons;
  for (const [token, value] of Object.entries(replacements)) output = output.split(token).join(value);
  if (/\{\{[A-Z_]+\}\}/.test(output)) throw new Error('Template contém tokens não resolvidos.');
  if (output.split(PREVIEW_MARK).length !== 2) throw new Error('Ponto da prévia de link ausente, repetido ou com outra quebra de linha no modelo.');
  // Só a versão da abertura leva a imagem do link. O resumo dela entra em assets_sha256 e no nome do arquivo.
  const picture = web && isOpening(payload.catalog) ? await readBytes('imagem-de-link.jpg') : null;
  const image = picture && { name: `imagem-de-link-${sha256(picture)}.jpg`, bytes: picture };
  const preview = web && isScientific(payload.catalog) ? linkPreview(image?.name) : null;
  output = output.replace(PREVIEW_MARK, () => (preview ? `${preview.meta}<script type="application/ld+json">${serializePayload(preview.app)}</script>\n` : ''));
  if (output.split(POLICY_MARK).length !== 2) throw new Error('Ponto da política de conteúdo ausente, repetido ou com outra quebra de linha no modelo.');
  output = web ? withPolicy(output) : output.replace(POLICY_MARK, '');
  assertOutput(output, payload);
  if (embedded) assertEmbedded(output, embedded);
  assetHashes.sort(([a],[b])=>a<b?-1:a>b?1:0);
  return { html: output, sidecar: web ? { name:'map-detail-' + digest + '.json', bytes:detail, digest } : null, image, hashes: { payload_sha256: payloadDigest(payload),
    assets_sha256: sha256(JSON.stringify(assetHashes)), html_sha256: sha256(output) } };
}

// Prévia de autorização do arquivo com os valores na própria página, como a demonstração completa: retorna somente hashes, sem disponibilizar HTML nem escrever arquivos.
// As da página web e do arquivo único com os dados de uma edição saem de publish-web.mjs.
export async function prepareAtlasAuthorization({ root, payload, policy }) {
  const data = structuredClone(payload), rules = structuredClone(policy);
  assertPublishable(data,rules,{requireAuthorization:false});
  const {hashes} = await assembleAtlas(root,data);
  return hashes;
}

// Snapshot antes de qualquer await; uma única autorização deve corresponder aos três hashes.
async function verifiedAtlas({ root, payload, policy = null, web = false }) {
  const data = structuredClone(payload), rules = structuredClone(policy);
  assertPublishable(data,rules);
  const {html,hashes,sidecar,image} = await assembleAtlas(root,data,web);
  // Este caminho só grava a página e o mapa. A versão da abertura sai de publish-web.mjs.
  if (image) throw new Error('[OUTPUT] A versão da abertura é gravada por publish-web.mjs.');
  assertPublishable(data,rules,{artifact:hashes});
  assertOutput(html,data,hashes.html_sha256);
  return {html,sidecar};
}

export async function renderAtlas(options) {
  return (await verifiedAtlas(options)).html;
}

// No Windows, renomear ou remover falha enquanto outro processo mantém o alvo aberto (servidor local,
// antivírus, indexador). A operação é repetida em intervalos curtos e irregulares até o prazo.
const BUSY_CODES = new Set(['EPERM', 'EACCES', 'EBUSY']);
const BUSY_LIMIT_MS = 2500;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function retryBusy(operation, limit = BUSY_LIMIT_MS) {
  const start = performance.now();
  for (let attempt = 1; ; attempt++) {
    try { return await operation(); }
    catch (error) {
      if (!BUSY_CODES.has(error.code) || performance.now() - start >= limit) throw error;
      await pause(Math.random() * Math.min(attempt * 5, 50));
    }
  }
}

// Se o destino continuar ocupado além do prazo, a publicação falha e a edição ativa segue intacta.
export function promote(from, to, move = rename, limit = BUSY_LIMIT_MS) {
  return retryBusy(() => move(from, to), limit);
}

// Caminho real do destino, para que junções e links simbólicos caiam na mesma trava.
async function realDestination(out) {
  const full = path.resolve(out), parent = path.dirname(full);
  // Na raiz de uma unidade do Windows, mkdir recusa uma pasta que já existe.
  await mkdir(parent, { recursive: true }).catch(async error => {
    if (!(await stat(parent).catch(() => null))?.isDirectory()) throw error;
  });
  try { return await realpath(full); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return path.join(await realpath(parent), path.basename(full));
  }
}

// Uma publicação por destino, também entre processos: quem chega com outra em curso falha na hora,
// sem fila. A ordem é a de chegada à trava; dados lidos antes dela não são conferidos. Criar uma
// pasta é atômico. Trava abandonada não é apagada sozinha.
export async function withDestinationLock(out, task) {
  const lock = await realDestination(out) + '.lock';
  for (let attempt = 1; ; attempt++) {
    try { await mkdir(lock); break; }
    catch (error) {
      if (error.code === 'EEXIST') {
        throw new Error(`[OUTPUT] Outra publicação em curso para este destino. Se não houver nenhuma, apague a pasta ${lock}.`, { cause: error });
      }
      // No Windows, uma pasta recém-removida pode demorar a sumir.
      if (!BUSY_CODES.has(error.code) || attempt >= 5) throw error;
      await pause(attempt * 10);
    }
  }
  try { return await task(); }
  finally {
    // Falhar ao liberar não troca o resultado da publicação.
    await retryBusy(() => rmdir(lock))
      .catch(error => console.warn(`[OUTPUT] Trava não removida (${error.code}). Apague a pasta ${lock}.`));
  }
}

// A saída ativa não é tocada até que a nova edição esteja validada e gravada integralmente.
export async function publishAtlas({ root, out, payload, policy = null, web = false }) {
  // Cópia antes de qualquer await, como em renderAtlas: o chamador pode alterar os objetos.
  const data = structuredClone(payload), rules = structuredClone(policy);
  return withDestinationLock(out, () => replaceActive({ root, out, payload: data, policy: rules, web }));
}

async function replaceActive(options) {
  const {out} = options;
  const {html,sidecar} = await verifiedAtlas(options);
  await mkdir(out, { recursive: true });
  const stage = await mkdtemp(path.join(path.dirname(path.resolve(out)), '.modatlas-stage-'));
  const temp = path.join(stage,'index.html');
  const auxiliary = path.join(stage,'detail.json');
  try {
    // Conteúdo imutável e endereçado pelo hash. A página anterior continua válida até a promoção.
    if (sidecar) {
      await writeFile(auxiliary,sidecar.bytes,{flag:'wx'});
      if (sha256(await readFile(auxiliary)) !== sidecar.digest) throw new Error('[MAP] Falha de integridade.');
      await promote(auxiliary,path.join(out,sidecar.name));
    }
    await writeFile(temp,html,{encoding:'utf8',flag:'wx'});
    if(sha256(await readFile(temp))!==sha256(html)) throw new Error('[OUTPUT] Falha de integridade de staging.');
    await promote(temp,path.join(out,'index.html'));
    return Buffer.byteLength(html);
  } finally {
    try { await unlink(auxiliary); } catch (error) { if(error.code!=='ENOENT') throw error; }
    try { await unlink(temp); } catch(error) { if(error.code!=='ENOENT') throw error; }
    await rmdir(stage);
  }
}
