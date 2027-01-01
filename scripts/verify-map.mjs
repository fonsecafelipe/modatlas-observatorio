// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// LIC-01. Comparador genérico de SVG e GeoJSON direto. Para a versão em dois níveis, use verify-map-50m.mjs.
// Uso: node scripts/verify-map.mjs <geojson-sem-simplificação>
// Não baixa arquivos e não altera o mapa.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const WIDTH = 1000, HEIGHT = 520, NORTH = 83, SOUTH = -58;
export const project = ([lon, lat]) => [(lon + 180) * WIDTH / 360, (NORTH - lat) * HEIGHT / (NORTH - SOUTH)];

export function readShapes(svg) {
  return [...svg.matchAll(/<path id="([^"]+)"[^>]*? d="([^"]+)"/g)].map(([, id, d]) => ({
    id,
    rings: d.split('Z').map(ring => [...ring.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(p => [+p[1], +p[2]]))
      .filter(ring => ring.length)
  }));
}

// O SVG tem duas casas decimais: 0,00501 cobre o arredondamento e nada além dele.
export function compareMap(svg, geojson, tolerance = 0.00501) {
  const shapes = readShapes(svg), problems = [];
  if (shapes.length !== geojson.features.length) problems.push('número de países');
  geojson.features.forEach(({ properties, geometry }, i) => {
    const shape = shapes[i];
    if (!shape) return;
    const code = properties.ISO_A3 === '-99' ? properties.ADM0_A3 : properties.ISO_A3;
    if (shape.id !== code) problems.push(`${code}: identificador ${shape.id}`);
    const rings = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).flat();
    const same = rings.length === shape.rings.length && rings.every((ring, r) =>
      ring.length === shape.rings[r].length && ring.every((point, p) =>
        project(point).every((value, axis) => Math.abs(value - shape.rings[r][p][axis]) <= tolerance)));
    if (!same) problems.push(`${code}: contorno`);
  });
  return { countries: shapes.length, points: shapes.flatMap(s => s.rings.flat()).length, problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) {
    console.error('Informe o caminho do GeoJSON do Natural Earth.');
    process.exit(2);
  }
  const svg = await readFile(new URL('../src/map.svg', import.meta.url), 'utf8');
  const result = compareMap(svg, JSON.parse(await readFile(process.argv[2], 'utf8')));
  console.log(`${result.countries} países, ${result.points} pontos, ${result.problems.length} diferenças.`);
  if (result.problems.length) {
    console.error(result.problems.join('\n'));
    process.exit(1);
  }
}
