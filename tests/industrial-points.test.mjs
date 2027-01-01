// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  projectIndustrialPoint, industrialEntriesForResource, groupIndustrialSites, industrialSiteHasProduction, industrialCoordinateLabel
} from '../src/industrial-points.mjs';
import { industrialEvidenceCase } from '../fixtures/scientific-cases.mjs';

const evidence = industrialEvidenceCase();
const sites = groupIndustrialSites(industrialEntriesForResource(evidence, 'fibras-celulosicas-manufaturadas'));
const siteNamed = name => sites.find(site => site.site === name);

test('projeção põe o ponto fictício na posição esperada do viewBox', () => {
  const point = projectIndustrialPoint(10, 20);
  assert.ok(Math.abs(point.x - 555.18) < 0.01);
  assert.ok(Math.abs(point.y - 269.65) < 0.01);
});

test('projeção cresce para leste e diminui para norte', () => {
  const origin = projectIndustrialPoint(0, 0);
  assert.ok(projectIndustrialPoint(0, 10).x > origin.x);
  assert.ok(projectIndustrialPoint(10, 0).y < origin.y);
});

test('coordenada ausente ou fora dos limites não é projetada', () => {
  for (const [latitude, longitude] of [[undefined, 0], [0, null], [NaN, 0], [91, 0], [-91, 0], [0, 181], [0, -181]]) {
    assert.equal(projectIndustrialPoint(latitude, longitude), null, `${latitude}, ${longitude}`);
  }
  assert.notEqual(projectIndustrialPoint(0, 0), null);
  assert.notEqual(projectIndustrialPoint(-90, 180), null);
});

test('evidência industrial é filtrada pelo recurso', () => {
  assert.deepEqual(industrialEntriesForResource(evidence, 'poliester').map(entry => entry.id), ['delta-outro-recurso']);
  assert.deepEqual(industrialEntriesForResource(evidence, 'algodao'), []);
  assert.deepEqual(industrialEntriesForResource(null, 'poliester'), []);
});

test('métricas da mesma planta ficam juntas sem soma', () => {
  assert.deepEqual(sites.map(site => site.site), ['Planta Alfa', 'Planta Beta', 'Planta Gama']);
  const alfa = siteNamed('Planta Alfa');
  assert.deepEqual(alfa.entries.map(entry => [entry.metric, entry.value]), [['fibra_x', 40], ['fibra_y', 60]]);
  assert.equal('value' in alfa, false);
});

test('plantas homônimas em países ou posições diferentes não são fundidas', () => {
  const [entry] = evidence.entries;
  assert.equal(groupIndustrialSites([entry, { ...entry, country: 'BBB' }, { ...entry, latitude: 20 }]).length, 3);
});

test('capacidade nominal não é tratada como produção efetiva', () => {
  assert.equal(industrialSiteHasProduction(siteNamed('Planta Alfa')), false);
  assert.equal(industrialSiteHasProduction(siteNamed('Planta Beta')), true);
  assert.equal(industrialSiteHasProduction(null), false);
});

test('marcador conserva precisão, base e fonte da coordenada', () => {
  const beta = siteNamed('Planta Beta');
  assert.deepEqual(
    [beta.latitude, beta.longitude, beta.coordinate_basis, beta.coordinate_precision, beta.coordinate_source_id],
    [-10, -20, 'locality_centroid', 'locality', 'fonte-aberta']
  );
  assert.match(industrialCoordinateLabel(beta), /aproximada/);
  assert.match(industrialCoordinateLabel(siteNamed('Planta Alfa')), /instalação reportada/);
});
