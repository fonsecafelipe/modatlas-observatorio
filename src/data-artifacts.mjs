// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: separa uma edição em catálogo, metadados e observações. Só monta textos em memória.
// Quem grava é scripts/publish-web.mjs, depois da barreira. Pacote científico só passa com pedido expresso (#74).
import { createHash } from 'node:crypto';
import { blockedComponents, useOf } from './package-release.mjs';
import { legacyLayer } from './package-identity.mjs';
import { convertEdition, CONVERTER_VERSION } from './package-converter.mjs';
import { assertOffers, converterInputs } from './package-selection.mjs';
import { hasValue, selectSlice, siteAt } from './slice.mjs';
import { artifactKey, ReadError } from './data-reader.mjs';

const sha256 = text => createHash('sha256').update(text).digest('hex');
const encode = value => JSON.stringify(value) + '\n';
const sameSource = (a, b) => a.source_id === b.source_id && a.edition_id === b.edition_id;
const refuse = message => { throw new ReadError('BLOCKED', message); };

const rowsOf = (pkg, item) => { const { rows, totals } = selectSlice(pkg, item); return [...rows, ...totals]; };

// Datas que aparecem no recorte. Com valor, quando houver algum.
function periodsOf(rows) {
  const shown = rows.some(hasValue) ? rows.filter(hasValue) : rows;
  return [...new Map(shown.map(r => [r.start + r.end, { start: r.start, end: r.end }])).values()].sort((a, b) => (a.start < b.start ? -1 : 1));
}

// `offers` são as escolhas da mesma série, fonte e edição. Só saem os registros dos recortes oferecidos.
function parts(pkg, offers) {
  const [item] = offers;
  const series = pkg.series.find(s => s.series_id === item.series_id);
  const source = pkg.sources.find(s => sameSource(s, item));
  const chosen = new Set(offers.flatMap(x => rowsOf(pkg, x)));
  const observations = pkg.observations.filter(r => chosen.has(r));
  // A prova de um valor só sai com ele. Bloqueio e contexto continuam, porque as operações dependem deles.
  const cited = new Set(observations.map(r => r.evidence_id));
  const evidence = (pkg.evidence ?? []).filter(e => sameSource(e, item) && (e.decision !== 'supports_value' || cited.has(e.evidence_id)) &&
    (e.series_id === item.series_id || (e.series_id === null && e.theme_id === series.theme_id)));
  const methodIds = new Set(observations.filter(r => r.transformation).map(r => r.transformation.method_id));
  const methods = (pkg.methods ?? []).filter(m => methodIds.has(m.method_id));
  // Entidades na ordem do pacote, só as que aparecem no recorte. Fluxos não têm entidade própria.
  const used = new Set(observations.map(r => JSON.stringify([r.entity.kind, r.entity.id])));
  const entities = pkg.entities.filter(e => used.has(JSON.stringify([e.kind, e.id])));
  return { series, source, observations, entities, methods, evidence };
}

const located = e => e.kind === 'site' && (e.history ?? []).some(h => h.latitude !== null || h.longitude !== null);
const blank = h => ({ ...h, latitude: null, longitude: null, precision: null });
// Trechos do histórico em vigor nas linhas dadas.
const stretches = (entities, rows) => new Set(rows.filter(r => r.entity.kind === 'site')
  .map(r => siteAt(entities.find(e => e.kind === 'site' && e.id === r.entity.id), r)).filter(Boolean));

// Coordenadas têm fonte própria e direito próprio (componente `coordinates`).
function coordinatesAllowed({ source_id, edition_id } = {}, rights, allow) {
  const found = rights.filter(r => r.source_id === source_id && r.edition_id === edition_id && r.component === 'coordinates');
  return found.length === 1 &&
    !blockedComponents([{ source_id, edition_id, rights: [{ component: 'coordinates', rights_id: found[0].id }] }], rights, allow).length;
}

// O conversor precisa aceitar a oferta inteira, para o catálogo não anunciar o que a leitura recusa.
function validate(packages, offered, legacy, publishers) {
  try { convertEdition({ packages, selection: offered, legacy, publishers }); }
  catch (error) { throw typeof error.code === 'string' ? error : new ReadError('LAYER', 'A oferta não corresponde a uma camada.'); }
}

// A edição 0.3.0 traz a própria seleção. Nas anteriores, só fictícias, quem monta declara a oferta.
function artifactsOf({ index, packages, offered: declared, selection = null, doi = null }, rights, options) {
  const state = options.scientific ? 'scientific' : 'synthetic', allow = { allowNoncommercial: options.scientific && options.noncommercial };
  if (packages.some(p => p.state !== state)) refuse(`Esta saída só admite pacotes ${options.scientific ? 'científicos' : 'fictícios'}.`);
  if (options.scientific && !selection) refuse('A edição científica precisa da seleção registrada.');
  if (selection && declared) throw new ReadError('SELECTION', 'A edição já registra a sua seleção.');
  const { selection: offered, legacy, publishers } = selection ? converterInputs(selection, packages) : { selection: declared, ...options };
  validate(packages, offered, legacy, publishers);
  assertOffers(offered);
  const files = new Map(), selections = [];
  // Trechos cujas coordenadas cada oferta de pontos publica: só com fonte autorizada e só o que o conversor
  // mostra como ponto, porque a curadoria da série também pode barrar coordenadas.
  const pointed = new Map();
  for (const item of offered.filter(x => x.as === 'sites')) {
    const pkg = packages.find(p => p.series.some(s => s.series_id === item.series_id)), { entities, observations } = parts(pkg, [item]);
    // Sem fonte declarada, o conversor só aceita a oferta quando nenhum ponto aparece. As coordenadas são retiradas adiante.
    if (!item.coordinate_source || !entities.some(located)) continue;
    if (!coordinatesAllowed(item.coordinate_source, rights, allow)) refuse('Há coordenada sem permissão atual.');
    const shown = convertEdition({ packages, selection: [item], legacy, publishers }).industrialEvidence.some(x => x.latitude !== undefined);
    if (shown) pointed.set(item, stretches(entities, observations.filter(hasValue)));
  }
  for (const item of offered) {
    const owners = packages.filter(p => p.series.some(s => s.series_id === item.series_id));
    if (owners.length !== 1) throw new ReadError('SERIES', 'A série precisa existir em um único pacote.');
    const offers = offered.filter(x => x.series_id === item.series_id && sameSource(x, item));
    const { series, source, observations, methods, evidence, ...found } = parts(owners[0], offers);
    // Da instalação só saem os trechos em vigor nas linhas oferecidas. As coordenadas são as dos pontos desta mesma série.
    const used = stretches(found.entities, observations), open = new Set(offers.flatMap(x => [...pointed.get(x) ?? []]));
    const entities = found.entities.map(e => (e.kind !== 'site' ? e
      : { ...e, history: e.history.filter(h => used.has(h)).map(h => (open.has(h) ? h : blank(h))) }));
    if (!source) throw new ReadError('SOURCE_CHOICE', 'Fonte ou edição de fonte ausente do pacote.');
    if (blockedComponents([source], rights, allow).length) refuse('Há componente sem permissão atual.');
    const key = artifactKey(item);
    const match = item.as === 'layer' ? legacyLayer(series, legacy) : null;
    // As coordenadas publicadas levam o crédito e o direito da própria fonte.
    const points = offers.filter(x => pointed.has(x)).map(x => x.coordinate_source);
    const covers = x => (x.component === 'coordinates' ? points.some(p => sameSource(p, x)) : sameSource(source, x));
    const granted = [...source.rights.map(link => rights.find(r => r.id === link.rights_id)),
      ...rights.filter(r => r.component === 'coordinates' && covers(r))];
    // O uso é o do arquivo: ofertas da mesma série dividem os metadados, com os direitos da fonte e das coordenadas que saem.
    selections.push({ id: item.id, label: item.label, as: item.as, series_id: item.series_id, source_id: item.source_id,
      edition_id: item.edition_id, package_id: owners[0].package_id, theme_id: series.theme_id, indicator_id: series.indicator_id,
      ...(item.as === 'sites' ? { measure_type: item.measure_type, coordinate_source: item.coordinate_source } : {}),
      ...(match ? { resource_id: match[0], stage_id: match[1], stage_type: match[3] } : {}), unit: series.unit,
      dimensions: item.dimensions, period: item.period, periods: periodsOf(rowsOf(owners[0], item)), use: useOf(granted) });
    // Nos direitos, `notes` são anotações internas da curadoria. No crédito, são as notas dos indicadores: sai só a desta série.
    const published = [...new Set(granted)].map(({ notes, ...right }) => right);
    files.set(`metadata/${key}.json`, encode({ series, source, methods, evidence, rights: published,
      credits: (selection?.credits ?? []).filter(covers).map(({ notes, ...credit }) => {
        const note = notes?.find(n => n.series_id === series.series_id)?.text;
        return note === undefined ? credit : { ...credit, note };
      }) }));
    files.set(`observations/${key}.json`, encode({ package_id: owners[0].package_id,
      series: [series], sources: [source], observations, entities, methods, evidence }));
  }
  const artifacts = Object.fromEntries([...files].map(([name, text]) => [name, sha256(text)]));
  files.set('catalog.json', encode({ contract_version: index.contract_version, converter_version: index.converter_version,
    packages: index.packages, artifacts, publishers, data: { state, use: selections.some(s => s.use === 'noncommercial') ? 'noncommercial' : 'open', date: index.date ?? null, doi, selections } }));
  return files;
}

// releases: o que readRelease devolve. Edição sem seleção registrada recebe `offered`, e então valem `legacy` e `publishers`.
// active: ID da edição ativa. withdrawn: { release_id: data }.
// scientific: pedido expresso de edições científicas. Uma saída nunca mistura os dois estados.
// noncommercial: pedido expresso de fontes de uso não comercial (#8), só em edição científica.
export function buildArtifacts({ releases, rights, legacy = [], publishers = [], active = null, withdrawn = {}, scientific = false, noncommercial = false }) {
  const out = new Map(), list = {};
  for (const release of releases) {
    const id = release.index.release_id;
    if (Object.hasOwn(list, id)) throw new ReadError('SELECTION', 'Duas edições com o mesmo nome.');
    if (Object.hasOwn(withdrawn, id)) { list[id] = { withdrawn: withdrawn[id] }; continue; }
    if (release.index.converter_version !== CONVERTER_VERSION) throw new ReadError('CONVERTER', 'A edição pede outra versão do conversor.');
    const files = artifactsOf(release, rights, { legacy, publishers, scientific: scientific === true, noncommercial: noncommercial === true });
    list[id] = { catalog_sha256: sha256(files.get('catalog.json')) };
    for (const [name, text] of files) out.set(`${id}/${name}`, text);
  }
  // Os arquivos de uma edição retirada podem ter sido removidos: ela continua no índice, com a data.
  for (const [id, date] of Object.entries(withdrawn)) if (!Object.hasOwn(list, id)) list[id] = { withdrawn: date };
  if (active !== null && !Object.hasOwn(list, active)) throw new ReadError('RELEASE_UNKNOWN', 'A edição ativa não está entre as montadas.');
  if (active !== null && list[active].withdrawn) throw new ReadError('WITHDRAWN', 'Edição retirada não pode ser a ativa.', { date: list[active].withdrawn });
  out.set('releases.json', encode({ active, releases: list }));
  return out;
}
