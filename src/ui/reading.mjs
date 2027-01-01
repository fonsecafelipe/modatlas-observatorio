// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { layerValue, periodFor } from '../logic.mjs';
import { groupIndustrialSites, industrialEntriesForResource } from '../industrial-points.mjs';
import { html, setHtml } from '../html.mjs';
import { atlas, visibleContexts, isPointStage } from './store.mjs';
import { dom } from './dom.mjs';
import { tableNote } from './edition.mjs';
import { nameFor, unitValue, publishedText, industrialValue, STATUS_LABELS } from './format.mjs';
import { fold } from './catalog.mjs';
import { legendDetails } from './legend.mjs';

function matchingSites(resource, query) {
  const sites = groupIndustrialSites(industrialEntriesForResource(atlas.industrialEvidence || {}, resource.id));
  return sites.filter(s => fold([s.site, s.producer, nameFor(s.country), s.country].join(' ')).includes(query));
}

function siteList(matches) {
  if (!matches.length) return html`<p>Nenhuma instalação encontrada.</p>`;
  return html`<ul class="site-list">${matches.map(s => html`<li>
    <button data-site="${s.key}">${s.site || s.producer} · ${nameFor(s.country)}</button>
    <p>${s.coordinate_precision === 'facility' ? 'Local da instalação' : 'Localidade aproximada'}</p>
    ${s.entries.map(e => html`<p>${e.measure_type === 'reported_site_production' ? 'Produção efetiva' : 'Capacidade nominal'} · ${industrialValue(e)} · ${e.reference_period}</p>`)}
    </li>`)}</ul>`;
}

export function addReadingDetails() {
  const contexts = visibleContexts();
  dom.analysisGrid.querySelectorAll('.analise-camada').forEach((node, i) => {
    const context = contexts[i];
    const block = document.createElement('div');
    setHtml(block, html`${legendDetails(context)}${isPointStage(context.stage) && siteList(matchingSites(context.resource, ''))}`);
    node.appendChild(block);
  });
}

// O leitor de tela ouve só o resultado final, depois de uma pausa na digitação.
const ANNOUNCE_MS = 600;
let announceTimer;
export function announceResults(text) {
  clearTimeout(announceTimer);
  if (text) announceTimer = setTimeout(() => { dom.tableSearchStatus.textContent = text; }, ANNOUNCE_MS);
  else dom.tableSearchStatus.textContent = '';
}

// Texto aprovado pelo responsável em 31/12/2026 (#7). A linha traz o agregado da fonte, que não é território: não tem
// botão e não entra na contagem.
const OTHER_LABEL = 'Outros (fora do mapa)';
function otherRow(contexts, query) {
  const values = contexts.map(({ stage: { coverage } }) => (coverage?.has_other_aggregate && Number.isFinite(coverage.other_value) ? coverage.other_value : null));
  if (values.every(value => value === null) || !fold(OTHER_LABEL).includes(query)) return '';
  return html`<tr><th scope="row">${OTHER_LABEL}</th>${values.map((value, i) => html`<td>${value === null ? '—' : unitValue({ status: 'reported', value }, contexts[i].stage)}${value === 0 ? ' · ' + STATUS_LABELS.reported_zero : ''}</td>`)}</tr>`;
}

// Devolve a contagem em texto, com as mesmas palavras da tela quando nada é encontrado.
export function renderTable() {
  const contexts = visibleContexts();
  const query = fold(dom.countrySearch.value);
  if (!contexts.length) {
    dom.rows.replaceChildren();
    return '';
  }
  if (isPointStage(contexts[0].stage)) {
    const sites = matchingSites(contexts[0].resource, query);
    setHtml(dom.rows, siteList(sites));
    return !sites.length ? 'Nenhuma instalação encontrada.' : sites.length === 1 ? '1 instalação encontrada.' : `${sites.length} instalações encontradas.`;
  }
  const codes = [...new Set([...dom.mapIsoList, ...contexts.flatMap(c => Object.keys(c.stage.values))])];
  const filtered = codes.filter(iso => fold(iso + ' ' + nameFor(iso)).includes(query))
    .sort((a,b) => nameFor(a).localeCompare(nameFor(b), 'pt-BR'));
  const other = otherRow(contexts, query);
  setHtml(dom.rows, html`<table><caption>${[`${filtered.length} ${filtered.length === 1 ? 'território' : 'territórios'}`, tableNote()].filter(Boolean).join(' · ')}</caption>
    <thead><tr><th scope="col">País ou território</th>${contexts.map(c => html`<th scope="col">${c.resource.label} · ${c.stage.label}<br>${c.stage.unit} · ${c.stage.reference_period}</th>`)}</tr></thead>
    <tbody>${filtered.map(iso => html`<tr><th scope="row"><button data-country="${iso}">${nameFor(iso)}</button>${dom.mapIsoList.includes(iso) ? '' : ' (fora do mapa)'}</th>
    ${contexts.map(c => {
      const entry = layerValue(c.stage, iso);
      return html`<td>${unitValue(entry,c.stage)}${entry.status === 'reported_zero' ? ' · ' + STATUS_LABELS.reported_zero : ''}
        ${periodFor(entry,c.stage) !== c.stage.reference_period ? periodFor(entry,c.stage) : ''}
        ${publishedText(entry,c.stage) && html`<br>${publishedText(entry,c.stage)}`}</td>`;
    })}</tr>`)}${other}</tbody></table>${!filtered.length && !other && html`<p>Nenhum território encontrado.</p>`}`);
  if (!filtered.length && other) return OTHER_LABEL;
  return !filtered.length ? 'Nenhum território encontrado.' : filtered.length === 1 ? '1 território encontrado.' : `${filtered.length} territórios encontrados.`;
}
