// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #118: a seleção de camadas guardada na edição (selection.json, contrato 0.3.0) e o que o conversor precisa dela.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { convertEdition, CONVERTER_VERSION } from './package-converter.mjs';
import { artifactKey, ReadError } from './data-reader.mjs';

// Entradas de convertEdition. A métrica da camada é o indicador da série, que já está no pacote.
export function converterInputs({ selections, publishers }, packages) {
  const series = new Map(packages.flatMap(p => p.series).map(s => [s.series_id, s]));
  const legacy = selections.filter(x => x.layer).map(({ series_id, layer }) =>
    [layer.resource_id, layer.stage_id, series.get(series_id)?.indicator_id, layer.stage_type]);
  return { selection: selections.map(({ layer, ...item }) => item), publishers,
    // Repetições chegam ao conversor uma vez só, para que ele acuse a disputa pela camada.
    legacy: [...new Map(legacy.map(x => [JSON.stringify(x), x])).values()] };
}

// Conflitos entre escolhas que o conversor não vê. Vale ao gravar a edição e ao emitir os artefatos.
export function assertOffers(selections) {
  const points = new Map(), names = new Map();
  const single = (map, key, value, message) => {
    if (map.has(key) && map.get(key) !== value) throw new ReadError('SELECTION', message);
    map.set(key, value);
  };
  for (const x of selections) {
    single(names, artifactKey(x), JSON.stringify([x.series_id, x.source_id, x.edition_id]), 'Duas séries geram o mesmo nome de artefato.');
    // O período fica fora da chave: dois períodos pedidos podem trazer o mesmo ponto.
    if (x.as === 'sites') single(points, JSON.stringify([x.series_id, x.source_id, x.edition_id, Object.entries(x.dimensions ?? {}).sort()]),
      JSON.stringify([x.measure_type, x.coordinate_source?.source_id, x.coordinate_source?.edition_id]), 'Duas ofertas de pontos divergem no mesmo recorte.');
  }
}

const PARTS = ['series', 'sources', 'observations', 'entities', 'methods', 'evidence'];
const json = file => JSON.parse(readFileSync(file, 'utf8'));

// Escolhas que o conversor recusa, em pasta já validada. Uma por uma, para indicar o registro, e depois todas juntas.
// Edição que pede outra versão do conversor não pode ser conferida por esta.
export function offerErrors(root, releases = existsSync(path.join(root, 'releases')) ? readdirSync(path.join(root, 'releases')) : []) {
  return releases.flatMap(id => {
    const dir = path.join(root, 'releases', id), index = json(path.join(dir, 'index.json'));
    if (!index.selection_sha256 || index.converter_version !== CONVERTER_VERSION) return [];
    const packages = index.packages.map(({ package_id, version }) => Object.fromEntries(PARTS.map(name => {
      const file = path.join(root, package_id, version, name + '.json');
      return [name, existsSync(file) ? json(file) : []];
    })));
    const { selection, ...inputs } = converterInputs(json(path.join(dir, 'selection.json')), packages);
    const accepted = items => { try { assertOffers(items); convertEdition({ packages, selection: items, ...inputs }); return true; } catch { return false; } };
    const error = row => ({ file: `releases/${id}/selection.json`, row, rule: 'OFFER' });
    const refused = selection.flatMap((item, i) => (accepted([item]) ? [] : [error(i + 1)]));
    return refused.length || accepted(selection) ? refused : [error(null)];
  });
}
