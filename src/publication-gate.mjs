// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D03: barreira de publicação. Recusa a edição inteira quando algum componente não está liberado.
// Lista de permissão: campo, fonte ou coleção não prevista também recusa.
// As mensagens trazem regra e posição, nunca o conteúdo.
// Dois destinos. `web`: página com os dados ao lado (checkWebOutput). `html`: um só arquivo, com os valores na própria página
// (checkPayload, demonstração completa) ou com os dados de uma edição embutidos (checkWebOutput, #92).
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { blockedComponents, usable, useOf } from './package-release.mjs';
import { httpUrl as http, observationKey } from './package-identity.mjs';
import { artifactKey } from './data-reader.mjs';
import { admit, hasValue, selectSlice, siteAt } from './slice.mjs';
import { CONVERTER_VERSION } from './package-converter.mjs';
import { hasNotes, RELEASE_CONTRACTS } from './package-validation.mjs';

export const DEMO_SOURCE = 'demo-synthetic';
export const WEB_TARGET = 'web', PORTABLE_TARGET = 'html';

// Componentes que acompanham qualquer edição, sem vínculo com uma fonte de dados.
export const SHARED_COMPONENTS = [
  { source_id: 'mapa-base', edition_id: 'ed-atual', component: 'geometry' },
  { source_id: 'icones-recursos', edition_id: 'ed-atual', component: 'icons' },
  { source_id: 'modatlas', edition_id: 'ed-atual', component: 'editorial' },
  { source_id: 'modatlas', edition_id: 'ed-atual', component: 'code' },
  { source_id: 'unicode-cldr', edition_id: 'ed-48', component: 'names' },
  // Uma decisão por família embutida (DDR-022). src/fonts/fonts.json aponta para estes identificadores.
  { source_id: 'fonte-wdxl-lubrifont', edition_id: 'ed-atual', component: 'font' },
  { source_id: 'fonte-saira', edition_id: 'ed-atual', component: 'font' },
  { source_id: 'fonte-saira-condensed', edition_id: 'ed-atual', component: 'font' },
  { source_id: 'fonte-saira-extra-condensed', edition_id: 'ed-atual', component: 'font' },
  { source_id: 'fonte-ubuntu-mono', edition_id: 'ed-atual', component: 'font' }
];

// Decisão 40: os textos próprios são CC BY-NC-SA 4.0, e o responsável os aceita na página mesmo sem uso comercial.
// Vale só para eles. Fonte de terceiros não comercial tem categoria própria (#8), só em edição web com autorização que diga o uso.
const OWN = 'modatlas';
const ownText = d => d.source_id === OWN && d.edition_id === 'ed-atual' && d.component === 'editorial' &&
  d.license_id === 'CC-BY-NC-SA-4.0' && d.license_url === 'https://creativecommons.org/licenses/by-nc-sa/4.0/' && d.commercial_use_allowed === false;

const T = 'texto', B = 'booleano', N = 'número';
const list = item => ({ list: item });
const map = (key, item) => ({ key, item });
const ISO = /^[A-Z]{3}$/;
const source = { source_id: T, edition_id: T, publisher: T, title: T, url: T, accessed_at: T, license: T, via: T };
const measure = { value: N, unit: T, reference_period: T, value_origin: T, upstream_value_origin: T, notes: T };
// D04: veredito por operação, só com códigos.
const verdict = { allowed: B, reasons: list(T), notices: list(T) };
const operations = Object.fromEntries(['table', 'map', 'rank', 'sum', 'share', 'compare', 'points'].map(op => [op, verdict]));
const stage = {
  id: T, stage_type: T, label: T, metric: T, reference_period: T, unit: T, source,
  coverage: { scope: T, complete: B, reported_country_count: N, has_other_aggregate: B, world_total: N, other_value: N },
  methodology: { definition: T, notes: T, is_proxy: B, original_unit: T, conversion: T, derivation: T },
  scale: { type: T, domain: list(N) },
  data_quality: { source_level: N, coverage: T, provenance_complete: B, flags_preserved: B, independent_audit: B, notes: T },
  audit_sources: list(source), canonical_source_status: T,
  series_id: T, operations, selection_id: T,
  values: map(ISO, { value: N, status: T, value_origin: T, upstream_value_origin: T, revision_state: T, reference_period: T,
    source_flag_original: T, source_flag_meaning: T, published_value: N })
};
const SHAPE = {
  catalog: { version: T, title: T, subtitle: T, default_resource: T, provenance_schema_version: N, demo_only: B,
    notice: T, sources_note: T, learn: B, opening: B,
    families: list({ id: T, label: T, description: T }) },
  countries: map(ISO, T),
  resources: list({ id: T, label: T, family: T, hue: N, description: T, availability_note: T, resource_kind: T, material_group: T,
    context: list({ source_id: T, edition_id: T, label: T, value: T, reference_period: T, source: T }), stages: list(stage) }),
  sourceRegistry: list({ id: T, edition_id: T, publisher: T, title: T, url: T, accessed_at: T, role: T, source_level: N,
    readiness: T, resources: list(T), license_id: T, license_url: T }),
  nationalDetails: map(ISO, list({ ...measure, id: T, series_id: T, metric: T, source_id: T, edition_id: T, family: T, resource_id: T, resource_group_id: T, label: T,
    basis: T, universe: T, revision_state: T, publisher_type: T, publisher_territory: T,
    transformation: { type: T, original_value: N, original_unit: T, formula: T } })),
  globalContext: { version: T, entries: list({ ...measure, id: T, source_id: T, edition_id: T, resource_ids: list(T), label: T,
    cartographic: B, scope: T }) },
  industrialEvidence: { version: T, entries: list({ ...measure, id: T, source_id: T, edition_id: T, resource_id: T, site_id: T, country: T,
    subnational_location: T, site: T, producer: T, metric: T, measure_type: T, cartographic: B, national_total: B,
    latitude: N, longitude: N, coordinate_basis: T, coordinate_precision: T, coordinate_source_id: T, coordinate_edition_id: T,
    audit_source_ids: list(T) }) },
  // Leitura sem mapa. A série e seus textos seguem a decisão da fonte da tabela.
  tables: list({ id: T, series_id: T, resource_id: T, metric: T, label: T, definition_version: T, product: T, process: T, unit: T,
    basis: T, universe: T, calendar: T, reference_period: T, dimensions: list({ name: T, value: T }), source_id: T, edition_id: T, operations,
    comparisons: list({ table_id: T, comparable: B, reasons: list(T), notices: list(T) }),
    rows: list({ entity_kind: T, entity_id: T, name: T, mappable: B, start: T, end: T, reference_period: T, value: N, status: T,
      original_value: N, original_unit: T, value_origin: T, upstream_value_origin: T, revision_state: T, source_flag_original: T, reason: T }) }),
  // As auditorias antigas não trazem fonte e edição por registro. O lugar delas passa a ser `tables[].comparisons`.
  auditFindings: list(null), comparabilityAudits: list(null), photos: list(null)
};

const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);

function checkShape(value, shape, at, fail) {
  if (shape === null) return fail(at, 'UNDECLARED');
  if (value === undefined) return;
  if (value === null) { if (typeof shape !== 'string' && !shape.nullable) fail(at,'UNDECLARED'); return; }
  if (shape.nullable) return checkShape(value, shape.nullable, at, fail);
  if (shape instanceof RegExp) { if (typeof value !== 'string' || !shape.test(value)) fail(at, 'UNDECLARED'); return; }
  if (typeof shape === 'string') {
    const type = { [T]: 'string', [B]: 'boolean', [N]: 'number' }[shape];
    if (typeof value !== type || (type === 'number' && !Number.isFinite(value))) fail(at, 'UNDECLARED');
  } else if (shape.list !== undefined) {
    if (!Array.isArray(value)) return fail(at, 'UNDECLARED');
    value.forEach((x, i) => checkShape(x, shape.list, `${at}[${i + 1}]`, fail));
  } else if (!object(value)) fail(at, 'UNDECLARED');
  else if (shape.key instanceof RegExp) {
    Object.keys(value).forEach((k, i) => {
      if (shape.key.test(k)) checkShape(value[k], shape.item, shape.unnamed ? `${at}(chave ${i + 1})` : `${at}.${k}`, fail);
      else fail(`${at}(chave ${i + 1})`, 'UNDECLARED');
    });
  } else {
    Object.keys(value).forEach((k, i) => {
      if (Object.hasOwn(shape, k)) checkShape(value[k], shape[k], at ? `${at}.${k}` : k, fail);
      else fail(`${at || 'raiz'}(campo ${i + 1})`, 'UNDECLARED');
    });
  }
}

// Um registro inclui seus textos: nota, rótulo e valor seguem a mesma decisão.
function components(payload) {
  const found = [];
  const add = (at, component, ref) => found.push({ at, component, source_id: ref?.source_id, edition_id: ref?.edition_id });
  (payload.resources ?? []).forEach((r, i) => {
    (r.context ?? []).forEach((x, j) => add(`resources[${i + 1}].context[${j + 1}]`, 'values', x));
    (r.stages ?? []).forEach((s, j) => {
      const at = `resources[${i + 1}].stages[${j + 1}]`;
      add(at, 'values', s.source);
      (s.audit_sources ?? []).forEach((x, k) => add(`${at}.audit_sources[${k + 1}]`, 'audit', x));
    });
  });
  for (const [code, rows] of Object.entries(payload.nationalDetails ?? {})) {
    rows.forEach((x, i) => add(`nationalDetails.${code}[${i + 1}]`, 'values', x));
  }
  (payload.tables ?? []).forEach((x, i) => add(`tables[${i + 1}]`, 'values', x));
  (payload.globalContext?.entries ?? []).forEach((x, i) => add(`globalContext[${i + 1}]`, 'values', x));
  (payload.industrialEvidence?.entries ?? []).forEach((x, i) => {
    const at = `industrialEvidence[${i + 1}]`;
    add(at, 'values', x);
    if (['latitude', 'longitude', 'coordinate_basis', 'coordinate_precision', 'coordinate_source_id', 'coordinate_edition_id'].some(k => x[k] != null)) {
      add(`${at}.coordenadas`, 'coordinates', { source_id: x.coordinate_source_id, edition_id: x.coordinate_edition_id });
    }
    (x.audit_source_ids ?? []).forEach((id, j) => add(`${at}.audit_source_ids[${j + 1}]`, 'audit', { source_id: id }));
  });
  return found;
}

export const serializePayload = payload => JSON.stringify(payload).replace(/</g, '\\u003c');
export const payloadDigest = payload => createHash('sha256').update(serializePayload(payload)).digest('hex');

const filled = x => typeof x === 'string' && x.trim() !== '';
const id = x => typeof x === 'string' && /^[a-z][a-z0-9_-]*$/.test(x);
const rightsId = x => typeof x === 'string' && /^[A-Za-z][A-Za-z0-9_-]*$/.test(x);
const sha = x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
const date = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x;
const nullable = (x,fn) => x === null || fn(x);
const flag = x => [true,false,'conditional',null].includes(x);
const state = x => ['verified_open','verified_noncommercial','verified_conditional','reference_only','pending_review','restricted','incompatible'].includes(x);
const unique = (rows, key) => new Set(rows.map(key)).size === rows.length;
const pair = x => JSON.stringify([x.source_id,x.edition_id]);
const triple = x => JSON.stringify([x.source_id,x.edition_id,x.component]);
const BIBLIOGRAPHY = new Set(['id','edition_id','publisher','title','url','accessed_at','license_id','license_url']);

// Política em memória: falha fechada também para estruturas inválidas, mesmo fora do CI.
// Cada destino só lê as próprias autorizações: uma linha de outro destino invalida a política.
function validPolicy(policy, target) {
  if (!object(policy) || policy.target !== target) return false;
  const { decisions, editions, authorizations } = policy;
  if (![decisions,editions,authorizations].every(Array.isArray)) return false;
  const rightsFields = ['id','source_id','edition_id','component','estado','license_id','license_url','verified_at',
    'redistribution_allowed','commercial_use_allowed','derivatives_allowed','attribution_required','evidence_url','notes'];
  if (!decisions.every(d => object(d) && Object.keys(d).length === rightsFields.length &&
    rightsFields.every(k => Object.hasOwn(d,k)) && rightsId(d.id) && id(d.source_id) && id(d.edition_id) &&
    id(d.component) && state(d.estado) && nullable(d.license_id,filled) &&
    nullable(d.license_url,http) && nullable(d.evidence_url,http) && nullable(d.verified_at,date) &&
    nullable(d.notes,filled) && ['redistribution_allowed','commercial_use_allowed','derivatives_allowed','attribution_required'].every(k=>flag(d[k])) &&
    !(d.redistribution_allowed===true&&!['verified_open','verified_conditional','verified_noncommercial'].includes(d.estado)))) return false;
  if (!editions.every(e => object(e) && id(e.source_id) && id(e.edition_id) && typeof e.edition_identified === 'boolean')) return false;
  if (!unique(decisions,d=>d.id) || !unique(decisions,triple) || !unique(editions,pair)) return false;
  return authorizations.every(a=>object(a) && filled(a.release_id) && a.target===target &&
    (a.use===undefined || target===WEB_TARGET && a.use==='noncommercial') &&
    (target!==WEB_TARGET && a.data_sha256===undefined || sha(a.data_sha256)) && sha(a.payload_sha256) && sha(a.assets_sha256) && sha(a.html_sha256) && filled(a.decided_by) && date(a.decided_at) &&
    Array.isArray(a.rights_ids) && unique(a.rights_ids,x=>x) && a.rights_ids.every(rightsId));
}
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function matchingApproval(payload,policy,released,artifact) {
  return policy.authorizations.some(a=>a.target==='html' && a.release_id===payload.catalog?.version &&
    a.payload_sha256===payloadDigest(payload) && [...released].every(id=>a.rights_ids.includes(id)) &&
    (!artifact || a.assets_sha256===artifact.assets_sha256 && a.html_sha256===artifact.html_sha256));
}

// Registro de fontes da página. Metadado além da bibliografia entra em `found` e exige direito próprio.
function checkRegistry(registry, { decisions, editions }, found, fail) {
  // Só o ModAtlas tem duas licenças na mesma edição, a dos textos e a do código, com um crédito para cada.
  if (!unique(registry,s=>JSON.stringify([s.id,s.edition_id,s.id===OWN?s.license_id:null]))) fail('sourceRegistry','ATTRIBUTION');
  registry.forEach((s,i)=>{
    const at=`sourceRegistry[${i+1}]`;
    // O crédito de um componente compartilhado, mesmo voluntário, traz a licença de uma decisão dele.
    if (SHARED_COMPONENTS.some(c=>c.source_id===s.id) && !decisions.some(d=>d.source_id===s.id&&d.edition_id===s.edition_id&&
      filled(d.license_id)&&d.license_id===s.license_id&&d.license_url===s.license_url)) fail(at,'ATTRIBUTION');
    if (!id(s.id)||!id(s.edition_id)||!editions.some(e=>e.source_id===s.id&&e.edition_id===s.edition_id&&e.edition_identified===true)) fail(at,'EDITION');
    if (s.url!=null&&!http(s.url) || s.license_url!=null&&!http(s.license_url) || s.accessed_at!=null&&!date(s.accessed_at)) fail(at,'POLICY');
    if (Object.keys(s).some(k=>!BIBLIOGRAPHY.has(k)&&s[k]!=null)) found.push({at,component:'metadata',source_id:s.id,edition_id:s.edition_id});
  });
}

const registryCredit = registry => (c, record) => registry.some(s => s.id === c.source_id && s.edition_id === c.edition_id &&
  filled(s.publisher) && filled(s.title) && http(s.url) && s.license_id === record.license_id && s.license_url === record.license_url);

// Edição identificada, decisão única e aberta e crédito, quando exigido. Devolve os direitos empregados.
// options: allowNoncommercial, só para os dados de uma edição que declara esse uso.
function checkComponents(found, decisions, editions, credited, fail, options = {}) {
  const released = new Set(), current = decisions.map(d => (ownText(d) ? { ...d, commercial_use_allowed: true } : d));
  for (const c of found) {
    if (!filled(c.source_id)) continue;
    if (!id(c.source_id)||!id(c.edition_id)) {fail(c.at,'EDITION');continue;}
    const same = x => x.source_id === c.source_id && x.edition_id === c.edition_id;
    const known = editions.filter(same);
    if (known.length !== 1 || known[0].edition_identified !== true) fail(c.at, 'EDITION');
    const record = decisions.find(x => same(x) && x.component === c.component);
    const link = { source_id: c.source_id, edition_id: c.edition_id, rights: [{ component: c.component, rights_id: record?.id }] };
    if (!record || blockedComponents([link], current, options).length ||
        !filled(record.license_id) || !http(record.license_url) || !http(record.evidence_url) || !date(record.verified_at) || ![true,false].includes(record.attribution_required)) { fail(c.at, 'RIGHTS'); continue; }
    released.add(record.id);
    if (record.attribution_required !== false && !credited(c, record)) fail(c.at, 'ATTRIBUTION');
  }
  return released;
}

// policy: { decisions, editions, authorizations, target }. Sem policy, só a demonstração passa.
export function checkPayload(payload, policy = null, { requireAuthorization = true, artifact = null } = {}) {
  const errors = [];
  const fail = (at, rule) => errors.push({ at, rule });
  if (!object(payload)) return [{ at: 'raiz', rule: 'UNDECLARED' }];
  checkShape(payload, SHAPE, '', fail);
  if (errors.length) return errors;

  const found = components(payload);
  for (const c of found) if (!filled(c.source_id)) fail(c.at, 'SOURCE_MISSING');
  const registry = payload.sourceRegistry ?? [];

  if (payload.catalog?.demo_only === true) {
    for (const c of found) if (filled(c.source_id) && c.source_id !== DEMO_SOURCE) fail(c.at, 'DEMO_SOURCE');
    registry.forEach((s, i) => { if (s.id !== DEMO_SOURCE) fail(`sourceRegistry[${i + 1}]`, 'DEMO_SOURCE'); });
    return errors;
  }
  if (!validPolicy(policy, 'html')) { fail('raiz', 'POLICY'); return errors; }
  if (!filled(payload.catalog?.version)) fail('catalog.version','POLICY');
  const { decisions, editions } = policy;
  checkRegistry(registry, policy, found, fail);
  const shared = SHARED_COMPONENTS.map(x => ({ ...x, at: `${x.source_id}.${x.component}` }));
  const released = checkComponents([...found, ...shared], decisions, editions, registryCredit(registry), fail);
  // Uma única autorização vincula dados, os ativos e o HTML para este destino.
  if (requireAuthorization && !matchingApproval(payload,policy,released,artifact)) fail('raiz','AUTHORIZATION');
  return errors;
}

export function assertPublishable(payload, policy = null, options = {}) {
  refuse(checkPayload(payload, policy, options));
}

function refuse(errors) {
  if (!errors.length) return;
  const shown = errors.slice(0, 20).map(e => `[${e.rule}] ${e.at}`).join('\n');
  throw new Error(`Edição recusada, nada foi gerado (${errors.length}).\n${shown}\nConsulte docs/licensing/CURATION.md.`);
}

// Verifica a seção de dados e, quando autorizado, o digest de todo o HTML.
export function assertOutput(html, payload, expectedSha = null) {
  const parts = html.split('window.__ATLAS_DATA__=');
  if (parts.length !== 2 || !parts[0].endsWith('<script>') || !parts[1].startsWith(serializePayload(payload) + ';</script>') ||
      (expectedSha !== null && sha256(html)!==expectedSha)) {
    throw new Error('[OUTPUT] O HTML não corresponde ao conteúdo aprovado.');
  }
}

// Dados de uma edição no arquivo único (#92), na forma em que a página os lê.
export const serializeFiles = files => JSON.stringify(Object.fromEntries(files)).replace(/</g, '\\u003c');
export function assertEmbedded(html, files) {
  const parts = html.split('window.__ATLAS_FILES__=');
  if (parts.length !== 2 || !parts[0].endsWith('<script>') || !parts[1].startsWith(serializeFiles(files) + ';\n')) {
    throw new Error('[OUTPUT] Os dados embutidos não correspondem ao conteúdo aprovado.');
  }
}

// ---- Saída web (#117): página sem observações e os artefatos de data-artifacts.mjs ao lado ----
const ID = /^[a-z][a-z0-9_-]*$/, SHA = /^[0-9a-f]{64}$/, VERSION = /^\d+\.\d+\.\d+$/, DAY = /^\d{4}-\d{2}-\d{2}$/, DOI = /^10\.\d{4,9}\/\S+$/;
const PART = /^(metadata|observations)\/[a-z0-9_-]+\.json$/;
export const WEB_FILE = /^([a-z][a-z0-9_-]*)\/(catalog\.json|(?:metadata|observations)\/[a-z0-9_-]+\.json)$/;
// Chaves livres dos artefatos: a posição do erro usa a ordem, e não o nome.
const keyed = (key, item) => ({ ...map(key, item), unnamed: true });
const USES = new Set(['table', 'layer', 'detail', 'context', 'sites']);
const MEASURES = new Set(['reported_site_production', 'nominal_site_capacity']);
const nothing = list(null), ref = { source_id: ID, edition_id: ID }, range = { start: DAY, end: DAY };

// Só identidade de temas e etapas. Uma observação na página é campo não previsto.
const SHELL = {
  catalog: SHAPE.catalog, countries: SHAPE.countries, sourceRegistry: SHAPE.sourceRegistry,
  resources: list({ id: T, label: T, family: T, hue: N, description: T, context: nothing,
    stages: list({ id: T, label: T, stage_type: T, metric: T }) }),
  nationalDetails: map(ISO, null), auditFindings: nothing, comparabilityAudits: nothing, photos: nothing,
  globalContext: { version: T, entries: nothing }, industrialEvidence: { version: T, entries: nothing }
};
const SERIES = { series_id: ID, theme_id: ID, indicator_id: ID, definition_version: VERSION, product: T, process: T, unit: T, basis: T,
  universe: T, frequency: T, calendar: T, dimensions: list(ID), operations: list({ operation: ID, allowed: B, reason: T }) };
const SOURCE = { ...ref, product_id: ID, publisher: T, role: T, url: T, accessed_at: DAY, locator: T, coverage: T,
  rights: list({ component: ID, rights_id: T }) };
const METHODS = list({ method_id: ID, version: VERSION, operation: T, factor: N, input_unit: T, output_unit: T, precision: N, tolerance: N, missing: T });
const EVIDENCE = list({ evidence_id: ID, ...ref, theme_id: ID, series_id: { nullable: ID }, decision: T, reason: T });
const operand = { indicator: T, value: N, unit: T };
const ARTIFACT = {
  releases: { active: { nullable: ID }, releases: keyed(ID, { catalog_sha256: SHA, withdrawn: DAY }) },
  catalog: { contract_version: VERSION, converter_version: VERSION, packages: list({ package_id: ID, version: VERSION, manifest_sha256: SHA }),
    artifacts: keyed(PART, SHA),
    publishers: list({ source_id: ID, publisher_type: ID, publisher_territory: { nullable: ISO } }),
    data: { state: T, use: T, date: { nullable: DAY }, doi: { nullable: DOI }, selections: list({ id: ID, label: T, as: T, series_id: ID, ...ref, package_id: ID, theme_id: ID, indicator_id: ID,
      measure_type: T, coordinate_source: ref, resource_id: ID, stage_id: ID, stage_type: ID, unit: T, dimensions: keyed(ID, T),
      period: { mode: T, ...range }, periods: list(range), use: T }) } },
  // `notes` fica de fora: são anotações internas da curadoria.
  metadata: { series: SERIES, source: SOURCE, methods: METHODS, evidence: EVIDENCE, credits: list({ ...ref, component: ID, text: T, note: T }),
    rights: list({ id: T, ...ref, component: ID, estado: T, license_id: T, license_url: T, verified_at: T, redistribution_allowed: B,
      commercial_use_allowed: B, derivatives_allowed: B, attribution_required: B, evidence_url: T }) },
  observations: { package_id: ID, series: list(SERIES), sources: list(SOURCE), methods: METHODS, evidence: EVIDENCE,
    observations: list({ series_id: ID, ...ref, entity: { kind: T, id: T, origin: T, destination: T, direction: T, classification: T, revision: T, product_code: T },
      ...range, dimensions: keyed(ID, T), original_value: N, original_unit: T, status: T, flag: T, reason: T, origin: T, revision_state: T,
      transformation: { nullable: { method_id: ID, version: VERSION, value: N, operands: { numerator: operand, denominator: operand } } },
      correction: { nullable: { previous_version: VERSION, previous_value: N, previous_status: T, reason: T } }, evidence_id: { nullable: ID } }),
    entities: list({ kind: T, id: T, name: T, mappable: B, history: list({ from: DAY, to: { nullable: DAY }, operator: T, territory: ISO,
      latitude: N, longitude: N, precision: T }) }) }
};
const REQUIRED = { releases: ['active', 'releases'], catalog: Object.keys(ARTIFACT.catalog), metadata: Object.keys(ARTIFACT.metadata), observations: Object.keys(ARTIFACT.observations) };

// Lê os textos e confere nomes e campos. As posições usam a ordem em `files`, nunca o nome recebido.
function readArtifacts(files, fail) {
  const editions = new Map();
  let releases = null, index = 0;
  for (const [name, text] of files) {
    const at = `arquivo[${++index}]`, [, id, inner] = (typeof name === 'string' && WEB_FILE.exec(name)) || [];
    if (name !== 'releases.json' && !id) { fail(at, 'UNDECLARED'); continue; }
    let value;
    try { value = JSON.parse(text); } catch { /* recusado abaixo */ }
    // Só a forma gravada pelo gerador: chave repetida ou texto a mais não apareceria depois da leitura.
    if (!object(value) || JSON.stringify(value) + '\n' !== text) { fail(at, 'ARTIFACTS'); continue; }
    const kind = id ? inner.split(/[/.]/)[0] : 'releases';
    checkShape(value, ARTIFACT[kind], at, fail);
    if (REQUIRED[kind].some(k => !Object.hasOwn(value, k)) || (kind === 'catalog' && ['state', 'use', 'date', 'doi', 'selections'].some(k => value.data?.[k] === undefined))) fail(at, 'UNDECLARED');
    if (!id) { releases = value; continue; }
    if (!editions.has(id)) editions.set(id, new Map());
    editions.get(id).set(inner, { at, value, sha256: sha256(text) });
  }
  return { releases, editions };
}

// Índice, catálogo e arquivos precisam se corresponder, sem falta nem sobra. Devolve as edições ativas.
function linkArtifacts({ releases: list, editions }, fail) {
  if (!list) { fail('releases.json', 'ARTIFACTS'); return []; }
  const { active: opening, releases } = list;
  if (opening !== null && (!Object.hasOwn(releases, opening) || releases[opening].withdrawn !== undefined)) fail('releases.json', 'ARTIFACTS');
  const active = [];
  for (const [id, parts] of editions) {
    if (!Object.hasOwn(releases, id) || releases[id].withdrawn !== undefined) fail([...parts.values()][0].at, 'ARTIFACTS');
  }
  Object.keys(releases).forEach((id, i) => {
    const at = `edição[${i + 1}]`, entry = releases[id], parts = editions.get(id), catalog = parts?.get('catalog.json');
    if (entry.withdrawn !== undefined) { if (!date(entry.withdrawn) || Object.keys(entry).length > 1) fail(at, 'ARTIFACTS'); return; }
    if (!catalog || catalog.sha256 !== entry.catalog_sha256) { fail(at, 'ARTIFACTS'); return; }
    const { artifacts, data: { state: declared, use, selections, date: decided, doi }, packages, publishers, contract_version, converter_version } = catalog.value, owners = new Map();
    const names = [...parts.keys()].filter(name => name !== 'catalog.json');
    if (!isDeepStrictEqual(new Set(names), new Set(Object.keys(artifacts))) ||
        names.some(name => artifacts[name] !== parts.get(name).sha256)) fail(at, 'ARTIFACTS');
    if (!selections.length || !unique(selections, s => s.id) || !unique(packages, p => p.package_id)) fail(catalog.at, 'ARTIFACTS');
    // Data, publicadores e créditos existem a partir do contrato 0.3.0. Edição sem data é anterior e só pode ser fictícia.
    if (converter_version !== CONVERTER_VERSION || (decided !== null) !== RELEASE_CONTRACTS.includes(contract_version)) fail(catalog.at, 'ARTIFACTS');
    if (decided === null ? doi !== null : !date(decided) || !unique(publishers, p => p.source_id) ||
        !sameItems(publishers.map(p => p.source_id), selections.filter(s => s.as === 'detail').map(s => s.source_id))) fail(catalog.at, 'ARTIFACTS');
    selections.forEach((s, j) => {
      const where = `${catalog.at}.data.selections[${j + 1}]`, key = artifactKey(s), known = owners.get(key);
      const metadata = parts.get(`metadata/${key}.json`), observations = parts.get(`observations/${key}.json`);
      if (['id', 'label', 'as', 'series_id', 'source_id', 'edition_id', 'package_id'].some(k => !filled(s[k])) ||
          !USES.has(s.as) || (s.as === 'sites' ? !MEASURES.has(s.measure_type) : s.measure_type !== undefined || s.coordinate_source !== undefined) || (s.as === 'layer' && ['resource_id', 'stage_id', 'stage_type'].some(k => !filled(s[k]))) ||
          !packages.some(p => p.package_id === s.package_id) || !metadata || !observations ||
          (known && ['series_id', 'source_id', 'edition_id', 'package_id'].some(k => known.of[k] !== s[k]))) { fail(where, 'ARTIFACTS'); return; }
      if (known) known.selections.push(s);
      else owners.set(key, { of: s, selections: [s], metadata, observations });
    });
    if (names.length !== owners.size * 2) fail(at, 'ARTIFACTS');
    active.push({ at, id, selections, decided, contract_version, declared, use, slices: [...owners.values()], data_sha256: catalog.sha256 });
  });
  return active;
}

const entityKey = x => JSON.stringify([x.kind, x.id]);
const sameItems = (a, b) => isDeepStrictEqual(new Set(a), new Set(b));

// Tudo o que está nos dois arquivos de uma série pertence à série, à fonte e ao pacote do catálogo.
// O que o catálogo anuncia de cada seleção precisa existir na série e nas observações.
function checkSlice({ of, selections, metadata, observations }, { decided, contract_version }, fail) {
  const m = metadata.value, o = observations.value;
  const sameSource = x => x.source_id === of.source_id && x.edition_id === of.edition_id;
  const sameSeries = x => x.series_id === of.series_id;
  const cited = new Set(o.observations.map(x => x.evidence_id));
  const evidence = x => sameSource(x) && (x.series_id === null ? x.theme_id === m.series.theme_id : sameSeries(x)) &&
    (x.decision !== 'supports_value' || cited.has(x.evidence_id));
  if (!sameSeries(m.series) || !sameSource(m.source) || !m.evidence.every(evidence) || !unique(m.evidence, e => e.evidence_id) ||
      !m.source.rights?.length || !unique(m.rights, r => r.id) ||
      !m.source.rights.every(link => m.rights.some(r => r.id === link.rights_id && r.component === link.component && sameSource(r)))) fail(metadata.at, 'ARTIFACTS');
  if (o.package_id !== of.package_id || !isDeepStrictEqual(o.series, [m.series]) || !isDeepStrictEqual(o.sources, [m.source]) ||
      !isDeepStrictEqual(o.methods, m.methods) || !isDeepStrictEqual(o.evidence, m.evidence) ||
      !o.observations.every(x => sameSeries(x) && sameSource(x)) ||
      !unique(o.entities, entityKey) || !unique(m.methods, x => JSON.stringify([x.method_id, x.version])) || !o.observations.every(x => object(x.entity) && pureEntity(x.entity) && sameItems(Object.keys(x.dimensions ?? {}), m.series.dimensions ?? [])) ||
      !unique(o.observations, x => observationKey({ ...x, dimensions: x.dimensions ?? {} })) || !o.entities.every(e => (e.kind === 'site' || e.history === undefined) && inForce(e, o.observations)) ||
      !sameItems(o.entities.map(entityKey), o.observations.filter(x => x.entity?.kind !== 'flow').map(x => entityKey(x.entity ?? {}))) ||
      !sameItems(m.methods.map(x => x.method_id), o.observations.filter(x => x.transformation).map(x => x.transformation.method_id))) {
    fail(observations.at, 'ARTIFACTS');
  }
  // Cada escolha é refeita sobre o arquivo: as datas anunciadas aparecem nela, e nenhum registro fica fora de todas.
  const cuts = selections.map(s => cut(o, s)), all = cuts.flat(), day = x => `${x?.start}/${x?.end}`;
  const announced = (s, i) => {
    const rows = cuts[i], shown = rows.some(hasValue) ? rows.filter(hasValue) : rows;
    return rows.length && s.unit === m.series.unit && s.theme_id === m.series.theme_id && s.indicator_id === m.series.indicator_id &&
      sameItems((s.periods ?? []).map(day), shown.map(day)) && (s.as !== 'layer' || s.resource_id === s.theme_id);
  };
  if (!selections.every(announced)) fail(metadata.at, 'ARTIFACTS');
  if (!o.observations.every(x => all.includes(x))) fail(observations.at, 'ARTIFACTS');
  // Além dos vínculos da fonte, só o direito das coordenadas que saem, e um crédito para cada fonte.
  const points = coordinateSources(selections, o);
  const linked = m.source.rights?.map(link => link.rights_id) ?? [], extra = m.rights.filter(r => !linked.includes(r.id));
  const expected = decided === null ? [] : [triple({ ...of, component: 'values' }), ...points.map(p => triple({ ...p, component: 'coordinates' }))];
  if (extra.some(r => r.component !== 'coordinates' || !points.some(p => pair(p) === pair(r))) ||
      points.some(p => !m.rights.some(r => r.component === 'coordinates' && pair(r) === pair(p))) ||
      !unique(m.credits, triple) || !sameItems(m.credits.map(triple), expected) || !m.credits.every(c => filled(c.text))) fail(metadata.at, 'ARTIFACTS');
  // Nota do indicador: só no crédito dos valores e a partir do 0.4.0, que a exige quando há valor transformado.
  const notes = hasNotes(contract_version), altered = o.observations.some(x => x.transformation);
  if (m.credits.some(c => (c.note !== undefined ? !notes || c.component !== 'values' || !filled(c.note) : notes && altered && c.component === 'values'))) fail(metadata.at, 'ARTIFACTS');
}

function cut(part, { series_id, source_id, edition_id, dimensions, period }) {
  try { const { rows, totals } = selectSlice(part, { series_id, source_id, edition_id, dimensions, period }); return [...rows, ...totals]; }
  catch { return []; }
}

const located = stretch => ['latitude', 'longitude', 'precision'].some(k => stretch[k] != null);
const inForce = (entity, rows) => { const used = new Set(rows.filter(x => entityKey(x.entity ?? {}) === entityKey(entity)).map(x => siteAt(entity, x)));
  return (entity.history ?? []).every(h => used.has(h)); };

// Fluxo não tem `id`, e as demais entidades não têm campos de fluxo.
const pureEntity = e => (e.kind === 'flow' ? e.id === undefined : Object.keys(e).every(k => ['kind', 'id'].includes(k)));
const admitsPoints = (part, s) => { try { return admit(selectSlice(part, s), 'points').allowed; } catch { return false; } };

// Fontes das coordenadas de um trecho do histórico: as das ofertas que a série admite como pontos, com um valor em vigor nele.
function pointsOf(entity, stretch, selections, part) {
  const shown = selections.filter(s => s.as === 'sites' && admitsPoints(part, s) &&
    cut(part, s).some(x => entityKey(x.entity) === entityKey(entity) && hasValue(x) && siteAt(entity, x) === stretch));
  return [...new Map(shown.map(({ coordinate_source: c }) => [pair(c ?? {}), c ?? {}])).values()];
}
const coordinateSources = (selections, part) => [...new Map(part.entities.flatMap(e => (e.history ?? []).filter(located)
  .flatMap(h => pointsOf(e, h, selections, part))).filter(c => filled(c.source_id)).map(c => [pair(c), c])).values()];

// Os textos da série seguem a decisão dos valores. Coordenadas têm fonte própria, declarada na seleção.
function sliceComponents({ selections, metadata, observations }) {
  const { source, credits } = metadata.value, own = { source_id: source.source_id, edition_id: source.edition_id };
  const found = ['values', ...source.rights.map(r => r.component)].filter((x, i, all) => all.indexOf(x) === i)
    .map(component => ({ at: metadata.at, component, ...own, source, credits }));
  observations.value.entities.forEach((entity, i) => {
    (entity.history ?? []).forEach((stretch, j) => {
      if (!located(stretch)) return;
      const sources = pointsOf(entity, stretch, selections, observations.value);
      for (const c of sources.length ? sources : [{}]) {
        found.push({ at: `${observations.at}.entities[${i + 1}].history[${j + 1}]`, component: 'coordinates', source_id: c.source_id, edition_id: c.edition_id, credits });
      }
    });
  });
  return found;
}

// Uso refeito dos direitos que acompanham os arquivos. Quem chama compara esses direitos com a decisão vigente.
function checkUse(edition, fail) {
  const uses = edition.slices.map(({ selections, metadata }) => {
    const expected = useOf(metadata.value.rights);
    if (selections.some(s => s.use !== expected)) fail(edition.at, 'USE');
    return expected;
  });
  const expected = uses.includes('noncommercial') ? 'noncommercial' : 'open';
  if (edition.use !== expected) fail(edition.at, 'USE');
  return expected;
}

const fictional = url => http(url) && /\.invalid\.?$/.test(new URL(url).hostname);

// Resumos que a autorização web registra por edição, com o uso quando ele não é aberto. `data_sha256` é o resumo do catálogo, que lista o de cada arquivo.
export function webDigests(shell, files) {
  return [...files].flatMap(([name, text]) => (WEB_FILE.exec(name)?.[2] === 'catalog.json'
    ? [{ release_id: WEB_FILE.exec(name)[1], payload_sha256: payloadDigest(shell), data_sha256: sha256(text),
      ...(JSON.parse(text).data?.use === 'noncommercial' ? { use: 'noncommercial' } : {}) }] : []));
}

// shell: conteúdo embutido na página (buildShell). files: Map caminho → texto (buildArtifacts).
// artifact: { assets_sha256, html_sha256 } da página montada. Sem ele, só passa a demonstração ou a prévia.
// target: `html` para o arquivo único com os mesmos dados embutidos (#92), que leva uma só edição, aberta, e pede autorização própria.
export function checkWebOutput({ shell: page, files, policy = null, requireAuthorization = true, artifact = null, target = WEB_TARGET } = {}) {
  const errors = [];
  const fail = (at, rule) => errors.push({ at, rule });
  const portable = target === PORTABLE_TARGET;
  if (!portable && target !== WEB_TARGET) return [{ at: 'raiz', rule: 'POLICY' }];
  // Confere o que será embutido: a serialização troca `undefined` em lista por nulo, que é recusado.
  let shell = null;
  try { shell = JSON.parse(JSON.stringify(page)); } catch { /* recusado abaixo */ }
  if (!object(shell)) return [{ at: 'raiz', rule: 'UNDECLARED' }];
  if (!(files instanceof Map)) return [{ at: 'arquivos', rule: 'UNDECLARED' }];
  checkShape(shell, SHELL, '', fail);
  if (!Array.isArray(shell.resources) || !shell.resources.length || !shell.resources.every(r => r?.stages?.length)) fail('resources', 'UNDECLARED');
  const read = readArtifacts(files, fail);
  if (errors.length) return errors;
  const active = linkArtifacts(read, fail);
  if (portable && (Object.keys(read.releases.releases).length !== 1 || read.releases.active === null)) fail('releases.json', 'ARTIFACTS');
  if (errors.length) return errors;
  active.forEach(e => e.slices.forEach(x => checkSlice(x, e, fail)));
  if (errors.length) return errors;

  // A etapa da página não declara fonte: ela precisa existir em uma edição ativa, onde a fonte é conferida.
  const offered = new Set(active.flatMap(e => e.selections.filter(s => s.as === 'layer').map(s => JSON.stringify([s.resource_id, s.stage_id, s.indicator_id, s.stage_type]))));
  (shell.resources ?? []).forEach((r, i) => (r.stages ?? []).forEach((s, j) => {
    if (!offered.has(JSON.stringify([r.id, s.id, s.metric, s.stage_type]))) fail(`resources[${i + 1}].stages[${j + 1}]`, 'SOURCE_MISSING');
  }));
  if (!active.length) fail('releases.json', 'SOURCE_MISSING');
  // O estado da edição precisa ser o que a página declara: dele dependem os avisos de dados fictícios e as citações.
  const expected = { true: 'synthetic', false: 'scientific' }[shell.catalog?.demo_only];
  for (const e of active) if (!expected || e.declared !== expected) fail(e.at, 'STATE');
  const parts = active.map(e => ({ ...e, found: e.slices.flatMap(sliceComponents) }));
  for (const c of parts.flatMap(e => e.found)) if (!filled(c.source_id)) fail(c.at, 'SOURCE_MISSING');
  const registry = shell.sourceRegistry ?? [];

  const uses = new Map(active.map(e => [e.id, checkUse(e, fail)]));
  // O site abre a edição aberta. A não comercial é aberta por escolha ou por link (#8).
  if (uses.get(read.releases.active) === 'noncommercial') fail('releases.json', 'USE');

  if (shell.catalog?.demo_only === true) {
    registry.forEach((s, i) => { if (s.id !== DEMO_SOURCE) fail(`sourceRegistry[${i + 1}]`, 'DEMO_SOURCE'); });
    for (const { metadata: { at, value } } of active.flatMap(e => e.slices)) {
      // O contrato de pacotes reserva `.invalid` às fontes fictícias.
      if (!fictional(value.source.url)) fail(at, 'DEMO_SOURCE');
      if (!value.rights.some(r => r.component === 'values') || !value.rights.every(usable) || blockedComponents([value.source], value.rights).length) fail(at, 'RIGHTS');
    }
    return errors;
  }
  if (!validPolicy(policy, target)) { fail('raiz', 'POLICY'); return errors; }
  if (!filled(shell.catalog?.version)) fail('catalog.version', 'POLICY');
  const { decisions, editions } = policy, onPage = [];
  const current = right => { const { notes, ...rest } = decisions.find(d => d.id === right) ?? {}; return rest; };
  checkRegistry(registry, policy, onPage, fail);
  onPage.push(...SHARED_COMPONENTS.map(x => ({ ...x, at: `${x.source_id}.${x.component}` })));
  const common = checkComponents(onPage, decisions, editions, registryCredit(registry), fail);
  for (const edition of parts) {
    // A seleção registrada (0.3.0), que traz a data, é obrigatória na edição científica.
    if (edition.decided === null) fail(edition.at, 'ARTIFACTS');
    const use = uses.get(edition.id), allow = { allowNoncommercial: !portable && use === 'noncommercial' };
    for (const { metadata: { at, value } } of edition.slices) {
      if (fictional(value.source.url)) fail(at, 'DEMO_SOURCE');
      // O arquivo leva a decisão vigente, e não uma cópia antiga dela.
      if (blockedComponents([value.source], decisions, allow).length ||
          !value.rights.every(r => isDeepStrictEqual(r, current(r.id)))) fail(at, 'RIGHTS');
    }
    // O crédito é o texto pronto dos metadados. O dos valores pede também a identificação da fonte.
    const credited = ({ source, credits, source_id, edition_id }) => (!source || (filled(source.publisher) && filled(source.locator) && http(source.url))) &&
      credits.some(c => c.component === (source ? 'values' : 'coordinates') && c.source_id === source_id && c.edition_id === edition_id && filled(c.text));
    const released = checkComponents(edition.found, decisions, editions, credited, fail, allow);
    const approved = artifact && policy.authorizations.some(a => a.release_id === edition.id && a.data_sha256 === edition.data_sha256 &&
      (a.use === 'noncommercial') === (use === 'noncommercial') &&
      a.payload_sha256 === payloadDigest(shell) && a.assets_sha256 === artifact.assets_sha256 && a.html_sha256 === artifact.html_sha256 &&
      [...common, ...released].every(right => a.rights_ids.includes(right)));
    if (requireAuthorization && !approved) fail(edition.at, 'AUTHORIZATION');
  }
  return errors;
}

export const assertWebPublishable = output => refuse(checkWebOutput(output));
