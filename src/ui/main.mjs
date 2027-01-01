// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// A composição da vista pertence ao store. Painéis e busca são transitórios.
import { removeLayer, setLayerScale, enterStageCompare, keepPair, comparisonPair, setCompareStage, exitStageCompare } from '../state.mjs';
import { html, setHtml } from '../html.mjs';
import { requestedRelease, missingLayers, releaseNotice, partialNotice } from '../view-address.mjs';
import { resources, getState, commitState, replaceState, atlas, primaryContext, secondaryContext, comparableStages,
  isPointStage, compareContexts, visibleContexts, initStore, subscribe, syncUrl, isShell, applyOffer, dropEdition, known, release } from './store.mjs';
import { createWebReader } from '../web-entry.mjs';
import { createWebView, switchView } from './web-view.mjs';
import { dom, initDom } from './dom.mjs';
import { setEdition, renderEdition } from './edition.mjs';
import { isoForPath } from './format.mjs';
import { thinRampMarks, compareKeys } from './legend.mjs';
import { setOverlayPattern, playMoment, renderMaps, markFillTransition, ensureHighlightLayer, watchOverlayClones } from './map.mjs';
import { neutral, restoreView, bindTopics, renderTopics, refreshTopics, chooseLayer } from './catalog.mjs';
import { renderTable, announceResults } from './reading.mjs';
import { renderAnalysis, forgetSituated } from './analysis.mjs';
import { resetTooltip, hideTooltip, showTooltip } from './tooltip.mjs';
import { resetMapZoom } from './map-zoom.mjs';
import { setDrawerOpen, renderCountryProfile, openAuditInfo, openIndustrialSite, openCountry, closeCountry, openLayerInfo,
  switchLayerInfo, openDialog, closeDialog } from './inspect.mjs';
import { bindShare, forgetShare, renderShare } from './share.mjs';
import { bindDrawer, bindKeyboard } from './drawer.mjs';
import { bindPages, drawAbout, leaveAbout, markSection, pageTitle, returnToAbout } from './pages.mjs';
import { drawLessons, renderLessons, toggleLesson } from './lessons.mjs';

let panel = 'legend';
let heightMode = 'middle';
let selectionRole = 'primary';
let table = false;
let lastPair = null; // etapas da última comparação aberta neste mapa
let undo = null;
let previousView = null;
let lesson = null;
let catalogOpener;
let web = null; // só na saída web, em que os valores são lidos sob demanda
let webNoticeTimer;
let shownSearch = ''; // consulta do endereço que a página já atendeu
let refused = null; // fora da saída web, pedido de outra edição: { notice, again }
let accepted = false; // fora da saída web, a edição da página já foi aberta
function writeAddress(query) {
  history.replaceState(null, '', `${location.pathname}${query}${location.hash || ''}`);
  shownSearch = location.search;
}
const mobile = () => window.matchMedia('(max-width: 820px)').matches;

function message(text, canUndo = false) {
  dom.resourceHint.hidden = !text;
  setHtml(dom.resourceHint, html`${text} ${canUndo && html`<button data-undo>Desfazer</button>`}
    <button data-dismiss aria-label="Dispensar aviso">×</button>`);
}

// Carregamento e falha da leitura. O aviso de carregamento espera um instante, para não piscar quando a leitura é rápida.
function webNotice(view) {
  clearTimeout(webNoticeTimer);
  // O foco só muda se estava em um botão do aviso, que some com ele.
  const held = dom.resourceHint.contains(document.activeElement);
  const refocusNotice = () => held && (dom.resourceHint.querySelector('button:last-child') || dom.workspace).focus({ preventScroll: true });
  if (view?.status !== 'error') {
    message('');
    dom.resourceHint.replaceChildren();
    refocusNotice();
  }
  if (!view) return;
  const show = (text, action) => {
    dom.resourceHint.hidden = false;
    setHtml(dom.resourceHint, html`${text} ${action} <button data-cancel>Cancelar</button>`);
  };
  if (view.status === 'error') {
    if (view.ended) message(view.message);
    else show(view.message, view.current ? html`<button data-current>Abrir a edição atual</button>` : html`<button data-retry>Tentar novamente</button>`);
    refocusNotice();
  }
  else webNoticeTimer = setTimeout(() => show('Carregando os dados… O mapa muda quando tudo chegar.', ''), 250);
}

function dropRefused() {
  refused = null;
  webNotice(null);
}

// Aplica a vista. Na saída web, se faltar alguma etapa, a atual continua até a nova chegar inteira.
// apply ajusta o painel junto com a troca, e after roda depois dela.
function showView(next, apply = () => {}, after = () => {}) {
  dom.viewStatus.textContent = '';
  // Como na saída web, escolher um tema não abre outra edição no lugar da pedida. Com uma já aberta, a mudança é dela.
  if (refused && accepted) dropRefused();
  if (refused) {
    refused.again = [next, apply, after];
    renderAll();
    return webNotice(refused.notice);
  }
  let shown = null;
  switchView(web, next, {
    ready: () => {
      apply();
      commitState(next);
      after();
    },
    wait: () => {
      renderAll();
      shown = [panel, heightMode, table].join();
    },
    // O que a pessoa fez durante a espera continua: painel, tabela, diálogo e foco.
    arrive: (state, base) => {
      const held = document.activeElement, slot = held.dataset?.slot;
      if (shown === [panel, heightMode, table].join()) apply();
      commitState(state);
      if (panel === 'topics') refreshTopics();
      dom.viewStatus.textContent = `Vista carregada: ${visibleContexts().map(c => `${c.resource.label}, ${c.stage.label}`).join('; ')}.`;
      const free = panel !== 'topics' && !dom.workspace.hidden && !document.querySelector('dialog[open]');
      if (free && state.selectedCountry && !base.selectedCountry) setDrawerOpen(true);
      // Voltar pode trocar uma vista com país por outra sem ele. A gaveta ainda tem tamanho enquanto se fecha.
      if (!state.selectedCountry && dom.countryPanel.classList.contains('is-open')) {
        const inside = dom.countryPanel.contains(held);
        setDrawerOpen(false);
        if (inside || held === document.body) dom.workspace.focus({ preventScroll: true });
      }
      after();
      if (slot) dom.compareBar.querySelector(`[data-slot="${slot}"]`)?.focus();
      else if (held !== document.body) keepFocus();
    }
  });
}

// Em energia, o que muda entre os mapas é o indicador, e não a etapa de uma cadeia.
export const compareLabel = resource => {
  const stages = comparableStages(resource);
  return stages.length && stages.every(stage => stage.stage_type === 'energy_context') ? 'Comparar indicadores' : 'Comparar etapas';
};

function layout() {
  const phone = mobile();
  const primary = primaryContext();
  const comparing = !!compareContexts();
  const topics = panel === 'topics';
  const analysis = panel === 'analysis';
  const layer = !!primary;
  const point = isPointStage(primary?.stage);
  const full = heightMode === 'high';
  dom.workspace.dataset.mode = table ? 'table' : comparing ? 'compare' : layer ? 'layers' : 'neutral';
  dom.workspace.dataset.panel = panel;
  dom.workspace.dataset.height = heightMode;
  dom.themes.setAttribute('aria-expanded', String(topics));
  dom.themes.hidden = comparing;
  dom.intro.hidden = layer;
  dom.addLayerButton.hidden = !layer || comparing;
  dom.addLayerButton.disabled = point || !!secondaryContext();
  dom.addLayerButton.title = point ? 'Instalações não cruzam com países' : secondaryContext() ? 'Limite de duas camadas' : '';
  dom.compareStagesButton.hidden = !layer;
  dom.compareStagesButton.disabled = comparableStages(primary?.resource).length < 2;
  dom.compareStagesButton.lastChild.textContent = comparing ? 'Sair da comparação' : compareLabel(primary?.resource);
  dom.clearView.hidden = !layer;
  dom.analyze.hidden = !layer;
  dom.analyze.setAttribute('aria-pressed', String(analysis));
  dom.showTable.disabled = !layer;
  dom.countrySearch.placeholder = point ? 'Buscar país ou instalação' : 'Buscar país';
  dom.countrySearch.setAttribute('aria-label', dom.countrySearch.placeholder);
  dom.skipMap.hidden = !layer || table;
  dom.showMap.setAttribute('aria-pressed', String(!table));
  dom.showTable.setAttribute('aria-pressed', String(table));
  dom.tableView.hidden = !table;
  dom.mapCanvas.hidden = table;
  dom.compareBar.hidden = !comparing;
  dom.resourceRail.hidden = !topics;
  dom.handle.textContent = heightMode === 'low' ? 'Abrir' : full ? 'Voltar ao mapa' : 'Ampliar';
  dom.readBody.hidden = phone ? topics || heightMode === 'low' : !layer || (!analysis && (table || comparing));
  dom.analysisPanel.hidden = !analysis || !layer;
  dom.legend.hidden = phone && analysis;
  dom.phoneActions.hidden = analysis && layer;
  dom.reading.hidden = !phone && dom.readBody.hidden && !topics;
  dom.lessonReturn.hidden = !previousView;
  dom.layerAnnouncer.textContent = !primary ? 'Nenhum tema no mapa' : table ? 'Escolha uma linha para abrir a ficha' :
    point ? 'Selecione uma instalação' : phone ? 'Toque em um país para ler o valor' : 'Passe pelo mapa para ler um país';
  for (const button of dom.tabs.children) button.setAttribute('aria-pressed', String(button.dataset.tab === panel));
  setHtml(dom.phoneActions, html`${!primary ? 'Escolha um tema para começar.' : html`
    ${!comparing && !dom.addLayerButton.disabled && html`<button data-run="addLayerButton">Cruzar com outro tema</button>`}
    ${!dom.compareStagesButton.disabled && html`<button data-run="compareStagesButton">${dom.compareStagesButton.textContent}</button>`}
    <button data-run="clearView">Limpar vista</button>`}`);
  thinRampMarks();
}

function renderAll() {
  resetTooltip();
  const primary = primaryContext();
  const compare = compareContexts();
  if (!primary) table = false;
  if (compare) {
    const options = comparableStages(primary.resource);
    setHtml(dom.compareBar, html`<strong>${primary.resource.label}</strong>${compare.map((c,i) => html`
      <label>${i ? 'B' : 'A'} <select data-slot="${i ? 'second' : 'first'}">${options.map(s => html`<option value="${s.id}"${s.id === c.stage.id ? ' selected' : ''}${s.id === compare[1-i].stage.id ? ' disabled' : ''}>${s.label}</option>`)}</select></label>
      <button class="compare-info" data-info="${i ? 'compare-second' : 'compare-first'}" aria-label="Ficha do mapa ${i ? 'B' : 'A'}">Ficha</button>`)}
      ${compareKeys(compare)}
      <small>Cada mapa tem a própria escala. Não some os valores.${secondaryContext() ? ' Cruzamento suspenso.' : ''}</small>`);
  }
  renderMaps();
  renderAnalysis();
  renderCountryProfile();
  if (table) renderTable();
  announceResults(''); // a contagem anunciada era a da vista anterior
  renderEdition();
  layout();
}

function openTopics(role, trigger) {
  selectionRole = role;
  catalogOpener = trigger;
  dom.intent.textContent = role === 'secondary' ? (secondaryContext() ? 'Trocar o tema em linhas' : 'Cruzar com outro tema') :
    primaryContext() ? 'Trocar o tema principal' : 'Escolha um tema';
  if (!web?.busy() && !refused) message('');
  panel = 'topics';
  heightMode = 'high';
  renderTopics(true);
  layout();
  dom.query.focus();
}

function closeTopics() {
  panel = 'legend';
  heightMode = 'low';
  layout();
  catalogOpener?.focus({ preventScroll: true });
  keepFocus(); // o botão que abriu Temas some se a comparação entrar no lugar
}

function selectTopic(id, stage) {
  try {
    const next = chooseLayer(getState(), resources, selectionRole, id, stage);
    panel = 'legend';
    heightMode = restingHeight(getState());
    table = false;
    message('');
    showView(next, () => { heightMode = 'middle'; });
    dom.workspace.focus({ preventScroll: true });
  } catch (error) {
    dom.intent.textContent = error.message;
    dom.intent.setAttribute('role','alert');
  }
}

// Na comparação a gaveta se recolhe, para os dois mapas aparecerem.
const restingHeight = state => state.activeLayers.length && !state.compareMode ? 'middle' : 'low';

// O botão que mudou a vista pode sumir com ela. O foco vai para a área de Explorar, e não para o início da página.
function keepFocus() {
  if (!document.activeElement?.getClientRects().length || document.activeElement === document.body) dom.workspace.focus({ preventScroll: true });
}

function changeView(next, after) {
  panel = 'legend';
  heightMode = restingHeight(getState());
  message('');
  showView(next, () => { heightMode = restingHeight(next); }, after);
  keepFocus();
}

function bindWorkspace() {
  bindTopics(selectTopic, openAuditInfo);
  dom.themes.onclick = () => openTopics('primary', dom.themes);
  dom.closeTopics.onclick = closeTopics;
  dom.addLayerButton.onclick = () => openTopics('secondary', mobile() ? dom.tabs.children[1] : dom.addLayerButton);
  dom.analyze.onclick = () => { panel = panel === 'analysis' ? 'legend' : 'analysis'; layout(); };
  dom.compareStagesButton.onclick = () => {
    const state = getState();
    if (state.compareMode) {
      lastPair = keepPair(state);
      return changeView(exitStageCompare(state), () =>
        message(`De volta a: ${[...new Set([primaryContext(), secondaryContext()].filter(Boolean).map(c => c.resource.label))].join(' + ')}.`));
    }
    const pair = comparisonPair(state, comparableStages(primaryContext().resource), lastPair);
    if (pair) changeView(enterStageCompare(state, resources, ...pair));
  };
  dom.compareBar.onchange = event => {
    const slot = event.target.dataset.slot;
    showView(setCompareStage(getState(), resources, slot, event.target.value));
    dom.compareBar.querySelector(`[data-slot="${slot}"]`).focus();
  };
  dom.clearView.onclick = () => {
    undo = { state: getState(), table };
    resetMapZoom();
    changeView(neutral());
    message('Mapa limpo.', true);
    dom.resourceHint.querySelector('[data-undo]').focus({ preventScroll: true });
  };
  dom.resourceHint.onclick = event => {
    if (event.target.hasAttribute('data-undo') && undo) {
      table = undo.table;
      changeView(undo.state);
      undo = null;
    } else if (event.target.hasAttribute('data-retry')) {
      web.retry();
    } else if (event.target.hasAttribute('data-current')) {
      if (web) web.openActive();
      else {
        const { again } = refused;
        accepted = true;
        dropRefused();
        if (again) showView(...again); else openRestored(location.search);
      }
    } else if (event.target.hasAttribute('data-cancel')) {
      if (web) web.cancel(); else if (accepted) dropRefused(); else webNotice(null);
      if (undo && !getState().activeLayers.length) message('Mapa limpo.', true);
      syncUrl(); // um link que não abriu deixa de valer para a vista mostrada
    } else if (event.target.hasAttribute('data-dismiss')) {
      message('');
      keepFocus();
    }
  };
  const openTable = () => {
    table = true;
    heightMode = 'low';
    dom.countrySearch.value = '';
    renderTable();
    announceResults('');
    layout();
    dom.countrySearch.focus();
  };
  dom.showTable.onclick = openTable;
  dom.skipMap.onclick = openTable;
  dom.showMap.onclick = () => { table = false; layout(); };
  dom.countrySearch.oninput = () => announceResults(renderTable());
  dom.tabs.onclick = event => {
    const tab = event.target.dataset.tab;
    if (!tab) return;
    if (tab === 'topics') return openTopics('primary', event.target);
    panel = tab;
    heightMode = 'middle';
    layout();
  };
  dom.handle.onclick = () => {
    if (heightMode === 'high' && panel === 'topics') return closeTopics();
    heightMode = heightMode === 'low' ? 'middle' : heightMode === 'middle' ? 'high' : 'low';
    layout();
  };
  dom.workspace.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.run) dom[d.run].click();
    if (d.country) openCountry(d.country, button);
    if (d.site) openIndustrialSite(d.site, button);
    if (d.info) openLayerInfo(d.info, button);
    if (d.swap) openTopics(d.swap, button);
    if (d.removeRole) {
      const promote = d.removeRole === 'primary' && secondaryContext();
      if (d.removeRole === 'primary' && !promote) return dom.clearView.click();
      changeView(removeLayer(getState(), d.removeRole), () => promote && message('O segundo tema passou das linhas para os tons.'));
    }
    if (d.scaleRole) {
      markFillTransition(event);
      commitState(setLayerScale(getState(), d.scaleRole, d.scale));
      dom.legend.querySelector(`[data-scale-role="${d.scaleRole}"]`)?.focus();
    }
  });
  bindDrawer({
    // Com Temas aberto, o tamanho médio deixaria só uma faixa da lista.
    sizes: () => (panel === 'topics' ? ['low', 'high'] : ['low', 'middle', 'high']),
    begin: () => { if (panel !== 'topics') dom.readBody.hidden = false; },
    settle: size => {
      if (panel === 'topics' && size === 'low') return closeTopics();
      heightMode = size ?? heightMode;
      layout();
    }
  });
  bindKeyboard();
  dom.stage.addEventListener('click', event => {
    if (panel === 'topics') {
      event.stopPropagation();
      closeTopics();
    } else if (mobile() && heightMode !== 'low' && dom.mapCanvas.contains(event.target)) {
      heightMode = 'low';
      layout();
    }
  }, true);
  window.addEventListener('resize', layout);
}
let shownSpace = '';
export function navigate(space) {
  const pages = { explorar: dom.workspace, aprender: dom.learn, sobre: dom.about, licencas: dom.legal };
  // #sobre-<seção> e #licencas-<seção> abrem a página direto na seção
  const [, owner] = space.match(/^(sobre|licencas)-/) ?? [], section = owner ? document.getElementById(space) : null;
  // uma edição pode sair sem Aprender: sem o link, o endereço volta ao Explorar
  const offered = space !== 'aprender' || [...dom.spaces.children].some(link => link.hash === '#aprender');
  const active = section ? owner : offered && Object.hasOwn(pages, space) ? space : 'explorar';
  if (dom.countryPanel.classList.contains('is-open')) setDrawerOpen(false);
  const back = !dom.legal.hidden && active === 'sobre';
  if (!dom.about.hidden && active === 'licencas') leaveAbout(shownSpace);
  shownSpace = space;
  for (const key of Object.keys(pages)) pages[key].hidden = key !== active;
  // Licenças e privacidade é aberta por Sobre e não tem item próprio na navegação.
  const listed = active === 'licencas' ? 'sobre' : active;
  for (const link of dom.spaces.children) {
    if (link.hash === '#' + listed) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (active === 'aprender') drawLessons();
  if (active === 'sobre') drawAbout();
  (section || pages[active]).focus({ preventScroll: true });
  if (back && returnToAbout(space)) {
    pageTitle(active);
    return markSection(null);
  }
  section?.scrollIntoView();
  // sem seção, volta ao alto da página; em janela baixa a rolagem é a da página, e Explorar precisa do cabeçalho
  if (!section && listed === 'sobre') pages[active].scrollTop = 0;
  if ((!section && listed === 'sobre') || active === 'explorar') window.scrollTo(0, 0);
  pageTitle(active);
  markSection(section);
  if (active === 'explorar' && getState().selectedCountry) setDrawerOpen(true);
}

// A edição foi retirada ou vai dar lugar a outra: nada dela continua na tela nem na memória da página, inclusive o que Desfazer e Aprender guardavam.
function clearWithdrawn() {
  undo = previousView = lesson = null;
  setEdition(null);
  dropEdition();
  setDrawerOpen(false);
  for (const dialog of [dom.layerInfoDialog, dom.industrialSiteDialog]) if (dialog.open) closeDialog(dialog, { restoreFocus: false });
  for (const node of [dom.metaPanel, dom.industrialSiteContent, dom.countryContent, dom.activeCountrySummary, dom.tooltip]) node.replaceChildren();
  if (!dom.shareDialog.open) forgetShare();
  table = false;
  selectionRole = 'primary';
  dom.intent.textContent = 'Escolha um tema';
  if (panel !== 'topics') {
    panel = 'legend';
    heightMode = 'low';
  }
  resetMapZoom();
  renderLessons();
  commitState(neutral());
  renderTable();
  if (panel === 'topics') refreshTopics(); else renderTopics(true);
  // O que tinha o foco pode ter saído com a vista. A gaveta ainda tem tamanho enquanto se fecha, e os países perdem o nome.
  const held = document.activeElement;
  if (!held?.getClientRects().length || held === document.body || held.disabled || dom.countryPanel.contains(held) || dom.svg.contains(held))
    [dom.workspace, dom.learn, dom.about, dom.legal].find(page => !page.hidden).focus({ preventScroll: true });
}

// Abre a edição pedida no endereço, ou a ativa, e depois a vista.
function startWeb() {
  web = createWebView({ reader: createWebReader({ state: atlas.catalog?.demo_only === false ? 'scientific' : 'synthetic' }),
    notify: webNotice, onWithdrawn: ({ waiting }) => {
      const { search } = location;
      // O painel de citação cobriria o aviso.
      if (dom.shareDialog.open) closeDialog(dom.shareDialog);
      clearWithdrawn();
      if (waiting) writeAddress(search); // o endereço ainda é o da edição pedida
    },
    onEdition: (layers, edition) => {
    if (release) {
      const { search } = location;
      clearWithdrawn();
      writeAddress(search); // se os valores não chegarem, o endereço ainda é o pedido
    }
    applyOffer(layers);
    setEdition(edition);
    renderEdition();
    renderLessons();
    if (panel === 'topics') refreshTopics();
    if (dom.shareDialog.open) renderShare();
  } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) web?.recheck(); });
  openAddress(location.search);
}

const partialText = (state, search) => (state.activeLayers.length ? partialNotice(missingLayers(search, resources, known))
  : 'Não foi possível recuperar a vista. Escolha um tema.');

// Vista do endereço na edição aberta.
function openRestored(search) {
  const { state, partial } = restoreView(search, atlas);
  const warn = () => {
    if (!partial) return;
    message(partialText(state, search));
    heightMode = 'low';
    layout();
  };
  if (state.activeLayers.length || getState().activeLayers.length || web?.busy()) showView(state, () => { heightMode = restingHeight(state); }, warn);
  else {
    warn();
    syncUrl();
  }
}

// Sem edição no endereço, vale a que está na tela. A pedida nunca é trocada por outra sem uma escolha de quem lê.
function openAddress(search) {
  const asked = requestedRelease(search);
  refused = null;
  if (release && (!asked || asked === release)) {
    accepted = true;
    return openRestored(search);
  }
  if (web) return web.open(asked, () => openRestored(search));
  refused = { notice: { status: 'error', message: releaseNotice({ code: 'RELEASE_UNKNOWN' }, asked), current: true }, again: null };
  webNotice(refused.notice);
}

// Voltar e Avançar: a vista e o espaço seguem o endereço. Se só o espaço mudou, hashchange basta.
function followHistory() {
  if (dom.shareDialog.open) closeDialog(dom.shareDialog, { restoreFocus: false }); // também quando só o espaço muda
  if (location.search === shownSearch) return;
  shownSearch = location.search;
  undo = previousView = null;
  forgetSituated();
  panel = 'legend';
  if (dom.layerInfoDialog.open) closeDialog(dom.layerInfoDialog, { restoreFocus: false });
  resetMapZoom();
  message('');
  openAddress(shownSearch);
  layout();
  // Alguns navegadores não emitem hashchange quando a consulta também muda.
  navigate(location.hash.slice(1));
}

function bindNavigation() {
  bindPages(navigate);
  window.addEventListener('popstate', followHistory);
  window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));
  dom.lessons.onclick = event => {
    if (toggleLesson(event.target)) return;
    const button = event.target.closest('[data-view]');
    if (!button) return;
    if (!previousView) previousView = { state: getState(), table };
    lesson = button;
    table = false;
    forgetSituated();
    resetMapZoom();
    changeView(restoreView(button.dataset.view, atlas).state);
    location.hash = 'explorar';
  };
  dom.backCard.onclick = () => {
    location.hash = 'aprender';
    window.addEventListener('hashchange', () => lesson?.focus(), { once: true });
  };
  dom.resume.onclick = () => {
    table = previousView.table;
    const original = previousView.state;
    previousView = null;
    changeView(original);
    if (original.selectedCountry) setDrawerOpen(true);
  };
}

function dismissGlossaryTip() {
  const term = document.activeElement?.closest?.('.glossary-term') || document.querySelector('.glossary-term:hover');
  if (!term || term.classList.contains('is-dismissed')) return false;
  term.classList.add('is-dismissed');
  const reset = () => term.classList.remove('is-dismissed');
  term.addEventListener('blur', reset, { once: true });
  term.addEventListener('mouseleave', reset, { once: true });
  return true;
}

export function bindAccessibility() {
  dom.accessButton.addEventListener('click', event => openDialog(dom.accessDialog, event.currentTarget));
  dom.accessDialog.addEventListener('change', event => {
    const { name, value, checked } = event.target;
    if (name === 'overlayPattern') setOverlayPattern(value);
    if (name === 'contrast') document.documentElement.toggleAttribute('data-contrast', checked);
    if (name === 'focusMode') document.documentElement.toggleAttribute('data-focus-mode', checked);
  });
}

function bindEvents() {
  bindAccessibility();
  bindShare(items => web?.facts(items));

  // na camada pontual os países não têm valor a mostrar: sem tooltip (o marcador tem <title> e abre o inspetor)
  const pointLayerActive = () => !primaryContext() || isPointStage(primaryContext().stage);
  dom.mapCanvas.addEventListener('pointermove', event => {
    const path = event.target.closest('path.country');
    // No toque, o dedo move ou amplia o mapa, e a dica cobriria a vista. O valor se lê ao tocar no país.
    if (!path || pointLayerActive() || event.pointerType === 'touch') return hideTooltip();
    showTooltip(path, event);
  });
  dom.mapCanvas.addEventListener('pointerleave', hideTooltip);
  dom.mapCanvas.addEventListener('click', event => {
    const siteMarker = event.target.closest('[data-industrial-site-key]');
    if (siteMarker) {
      openIndustrialSite(siteMarker.dataset.industrialSiteKey, siteMarker);
      return;
    }
    const path = event.target.closest('path.country');
    const iso = isoForPath(path);
    if (iso && !pointLayerActive()) openCountry(iso, path);
  });
  dom.mapCanvas.addEventListener('focusin', event => {
    const path = event.target.closest('path.country');
    if (path && !pointLayerActive()) showTooltip(path);
  });
  dom.mapCanvas.addEventListener('focusout', event => {
    if (event.target.closest('path.country')) hideTooltip();
  });
  dom.mapCanvas.addEventListener('keydown', event => {
    const siteMarker = event.target.closest('[data-industrial-site-key]');
    if (siteMarker && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openIndustrialSite(siteMarker.dataset.industrialSiteKey, siteMarker);
      return;
    }
    const path = event.target.closest('path.country');
    if (path && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openCountry(isoForPath(path), path);
    }
  });

  dom.countryCloseButton.addEventListener('click', () => closeCountry());
  dom.drawerBackdrop.addEventListener('click', () => closeCountry());
  dom.layerInfoSwitch.addEventListener('click', event => {
    const button = event.target.closest('[data-info-switch]');
    if (!button) return;
    switchLayerInfo(button.dataset.infoSwitch);
  });

  dom.helpButton.addEventListener('click', event => {
    // Só cita instalações quando a edição aberta tem alguma.
    dom.pointsHelp.hidden = !resources.some(resource => (resource.stages || []).some(isPointStage));
    openDialog(dom.helpDialog, event.currentTarget);
  });
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => closeDialog(dom[button.dataset.closeDialog])));
  [dom.accessDialog, dom.helpDialog, dom.shareDialog, dom.layerInfoDialog, dom.industrialSiteDialog].forEach(dialog => dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside) closeDialog(dialog);
  }));
  // Esc no inspetor passa pelo mesmo fechamento: o foco volta ao marcador que o abriu
  dom.industrialSiteDialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog(dom.industrialSiteDialog);
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (dom.tooltip.classList.contains('show')) {
      hideTooltip();
      return;
    }
    if (dismissGlossaryTip()) {
      event.preventDefault(); // dentro da ficha, o primeiro Esc só dispensa a dica; o segundo fecha o diálogo
      return;
    }
    if (dom.countryPanel.classList.contains('is-open')) closeCountry();
    else if (!document.querySelector('dialog[open]') && panel === 'topics') closeTopics();
  });

}

function watchLegendSize() {
  if ('ResizeObserver' in window) new ResizeObserver(thinRampMarks).observe(dom.legend);
}

function start() {
  initDom();
  shownSearch = location.search;
  initStore(window.__ATLAS_DATA__, location.search, writeAddress);
  const shell = isShell(atlas), asked = requestedRelease(location.search);
  const other = !shell && asked !== null && asked !== atlas.catalog.version;
  const restored = shell || other ? { state: neutral(), partial: false } : restoreView(location.search, atlas);
  // A saída web só conhece a edição depois de abri-la. As demais já trazem os valores.
  if (!shell) setEdition({ release_id: atlas.catalog.version, date: null });
  accepted = !other;
  replaceState(restored.state);
  renderLessons();
  if (restored.state.compareMode) heightMode = 'low';
  if (restored.partial) {
    message(partialText(restored.state, location.search));
    heightMode = 'low';
  }
  bindNavigation();
  bindWorkspace();
  subscribe(() => {
    // a instalação inspecionada é efêmera: trocar recurso ou etapa fecha o inspetor sem devolver o foco a um marcador que vai ser redesenhado
    if (dom.industrialSiteDialog.open) closeDialog(dom.industrialSiteDialog, { restoreFocus: false });
    renderAll();
    if (dom.shareDialog.open) renderShare();
  });
  bindEvents();
  watchLegendSize();
  dom.svg.classList.add('mapa-svg');
  dom.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  ensureHighlightLayer();
  renderAll();
  watchOverlayClones();
  playMoment(dom.mapCanvas, 'enter');
  if (other) openAddress(location.search);
  else if (!shell) syncUrl(); // o endereço passa a trazer a edição e só o que foi recuperado
  if (shell) startWeb();
  dom.loadFailure.hidden = true;
  navigate(location.hash.slice(1)); // depois do aviso: enquanto ele aparece a interface está oculta e não recebe foco
}

if (typeof document !== 'undefined') start();
