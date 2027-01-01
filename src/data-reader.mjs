// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: leitura de uma edição sobre os artefatos de data-artifacts.mjs. Serve à web e não usa o sistema de arquivos.
// Contrato em docs/DATA-READ-CONTRACT.md. Os erros trazem código e nunca valores nem caminhos.
import { convertEdition, CONVERTER_VERSION } from './package-converter.mjs';
import { SliceError } from './slice.mjs';

export const READER_VERSION = '0.2.0';
export const artifactKey = ({ series_id, source_id, edition_id }) => `${series_id}--${source_id}--${edition_id}`;
const PARTS = ['series', 'sources', 'observations', 'entities', 'methods', 'evidence'];

export class ReadError extends Error {
  constructor(code, message, extra = {}) { super(`[${code}] ${message}`); this.code = code; Object.assign(this, extra); }
}

// Cada fonte da série traz só os trechos que usa do histórico da instalação. Reúne os trechos, com coordenadas quando houver.
function mergeSites(entities) {
  const merged = new Map();
  for (const e of entities) {
    const key = JSON.stringify([e.kind, e.id]), known = merged.get(key);
    if (!known || e.kind !== 'site') { merged.set(key, e); continue; }
    const history = new Map(known.history.map(h => [h.from, h]));
    for (const h of e.history) if ((history.get(h.from)?.latitude ?? null) === null) history.set(h.from, h);
    merged.set(key, { ...e, history: [...history.values()] });
  }
  return [...merged.values()];
}

async function digest(text) {
  // O navegador só oferece o cálculo em HTTPS e em localhost.
  if (!globalThis.crypto?.subtle) throw new ReadError('INSECURE', 'A leitura precisa de conexão segura.');
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// fetchText(caminho, { sha256, fresh, signal }) devolve o texto do artefato ou rejeita. O índice vai sem sha256, e fresh pede
// que o transporte ignore a cópia que guarda. store (#88), opcional, guarda os textos conferidos: get, set e keep.
// state, opcional: o que a página declara, `synthetic` ou `scientific`. Edição do outro estado é recusada em toda leitura (#74).
// embedded: os dados estão no mesmo arquivo da página (#92). O resumo também está, e por isso só acusa arquivo corrompido. Se o
// navegador não oferecer o cálculo ao abrir o arquivo do computador, a leitura segue sem ele.
export function createReader({ fetchText, store = null, state = null, embedded = false }) {
  const intact = async (text, sha256) => (embedded && !globalThis.crypto?.subtle) || await digest(text) === sha256;
  const proceed = signal => { if (signal?.aborted) throw new ReadError('ABORTED', 'Leitura cancelada.'); };
  async function load(file, options) {
    proceed(options.signal);
    let text;
    try { text = await fetchText(file, options); }
    catch { proceed(options.signal); throw new ReadError('UNAVAILABLE', 'Não foi possível acessar os dados.'); }
    proceed(options.signal);
    return text;
  }
  // Edição, nome e resumo identificam a cópia. O texto é interpretado a cada uso, para ninguém alterar o que está guardado.
  async function checked(release_id, name, sha256, signal) {
    const key = `${name}|${sha256}`, kept = store?.get(release_id, key);
    if (kept !== undefined) return JSON.parse(kept);
    const file = `${release_id}/${name}`;
    let text = await load(file, { sha256, signal });
    if (!await intact(text, sha256)) {
      // O navegador pode ter guardado outra versão do arquivo.
      text = await load(file, { sha256, signal, fresh: true });
      if (!await intact(text, sha256)) throw new ReadError('INTEGRITY', 'Os dados não correspondem ao resumo da edição.');
    }
    proceed(signal);
    store?.set(release_id, key, text);
    return JSON.parse(text);
  }
  // Consultado a cada leitura: uma edição retirada não pode sair da memória.
  async function editions(signal) {
    const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
    let list;
    try { list = JSON.parse(await load('releases.json', { signal })); }
    catch (error) { if (error instanceof ReadError) throw error; }
    if (!plain(list) || !plain(list.releases) || !Object.values(list.releases).every(plain) ||
      list.active !== null && !Object.hasOwn(list.releases, list.active)) throw new ReadError('INTEGRITY', 'O índice das edições é inválido.');
    store?.keep(Object.keys(list.releases).filter(id => !list.releases[id].withdrawn));
    return list;
  }
  async function open(release_id, signal) {
    const { releases } = await editions(signal);
    if (!Object.hasOwn(releases, release_id)) throw new ReadError('RELEASE_UNKNOWN', 'Edição desconhecida.');
    const entry = releases[release_id];
    if (entry.withdrawn) throw new ReadError('WITHDRAWN', 'Edição retirada.', { date: entry.withdrawn });
    const catalog = await checked(release_id, 'catalog.json', entry.catalog_sha256, signal);
    // Página e dados de gerações diferentes: os avisos da página não valem para eles.
    if (state !== null && catalog.data.state !== state) throw new ReadError('INTEGRITY', 'O estado da edição não é o da página.');
    const file = async name => {
      if (!Object.hasOwn(catalog.artifacts, name)) throw new ReadError('INTEGRITY', 'Artefato ausente do catálogo.');
      return checked(release_id, name, catalog.artifacts[name], signal);
    };
    // `used` limita os pacotes da resposta aos que ela usou.
    const envelope = (data, used) => ({ release_id, reader_version: READER_VERSION, contract_version: catalog.contract_version,
      converter_version: catalog.converter_version,
      packages: used ? catalog.packages.filter(p => used.includes(p.package_id)) : catalog.packages, data });
    return { catalog, file, envelope };
  }
  const offered = (catalog, item) => catalog.data.selections.filter(s =>
    ['series_id', 'source_id', 'edition_id'].every(k => s[k] === item[k]));
  const slice = dimensions => JSON.stringify(Object.entries(dimensions ?? {}).sort());
  const span = period => (period?.mode === 'common' ? `${period.start}/${period.end}` : period?.mode);
  // A escolha registrada que corresponde ao pedido. A tabela acompanha qualquer destino oferecido.
  function match(catalog, item) {
    const found = offered(catalog, item);
    if (!found.length) refuse(catalog, item);
    const narrow = (list, test, code, message) => {
      const kept = list.filter(test);
      if (!kept.length) throw new SliceError(code, message);
      return kept;
    };
    const same = narrow(found, s => item.as === 'table' || s.as === item.as, 'SELECTION', 'A edição não oferece esse destino.');
    const cut = narrow(same, s => slice(s.dimensions) === slice(item.dimensions), 'DIMENSION_CHOICE', 'A edição não oferece essas dimensões.');
    return narrow(cut, s => span(s.period) === span(item.period), 'PERIOD_CHOICE', 'A edição não oferece esse período.')[0];
  }
  const refuse = (catalog, item) => {
    const known = catalog.data.selections.some(s => s.series_id === item.series_id);
    throw new SliceError(known ? 'SOURCE_CHOICE' : 'SERIES', 'A edição não oferece essa série, fonte ou edição de fonte.');
  };

  // signal, opcional, cancela a leitura, que rejeita com ABORTED.
  return {
    async releases({ signal } = {}) {
      const { active, releases } = await editions(signal);
      return { reader_version: READER_VERSION, data: { active, releases: Object.entries(releases).map(([release_id, { withdrawn }]) =>
        ({ release_id, ...(withdrawn ? { withdrawn } : {}) })) } };
    },
    async catalog(release_id, { signal } = {}) {
      const { catalog, envelope } = await open(release_id, signal);
      return envelope(catalog.data);
    },
    async metadata(release_id, series_id, source_id, edition_id, { signal } = {}) {
      const { catalog, file, envelope } = await open(release_id, signal), item = { series_id, source_id, edition_id };
      const found = offered(catalog, item);
      if (!found.length) refuse(catalog, item);
      return envelope(await file(`metadata/${artifactKey(item)}.json`), [found[0].package_id]);
    },
    async read(release_id, selection, { signal } = {}) {
      const { catalog, file, envelope } = await open(release_id, signal);
      if (catalog.converter_version !== CONVERTER_VERSION) throw new ReadError('CONVERTER', 'A edição pede outra versão do conversor.');
      if (!Array.isArray(selection) || !selection.every(x => x !== null && typeof x === 'object' && x.dimensions !== null)) {
        throw new SliceError('SELECTION', 'Informe a lista de seleções.');
      }
      const used = [];
      // Fonte das coordenadas e tipo de medida são os da edição, nunca os de quem chama.
      const wanted = selection.map(item => {
        const { package_id, measure_type, coordinate_source } = match(catalog, item);
        used.push(package_id);
        if (item.as !== 'sites') return item;
        return { ...item, measure_type, coordinate_source };
      });
      const keys = [...new Set(selection.map(artifactKey))];
      const slices = await Promise.all(keys.map(k => file(`observations/${k}.json`)));
      // Um pacote por série: a mesma instalação pode ter coordenadas numa série e não ter em outra.
      const packages = new Map();
      for (const part of slices) {
        const id = part.series[0].series_id, pkg = packages.get(id) ?? Object.fromEntries(PARTS.map(p => [p, []]));
        for (const name of PARTS) {
          const seen = new Set(pkg[name].map(x => JSON.stringify(x)));
          pkg[name].push(...part[name].filter(x => !seen.has(JSON.stringify(x))));
        }
        pkg.entities = mergeSites(pkg.entities);
        packages.set(id, pkg);
      }
      const legacy = catalog.data.selections.filter(s => s.stage_id).map(s => [s.resource_id, s.stage_id, s.indicator_id, s.stage_type]);
      return envelope(convertEdition({ packages: [...packages.values()], selection: wanted, legacy, publishers: catalog.publishers }), used);
    }
  };
}
