// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Legendas e chave de escala.
import { binLimits, legendTicks, statusCounts } from '../legend-scale.mjs';
import { groupIndustrialSites, industrialEntriesForResource, industrialSiteHasProduction } from '../industrial-points.mjs';
import { html, setHtml } from '../html.mjs';
import { atlas, compareContexts, primaryContext, secondaryContext, isPointStage } from './store.mjs';
import { dom } from './dom.mjs';
import { resourceIcon, stageStats, fmtNumber, stageValue, STATUS_LABELS } from './format.mjs';
import { glossaryTerm, leftOutCount } from './sources.mjs';

export const STATUS_SWATCH = { reported: 'reportado', reported_zero: 'zero', below_reporting_threshold: 'limiar', not_separately_reported: 'agregado', not_available: 'sem-dado', not_applicable: 'na' };
const STATUS_ORDER = ['reported', 'not_separately_reported', 'reported_zero', 'not_available', 'below_reporting_threshold', 'not_applicable'];

// Nome da escala que o mapa usa nesta camada.
export const scaleName = ({ stage, layerState }) => layerState.scaleMode === 'relative' ? 'escala relativa'
  : stage.scale?.type === 'linear' ? 'escala linear' : 'escala logarítmica';
// Mesmas casas da ficha e da tabela em valores pequenos, para a faixa não começar acima do valor mostrado.
// O maior valor da camada é de um país: sai como no ranking. A folga cobre o arredondamento do cálculo das marcas.
const isTop = (value, stage) => Number.isFinite(value) && Math.abs(value - stageStats(stage).sorted.at(-1)) <= Math.abs(value) * 1e-9;
// Na escala relativa, todo limite de faixa é valor de país (binLimits). Faixa vazia não tem limite.
export const limitText = (value, stage, relative = false) => (relative && Number.isFinite(value)) || isTop(value, stage) ? stageValue(value, stage) : fmtNumber(value, value < 10 ? 2 : value < 1000 ? 1 : 0);
const limitTexts = ({ stage, layerState }) => binLimits(stage, stageStats(stage).reported, layerState.scaleMode).map(limit => limitText(limit, stage, layerState.scaleMode === 'relative'));

export function rampBlock(context) {
  const relative = context.layerState.scaleMode === 'relative';
  const { reported } = stageStats(context.stage);
  const marks = relative
    ? html`<li style="left:0%">menor posição</li><li style="left:100%">maior posição</li>`
    : legendTicks(context.stage, reported).map(tick => html`<li style="left:${(tick.t * 100).toFixed(2)}%">${limitText(tick.value, context.stage)}</li>`);
  const scale = relative ? glossaryTerm('posicao-relativa', 'posição relativa') : scaleName(context);
  return html`<div class="legenda-escala"><p class="t2">${context.resource.label} · ${context.stage.label} (${context.stage.unit}) · ${scale}</p><div class="chart rampa" aria-hidden="true"></div><ol class="rampa-marcas t3" aria-label="Marcas da escala">${marks}</ol></div>`;
}

// Agregado "Outros" da fonte, que não tem lugar no mapa. Antes e depois da palavra "agregado", que na página
// abre o glossário. A imagem da vista repete a mesma frase, e o número é escrito como na tabela.
export const otherText = stage => (stage.coverage?.has_other_aggregate
  ? ['Fora do mapa: “Outros”, ', ` da fonte${Number.isFinite(stage.coverage.other_value) ? ` (${stageValue(stage.coverage.other_value, stage)} ${stage.unit})` : ''}`] : null);

// Só o que está neste mapa.
function statusLegendHtml(context) {
  const counts = statusCounts(context.stage, dom.mapIsoList);
  const other = otherText(context.stage);
  const rows = STATUS_ORDER.filter(status => counts[status]).map(status => html`<li class="t2"><span class="amostra amostra--${STATUS_SWATCH[status]}" aria-hidden="true"></span><span>${STATUS_LABELS[status]}</span><span class="n">${counts[status]}</span></li>`);
  return html`<div class="legenda-estados"><ul class="estados">${rows}</ul>${other && html`<p class="t3 fora-mapa">${other[0]}${glossaryTerm('agregado', 'agregado')}${other[1]}</p>`}</div>`;
}

// legenda da camada pontual: sem rampa nem chave de escala; as formas do marcador e a precisão da coordenada, com contagem
function pointLegendHtml(context) {
  const sites = groupIndustrialSites(industrialEntriesForResource(atlas.industrialEvidence || {}, context.resource.id));
  const count = predicate => sites.filter(predicate).length;
  // Como nos estados: só o que tem marcador no mapa.
  const key = (variant, label, n) => n > 0 && html`<li class="t2"><span class="ponto-chave ponto-chave--${variant}" aria-hidden="true"></span><span>${label}</span><span class="n">${n}</span></li>`;
  return html`<div class="legenda-topo"><div class="legenda-cab"><h2 class="h3">Legenda</h2></div><p class="t3 meta">pontos · sem escala nacional</p></div>
      <div class="legenda-corpo"><div class="legenda-escala industrial-point-legend">
        <p class="t2">${context.resource.label} · ${context.stage.label} · ${context.stage.reference_period} · instalações documentadas</p>
        <ul class="estados industrial-point-keys" aria-label="Medida da instalação">
          ${key('producao', 'produção efetiva da planta', count(industrialSiteHasProduction))}
          ${key('capacidade', 'capacidade nominal', count(site => !industrialSiteHasProduction(site)))}
        </ul>
      </div></div>
      <div class="legenda-estados"><ul class="estados industrial-point-keys" aria-label="Precisão da coordenada">
        ${key('instalacao', 'coordenada da instalação', count(site => site.coordinate_precision === 'facility'))}
        ${key('aproximada', 'posição aproximada da localidade', count(site => site.coordinate_precision !== 'facility'))}
        <li class="t2"><span class="amostra amostra--sem-dado" aria-hidden="true"></span><span>país sem valor nacional</span><span class="n"></span></li>
      </ul><p class="t3 fora-mapa">Um marcador por instalação; métricas da mesma planta não se somam.</p></div>`;
}

function scaleLimits({ stage, layerState }) {
  if (layerState.scaleMode === 'relative') return ['menor', 'maior'];
  const ticks = legendTicks(stage, stageStats(stage).reported);
  return [ticks[0]?.value, ticks[ticks.length - 1]?.value].map(value => isTop(value, stage) ? stageValue(value, stage) : fmtNumber(value));
}

// Escala de cada mapa da comparação, junto do título, e o agregado que ele não mostra. No celular, a frase fica só no cartão.
export function mapCaption(context) {
  const limits = scaleLimits(context), other = otherText(context.stage);
  return html`<strong>${context.stage.label}</strong><span>${context.stage.reference_period} · ${context.stage.unit} · ${scaleName(context)}</span><span class="caption-scale"><span class="visually-hidden">Escala de </span>${limits[0]}<i class="gradient" aria-hidden="true"></i><span class="visually-hidden"> a </span>${limits[1]}</span>${other && html`<span class="map-offmap">${other.join('agregado')}</span>`}`;
}

// Estados além de zero e sem dado. Todos só entram quando algum território do mapa está no estado.
export const OCCASIONAL_STATUS = ['not_separately_reported', 'below_reporting_threshold', 'not_applicable'];

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
export function coverageLine(stage) {
  const counts = statusCounts(stage, dom.mapIsoList);
  const left = leftOutCount(stage);
  return `${plural((counts.reported || 0) + (counts.reported_zero || 0), 'território', 'territórios')} com valor no mapa e ${counts.not_available || 0} sem dado${left ? `, ${left} deles fora desta edição por decisão do atlas` : ''}`;
}

// Zero, sem dado e os estados ocasionais dos dois mapas comparados, em uma só chave.
export function compareKeys(contexts) {
  const has = status => contexts.some(({ stage }) => statusCounts(stage, dom.mapIsoList)[status]);
  const present = OCCASIONAL_STATUS.filter(has);
  return html`<span class="keys">${has('reported_zero') && html`<span><i class="amostra amostra--zero"></i>zero</span>`}${has('not_available') && html`<span><i class="amostra amostra--sem-dado"></i>sem dado</span>`}
    ${present.map(status => html`<span><i class="amostra amostra--${STATUS_SWATCH[status]}"></i>${STATUS_LABELS[status]}</span>`)}</span>`;
}

export function layerCard(context) {
  const { resource, stage, layerState } = context;
  const role = layerState.role;
  const comparing = role.startsWith('compare');
  const lines = role === 'secondary';
  const points = isPointStage(stage);
  const relative = layerState.scaleMode === 'relative';
  const limits = scaleLimits(context);
  const counts = points ? {} : statusCounts(stage, dom.mapIsoList);
  const present = OCCASIONAL_STATUS.filter(status => counts[status]);
  const other = points ? null : otherText(stage);
  // O mapa não desenha esses estados na segunda camada: o cartão os nomeia, sem amostra.
  const absent = ['not_available', ...present].filter(status => counts[status]);
  const unmarked = present.length ? `sem linhas: ${absent.map(status => STATUS_LABELS[status]).join(', ')}` : 'sem linhas';
  const scale = lines ? html`<div class="patterns">${[1,2,3,4].map(i => html`<i class="amostra--padrao-${i}"></i>`)}</div>
      <ol class="limits" aria-label="Limites das faixas">${limitTexts(context).map(limit => html`<li>${limit}</li>`)}</ol>`
    : html`<div class="gradient"></div><div class="limits"><span>${limits[0]}</span><span>${limits[1]}</span></div>`;
  return html`<article class="layer-card">
    <h2>${resourceIcon(resource)}${resource.label}<small>${points ? 'pontos' : lines ? 'em linhas' : comparing ? (role === 'compare-first' ? 'Mapa A' : 'Mapa B') : 'em tons'}</small></h2>
    <p>${stage.label}<br>${stage.unit} · ${stage.reference_period}${!points && ` · ${scaleName(context)}`}</p>
    ${points ? html`<p>Instalações · sem escala nacional</p>` : html`<div class="keys">
      <div>${scale}</div>
      ${counts.reported_zero > 0 && html`<span><i class="amostra ${lines ? 'zero-line' : 'amostra--zero'}"></i>zero</span>`}
      ${(lines ? absent.length : counts.not_available) > 0 && html`<span><i class="amostra amostra--sem-dado"></i>${lines ? unmarked : 'sem dado'}</span>`}
      ${!lines && present.map(status => html`<span><i class="amostra amostra--${STATUS_SWATCH[status]}"></i>${STATUS_LABELS[status]}</span>`)}
    </div>
    <p>${coverageLine(stage)}</p>
    ${other && html`<p>${other.join('agregado')}</p>`}`}
    <div class="layer-actions">
      <button data-info="${role}">Ficha</button>
      ${!points && html`<button data-scale-role="${comparing ? 'primary' : role}" data-scale="${relative ? 'absolute' : 'relative'}">${relative ? 'Escala absoluta' : 'Escala relativa'}</button>`}
      ${!comparing && html`<button data-swap="${role}">Trocar</button><button data-remove-role="${role}">Remover</button>`}
    </div>
  </article>`;
}

export function renderLegend() {
  const contexts = compareContexts() || [primaryContext(), secondaryContext()].filter(Boolean);
  setHtml(dom.legend, html`${contexts.map(layerCard)}`);
}

export function legendDetails(context) {
  if (isPointStage(context.stage)) return pointLegendHtml(context);
  const limits = limitTexts(context),
    starts = limits.filter(limit => limit !== '—'), ranges = starts.slice(1).map((limit, i) => `${starts[i]} a ${limit}`).join(' · ');
  const { reported_zero: zero, reported, ...blank } = statusCounts(context.stage, dom.mapIsoList), unmarked = Object.values(blank).some(Boolean);
  return html`<div class="details-key">${context.layerState.role === 'secondary'
    ? html`<p>Linhas de intensidade crescente · ${scaleName(context)}.${ranges && ` Faixas, em ${context.stage.unit}: ${ranges}.`}${zero > 0 && ' Zero tem contorno.'}${unmarked && ' Sem linhas, consulte o estado na tabela.'}</p>`
    : rampBlock(context)}${statusLegendHtml(context)}</div>`;
}

// as posições vêm de legendTicks; aqui só se escondem os rótulos que encostariam no vizinho na largura real da rampa.
// O máximo (último, alinhado à direita) e o primeiro sempre ficam; cede a marca intermediária.
const RAMP_MARK_GAP = 6;
export function thinRampMarks() {
  dom.legend.querySelectorAll('.rampa-marcas').forEach(list => {
    const marks = [...list.children];
    marks.forEach(mark => { mark.hidden = false; });
    let kept = null;
    marks.forEach((mark, index) => {
      const box = mark.getBoundingClientRect();
      if (!box.width) return;
      if (kept && box.left < kept.right + RAMP_MARK_GAP) {
        const isLast = index === marks.length - 1;
        if (!isLast) { mark.hidden = true; return; }
        if (kept.mark !== marks[0]) kept.mark.hidden = true;
      }
      kept = { mark, right: box.right };
    });
  });
}
