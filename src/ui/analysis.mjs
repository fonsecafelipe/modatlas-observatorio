// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { addReadingDetails } from './reading.mjs';
// Cartões de análise e ordenação de países.
import { reportedEntries, rankingLabel, hasMixedPeriods, rankLayer, concentration } from '../logic.mjs';
import { industrialEntriesForResource, groupIndustrialSites } from '../industrial-points.mjs';
import { html, setHtml } from '../html.mjs';
import { atlas, isPointStage, getState, visibleContexts } from './store.mjs';
import { dom } from './dom.mjs';
import { nameFor, stageValue, fmtNumber } from './format.mjs';

// nomes oficiais que não cabem na coluna do ranking nem com a barra recolhida: forma curta usual, com o nome completo no title
const RANKING_SHORT_NAMES = { COD: 'RD do Congo', CAF: 'Rep. Centro-Africana', ARE: 'Emirados Árabes' };
function rankingName(iso) {
  const full = nameFor(iso);
  return RANKING_SHORT_NAMES[iso] ? html`<span class="pais" title="${full}">${RANKING_SHORT_NAMES[iso]}</span>` : html`<span class="pais">${full}</span>`;
}
// rótulo do ranking numa linha: quantos países e a cobertura (global ou parcial); a frase completa de rankingLabel fica no title
function rankingShortLabel(stage) {
  const count = stage?.coverage?.reported_country_count ?? reportedEntries(stage).length;
  return html`<p class="t2 ranking-rotulo" title="${rankingLabel(stage)}">Ranking ${stage?.coverage?.complete ? 'global' : 'parcial'} · ${count} países${hasMixedPeriods(stage) ? ' · último dado de cada um' : ''}</p>`;
}
function rankRow(stage, iso, entry, index, leader, highlighted) {
  const pct = leader > 0 ? Math.max(2, Math.round((entry.value / leader) * 100)) : 0;
  return html`<li class="t2${highlighted ? ' card7' : ''}"${highlighted ? html` aria-current="true"` : ''}><span class="pos">${index + 1}</span><button data-country="${iso}">${rankingName(iso)}</button><span class="chart barra"><span class="barra-v top-item-bar${highlighted ? ' barra-v--destaque' : ''}" style="width:${pct}%"></span></span><span class="v">${stageValue(entry.value, stage)}</span></li>`;
}

// camada pontual: contagens de instalações e de registros por tipo de medida; nada passa por rankLayer nem por concentration
function pointAnalysisCard(context) {
  const entries = industrialEntriesForResource(atlas.industrialEvidence || {}, context.resource.id);
  const sites = groupIndustrialSites(entries);
  const productionCount = entries.filter(entry => entry.measure_type === 'reported_site_production').length;
  const capacityCount = entries.filter(entry => entry.measure_type === 'nominal_site_capacity').length;
  const countriesCount = new Set(sites.map(site => site.country)).size;
  return html`<section class="analise-camada industrial-point-analysis" aria-label="Análise: ${context.resource.label}, ${context.stage.label}"><p class="t3 meta">${context.resource.label} · ${context.stage.label}</p><div class="analise-blocos">
      <div class="bloco bloco--total"><p class="h2">${sites.length}</p><p class="t2 meta">instalações ·<br>${context.stage.reference_period}</p></div>
      <div class="bloco bloco--total"><p class="h2">${countriesCount}</p><p class="t2 meta">países de<br>localização</p></div>
      <div class="bloco bloco--ranking"><p class="t2">Registros por medida</p><p class="t2 industrial-analysis-metrics">${productionCount} registro${productionCount === 1 ? '' : 's'} de produção efetiva · ${capacityCount} registro${capacityCount === 1 ? '' : 's'} de capacidade nominal.</p><p class="t2 meta">Sem ranking ou concentração nacional.</p></div>
    </div></section>`;
}

// A ficha do país cobre o ranking. O último país aberto continua situado nele depois que ela se fecha, até o mapa ser limpo.
let situated = null;
// Outra vista, aberta por um card ou por Voltar, não herda o país.
export const forgetSituated = () => { situated = null; };

export function analysisCard(context, selected = situated) {
  if (isPointStage(context.stage)) return pointAnalysisCard(context);
  const stage = context.stage;
  const ranked = rankLayer(stage);
  const leader = ranked[0]?.[1]?.value || 0;
  const selectedIndex = selected ? ranked.findIndex(([iso]) => iso === selected) : -1;
  const rows = ranked.slice(0, 3).map(([iso, entry], index) => rankRow(stage, iso, entry, index, leader, iso === selected));
  // o quarto espaço é fixo (separador + linha do país, ou a dica com a mesma altura): a altura dos painéis não muda ao clicar, e o mapa não se mexe sob o ponteiro
  if (selectedIndex >= 3) rows.push(html`<li class="ranking-sep" aria-hidden="true">⋯</li>`, rankRow(stage, selected, ranked[selectedIndex][1], selectedIndex, leader, true));
  else if (ranked.length >= 3) rows.push(html`<li class="ranking-hint" aria-hidden="true">Clique num país para situá-lo</li>`);
  const total = Number(stage.coverage?.world_total);
  const conc = concentration(stage);
  const totalBlock = Number.isFinite(total) && total > 0
    ? html`<div class="bloco bloco--total"><p class="h2">${fmtNumber(total, 1)} <span class="unidade">${stage.unit}</span></p><p class="t2 meta">total mundial ·<br>${stage.reference_period}</p></div>`
    : '';
  const concBlock = conc
    ? html`<div class="bloco bloco--conc"><p class="t2">Concentração</p><div class="conc-num"><div><p class="h2">${fmtNumber(conc.top1, 0)}%</p><p class="t2 meta">${conc.proven1 ? '1º país' : 'maior com valor próprio'} (${nameFor(conc.leader)})</p></div><div><p class="h2">${fmtNumber(conc.top3, 0)}%</p><p class="t2 meta">${conc.proven3 ? '3 primeiros' : '3 maiores com valor próprio'}</p></div></div><div class="chart barra-empilhada" aria-hidden="true"><span class="seg seg--1" style="width:${conc.top1.toFixed(1)}%"></span><span class="seg seg--3" style="width:${(conc.top3 - conc.top1).toFixed(1)}%"></span><span class="seg seg--resto"></span></div></div>`
    // sem total mundial não há concentração a afirmar: o bloco fica, com o aviso da v3, na mesma largura (o ranking não se estica até a borda)
    : html`<div class="bloco bloco--conc bloco--sem-denominador"><p class="t2">Concentração</p><p class="t2 meta">${hasMixedPeriods(stage) ? 'Períodos diferentes entre países: sem concentração.' : 'Sem denominador mundial confiável para concentração.'}</p></div>`;
  const ranking = rows.length ? html`<ol class="ranking">${rows}</ol>` : html`<p class="t2 meta">Sem valores reportados.</p>`;
  return html`<section class="analise-camada" aria-label="Análise: ${context.resource.label}, ${stage.label}"><p class="t3 meta">${context.resource.label} · ${stage.label}</p><div class="analise-blocos">${totalBlock}${concBlock}<div class="bloco bloco--ranking">${rankingShortLabel(stage)}${ranking}</div></div></section>`;
}

export function renderAnalysis() {
  const contexts = visibleContexts();
  situated = contexts.length ? getState().selectedCountry || situated : null;
  setHtml(dom.analysisGrid, html`${contexts.map(context => analysisCard(context))}`);
  addReadingDetails();
}
