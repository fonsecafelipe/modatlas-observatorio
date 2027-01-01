// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #16: leitura da edição pedida no endereço e textos dos avisos. Não acessa a página.
import { findResource, findStage } from './state.mjs';

const RELEASE = /^[a-z][a-z0-9_-]{0,63}$/;
const paramsOf = search => new URLSearchParams(String(search || '').replace(/^\?/, ''));

// Edição pedida, ou null. Um nome fora do formato também é um pedido: o leitor responde que não o conhece.
export const requestedRelease = search => paramsOf(search).get('release')?.trim() || null;

// Nomes das camadas pedidas que existem no atlas (known) e faltam na edição aberta (offered).
export function missingLayers(search, offered, known) {
  const params = paramsOf(search), list = key => (params.get(key) || '').split(',').filter(Boolean);
  const decode = text => { try { return decodeURIComponent(text || ''); } catch { return ''; } };
  const layers = list('layers').map(token => token.split(':').slice(0, 2).map(decode));
  const primary = layers[0]?.[0];
  const compared = params.get('mode') === 'stages' && primary ? list('compare').slice(0, 2).map(stage => [primary, decode(stage)]) : [];
  const names = [...layers, ...compared].flatMap(([resourceId, stageId]) => {
    const stage = findStage(known, resourceId, stageId);
    return stage && !findStage(offered, resourceId, stageId) ? [`${findResource(known, resourceId).label}, ${stage.label}`] : [];
  });
  return [...new Set(names)];
}

// Aviso para edição desconhecida ou retirada, com o botão "Abrir a edição atual". Nos demais erros, null: cabe tentar de novo.
export function releaseNotice(error, release_id) {
  // Só aparece o que tem forma de identificador, com até 64 caracteres: um link não leva marcação nem texto com espaços à página.
  const name = RELEASE.test(release_id ?? '') ? `A edição ${release_id}` : 'A edição pedida no link';
  if (error?.code === 'RELEASE_UNKNOWN') return `${name} não foi encontrada.`;
  if (error?.code !== 'WITHDRAWN') return null;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(error.date ?? '');
  return day ? `${name} foi retirada em ${day[3]}/${day[2]}/${day[1]}.` : `${name} foi retirada.`;
}

export function partialNotice(missing) {
  if (!missing.length) return 'Link aberto em parte. Confira as camadas recuperadas.';
  return `Link aberto em parte. ${missing.length > 1 ? 'Não estão' : 'Não está'} nesta edição: ${missing.join('; ')}.`;
}
