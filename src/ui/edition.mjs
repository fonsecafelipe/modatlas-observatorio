// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #120: edição aberta, na faixa do alto e na legenda da tabela. A demonstração mantém o aviso fixo do modelo.
import { atlas, setRelease, visibleContexts } from './store.mjs';
import { dom } from './dom.mjs';

let edition = null;
// { release_id, date, doi }, com a data em AAAA-MM-DD ou nula, e o DOI, usado na citação, também nulo quando não há.
export function setEdition(value) {
  edition = value;
  setRelease(value?.release_id ?? null);
}

// Sem a marca de edição científica, os dados são tratados como fictícios.
export const isDemo = () => atlas.catalog?.demo_only !== false;
// { release_id, date, doi } da edição na tela, ou nulo.
export const openedEdition = () => edition;
const editionDay = day => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day)).replace(/^1 /, '1º ');

export function editionText(open, sources) {
  if (!open) return '';
  const names = [...new Set(sources.filter(Boolean))];
  return [`Edição ${open.release_id}${open.date ? `, de ${editionDay(open.date)}` : ''}`,
    names.length ? `${names.length > 1 ? 'Fontes' : 'Fonte'}: ${names.join(' e ')}` : ''].filter(Boolean).join(' · ');
}
export const citationNote = () => (isDemo() ? 'Os dados desta edição são fictícios e não devem ser citados.' : '');
export const tableNote = () => (isDemo() ? 'dados fictícios' : edition ? `edição ${edition.release_id}` : '');

export function renderEdition() {
  if (!dom.editionLine) return;
  const text = editionText(edition, visibleContexts().map(c => c.stage.source?.publisher));
  if (dom.editionLine.textContent !== text) dom.editionLine.textContent = text;
}
