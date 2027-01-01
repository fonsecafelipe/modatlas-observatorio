// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { hasMarkup } from './package-identity.mjs';

// D01: o índice antigo reproduz o conteúdo; a permissão de uso vem do registro atual.

// Entradas de uma edição que sumiram ou mudaram no registro global atual.
export function registryConflicts(snapshot, current) {
  return snapshot.filter(entry => !current.some(x => x.series_id === entry.series_id &&
    x.package_id === entry.package_id && x.indicator_id === entry.indicator_id &&
    x.definition_version === entry.definition_version)).map(entry => entry.series_id);
}

// Decisões 18 e 19: a página adapta os dados e não aceita fonte limitada a uso não comercial.
export const USE_FLAGS = ['redistribution_allowed', 'commercial_use_allowed', 'derivatives_allowed'];
export const usable = record => record?.estado === 'verified_open' && USE_FLAGS.every(k => record[k] === true);

// #8: uso não comercial com adaptação permitida. Só dados de terceiros, e nunca licença que obrigue o resultado à mesma licença.
const DATA_COMPONENTS = ['values', 'coordinates'];
// Nem licença que proíba adaptação: ela contradiz o próprio registro.
const CLOSED_TERMS = /(^|[^a-z])(sa|nd)([^a-z]|$)|share.?alike|compartilha.?igual|no.?deriv|sem.?deriva|by.?nc.?(sa|nd)|mesmos.termos|mesma.licen|same.(terms|licen)|copyleft|sem.?modifica|obras?.derivada|(vedada.a|n[aã]o.permite).adapta/i;
const present = x => typeof x === 'string' && x.trim() !== '';
// Sem o domínio, que pode terminar em .sa ou .nd sem dizer nada da licença. Endereço ilegível conta como fechado.
const pathOf = url => { try { const { pathname, search, hash } = new URL(url); return decodeURIComponent(pathname + search + hash); } catch { return 'sa'; } };
export const noncommercial = record => record?.estado === 'verified_noncommercial' && record.source_id !== 'modatlas' &&
  DATA_COMPONENTS.includes(record.component) && record.redistribution_allowed === true && record.derivatives_allowed === true &&
  record.commercial_use_allowed === false && typeof record.attribution_required === 'boolean' &&
  ['license_id', 'license_url', 'evidence_url', 'verified_at'].every(k => present(record[k])) &&
  !CLOSED_TERMS.test(record.license_id) && !CLOSED_TERMS.test(pathOf(record.license_url));
export const useOf = records => (records.some(noncommercial) ? 'noncommercial' : 'open');

// Componentes sem permissão atual. Ausência, condição e incerteza também bloqueiam.
// allowNoncommercial: só quem trata a categoria, com aviso e autorização próprios.
export function blockedComponents(sources, currentRights, { allowNoncommercial = false } = {}) {
  return sources.flatMap(source => source.rights.filter(link => {
    // Um ID reutilizado ou duas decisões para o mesmo componente tornam o vínculo ambíguo.
    const matches = x => x.component === link.component && x.source_id === source.source_id &&
      x.edition_id === source.edition_id;
    const found = currentRights.filter(x => x.id === link.rights_id || matches(x));
    if (found.length !== 1) return true;
    const [record] = found;
    return record.id !== link.rights_id || !matches(record) || !(usable(record) || allowNoncommercial === true && noncommercial(record));
  }).map(link => `${source.source_id}/${source.edition_id}/${link.component}`));
}

// ---- edições retiradas (#119) ----
// withdrawals.json, na raiz dos pacotes. O registro só cresce, e uma retirada sem `reinstated` está aberta.
const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const fields = (x, names) => plain(x) && JSON.stringify(Object.keys(x).sort()) === JSON.stringify([...names].sort());
const text = x => typeof x === 'string' && x.trim() !== '' && !hasMarkup(x);
const day = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
export const REFERENCE = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(issues|pull)\/\d+$/;
const link = x => x === null || (typeof x === 'string' && REFERENCE.test(x));
const matches = (x, pattern) => typeof x === 'string' && pattern.test(x);
const WITHDRAWAL = ['release_id', 'index_sha256', 'packages', 'selection_sha256', 'series', 'doi', 'withdrawn_on', 'reason', 'decided_by', 'reference', 'reinstated'];
const REINSTATED = ['decided_on', 'reason', 'decided_by', 'reference'];

const packageRef = x => fields(x, ['package_id', 'version', 'manifest_sha256']) && matches(x.package_id, /^[a-z][a-z0-9_-]*$/) &&
  matches(x.version, /^\d+\.\d+\.\d+$/) && matches(x.manifest_sha256, /^[0-9a-f]{64}$/);

export const isDecisionText = text;

// Posições (a partir de 1) dos registros inválidos.
export function withdrawalErrors(list) {
  if (!Array.isArray(list)) return [0];
  const last = new Map();
  return list.flatMap((x, i) => {
    const valid = fields(x, WITHDRAWAL) && matches(x.release_id, /^[a-z][a-z0-9_-]*$/) && matches(x.index_sha256, /^[0-9a-f]{64}$/) &&
      Array.isArray(x.packages) && x.packages.length > 0 && x.packages.every(packageRef) &&
      (x.selection_sha256 === null || matches(x.selection_sha256, /^[0-9a-f]{64}$/)) &&
      Array.isArray(x.series) && x.series.length > 0 && x.series.every(s => matches(s, /^[a-z][a-z0-9_-]*$/)) && (x.doi === null || matches(x.doi, /^10\.\d{4,9}\/\S+$/)) && day(x.withdrawn_on) && text(x.reason) && text(x.decided_by) && link(x.reference) &&
      (x.reinstated === null || (fields(x.reinstated, REINSTATED) && day(x.reinstated.decided_on) && x.reinstated.decided_on >= x.withdrawn_on &&
        text(x.reinstated.reason) && text(x.reinstated.decided_by) && link(x.reinstated.reference)));
    if (!valid) return [i + 1];
    // Uma nova retirada só vem depois da volta anterior.
    const before = last.get(x.release_id);
    last.set(x.release_id, x);
    return before && !(before.reinstated && x.withdrawn_on >= before.reinstated.decided_on) ? [i + 1] : [];
  });
}
export const openWithdrawal = (list, release_id) => list.find(x => x.release_id === release_id && x.reinstated === null) ?? null;
