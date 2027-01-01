// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readShapes, project } from '../scripts/verify-map.mjs';
import {candidate,assertCoverage,reassemble,verifiedGeoJSON} from '../scripts/verify-map-50m.mjs';

const svg='<svg><path id="PSE" d="M0,0 L1,1 Z"></path></svg>';
const ring = [[1,1],[2,2],[2,1],[1,1]];
const other = ring.map(([x,y])=>[x+5,y]);
const make = (coordinates, code='PSE') => ({ properties:{ISO_A3:code, ADM0_A3:'PSX',ADMIN:'Palestine'},
  geometry:{type:'MultiPolygon',coordinates} });
const full={features:[make([[ring],[other]])]};
const exploded={features:[make([[ring]]),make([[other]])]};

test('Ensaio do mapa preserva segmentos mesmo após inverter anéis',()=>{
  const original=candidate(svg,full);
  const copy=structuredClone(exploded);
  copy.features[0].geometry.coordinates[0][0].reverse();
  assertCoverage(original,candidate(svg,reassemble(full,copy)));
  copy.features[1].geometry.coordinates[0][0][1][0]+=0.25;
  assert.throws(()=>assertCoverage(original,candidate(svg,reassemble(full,copy))),/palestino/);
});

test('Ensaio rejeita ID perdido, repetido ou polígono ausente',()=>{
  assert.throws(()=>candidate(svg,{features:[make([[ring]],'ABC')]}),/ausente/);
  assert.throws(()=>candidate(svg,exploded),/repetido/);
  assert.throws(()=>reassemble(full,{features:exploded.features.slice(1)}),/PSX/);
});

// A checagem offline não precisa baixar a base do Natural Earth.
test('As duas geometrias têm os mesmos 242 IDs, nomes, anéis e segmentos palestinos', async () => {
  const read = file => readFile(new URL('../'+file,import.meta.url),'utf8');
  const world = await read('src/map.svg');
  const detail = JSON.parse(await read('src/map-detail.json'));
  const labels = JSON.parse(await read('fixtures/countries.json'));
  const paths = Object.entries(detail).map(([id,d]) => {
    assert.match(id,/^[A-Z]{3}$/);
    assert.match(d,/^M[-0-9.,MLZ ]+ Z$/);
    return '<path id="' + id + '" class="country" d="' + d + '"/>';
  }).join('');
  assertCoverage(paths,world);
  const shapes = readShapes(world);
  assert.equal(shapes.length,242);
  assert.deepEqual(shapes.map(s=>s.id).sort(),Object.keys(labels).sort());
  assert.equal(shapes.flatMap(s=>s.rings).length,1632);
  assert.equal(shapes.flatMap(s=>s.rings.flat()).length,24896);
  assert.equal(readShapes(paths).flatMap(s=>s.rings.flat()).length,99613);
  assert.equal(labels.PSE,'Palestina');

  // Cada ponto deve cair no interior de uma parte diferente do mesmo território.
  const {rings} = shapes.find(s=>s.id==='PSE');
  assert.equal(rings.length,2);
  const contains = (ring,[x,y]) => {
    let inside = false;
    for (let i=1; i<ring.length; i++) {
      const [a,b]=ring[i-1], [c,d]=ring[i];
      if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
    }
    return inside;
  };
  const points = [[34.46,31.50],[35.204,31.904]].map(project);
  assert.deepEqual(points.map(pt=>rings.filter(r=>contains(r,pt)).length),[1,1]);
  assert.deepEqual(rings.map(r=>points.filter(pt=>contains(r,pt)).length),[1,1]);
});

test('Origem e simplificação divergentes falham antes de gerar saídas', async () => {
  const wrong = new URL('../fixtures/countries.json',import.meta.url);
  await assert.rejects(verifiedGeoJSON(wrong), /Natural Earth/);
  await assert.rejects(verifiedGeoJSON(wrong,true), /Simplificação/);
});
