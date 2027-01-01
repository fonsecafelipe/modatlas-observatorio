// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Fontes, glossário, visibilidade, evidência industrial e comparabilidade.
import { reportedEntries } from '../logic.mjs';
import { accessModelLabel, visibilityConstraintLabel, resourceVisibilityProfile } from '../visibility.mjs';
import { comparabilityProfile } from '../comparability.mjs';
import { html, safeUrl, joinHtml } from '../html.mjs';
import { sourceById, atlas, nationalDetails } from './store.mjs';
import { badgeIcon, nameFor, measureGlyph, industrialValue, displayValue } from './format.mjs';

export function coverageText(stage) {
  const coverage = stage?.coverage || {};
  if (coverage.complete) return `Cobertura global · ${coverage.reported_country_count} países reportados`;
  const suffix = coverage.has_other_aggregate ? html` · inclui ${glossaryTerm('agregado', 'agregado')} “Outros”` : '';
  return html`Cobertura parcial · ${coverage.reported_country_count ?? reportedEntries(stage).length} países com valor próprio${suffix}`;
}
function registrySource(source) {
  if (!source) return null;
  if (source.id && sourceById[source.id]) return sourceById[source.id];
  return (atlas.sourceRegistry || []).find(item =>
    (source.url && item.url === source.url) ||
    (source.publisher && source.title && item.publisher === source.publisher && item.title === source.title)
  ) || null;
}
function sourceAccessMeta(source) {
  const registered = registrySource(source) || source;
  const parts = [];
  if (registered?.access_model) parts.push(accessModelLabel(registered.access_model));
  if (registered?.statistical_origin) parts.push(`origem estatística: ${registered.statistical_origin}`);
  const constraints = (registered?.visibility_constraints || []).map(visibilityConstraintLabel);
  if (constraints.length) parts.push(`limites: ${constraints.join(', ')}`);
  return parts.length ? html`<span class="source-access-meta">${parts.join(' · ')}</span>` : '';
}
export function sourceLink(source, withAccess = false) {
  if (!source) return '—';
  const label = `${source.publisher || source.id || 'Fonte'}${source.title ? ` — ${source.title}` : ''}`;
  const url = safeUrl(source.url);
  const link = url ? html`<a href="${url}" target="_blank" rel="noopener">${label}</a>` : label;
  return html`${link}${withAccess ? sourceAccessMeta(source) : ''}`;
}

const GLOSSARY = {
  'posicao-relativa': 'Ordena os países reportados entre si (0 a 1), sem mostrar a distância real entre eles. Não confundir com percentual do total mundial.',
  'proveniencia': 'Rastreia se o valor foi reportado pela fonte, estimado, convertido ou derivado pelo atlas — nunca inventado para preencher uma lacuna.',
  'agregado': 'Países que a fonte não separa, somados por ela em um só valor, "Outros".',
  'proxy': 'Um indicador usado como substituto aproximado de outro que não tem dado direto disponível, documentado explicitamente como tal.'
};
let glossarySeq = 0; // o mesmo termo pode aparecer em vários lugares ao mesmo tempo (legenda, diálogo): cada instância precisa de id próprio
export function glossaryTerm(id, label) {
  const explanation = GLOSSARY[id];
  if (!explanation) return label;
  const tipId = `glossary-${id}-${++glossarySeq}`;
  return html`<span class="glossary-term" tabindex="0" aria-describedby="${tipId}">${label}<span class="glossary-tip" id="${tipId}" role="tooltip">${explanation}</span></span>`;
}
export function auditSourcesHtml(stage) {
  const ids = stage?.audit_sources || [];
  return ids.map(id => {
    const source = sourceById[id];
    return html`<li>${sourceLink(source, true)}${source?.readiness ? html` <span class="source-role">${source.readiness.replaceAll('_', ' ')}</span>` : ''}</li>`;
  });
}
export function renderContext(resource) {
  const items = resource?.context || [];
  return items.map(item => html`<dt>${item.label}</dt><dd>${item.value}${item.reference_period ? ` · ${item.reference_period}` : ''}${item.source ? html`<br><span class="context-source">${item.source}</span>` : ''}</dd>`);
}
// regimes de visibilidade, evidência industrial e comparabilidade: blocos da ficha da camada, depois da definição (a ficha abre pela descrição do recurso)
export function visibilitySummaryHtml(resource) {
  const profile = resourceVisibilityProfile(resource, {
    nationalDetails,
    globalContext: atlas.globalContext || {},
    industrialEvidence: atlas.industrialEvidence || {},
    sourceRegistry: atlas.sourceRegistry || []
  });
  const hasIndustrialPointStage = (resource?.stages || []).some(stage => stage.stage_type === 'industrial_points');
  const chips = [
    {
      active: profile.cartographic,
      label: profile.cartographic ? `Coroplético · ${profile.cartographicStageCount} etapa${profile.cartographicStageCount === 1 ? '' : 's'}` : hasIndustrialPointStage ? 'Coroplético · sem camada nacional' : 'Coroplético · sem camada comparável'
    },
    {
      active: profile.nationalDetailCount > 0,
      label: profile.nationalDetailCount > 0 ? `Detalhe nacional · ${profile.nationalCountryCount} país${profile.nationalCountryCount === 1 ? '' : 'es'}` : 'Detalhe nacional · sem registro'
    },
    {
      active: profile.globalContextCount > 0,
      label: profile.globalContextCount > 0 ? `Contexto global · ${profile.globalContextCount}` : 'Contexto global · sem registro'
    },
    {
      active: profile.industrialEvidenceCount > 0,
      label: profile.industrialEvidenceCount > 0 ? `Evidência industrial · ${profile.industrialEvidenceCount} registro${profile.industrialEvidenceCount === 1 ? '' : 's'} / ${profile.industrialCountryCount} país${profile.industrialCountryCount === 1 ? '' : 'es'}` : 'Evidência industrial · sem registro'
    },
    {
      active: profile.conditionedSourceCount > 0,
      caution: profile.conditionedSourceCount > 0,
      label: profile.conditionedSourceCount > 0 ? `Acesso condicionado · ${profile.conditionedSourceCount} fonte${profile.conditionedSourceCount === 1 ? '' : 's'}` : 'Acesso condicionado · não registrado'
    }
  ];
  const constraints = [...new Set(profile.constrainedSources.flatMap(source => source.visibility_constraints || []))];
  // registrado × sem registro: borda contínua e tinta escura × borda tracejada e tinta clara; acesso condicionado ganha o ícone de alerta (nunca só a cor)
  return html`<section class="ficha-bloco visibility-profile" aria-label="Visibilidade dos dados">
      <div class="ficha-bloco-cab"><h3 class="h3">Visibilidade dos dados</h3><p class="t3 meta">regimes independentes de disponibilidade e acesso</p></div>
      <ul class="visibility-chips">${chips.map(chip => html`<li class="t3 visibility-chip${chip.active ? ' is-active' : ''}${chip.caution ? ' is-caution' : ''}">${chip.caution ? badgeIcon('warning') : ''}${chip.label}</li>`)}</ul>
      ${constraints.length ? html`<p class="t3 visibility-note">Limites documentados: ${constraints.map(visibilityConstraintLabel).join('; ')}.</p>` : ''}
    </section>`;
}
export const INDUSTRIAL_MEASURE_LABELS = {
  reported_site_production: 'produção efetiva da planta',
  nominal_site_capacity: 'capacidade nominal da planta'
};

export function industrialEvidenceHtml(resource) {
  const entries = (atlas.industrialEvidence?.entries || []).filter(entry => entry.resource_id === resource?.id);
  if (!entries.length) return '';
  const groups = [...new Set(entries.map(entry => entry.country))].map(iso => {
    const rows = entries.filter(entry => entry.country === iso).map(entry => {
      const source = sourceById[entry.source_id];
      const audits = (entry.audit_source_ids || []).map(id => sourceById[id]).filter(Boolean);
      return html`<article class="industrial-evidence-row">
          <div class="industrial-evidence-head"><strong>${entry.site}</strong><span class="t3 meta">${entry.producer}</span></div>
          <p class="t3 meta">${entry.subnational_location || nameFor(entry.country)} · ${entry.reference_period}</p>
          <p class="industrial-evidence-value">${measureGlyph(entry)}<b>${INDUSTRIAL_MEASURE_LABELS[entry.measure_type] || entry.measure_type}</b> · ${industrialValue(entry)}</p>
          <p class="t3 industrial-evidence-source">${sourceLink(source, true)}</p>
          ${audits.length ? html`<p class="t3 industrial-evidence-audit">Auditoria: ${joinHtml(audits.map(item => sourceLink(item, false)), '; ')}</p>` : ''}
          <p class="t3 industrial-evidence-note">${entry.notes}</p>
        </article>`;
    });
    return html`<div class="industrial-evidence-country"><h4>${nameFor(iso)}</h4>${rows}</div>`;
  });
  return html`<section class="ficha-bloco industrial-evidence" aria-label="Evidência industrial localizada">
      <div class="ficha-bloco-cab"><h3 class="h3">Evidência industrial localizada</h3><p class="t3 meta">planta/empresa; não é total nacional</p></div>
      <p class="t3 ficha-bloco-intro">Produção efetiva e capacidade nominal são mantidas como métricas distintas. Os registros podem aparecer como pontos, mas não entram em coroplético, ranking ou soma nacional.</p>
      ${groups}
    </section>`;
}
export function comparabilityHtml(resource) {
  const profile = comparabilityProfile(atlas.comparabilityAudits || [], resource?.id);
  if (!profile.rows.length && !profile.assessments.length) return '';
  const rows = profile.rows.map(row => html`<article class="comparability-row">
      <div class="comparability-row-head">
        <strong>${nameFor(row.country)}</strong>
        <span class="t3 meta">${row.period}${row.period_type ? ` · ${row.period_type_label}` : ''}${row.provisional ? ' · provisório' : ''}</span>
      </div>
      <div class="comparability-metrics">${row.metrics.map(metric => html`<span><b>${metric.label}</b> ${metric.value === null ? 'sem valor nesta auditoria' : `${displayValue(metric.value)} ${metric.unit}`}${metric.scope_note ? html`<small class="comparability-metric-note">${metric.scope_note}</small>` : ''}</span>`)}</div>
      <p class="t3 comparability-source">${row.publisher || 'publicador na auditoria de origem'}${row.series_scope_label ? html` <span class="comparability-scope">${row.series_scope_label}</span>` : ''}${row.statistical_origin ? ` · origem estatística: ${row.statistical_origin}` : ''}</p>
      ${row.source_lineage_note ? html`<p class="t3 comparability-lineage"><strong>Linhagem da fonte:</strong> ${row.source_lineage_note}</p>` : ''}
      ${row.recycled_scope_label ? html`<p class="t3 comparability-lineage"><strong>Reciclados:</strong> ${row.recycled_scope_label}</p>` : ''}
      ${row.comparability_note ? html`<p class="t3 comparability-note">${row.comparability_note}</p>` : ''}
    </article>`);
  const assessments = profile.assessments.map(item => html`<li><strong>${item.proposed_layer.replaceAll('_', ' ')}</strong>: ${item.reason}</li>`);
  return html`<section class="ficha-bloco comparability-profile" aria-label="Comparabilidade regional">
      <div class="ficha-bloco-cab"><h3 class="h3">Comparabilidade regional</h3><p class="t3 meta">auditoria; não é mapa nem ranking</p></div>
      <p class="t3 ficha-bloco-intro">Valores publicados por país são mostrados sem homogeneizar períodos, formas industriais ou universos estatísticos. Nenhuma soma é criada nesta leitura.</p>
      <div class="comparability-table">${rows}</div>
      ${assessments.length ? html`<div class="comparability-blocked"><strong>Camadas candidatas bloqueadas para mapa</strong><ul>${assessments}</ul></div>` : ''}
      ${profile.editorialDecisions.length ? html`<p class="t3 comparability-decision">${profile.editorialDecisions.join(' ')}</p>` : ''}
    </section>`;
}

// Ressalvas que valem só para uma fonte e uma edição dela. A da estimativa é a aprovada para Sobre em 24/12/2026 (D07).
const SOURCE_NOTICES = {
  'ember-yearly-electricity/ed-2026-12-01': {
    estimate: 'A Ember pode estimar parte dos valores do último ano a partir de séries mensais.',
    leftOut: ['KOS', 'MLT', 'SGP'],
    leftOutText: 'Kosovo, Malta e Singapura têm valores na fonte, mas ficaram fora desta edição e aparecem sem dado.'
  }
};
const sourceNotice = stage => SOURCE_NOTICES[`${stage.source?.source_id}/${stage.source?.edition_id}`];
export const estimateNotice = stage => sourceNotice(stage)?.estimate || '';

// Territórios com valor na fonte que o recorte deixou fora. O texto some se a edição passar a trazer algum deles.
export function leftOutCount(stage) {
  const codes = sourceNotice(stage)?.leftOut || [];
  return codes.some(code => stage.values?.[code]) ? 0 : codes.length;
}
export function leftOutNotice(stage, iso = null) {
  const notice = sourceNotice(stage);
  return leftOutCount(stage) && (!iso || notice.leftOut.includes(iso)) ? notice.leftOutText : '';
}
