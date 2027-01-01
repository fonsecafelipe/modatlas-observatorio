// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Fichas de país, de indicador e de instalação, e diálogos.
import { layerValue, periodFor, reportedEntries } from '../logic.mjs';
import { setSelectedCountry } from '../state.mjs';
import { publisherLabel } from '../visibility.mjs';
import { groupIndustrialSites, industrialEntriesForResource, industrialCoordinateLabel } from '../industrial-points.mjs';
import { setHtml, html } from '../html.mjs';
import {
  compareContexts, primaryContext, secondaryContext, isPointStage, atlas, sourceById, nationalDetails, getState,
  visibleContexts, resources, replaceState, syncUrl
} from './store.mjs';
import { dom, refocus } from './dom.mjs';
import {
  badgeIcon, displayValue, safeOriginLabel, originText, nameFor, unitValue, STATUS_LABELS, industrialMetricLabel, measureGlyph,
  industrialValue
} from './format.mjs';
import {
  visibilitySummaryHtml, industrialEvidenceHtml, comparabilityHtml, renderContext, auditSourcesHtml, coverageText,
  glossaryTerm, sourceLink, INDUSTRIAL_MEASURE_LABELS, estimateNotice, leftOutNotice
} from './sources.mjs';
import { axes } from './catalog.mjs';
import { renderAnalysis } from './analysis.mjs';
import { keepView } from './map-zoom.mjs';
import { hideTooltip } from './tooltip.mjs';

// Aviso aprovado pelo responsável em 23/12/2026 (D07). Acompanha a medida, na demonstração e nas edições.
const METRIC_NOTICES = {
  electricity_generation: 'Geração elétrica não é o consumo de eletricidade do país, nem o gasto de energia da moda ou de centros de dados.'
};
export const metricNotice = stage => METRIC_NOTICES[stage.metric] ? html`<dt>Aviso</dt><dd>${METRIC_NOTICES[stage.metric]}</dd>` : '';

let infoTarget = 'primary';
let pendingAuditResource = null;
let drawerTrigger = null;

// a descrição já pode abrir pelo nome do recurso ("Lítio integra…"); nesse caso, repeti-lo seria ruído
function resourceLead(resource) {
  const label = resource?.label || '—';
  const description = resource?.description;
  if (!description) return label;
  const lower = value => value.toLocaleLowerCase('pt-BR');
  return lower(description).startsWith(lower(label)) ? description : `${label}. ${description}`;
}

function renderLayerInfo(target = infoTarget) {
  let context = null;
  let resource = pendingAuditResource;
  const compare = compareContexts();
  if (!resource) {
    if (target === 'compare-first') context = compare?.[0] || primaryContext();
    else if (target === 'compare-second') context = compare?.[1] || primaryContext();
    else context = target === 'secondary' ? secondaryContext() : primaryContext();
    resource = context?.resource;
  }

  if (compare) {
    setHtml(dom.layerInfoSwitch, html`<button class="mini-toggle" type="button" data-info-switch="compare-first" aria-pressed="${String(target !== 'compare-second')}">Mapa A</button><button class="mini-toggle" type="button" data-info-switch="compare-second" aria-pressed="${String(target === 'compare-second')}">Mapa B</button>`);
  } else if (secondaryContext()) {
    setHtml(dom.layerInfoSwitch, html`<button class="mini-toggle" type="button" data-info-switch="primary" aria-pressed="${String(target !== 'secondary')}">Principal</button><button class="mini-toggle" type="button" data-info-switch="secondary" aria-pressed="${String(target === 'secondary')}">Secundária</button>`);
  } else {
    dom.layerInfoSwitch.replaceChildren();
  }

  const extraBlocks = html`${visibilitySummaryHtml(resource)}${industrialEvidenceHtml(resource)}${comparabilityHtml(resource)}`;
  if (!context?.stage) {
    const resourceType = resource?.resource_kind === 'statistical_aggregate' ? 'Agregado estatístico' : 'Recurso material';
    setHtml(dom.metaPanel, html`<dl><dt>Status</dt><dd>Sem camada cartográfica comparável</dd><dt>Recurso</dt><dd>${resourceLead(resource)}</dd><dt>Tipo</dt><dd>${resourceType}</dd><dt>Nota</dt><dd>${resource?.availability_note || 'Sem camada comparável nesta versão.'}</dd>${renderContext(resource)}</dl>${extraBlocks}`);
    return;
  }
  const stage = context.stage;
  const methodology = stage.methodology || {};
  const quality = stage.data_quality || {};
  const audits = auditSourcesHtml(stage);
  const origins = [...new Set(reportedEntries(stage).map(([, entry]) => originText(entry)).filter(Boolean))];
  const unavailableStages = resource.unavailable_stages?.length
    ? html`<dt>Etapas indisponíveis</dt><dd><ul class="unavailable-list">${resource.unavailable_stages.map(unavailable => html`<li><strong>${unavailable.label}</strong>: ${unavailable.reason}</li>`)}</ul></dd>`
    : '';
  // a camada pontual não tem cobertura nacional: a ficha conta as instalações em vez de "0 países reportados"
  const pointSites = isPointStage(stage) ? groupIndustrialSites(industrialEntriesForResource(atlas.industrialEvidence || {}, resource.id)) : null;
  const coverage = pointSites
    ? `${pointSites.length} instalações documentadas em ${new Set(pointSites.map(site => site.country)).size} países · sem cobertura nacional`
    : coverageText(stage);
  setHtml(dom.metaPanel, html`<dl>
      <dt>Recurso</dt><dd>${resourceLead(resource)}</dd>
      <dt>Métrica</dt><dd>${stage.label}${methodology.is_proxy ? html`<span class="proxy-badge">${badgeIcon('proxy')}${glossaryTerm('proxy', 'proxy')}</span>` : ''}</dd>
      ${metricNotice(stage)}
      <dt>Período</dt><dd>${stage.reference_period}</dd>
      <dt>Unidade</dt><dd>${stage.unit}</dd>
      <dt>Cobertura</dt><dd>${coverage}${leftOutNotice(stage) && html`<br>${leftOutNotice(stage)}`}</dd>
      ${estimateNotice(stage) && html`<dt>Ressalva da fonte</dt><dd>${estimateNotice(stage)}</dd>`}
      ${origins.length ? html`<dt>${glossaryTerm('proveniencia', 'Origem do número')}</dt><dd>${origins.join('; ')}</dd>` : ''}
      <dt>Fonte canônica</dt><dd>${sourceLink(stage.source, true)}</dd>
      ${stage.canonical_source_status && stage.canonical_source_status !== 'active' ? html`<dt>Status da fonte</dt><dd><span class="quality-warning">${badgeIcon('warning')}${stage.canonical_source_status.replaceAll('_', ' ')}</span></dd>` : ''}
      ${audits.length ? html`<dt>Fontes de auditoria</dt><dd><ul class="audit-list">${audits}</ul></dd>` : ''}
      ${quality.notes ? html`<dt>${glossaryTerm('proveniencia', 'Qualidade/proveniência')}</dt><dd>${quality.independent_audit ? html`<span class="quality-badge">${badgeIcon('audited')}auditada</span>` : ''}${quality.provenance_complete ? html`<span class="quality-badge">${badgeIcon('provenance-complete')}proveniência registrada</span>` : html`<span class="quality-warning">${badgeIcon('provenance-partial')}proveniência parcial</span>`}<br>${quality.notes}</dd>` : ''}
      ${stage.source?.license ? html`<dt>Licença</dt><dd>${stage.source.license}</dd>` : ''}
      ${methodology.original_unit ? html`<dt>Unidade original</dt><dd>${methodology.original_unit}</dd>` : ''}
      ${methodology.conversion ? html`<dt>Conversão</dt><dd>${methodology.conversion}</dd>` : ''}
      ${methodology.derivation ? html`<dt>Cálculo</dt><dd>${methodology.derivation}</dd>` : ''}
      ${methodology.is_proxy ? html`<dt>Proxy para</dt><dd>${methodology.proxy_for}</dd>` : ''}
      <dt>Definição</dt><dd>${methodology.notes || methodology.definition || '—'}</dd>
      ${stage.source?.via ? html`<dt>Rastreabilidade</dt><dd>${stage.source.via}</dd>` : ''}
      ${renderContext(resource)}
      ${unavailableStages}
    </dl>${extraBlocks}`);
}

function detailSource(detail) { return sourceById[detail.source_id] || null; }
function renderNationalDetails(iso) {
  const details = nationalDetails[iso] || [];
  if (!details.length) return '';
  const groups = (atlas.catalog?.families || []).map(family => {
    const rows = details.filter(detail => detail.family === family.id).map(detail => html`<div class="national-detail">
        <div class="profile-label">${detail.label}</div>
        <div class="profile-value">${displayValue(detail.value)} ${detail.unit}</div>
        <div class="profile-meta">${detail.reference_period} · ${originText(detail) || safeOriginLabel()} · ${sourceLink(detailSource(detail), true)} · ${publisherLabel(detail, iso)}${detail.universe ? html`<br>Universo: ${detail.universe}` : ''}${detail.notes ? html`<br>${detail.notes}` : ''}</div>
      </div>`);
    return rows.length ? html`<div class="national-detail-group"><h4>${axes[family.id] || family.label}</h4>${rows}</div>` : '';
  });
  return html`<section class="country-family national-details"><h3>Detalhes nacionais</h3><p class="national-detail-note">Séries de maior resolução, publicadas por órgãos estatais, entidades setoriais ou outros. Cada linha indica quem publicou, o período e a unidade. Linhas de universos diferentes não se somam nem se substituem.</p>${groups}</section>`;
}

export function renderCountryProfile() {
  const iso = getState().selectedCountry;
  if (!iso) {
    dom.countryDrawerTitle.textContent = 'Selecione um território';
    setHtml(dom.activeCountrySummary, html`<p class="status-text">Clique no mapa ou use a navegação por teclado para reunir as camadas disponíveis de um país.</p>`);
    dom.countryContent.replaceChildren();
    return;
  }
  dom.countryDrawerTitle.textContent = nameFor(iso);
  const contexts = visibleContexts();
  setHtml(dom.activeCountrySummary, html`<div class="country-summary-grid">${contexts.map(context => {
    if (isPointStage(context.stage)) return html`<div class="summary-value"><strong>${context.resource.label} · ${context.stage.label}</strong><span>camada pontual · sem valor nacional</span><span>${context.stage.reference_period}</span></div>`;
    const entry = layerValue(context.stage, iso);
    return html`<div class="summary-value"><strong>${context.resource.label} · ${context.stage.label}</strong><span>${unitValue(entry, context.stage)}</span><span>${periodFor(entry, context.stage)}</span></div>`;
  })}</div>`);

  const sections = (atlas.catalog?.families || []).map(family => {
    const rows = [];
    resources.filter(resource => resource.family === family.id).forEach(resource => (resource.stages || []).forEach(stage => {
      const entry = layerValue(stage, iso);
      if (!entry || entry.status === 'not_available') return;
      rows.push(html`<div class="profile-row">
          <span class="profile-label">${resource.label} · ${stage.label}</span>
          <span class="profile-value">${unitValue(entry, stage)}</span>
          <span class="profile-meta">${[periodFor(entry, stage), entry.status !== 'reported' && STATUS_LABELS[entry.status], originText(entry) || safeOriginLabel()].filter(Boolean).join(' · ')}</span>
        </div>`);
    }));
    return rows.length ? html`<section class="country-family"><h3>${axes[family.id] || family.label}</h3>${rows}</section>` : '';
  }).filter(Boolean);
  const noted = contexts.filter(context => !isPointStage(context.stage)).map(({ stage }) => (stage.values?.[iso] ? estimateNotice(stage) : leftOutNotice(stage, iso)));
  const notices = [...new Set(noted.filter(Boolean))].map(text => html`<p>${text}</p>`);
  setHtml(dom.countryContent, html`<div class="country-head">${notices}<p>Os valores cartografados mantêm as fontes globais comparáveis. Detalhes nacionais aparecem separadamente quando a definição não é demonstravelmente equivalente.</p></div>${sections.length ? sections : html`<div class="country-family"><p class="status-text">Nenhum valor reportado nas camadas incorporadas.</p></div>`}${renderNationalDetails(iso)}`);
}

// com a gaveta aberta, o fundo coberto pelo véu fica inerte também para o teclado: o véu já bloqueia o ponteiro,
// e sem isto o Tab saía da gaveta para países escondidos atrás dela (foco invisível). O dock do celular fica fora.
const drawerInertTargets = () => document.querySelectorAll('.atlas-head, #workspace, .editorial');
export function setDrawerOpen(open) {
  dom.countryPanel.classList.toggle('is-open', open);
  dom.countryPanel.setAttribute('aria-hidden', String(!open));
  dom.drawerBackdrop.hidden = !open;
  drawerInertTargets().forEach(node => { node.inert = open; });
}

export function openCountry(iso, trigger = null) {
  drawerTrigger = trigger || document.activeElement;
  replaceState(setSelectedCountry(getState(), iso));
  renderCountryProfile();
  renderAnalysis();
  syncUrl();
  setDrawerOpen(true);
  dom.countryCloseButton.focus({ preventScroll: true });
}

export function closeCountry({ clear = true } = {}) {
  setDrawerOpen(false);
  if (clear) {
    replaceState(setSelectedCountry(getState(), null));
    renderCountryProfile();
    renderAnalysis();
    syncUrl();
  }
  // Aberta por um link, a gaveta não tem botão de origem.
  keepView(() => (drawerTrigger?.isConnected ? drawerTrigger : dom.workspace).focus({ preventScroll: true }));
  drawerTrigger = null;
}

export function openCountryDrawer(trigger) {
  drawerTrigger = trigger;
  renderCountryProfile();
  setDrawerOpen(true);
}

// o gatilho é guardado como elemento (nem todo botão tem id, como os cartões de recurso em auditoria) e só recebe o foco de volta se ainda estiver na página
const dialogTriggers = new WeakMap();
export function openDialog(dialog, trigger) {
  dialogTriggers.set(dialog, trigger || null);
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
}
export function closeDialog(dialog, { restoreFocus = true } = {}) {
  const trigger = dialogTriggers.get(dialog);
  dialogTriggers.delete(dialog);
  // O próprio close() também devolve o foco.
  keepView(() => {
    if (dialog.open && typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
    if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
}
export function openLayerInfo(target = 'primary', trigger = dom.themes) {
  pendingAuditResource = null;
  infoTarget = target;
  renderLayerInfo(target);
  openDialog(dom.layerInfoDialog, trigger);
}
export function openAuditInfo(resource, trigger) {
  pendingAuditResource = resource;
  infoTarget = 'audit';
  renderLayerInfo('audit');
  openDialog(dom.layerInfoDialog, trigger);
}
export function switchLayerInfo(target) {
  pendingAuditResource = null;
  infoTarget = target;
  renderLayerInfo(infoTarget);
  refocus(`#layerInfoSwitch [data-info-switch="${infoTarget}"]`); // a chave é reconstruída: sem isto o foco caía no body dentro do diálogo
}

// inspetor de instalação: diálogo próprio, nunca o perfil do país; a seleção não vai para a URL nem para atlasState
function industrialSiteByKey(key) {
  return groupIndustrialSites(atlas.industrialEvidence?.entries || []).find(site => site.key === key) || null;
}
function industrialCoordinateSource(site) {
  return sourceById[site?.coordinate_source_id] || null;
}
function industrialMeasureSource(entry) {
  return sourceById[entry?.source_id] || null;
}
function industrialPrecisionLabel(site) {
  return site?.coordinate_precision === 'facility'
    ? 'Coordenada da instalação reportada pela fonte'
    : 'Posição aproximada — centroide da localidade';
}
function formatCoordinate(value) {
  return Number.isFinite(value) ? Number(value.toFixed(5)).toString() : '—';
}
function renderIndustrialSiteInspector(site) {
  if (!site) return;
  dom.industrialSiteTitle.textContent = site.site || 'Instalação industrial';
  const precisionCaution = site.coordinate_precision === 'locality';
  const measures = site.entries.map(entry => {
    const measure = INDUSTRIAL_MEASURE_LABELS[entry.measure_type] || entry.measure_type;
    return html`<article class="industrial-site-measure">
        <div class="industrial-site-measure-head"><strong>${industrialMetricLabel(entry.metric)}</strong><span class="t3 meta">${entry.reference_period}</span></div>
        <p class="industrial-site-measure-value">${measureGlyph(entry)}<b>${measure}</b> · ${industrialValue(entry)}</p>
        <dl>
          <dt>Fonte da medida</dt><dd>${sourceLink(industrialMeasureSource(entry), true)}</dd>
          ${entry.notes ? html`<dt>Escopo</dt><dd>${entry.notes}</dd>` : ''}
        </dl>
      </article>`;
  });
  setHtml(dom.industrialSiteContent, html`
      <dl>
        <dt>Produtor</dt><dd>${site.producer || 'Produtor não informado'}</dd>
        <dt>Localização</dt><dd>${nameFor(site.country)} · ${site.subnational_location || 'localidade não informada'}</dd>
        <dt>Precisão espacial</dt><dd><span class="industrial-site-precision${precisionCaution ? ' is-caution' : ''}">${precisionCaution ? badgeIcon('warning') : ''}${industrialPrecisionLabel(site)}</span></dd>
        <dt>Coordenadas</dt><dd class="industrial-site-coordinates">${formatCoordinate(site.latitude)}, ${formatCoordinate(site.longitude)}</dd>
      </dl>
      <p class="industrial-site-warning">Esta instalação não representa o total nacional.</p>
      <section class="industrial-site-measures" aria-label="Evidências quantitativas"><h3 class="h3">Evidências quantitativas</h3>${measures}</section>
      <section class="industrial-site-coordinate-source"><h3 class="h3">Proveniência espacial</h3>
        <dl>
          <dt>Fonte da coordenada</dt><dd>${sourceLink(industrialCoordinateSource(site), true)}</dd>
          <dt>Base</dt><dd>${industrialCoordinateLabel(site)}.</dd>
        </dl>
      </section>`);
}
export function openIndustrialSite(siteKey, trigger) {
  const site = industrialSiteByKey(siteKey);
  if (!site) return;
  hideTooltip();
  renderIndustrialSiteInspector(site);
  openDialog(dom.industrialSiteDialog, trigger);
}
