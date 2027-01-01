// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: página fixa para quando todas as edições foram retiradas (docs/DATA-MAINTENANCE.md, "Página sem edição").
// Texto aprovado pelo responsável em 23/12/2026. Leva só identificador, data e DOI, e nunca o motivo.
import { html, joinHtml } from './html.mjs';

const ID = /^[a-z][a-z0-9_-]*$/, DOI = /^10\.\d{4,9}\/\S+$/;
const isDay = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
const longDate = day => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day)).replace(/^1 /, '1º ');

// index: `releases` de releases.json.
export const withdrawnOnly = index => Object.keys(index).length > 0 && Object.values(index).every(entry => entry.withdrawn !== undefined);

// dois: lista de dois.json.
export function withdrawalNotice(index, { dois = [], demo = false } = {}) {
  const fail = reason => { throw new Error(`[NOTICE] ${reason}`); };
  if (!withdrawnOnly(index)) fail('O aviso só vale quando todas as edições foram retiradas.');
  if (!Array.isArray(dois)) fail('A lista de DOIs é inválida.');
  const list = Object.entries(index).map(([id, { withdrawn }]) => ({ id, day: withdrawn, doi: dois.find(x => x.release_id === id)?.doi ?? null }));
  for (const { id, day, doi } of list) {
    if (!ID.test(id) || !isDay(day) || (doi !== null && !DOI.test(doi))) fail('Identificador, data ou DOI inválido no registro de retiradas.');
  }
  list.sort((a, b) => (a.day === b.day ? (a.id < b.id ? -1 : 1) : a.day < b.day ? 1 : -1));
  const several = list.length > 1, title = several ? 'Edições retiradas' : 'Edição retirada', [first] = list;
  const unavailable = 'Os dados não estão mais disponíveis neste endereço.';
  const body = several
    ? html`<p>As edições do ModAtlas abaixo foram retiradas. ${unavailable}</p>
<ul>
${joinHtml(list.map(x => html`<li>${x.id}, retirada em ${longDate(x.day)}.${x.doi !== null && ` DOI: ${x.doi}`}</li>`), '\n')}
</ul>`
    : html`<p>A edição ${first.id} do ModAtlas foi retirada em ${longDate(first.day)}. ${unavailable}</p>
${first.doi !== null && html`<p>DOI: ${first.doi}</p>`}`;
  return String(html`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>${title} · ModAtlas</title>
<style>
body { margin: 0; background: #fff; color: #172635; font: 18px/1.6 system-ui, sans-serif; }
.demo { margin: 0; padding: 6px 16px; background: #fff0d0; color: #4a3211; text-align: center; font-size: 14px; }
main { max-width: 38rem; margin: 0 auto; padding: 15vh 24px 48px; overflow-wrap: anywhere; }
h1 { margin: 0 0 16px; font-size: 32px; line-height: 1.2; }
li { margin-bottom: 12px; }
</style>
</head>
<body>
${demo && html`<p class="demo">Demonstração: dados fictícios, não usar em pesquisa</p>`}
<main>
<h1>${title}</h1>
${body}
</main>
</body>
</html>
`);
}
