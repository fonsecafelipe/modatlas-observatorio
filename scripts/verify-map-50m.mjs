// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Natural Earth Admin 0 – Countries 5.1.2 · 1:50 milhões.
// node scripts/verify-map-50m.mjs ne_50m_admin_0_countries.geojson exploded.geojson [--write]
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { compareMap, readShapes, project } from './verify-map.mjs';

const sourceDigest = '3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb';
const previewDigest = '765b26b4b5b76b9a68f7b21ef8f199d31427dc766e3e07d5d1270b857c921ab2';
const header = '<svg viewBox="0 0 1000 520" xmlns="http://www.w3.org/2000/svg" id="worldmap" role="img" aria-label="Mapa coroplético mundial">\n';
const sha256 = raw => createHash('sha256').update(raw).digest('hex');
const polygons = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
const iso = p => p.ISO_A3 === '-99' ? p.ADM0_A3 : p.ISO_A3;

export async function verifiedGeoJSON(file, simplified = false) {
  const raw = await readFile(file);
  assert.equal(sha256(raw), simplified ? previewDigest : sourceDigest,
    simplified ? 'Simplificação diferente da validada' : 'Use a referência Natural Earth 5.1.2');
  return JSON.parse(raw);
}

export function candidate(svg, geo, labels) {
  const ids = new Set();
  const paths = geo.features.map(feature => {
    const p = feature.properties, id = iso(p);
    assert.match(id, /^[A-Z]{3}$/);
    assert(!ids.has(id), 'ID repetido: ' + id);
    ids.add(id);
    const d = polygons(feature).flat().map(ring =>
      'M' + ring.map(pt => project(pt).map(n => n.toFixed(2)).join(',')).join(' L') + ' Z'
    ).join(' ');
    const name = labels ? labels[id] : p.ADMIN;
    assert(name && name !== id, 'Nome ausente: ' + id);
    const label = name.replaceAll('&','&amp;').replaceAll('<','&lt;');
    return '<path id="' + id + '" class="country" d="' + d + '"><title>' + label + '</title></path>';
  });
  for (const {id} of readShapes(svg)) assert(ids.has(id), 'ID ausente: ' + id);
  const out = (svg.includes('<path') ? svg.slice(0,svg.indexOf('<path')) : svg) + paths.join('\n') + '\n</svg>';
  assert.deepEqual(compareMap(out,geo).problems, []);
  return out;
}

// -explode protege também as ilhas menores durante a simplificação.
export function reassemble(geo, simplified) {
  const features = geo.features.map(f => {
    const original = polygons(f);
    const parts = simplified.features.filter(t => t.properties.ADM0_A3 === f.properties.ADM0_A3).flatMap(polygons);
    assert.deepEqual(parts.map(p => p.length),original.map(p => p.length),f.properties.ADM0_A3);
    return {...f,geometry:{type:'MultiPolygon',coordinates:parts}};
  });
  assert.equal(features.flatMap(polygons).length, simplified.features.length);
  return {...geo,features};
}

export function assertCoverage(full, preview) {
  const shapes = readShapes(full), compact = readShapes(preview);
  // Um anel pode mudar de ponto inicial ou de sentido sem mudar seus segmentos.
  const edges = paths => paths.find(s=>s.id==='PSE').rings.flatMap(r=>
    r.slice(1).map((a,i)=>[a.join(','),r[i].join(',')].sort().join('|'))).sort();
  assert.deepEqual(edges(shapes), edges(compact), 'Contorno palestino alterado');
  assert.deepEqual(shapes.map(s=>[s.id,s.rings.length]),compact.map(s=>[s.id,s.rings.length]));
  for (const {id,rings} of [...shapes,...compact]) for (const r of rings) {
    assert.deepEqual(r[0],r.at(-1));
    const twiceArea = r.slice(1).reduce((s,[x,y],i)=>s+x*r[i][1]-y*r[i][0],0);
    assert(Math.abs(twiceArea)>1e-8,'Anel degenerado: '+id);
  }
}

async function main(args) {
  const [source, exploded, action] = args;
  if (!source || !exploded || args.length > 3 || (action !== undefined && action !== '--write')) {
    throw new Error('Uso: node scripts/verify-map-50m.mjs <geojson> <exploded.geojson> [--write]');
  }
  const geo = await verifiedGeoJSON(source);
  const preview = reassemble(geo, await verifiedGeoJSON(exploded, true));
  const labels = JSON.parse(await readFile(new URL('../fixtures/countries.json',import.meta.url)));
  const full = candidate(header, geo, labels);
  const world = candidate(header, preview, labels);
  assertCoverage(full,world);
  const paths = Object.fromEntries([...full.matchAll(/<path id="([A-Z]{3})" class="country" d="([^"]+)"/g)]
    .map(([,id,d])=>[id,d]));
  assert.equal(Object.keys(paths).length,242);
  assert.equal(Object.keys(labels).length,242);
  assert.equal(labels.PSE,'Palestina');
  const files = {'map.svg':world+'\n', 'map-detail.json':JSON.stringify(paths)+'\n'};
  for (const [file,content] of Object.entries(files)) {
    const url = new URL('../src/'+file,import.meta.url);
    if (action === '--write') await writeFile(url,content);
    assert.equal(sha256(await readFile(url)),sha256(content),file+' diverge da geração reproduzível');
    console.log(file,sha256(content));
  }
  console.log('242 unidades, 1.620 polígonos. Contornos de Gaza e da Cisjordânia preservados em PSE.');
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
