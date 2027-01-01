// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D01: chaves para registros já conformes ao esquema 0.1.0.
// Não selecionar automaticamente entre edições ou fontes concorrentes.
export function observationKey(row) {
  const { entity: e } = row;
  const subject = e.kind === 'flow'
    ? [e.kind, e.origin, e.destination, e.direction, e.classification, e.revision, e.product_code]
    : [e.kind, e.id];
  const dimensions = Object.keys(row.dimensions).sort().map(k => [k, row.dimensions[k]]);
  return JSON.stringify([row.series_id, row.source_id, row.edition_id, subject,
    row.start, row.end, dimensions]);
}

export function assertUniqueObservations(rows) {
  const seen = new Map();
  rows.forEach((row, index) => {
    const key = observationKey(row);
    if (seen.has(key)) {
      throw new Error(`observations.json: chave repetida nas linhas de dados ${seen.get(key)} e ${index + 1}`);
    }
    seen.set(key, index + 1);
  });
}

const SUBSTANTIVE = ['theme_id', 'indicator_id', 'product', 'process', 'unit', 'basis',
  'universe', 'frequency', 'calendar', 'dimensions'];

// Mesmo ID e mesma versão de definição não podem mudar de significado.
export function assertStableSeries(series) {
  const seen = new Map();
  for (const item of series) {
    const key = JSON.stringify([item.series_id, item.definition_version]);
    const previous = seen.get(key) ?? item;
    const changed = SUBSTANTIVE.filter(f => JSON.stringify(previous[f]) !== JSON.stringify(item[f]));
    if (changed.length) {
      throw new Error(`series.json: ${item.series_id} mudou de significado (${changed.join(', ')})`);
    }
    seen.set(key, previous);
  }
}

const MEASURED = ['original_value', 'original_unit', 'status', 'flag', 'origin', 'revision_state', 'transformation',
  'reason', 'evidence_id'];

// Entre duas versões, um registro não some e só muda com referência ao anterior.
export function assertTracedCorrections(previousRows, previousVersion, nextRows) {
  const next = new Map(nextRows.map(row => [observationKey(row), row]));
  for (const before of previousRows) {
    const after = next.get(observationKey(before));
    if (!after) throw new Error(`observations.json: registro retirado sem correção: ${observationKey(before)}`);
    if (MEASURED.every(f => JSON.stringify(before[f]) === JSON.stringify(after[f]))) {
      // Sem mudança, a correção só pode ser a que o registro já trazia.
      const signature = correction => correction == null ? null : fields(correction);
      if (signature(after.correction) !== signature(before.correction)) {
        throw new Error(`observations.json: correção alterada ou retirada sem mudança: ${observationKey(before)}`);
      }
      continue;
    }
    const c = after.correction;
    if (!c || c.previous_version !== previousVersion || c.previous_value !== before.original_value ||
        c.previous_status !== before.status || !c.reason?.trim()) {
      throw new Error(`observations.json: correção sem referência ao anterior: ${observationKey(before)}`);
    }
  }
}

// As 27 métricas atuais são únicas: indicator_id igual à metric identifica etapa e tipo.
export function legacyLayer(series, legacy) {
  const match = legacy.filter(([, , metric]) => metric === series.indicator_id);
  if (!match.length) return null;
  if (match.length > 1 || match[0][0] !== series.theme_id) {
    throw new Error(`series.json: ${series.series_id} não corresponde à camada da métrica ${series.indicator_id}`);
  }
  return match[0];
}

const fields = (value, skip = []) => JSON.stringify(Object.keys(value).filter(k => !skip.includes(k))
  .sort().map(k => [k, value[k]]));

// A mesma edição de fonte não muda de descrição. Data de acesso e vínculos de direitos podem mudar.
export const sameSourceEdition = (before, after) =>
  fields(before, ['accessed_at', 'rights']) === fields(after, ['accessed_at', 'rights']);

// Entidade mantém nome e polígono. O histórico da instalação só cresce ou encerra o período aberto.
export function sameEntity(before, after) {
  if (before.name !== after.name || (before.mappable && !after.mappable)) return false;
  return (before.history ?? []).every(old => (after.history ?? []).some(now =>
    old.to === null ? fields(old, ['to']) === fields(now, ['to']) : fields(old) === fields(now)));
}

// Endereço http ou https completo, sem espaço nem barra vertical.
export function httpUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value) || /[\s|]/.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !!url.hostname;
  } catch { return false; }
}

// "<" seguido de letra, "/", "!" ou "?" abre marcação HTML. "->", "< 0,5" e "a < b" são texto comum.
export function hasMarkup(value) {
  if (typeof value === 'string') return /<[a-z/!?]/i.test(value);
  return value !== null && typeof value === 'object' && Object.values(value).some(hasMarkup);
}
