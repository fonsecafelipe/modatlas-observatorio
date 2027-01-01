// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: carga sob demanda na saída web. A vista atual fica até a nova chegar inteira (V6).
// Não acessa a página: main.mjs mostra os avisos e aplica o que chega.
import { createViewRead, readFailure } from './view-read.mjs';
import { applyStages, getState, hasStage } from './store.mjs';
import { releaseNotice } from '../view-address.mjs';

// Intervalo mínimo entre as consultas ao índice na volta à aba.
const RECHECK_MS = 5 * 60 * 1000;

const isStage = item => candidate => candidate.resource_id === item.resource_id && candidate.stage_id === item.stage_id;

// Etapas que a vista mostra, na ordem. Na comparação, a segunda camada fica suspensa e não é lida.
export function viewStages({ activeLayers, compareMode }) {
  if (compareMode) return [compareMode.firstStageId, compareMode.secondStageId].map(stage_id => ({ resource_id: compareMode.resourceId, stage_id }));
  return ['primary', 'secondary'].flatMap(role => activeLayers.filter(l => l.role === role)).map(l => ({ resource_id: l.resourceId, stage_id: l.stageId }));
}

// O que a pessoa mudou na vista atual durante a espera vale também para a que chega.
export function carryChanges(next, base, now) {
  if (now === base) return next;
  const scale = (state, layer) => state.activeLayers.find(l => l.resourceId === layer.resourceId && l.stageId === layer.stageId)?.scaleMode;
  return { ...next, selectedCountry: now.selectedCountry === base.selectedCountry ? next.selectedCountry : now.selectedCountry,
    activeLayers: next.activeLayers.map(l => (scale(now, l) === scale(base, l) ? l : { ...l, scaleMode: scale(now, l) })) };
}

// Aplica a vista na hora quando nada falta (ready). Se faltar alguma etapa, a atual continua (wait) até a nova chegar inteira (arrive).
// web é null na demonstração, que já traz os valores.
export function switchView(web, next, { ready, wait, arrive }) {
  const items = viewStages(next), base = getState();
  if (!web || items.every(hasStage)) {
    web?.cancel();
    // O mapa neutro não descarta o que estava aberto, para Desfazer não depender da rede.
    if (web && items.length) applyStages(items);
    return ready();
  }
  web.load(items, stages => {
    applyStages(items, stages);
    arrive(carryChanges(next, base, getState()), base);
  });
  wait();
}

// notify recebe { status: 'loading' }, { status: 'error', code, message } ou null, quando não há mais nada a avisar.
// Na edição retirada, onWithdrawn vem antes do aviso, que traz `ended`: não há o que tentar de novo. Recebe `waiting`
// quando outra edição já foi pedida.
// Na edição pedida que não existe ou foi retirada, o aviso traz `current`: só openActive abre outra no lugar.
// onEdition recebe as camadas oferecidas pela edição aberta e a identificação dela, { release_id, date, doi }.
export function createWebView({ reader, notify, onEdition, onWithdrawn = () => {}, now = Date.now }) {
  let edition = null, opening = null, openings = 0, transfer = null, job = null, current = 0;
  let left = null; // aviso da retirada, guardado enquanto outra edição não chega
  let checked = 0; // hora da última consulta que conta para a volta à aba
  let wanted = null; // { id } da edição a abrir, com id nulo para a ativa

  const read = createViewRead(reader, view => {
    if (view.status === 'error') {
      if (view.code === 'WITHDRAWN') endEdition(view);
      else notify(view);
    }
    if (view.status === 'ready') finish(view.response.data.stages);
  });

  // A edição da tela foi retirada: nada dela fica. Se outra já estava a caminho, por escolha de quem lê, ela segue,
  // e o aviso na tela continua a ser o dela. Se a pessoa desistir, Cancelar mostra a retirada.
  function endEdition({ code, message }) {
    const notice = { status: 'error', code, message, ended: true };
    edition = null;
    if (wanted) {
      left = notice;
      return onWithdrawn({ waiting: true });
    }
    stop();
    onWithdrawn({ waiting: false });
    notify(notice);
  }

  // Consulta que não pede vista nova. A retirada também encerra a edição, se ela ainda for a da tela.
  async function consult(shown, request) {
    try { return await request; }
    catch (error) {
      if (error?.code === 'WITHDRAWN' && edition === shown) endEdition(readFailure(error));
      throw error;
    }
  }

  // Volta à aba (#47): sem ação de quem lê, a página não saberia da retirada. As demais falhas não mudam nada na tela.
  async function recheck() {
    if (!edition || Math.abs(now() - checked) < RECHECK_MS) return;
    checked = now();
    await consult(edition, reader.catalog(edition.release_id)).catch(() => {});
  }

  function finish(stages) {
    const { done } = job;
    job = null;
    notify(null);
    done(stages);
  }

  async function openEdition() {
    const attempt = ++openings;
    transfer = new AbortController();
    const signal = transfer.signal;
    const release_id = wanted?.id ?? (await reader.releases({ signal })).data.active;
    if (release_id === null) throw Object.assign(new Error('Sem edição ativa.'), { code: 'NO_EDITION' });
    const { data: { date, doi, selections } } = await reader.catalog(release_id, { signal });
    if (attempt !== openings) return;
    edition = { release_id, layers: selections.filter(s => s.as === 'layer') };
    opening = wanted = left = null;
    checked = now();
    onEdition(edition.layers, { release_id, date, doi });
  }

  // Uma abertura sem resposta não pode prender o próximo pedido nem trocar a edição depois.
  function dropOpening() {
    opening = null;
    openings++;
    transfer?.abort();
  }

  async function run() {
    const request = ++current;
    notify({ status: 'loading' });
    try {
      if (!edition || wanted) await (opening ??= openEdition());
    } catch (error) {
      if (request !== current) return;
      opening = null;
      const message = wanted?.id && releaseNotice(error, wanted.id);
      return notify({ status: 'error', ...readFailure(error), ...(message ? { message, current: true } : {}) });
    }
    if (request !== current) return;
    if (!job.items.length) return finish([]);
    const offers = job.items.map(item => edition.layers.find(isStage(item)));
    if (!offers.every(Boolean)) return notify({ status: 'error', ...readFailure({ code: 'SERIES' }) });
    await read.load(edition.release_id, offers);
  }

  function stop() {
    current++;
    job = null;
    read.clear();
  }

  // done recebe as etapas lidas, todas juntas. Um pedido novo substitui o anterior. Sem itens, só abre a edição.
  // Com uma edição na tela, o pedido é dela, e a troca que estivesse em curso é abandonada.
  function load(items, done) {
    if (edition && wanted) {
      wanted = null;
      dropOpening();
    }
    stop();
    job = { items, done };
    return run();
  }
  // Abre a edição pedida no endereço, ou a ativa se release_id for nulo. A que está na tela só sai quando a outra chega.
  function open(release_id, done) {
    stop();
    dropOpening();
    wanted = { id: release_id };
    job = { items: [], done };
    return run();
  }
  // Escolha de quem lê, no aviso com `current`. O pedido que esperava segue na edição ativa.
  function openActive() {
    if (!job) return undefined;
    dropOpening();
    wanted = { id: null };
    return run();
  }
  function retry() { return job ? run() : undefined; }
  function cancel() {
    if (!job) return;
    stop();
    dropOpening();
    // Sem edição na tela, o pedido do link continua valendo: outra só abre por escolha.
    if (edition) wanted = null;
    notify(left);
    left = null;
  }
  const busy = () => job !== null;

  // #16: camada do catálogo e crédito aprovado de cada etapa, para a citação. Nulo sem edição ou sem a oferta.
  // Cada chamada consulta o índice, mesmo sem etapas. A edição retirada rejeita com WITHDRAWN e sai da tela.
  async function facts(items) {
    const shown = edition, offers = shown && items.map(item => shown.layers.find(isStage(item)));
    if (!offers?.every(Boolean)) return null;
    const found = await consult(shown, offers.length
      ? Promise.all(offers.map(o => reader.metadata(shown.release_id, o.series_id, o.source_id, o.edition_id)))
      : reader.catalog(shown.release_id));
    return offers.map((selection, i) => ({ selection, credits: found[i].data.credits }));
  }

  return { load, open, openActive, retry, cancel, busy, facts, recheck };
}
