// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D05: compara duas edições. Informa chaves, estados e unidades, nunca valores.
import { observationKey, sameEntity } from './package-identity.mjs';

const MEASURED = ['original_value', 'original_unit', 'status', 'flag', 'origin', 'revision_state', 'transformation', 'reason', 'evidence_id'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byKey = (rows, fn) => new Map(rows.map(r => [fn(r), r]));
const entityName = e => (e.kind === 'flow' ? `${e.origin} a ${e.destination}` : e.id);
const place = r => ({ series_id: r.series_id, source: `${r.source_id}/${r.edition_id}`, entity: entityName(r.entity),
  period: `${r.start} a ${r.end}` });

function compareRows(before, after) {
  const old = byKey(before, observationKey), now = byKey(after, observationKey);
  const result = { added: [], corrected: [], withdrawn: [], unchanged: 0 };
  for (const [k, r] of now) {
    const was = old.get(k);
    if (!was) result.added.push({ ...place(r), status: r.status });
    else {
      const fields = MEASURED.filter(f => !same(was[f], r[f]));
      if (fields.length) result.corrected.push({ ...place(r), fields, status: same(was.status, r.status) ? r.status : `${was.status} → ${r.status}` });
      else result.unchanged++;
    }
  }
  for (const [k, r] of old) if (!now.has(k)) result.withdrawn.push({ ...place(r), status: r.status });
  return result;
}

const setDiff = (a, b) => ({ added: [...b].filter(x => !a.has(x)).sort(), removed: [...a].filter(x => !b.has(x)).sort() });
const covered = rows => new Set(rows.filter(r => r.entity.kind === 'territory' && r.original_value !== null).map(r => r.entity.id));
const sourceId = s => `${s.source_id}/${s.edition_id}`;
const EMPTY = { version: null, series: [], sources: [], observations: [], entities: [], methods: [], evidence: [] };

function comparePackage(a = EMPTY, b = EMPTY) {
  const seriesA = byKey(a.series, s => s.series_id), seriesB = byKey(b.series, s => s.series_id);
  const changedSeries = [...seriesB].filter(([k]) => seriesA.has(k)).flatMap(([k, s]) => {
    const was = seriesA.get(k), fields = Object.keys(s).filter(f => !same(s[f], was[f]));
    return fields.length ? [{ series_id: k, fields, unit: was.unit === s.unit ? null : `${was.unit} → ${s.unit}` }] : [];
  });
  const methods = p => new Set(p.methods.map(m => `${m.method_id} ${m.version}`));
  const entitiesA = byKey(a.entities, e => `${e.kind}/${e.id}`);
  return { before: a.version, after: b.version, rows: compareRows(a.observations, b.observations),
    series: { ...setDiff(new Set(seriesA.keys()), new Set(seriesB.keys())), changed: changedSeries },
    sources: setDiff(new Set(a.sources.map(sourceId)), new Set(b.sources.map(sourceId))),
    methods: setDiff(methods(a), methods(b)), territories: setDiff(covered(a.observations), covered(b.observations)),
    evidence: setDiff(new Set(a.evidence.map(e => e.evidence_id)), new Set(b.evidence.map(e => e.evidence_id))),
    entities: b.entities.filter(e => entitiesA.has(`${e.kind}/${e.id}`) && !sameEntity(entitiesA.get(`${e.kind}/${e.id}`), e)).map(e => e.id) };
}

function compareRights(before, after) {
  const old = byKey(before, r => r.id), now = byKey(after, r => r.id), name = r => `${r.source_id}/${r.edition_id}/${r.component}`;
  return [...new Set([...old.keys(), ...now.keys()])].flatMap(id => {
    const a = old.get(id), b = now.get(id);
    if (a && b && same(a, b)) return [];
    return [{ component: name(b ?? a), before: a ? `${a.estado}, redistribuição ${a.redistribution_allowed}` : 'sem registro',
      after: b ? `${b.estado}, redistribuição ${b.redistribution_allowed}` : 'sem registro',
      fields: a && b ? Object.keys(b).filter(f => !same(a[f], b[f])) : [] }];
  });
}

// Seleção de camadas (0.3.0). Edição anterior a esse contrato conta como sem seleção.
function compareSelection(a, b) {
  const none = { selections: [], publishers: [], credits: [] };
  const [old, now] = [a ?? none, b ?? none];
  if (same(old, now)) return null;
  const was = byKey(old.selections, s => s.id), is = byKey(now.selections, s => s.id);
  const kept = (map, other) => [...map.keys()].filter(k => other.has(k));
  return { ...setDiff(new Set(was.keys()), new Set(is.keys())), changed: kept(is, was).filter(k => !same(was.get(k), is.get(k))),
    other: [['ordem', !same(kept(was, is), kept(is, was))], ['publicadores', !same(old.publishers, now.publishers)],
      ['créditos', !same(old.credits, now.credits)]].filter(([, changed]) => changed).map(([name]) => name) };
}

// `a` e `b` vêm de readRelease. Devolve o relatório e o nível de revisão proposto na seção 5 do plano.
export function diffReleases(a, b) {
  const old = byKey(a.packages, p => p.package_id), now = byKey(b.packages, p => p.package_id);
  const packages = [...new Set([...old.keys(), ...now.keys()])].sort()
    .map(package_id => ({ package_id, ...comparePackage(old.get(package_id), now.get(package_id)) }));
  const rights = compareRights(a.rights, b.rights), selection = compareSelection(a.selection, b.selection), reasons = [];
  const why = (when, text) => { if (when && !reasons.includes(text)) reasons.push(text); };
  for (const p of packages) {
    why(!p.before, 'pacote novo'); why(!p.after, 'pacote retirado da edição');
    if (!p.before || !p.after) continue;
    why(p.rows.corrected.length, 'revisão retroativa'); why(p.rows.withdrawn.length, 'registro retirado');
    why(p.territories.removed.length, 'queda de cobertura');
    why(p.series.added.length || p.series.removed.length || p.series.changed.length, 'série criada, retirada ou alterada');
    why(p.sources.added.length || p.sources.removed.length, 'fonte ou edição da fonte alterada');
    why(p.methods.added.length || p.methods.removed.length, 'método alterado');
    why(p.evidence.added.length || p.evidence.removed.length, 'evidência alterada');
    why(p.entities.length, 'entidade corrigida');
  }
  why(selection, 'seleção de camadas alterada');
  why(rights.length, 'direitos alterados');
  why(a.index.converter_version !== b.index.converter_version, 'conversor alterado');
  return { before: a.index.release_id, after: b.index.release_id, review: reasons.length ? 'extended' : 'routine', reasons, packages, selection, rights };
}

const cell = s => String(s ?? 'não informado').replaceAll('|', '\\|').replace(/[\r\n]+/g, ' ').replaceAll('<', '&lt;').replaceAll('@', '@\u200b');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)];

export function diffMarkdown(d) {
  const out = [`# Diferenças de ${d.before} para ${d.after}`, '',
    d.review === 'routine' ? '**Revisão de rotina.** Só há períodos ou territórios acrescentados.' : `**Revisão ampliada.** Motivos: ${d.reasons.join(', ')}.`, '',
    'O relatório não mostra valores. O motivo de cada correção está no pacote, e o de cada retirada, em `revisions.json`.', ''];
  for (const p of d.packages) {
    const { rows } = p;
    out.push(`## ${p.package_id}: ${p.before ?? 'ausente'} para ${p.after ?? 'ausente'}`, '',
      ...table(['Adicionados', 'Corrigidos', 'Retirados', 'Inalterados'], [[rows.added.length, rows.corrected.length, rows.withdrawn.length, rows.unchanged]]), '');
    for (const [title, list] of [['Adicionados', rows.added], ['Corrigidos', rows.corrected], ['Retirados', rows.withdrawn]]) {
      if (list.length) out.push(`### ${title}`, '', ...table(['Série', 'Fonte', 'Entidade', 'Período', 'Estado', 'Mudança'],
        list.map(r => [r.series_id, r.source, r.entity, r.period, r.status, r.fields?.join(', ') ?? ''])), '');
    }
    const facts = [['Territórios com valor', p.territories], ['Séries', p.series], ['Fontes', p.sources], ['Métodos', p.methods], ['Evidências', p.evidence]]
      .filter(([, x]) => x.added.length || x.removed.length).map(([name, x]) => [name, x.added.join(', ') || 'nenhum', x.removed.join(', ') || 'nenhum']);
    if (facts.length) out.push(...table(['Cobertura', 'Entrou', 'Saiu'], facts), '');
    for (const s of p.series.changed) out.push(`- Série ${cell(s.series_id)} mudou em ${s.fields.join(', ')}.${s.unit ? ` Unidade ${cell(s.unit)}.` : ''}`);
    if (p.entities.length) out.push(`- Entidades corrigidas: ${p.entities.map(cell).join(', ')}.`);
    if (p.series.changed.length || p.entities.length) out.push('');
  }
  if (d.selection) out.push('## Seleção de camadas', '', ...table(['Entrou', 'Saiu', 'Mudou', 'Também mudou'],
    [['added', 'removed', 'changed', 'other'].map(k => d.selection[k].join(', ') || 'nada')]), '');
  if (d.rights.length) out.push('## Direitos', '', ...table(['Componente', 'Antes', 'Depois'], d.rights.map(r => [r.component, r.before, r.after])), '');
  return out.join('\n').trimEnd() + '\n';
}
