// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #16 e DDR-015: painel "Compartilhar e citar", com o link da vista e as citações.
// Com dados fictícios, só o software é citado. Na edição científica, também os dados, a vista e as fontes (#74).
import { html, setHtml } from '../html.mjs';
import { serializeAtlasState } from '../state.mjs';
import { citations, citationLayer, localDay } from '../citation.mjs';
import { getState, release, visibleContexts } from './store.mjs';
import { dom } from './dom.mjs';
import { citationNote, isDemo, openedEdition } from './edition.mjs';
import { nameFor } from './format.mjs';
import { readFailure } from './view-read.mjs';
import { openDialog } from './inspect.mjs';
import { saveImage } from './image.mjs';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
// Endereço da página, sem a vista. No arquivo aberto do computador e no servidor de teste, ele não abre em outro lugar.
export function pageAddress({ href, protocol, hostname }) {
  const local = !/^https?:$/.test(protocol) || LOCAL_HOSTS.has(hostname);
  return { address: href.split(/[?#]/)[0], local, citable: protocol === 'https:' && !local };
}

// Texto simples e marcado do que vai para a área de transferência. O destaque do título acompanha a cópia.
export function copyOf(citation) {
  const paragraph = (text, title) => {
    const at = title ? text.indexOf(title) : -1;
    return at < 0 ? html`<p>${text}</p>` : html`<p>${text.slice(0, at)}<strong>${title}</strong>${text.slice(at + title.length)}</p>`;
  };
  const texts = citation.texts ?? [citation.text];
  return { plain: texts.join('\n'), rich: html`${texts.map(text => paragraph(text, citation.title))}` };
}

const copyButton = (key, label, about = '') => html`<button type="button" data-copy="${key}"><span>${label}</span>${about && html`<span class="visually-hidden">: ${about}</span>`}</button>`;
// Só o endereço falta na versão de teste e no arquivo aberto do computador.
const missingText = (key, missing) => (key === 'software' && missing.join() === 'endereço do ModAtlas' ? 'A citação do ModAtlas só aparece na versão publicada.'
  : `Citação indisponível. ${missing.length > 1 ? 'Faltam' : 'Falta'}: ${missing.join(', ')}.`);
function citationBlock(key, name, citation, note = '') {
  const { missing } = citation;
  return html`<section class="citation"><div class="citation-head"><h4>${name}</h4>${!missing && copyButton(key, 'Copiar', name)}</div>
    ${missing ? html`<p>${missingText(key, missing)}</p>`
    : html`${note && html`<p>${note}</p>`}<div class="citation-text" data-text="${key}">${copyOf(citation).rich}</div>`}</section>`;
}

// saving: formato em preparo. Os botões continuam na tela, para o foco não se perder.
const IMAGE_FORMATS = [['png', 'PNG', 'Para slides e documentos'], ['svg', 'SVG', 'Para ampliar ou editar']];
function imageSection({ neutral, wait, saving }) {
  return html`<section><h3>Baixar imagem</h3>
    ${neutral ? html`<p>Escolha um tema para baixar a imagem do mapa.</p>` : wait ? html`<p>A imagem só pode ser baixada depois que a edição é lida.</p>`
    : html`<p>O mapa sai com o recorte da tela, a legenda, as fontes e a edição.</p>
    <div class="image-formats">${IMAGE_FORMATS.map(([format, name, purpose]) => html`<button type="button" data-image="${format}" aria-disabled="${saving ? 'true' : 'false'}"><strong>${saving === format ? 'Preparando…' : `Baixar ${name}`}</strong><span>${purpose}</span></button>`)}</div>`}</section>`;
}

// neutral: nenhum tema no mapa. notice: aviso da edição sobre o que não pode ser citado.
// wait: aviso enquanto a edição não é confirmada, ou quando a leitura falha. Nesse caso, data vem nulo.
export function sharePanel({ link, local, neutral, notice, cites, wait = '', saving = null }) {
  const { software, data, view, sources } = cites;
  const some = [software, data, !neutral && view, !neutral && sources].some(c => c && !c.missing);
  const hints = [!neutral && 'Abre a mesma edição e a mesma vista.', local && 'Este link só abre neste computador.'].filter(Boolean);
  return html`<section><h3>Link da vista</h3>${hints.length > 0 && html`<p>${hints.join(' ')}</p>`}
    <div class="share-link"><input type="text" readonly aria-label="Link da vista" data-text="link" value="${link}">${copyButton('link', 'Copiar link')}</div></section>
    ${imageSection({ neutral, wait, saving })}
    <section><h3>Citar</h3>${notice && html`<p class="share-notice">${notice}</p>`}
    ${some && html`<p>Formato ABNT, com a data de acesso de hoje.</p>`}
    ${view && (neutral ? html`<p>Escolha um tema para citar a vista e as fontes.</p>` : !wait && html`${citationBlock('view', 'Esta vista', view)}
      ${citationBlock('sources', 'Fontes dos dados', sources, 'Cite também as fontes. A citação do ModAtlas não as substitui.')}`)}
    ${wait && html`<p>${wait}</p>`}
    ${data && citationBlock('data', 'Edição dos dados', data)}
    ${citationBlock('software', 'ModAtlas', software)}</section>`;
}

// Leitura da edição para o que está na tela: { key } em curso, depois { key, layers } ou { key, message }.
// Cada pedido é um objeto próprio, e só o mais novo vale. Abrir o painel pede de novo.
let readFacts = null, facts = null, saving = null;
function shownLayers() {
  const contexts = visibleContexts();
  const items = contexts.map(c => ({ resource_id: c.resource.id, stage_id: c.stage.id }));
  return { contexts, items, key: [release, ...items.map(i => `${i.resource_id}/${i.stage_id}`)].join(' ') };
}

// O link e as citações são os da vista na tela, no momento em que se abre o painel ou se copia.
function current() {
  const { address, local, citable } = pageAddress(location), state = getState();
  const app = { ...JSON.parse(dom.shareDialog.dataset.app), url: citable ? address : null };
  const link = address + serializeAtlasState(state, release), scientific = !isDemo();
  const { contexts, key } = shownLayers(), found = facts?.key === key ? facts : null;
  const layers = (found?.layers ?? []).map(({ selection, credits }, i) =>
    citationLayer({ theme: contexts[i].resource.label, selection, credits, scaleMode: contexts[i].layerState.scaleMode }));
  const view = { layers, compared: !!state.compareMode, country: state.selectedCountry && nameFor(state.selectedCountry), url: citable ? link : null };
  const cites = citations({ app, edition: openedEdition(), view, accessed: localDay(new Date()), scientific });
  // Os dados só são citados depois de a edição ser confirmada no índice: a retirada não pode ser citada.
  if (scientific && !found?.layers) cites.data = null;
  return { link, app, facts: found?.layers ?? null, failed: scientific && !!found?.message, saving, local, neutral: !state.activeLayers.length, notice: citationNote(), cites,
    wait: scientific && !found?.layers ? found?.message ?? 'Lendo a edição…' : '' };
}

async function loadFacts() {
  const { items, key } = shownLayers();
  if (isDemo() || facts?.key === key) return;
  const pending = facts = { key };
  let next;
  try {
    const layers = await readFacts?.(items);
    next = layers ? { key, layers } : { key, message: 'Citação desta edição indisponível.' };
  } catch (error) {
    next = { key, message: readFailure(error).message };
  }
  // Um pedido mais novo pode ter a mesma chave: o painel reaberto, ou a vista que foi e voltou.
  if (facts !== pending) return;
  facts = next;
  if (!dom.shareDialog.open) return;
  renderShare();
  announce(next.message ?? 'Citações atualizadas.');
}

function announce(text, visible = false) {
  dom.shareStatus.textContent = text;
  dom.shareStatus.classList.toggle('visually-hidden', !visible);
}

// A vista pode mudar com o painel aberto, quando uma leitura termina. O foco fica no mesmo botão.
export function renderShare() {
  const held = dom.shareContent.contains(document.activeElement) ? document.activeElement : null;
  setHtml(dom.shareContent, sharePanel(current()));
  loadFacts();
  if (!held) return;
  const same = held.dataset.image ? `[data-image="${held.dataset.image}"]` : held.dataset.copy ? `[data-copy="${held.dataset.copy}"]` : `[data-text="${held.dataset.text}"]`;
  (dom.shareContent.querySelector(same) ?? dom.shareDialog.querySelector('[data-close-dialog]')).focus({ preventScroll: true });
}

async function writeClipboard({ plain, rich }) {
  const { clipboard } = navigator;
  if (rich && window.ClipboardItem) {
    const part = (type, text) => ({ [type]: new window.Blob([String(text)], { type }) });
    try { return await clipboard.write([new window.ClipboardItem({ ...part('text/plain', plain), ...part('text/html', rich) })]); }
    catch { /* o navegador pode aceitar só texto simples */ }
  }
  return clipboard.writeText(plain);
}

// Só os rótulos mudam, para não desfazer uma seleção de texto em curso.
function markCopied(key) {
  for (const { dataset: { copy }, firstChild } of dom.shareContent.querySelectorAll('[data-copy]')) {
    firstChild.textContent = copy === key ? 'Copiado' : copy === 'link' ? 'Copiar link' : 'Copiar';
  }
}

let copiedTimer = null;
async function copyItem(key) {
  const { link, cites } = current();
  announce('');
  if (key !== 'link' && !cites[key]) return renderShare();
  try {
    await writeClipboard(key === 'link' ? { plain: link } : copyOf(cites[key]));
  } catch {
    renderShare(); // o texto a selecionar leva a data de agora
    const node = dom.shareContent.querySelector(`[data-text="${key}"]`);
    if (key === 'link') node.select(); else window.getSelection().selectAllChildren(node);
    return announce('Não foi possível copiar. Selecione o texto e copie.', true);
  }
  announce('Copiado');
  markCopied(key);
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(markCopied, 2400);
}

const PREPARING = 'Preparando a imagem…';
// A edição pode sair, ou a vista mudar, enquanto o navegador prepara o arquivo: então nada é baixado.
// Fechar o painel não cancela o pedido.
// Nem reabri-lo: a leitura de novo só cancela se falhar.
export const sameView = (link, now) => !now.neutral && !now.failed && now.link === link;

// O arquivo só existe depois de pronto. Na falha, nada é baixado, e a vista continua como estava.
async function downloadImage(format) {
  const { link, app, facts: found, neutral, wait } = current();
  if (saving) return;
  if (neutral || wait) return renderShare();
  saving = format;
  renderShare();
  announce(PREPARING);
  let result = '', failed = false;
  try {
    // Uma volta do navegador, para o aviso aparecer antes do desenho.
    await new Promise(resolve => setTimeout(resolve, 50));
    if (!sameView(link, current())) return;
    const { filename, blob } = await saveImage(format, { url: link, version: app.version, date: localDay(new Date()), facts: found });
    if (!sameView(link, current())) return;
    const address = URL.createObjectURL(blob), anchor = document.createElement('a');
    Object.assign(anchor, { href: address, download: filename });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(address), 60000);
    result = 'Imagem pronta. O download começou.';
  } catch (error) {
    console.error(error);
    failed = sameView(link, current());
    if (failed) result = 'Não foi possível gerar a imagem. O mapa continua como estava.';
  } finally {
    saving = null;
    if (dom.shareDialog.open) {
      renderShare();
      // Sem resultado, só o aviso do preparo sai. Outro aviso dado nesse meio-tempo continua.
      if (result || dom.shareStatus.textContent === PREPARING) announce(result, failed);
    }
  }
}

// Com o painel fechado, o link e os créditos da edição que saiu não ficam guardados. Abrir desenha de novo.
export function forgetShare() {
  facts = null;
  dom.shareContent.replaceChildren();
}

// read(etapas) devolve o que a edição registra sobre elas (web-view.mjs), ou nada na demonstração.
export function bindShare(read = null) {
  readFacts = read;
  dom.shareButton.addEventListener('click', event => {
    announce('');
    facts = null; // a cada abertura, o índice é consultado de novo
    renderShare();
    openDialog(dom.shareDialog, event.currentTarget);
  });
  dom.shareContent.addEventListener('click', event => {
    const button = event.target.closest('[data-copy], [data-image]');
    if (button?.dataset.image) downloadImage(button.dataset.image); else if (button) copyItem(button.dataset.copy);
  });
}
