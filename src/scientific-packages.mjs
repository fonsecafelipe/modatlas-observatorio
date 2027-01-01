// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Decisão 15: dados reais ficam em packages/, neste repositório, só com direitos abertos.
// O Git preserva o que entra. Por isso a recusa vem antes da incorporação, e não só na publicação.
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validatePackages } from './package-validation.mjs';
import { blockedComponents, useOf } from './package-release.mjs';
import { admit, entityOf, hasValue, selectSlice, siteAt, SliceError } from './slice.mjs';

const located = stretch => stretch?.latitude != null;
const place = (id, site, h) => JSON.stringify([id, site, h.latitude, h.longitude, h.precision]);

// Instalações que a oferta mostra como ponto: com valor no recorte e coordenada em vigor nele.
function shownSites(pkg, offer) {
  try {
    const slice = selectSlice(pkg, offer);
    if (!admit(slice, 'points').allowed) return [];
    return slice.rows.filter(r => r.entity.kind === 'site' && hasValue(r) && located(siteAt(entityOf(slice, r), r))).map(r => r.entity.id);
  } catch (error) {
    if (error instanceof SliceError) return [];
    throw error;
  }
}

export const SCIENTIFIC_ROOT = 'packages';
export const MAX_PACKAGE_BYTES = 5 * 1024 * 1024;

// rights e editions vêm do inventário oficial em docs/licensing, e não da cópia que acompanha o pacote.
export function checkScientificPackages(root, { rights, editions, allowNoncommercial = false, ...validation }) {
  if (!existsSync(root)) return { errors: [], blocked: [], checked: 0 };
  const result = validatePackages(root, { ...validation, allowScientific: true, allowNoncommercial });
  if (result.errors.length) return result;
  const fail = (file, rule, row = null) => result.errors.push({ file, row, rule });
  const read = file => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
  for (const id of readdirSync(root).filter(n => n !== 'releases' && lstatSync(path.join(root, n)).isDirectory())) {
    for (const version of readdirSync(path.join(root, id))) {
      const dir = `${id}/${version}`;
      if (read(`${dir}/manifest.json`).state !== 'scientific') fail(`${dir}/manifest.json`, 'STATE');
      const bytes = readdirSync(path.join(root, dir)).reduce((n, f) => n + lstatSync(path.join(root, dir, f)).size, 0);
      if (bytes > MAX_PACKAGE_BYTES) fail(dir, 'SIZE');
      read(`${dir}/sources.json`).forEach((source, i) => {
        if (!source.rights.length || blockedComponents([source], rights, { allowNoncommercial }).length) fail(`${dir}/sources.json`, 'RIGHTS_CLOSED', i + 1);
        if (!editions.some(e => e.source_id === source.source_id && e.edition_id === source.edition_id && e.edition_identified === true)) {
          fail(`${dir}/sources.json`, 'EDITION', i + 1);
        }
      });
    }
  }
  checkCoordinates();
  return result;

  // A seleção da edição (0.3.0) declara a fonte das coordenadas, que pode não estar em pacote algum.
  // A declaração vale para a instalação que a oferta mostra, com os locais que ela tem nessa versão (#129). Outra versão do
  // pacote pode repetir os mesmos locais, porque o histórico não se apaga, mas um local novo pede nova declaração.
  function checkCoordinates() {
    const credited = new Set(), opened = new Map(), releases = path.join(root, 'releases');
    // Sem edição alguma, depois de retiradas e removidas, a pasta não existe.
    for (const id of existsSync(releases) ? readdirSync(releases) : []) {
      const file = `releases/${id}/selection.json`, index = read(`releases/${id}/index.json`), owner = new Map(read(`releases/${id}/registry.json`).map(s => [s.series_id, s.package_id]));
      if (!existsSync(path.join(root, file))) continue;
      read(file).selections.forEach((x, i) => {
        if (!x.coordinate_source) return;
        const { source_id, edition_id } = x.coordinate_source, same = r => r.source_id === source_id && r.edition_id === edition_id;
        const found = rights.find(r => same(r) && r.component === 'coordinates');
        if (blockedComponents([{ source_id, edition_id, rights: [{ component: 'coordinates', rights_id: found?.id }] }], rights, { allowNoncommercial }).length) fail(file, 'RIGHTS_CLOSED', i + 1);
        if (!editions.some(e => same(e) && e.edition_identified === true)) fail(file, 'EDITION', i + 1);
        const package_id = owner.get(x.series_id), dir = `${package_id}/${index.packages.find(p => p.package_id === package_id)?.version}`;
        const pkg = open(dir), shown = new Set(shownSites(pkg, x));
        for (const e of pkg.entities) if (e.kind === 'site' && shown.has(e.id)) e.history.filter(located).forEach(h => credited.add(place(package_id, e.id, h)));
      });
    }
    function open(dir) {
      const part = name => (existsSync(path.join(root, dir, name + '.json')) ? read(`${dir}/${name}.json`) : []);
      if (!opened.has(dir)) opened.set(dir, Object.fromEntries(['series', 'sources', 'observations', 'entities', 'evidence'].map(name => [name, part(name)])));
      return opened.get(dir);
    }
    // Coordenada de instalação sem fonte declarada em edição alguma não entra.
    for (const id of readdirSync(root).filter(n => n !== 'releases' && lstatSync(path.join(root, n)).isDirectory())) {
      for (const version of readdirSync(path.join(root, id))) {
        const file = `${id}/${version}/entities.json`;
        if (!existsSync(path.join(root, file))) continue;
        read(file).forEach((e, i) => { if (e.history?.some(h => located(h) && !credited.has(place(id, e.id, h)))) fail(file, 'RIGHTS_CLOSED', i + 1); });
      }
    }
  }
}

export const NONCOMMERCIAL_ROOT = 'packages-nao-comercial';

// #8: pasta própria, que pode levar cópia idêntica de pacotes abertos.
// original: a pasta packages/ do mesmo repositório, já conferida por checkScientificPackages.
export function checkNoncommercialPackages(root, { original, ...options }) {
  const result = checkScientificPackages(root, { ...options, allowNoncommercial: true });
  if (!existsSync(root) || result.errors.length) return result;
  const fail = (file, rule, row = null) => result.errors.push({ file, row, rule });
  const read = file => JSON.parse(readFileSync(file, 'utf8')), folders = dir => (existsSync(dir) ? readdirSync(dir) : []);
  const registry = read(path.join(root, 'registry.json')), restricted = new Set();
  // Um pacote é não comercial pela fonte dos valores ou pela das coordenadas que alguma edição declara para ele.
  const packages = folders(root).filter(n => n !== 'releases' && lstatSync(path.join(root, n)).isDirectory());
  for (const id of packages) for (const version of readdirSync(path.join(root, id))) {
    const links = read(path.join(root, id, version, 'sources.json')).flatMap(s => s.rights);
    if (useOf(links.map(link => options.rights.find(r => r.id === link.rights_id))) === 'noncommercial') restricted.add(id);
  }
  for (const release of folders(path.join(root, 'releases'))) {
    if (existsSync(path.join(original, 'releases', release))) fail(`releases/${release}`, 'RELEASE_DUPLICATE');
    for (const { series_id, coordinate_source: at } of read(path.join(root, 'releases', release, 'selection.json')).selections) {
      if (at && useOf(options.rights.filter(r => r.component === 'coordinates' && r.source_id === at.source_id && r.edition_id === at.edition_id)) === 'noncommercial') {
        restricted.add(registry.find(s => s.series_id === series_id)?.package_id);
      }
    }
  }
  for (const id of packages) for (const version of readdirSync(path.join(root, id))) {
    const dir = path.join(root, id, version), twin = path.join(original, id, version);
    if (restricted.has(id)) { if (existsSync(path.join(original, id))) fail(`${id}/${version}`, 'COPY'); continue; }
    // O manifesto traz o resumo de todos os outros arquivos, já conferido em cada pasta.
    const same = existsSync(twin) && readdirSync(twin).sort().join() === readdirSync(dir).sort().join() &&
      readdirSync(dir).every(name => readFileSync(path.join(dir, name)).equals(readFileSync(path.join(twin, name))));
    if (!same) fail(`${id}/${version}`, 'COPY');
  }
  // O registro só cresce: a série de uma cópia já removida continua nele, com o mesmo pacote.
  const taken = path.join(original, 'registry.json'), owner = new Map((existsSync(taken) ? read(taken) : []).map(s => [s.series_id, s.package_id]));
  registry.forEach((s, i) => { if (owner.has(s.series_id) && owner.get(s.series_id) !== s.package_id) fail('registry.json', 'SERIES_DUPLICATE', i + 1); });
  return result;
}
