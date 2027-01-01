// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// ARCH-01: diagnóstico local. Sem entrada externa, persistência ou publicação.
import { readFile } from 'node:fs/promises';
import { cpus, release } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { serializePayload } from '../src/publication-gate.mjs';
import { buildPayload, renderAtlas } from './render.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

function withoutOnce(text, part) {
  const pieces = text.split(part);
  if (pieces.length !== 2) throw new Error('Bloco ausente ou repetido no HTML');
  return pieces.join('');
}

export async function demoParts() {
  const payload = buildPayload(await loadDemoData(root));
  const html = await renderAtlas({ root, payload, web:true });
  const map = await readFile(new URL('../src/map.svg', import.meta.url), 'utf8');
  const embedded = serializePayload(payload);
  const code = withoutOnce(withoutOnce(html, embedded), map);

  // Projeção de tamanho, não é o formato de intercâmbio de #87.
  const { nationalDetails, globalContext, industrialEvidence, ...catalog } = payload;
  const layers = [];
  for (const resource of catalog.resources) {
    for (const stage of resource.stages) {
      layers.push({ resource: resource.id, stage: stage.id, values: stage.values });
      delete stage.values;
    }
  }
  const observations = { layers, nationalDetails, globalContext, industrialEvidence };
  return { html, code, map, embedded, catalog: serializePayload(catalog),
    observations: serializePayload(observations) };
}

export function scenario(kind) {
  const regions = Array.from({ length: 177 }, (_, i) => 'R' + String(i).padStart(3, '0'));
  const series = kind === 'flows' ? ['exportacao'] : ['geracao', 'intensidade-carbono', 'renovaveis'];
  const rows = [];
  const periods = kind === 'series' ? 20 : 1;
  for (const indicator of series) {
    for (let period = 1; period <= periods; period++) {
      for (const region of regions) {
        for (const destination of kind === 'flows' ? regions : [undefined]) {
          if (destination === region) continue;
          rows.push({ indicator, period, region, destination,
            value: (rows.length * 73 + 19) % 997, status: 'reported', unit: 'demo', source: 'demo-v1' });
        }
      }
    }
  }
  const slice = rows.filter(row => row.indicator === series[0] && row.period === 1 &&
    (kind !== 'flows' || row.region === regions[0]));
  return { rows, slice };
}

const median = samples => samples.sort((a,b) => a - b)[Math.floor(samples.length / 2)];

export function measure(text, json, runs = 9) {
  const gzip = gzipSync(text, { level: 6 });
  const times = [], heap = [];
  const read = () => {
    const decoded = gunzipSync(gzip).toString('utf8');
    return json ? JSON.parse(decoded) : decoded;
  };
  read();
  for (let i = 0; i < runs; i++) {
    global.gc?.();
    const before = process.memoryUsage().heapUsed;
    const start = performance.now();
    const value = read();
    times.push(performance.now() - start);
    heap.push(process.memoryUsage().heapUsed - before);
    if (!value) throw new Error('Leitura vazia');
  }
  return { bytes: Buffer.byteLength(text), gzip: gzip.length,
    ms: Number(median(times).toFixed(3)), heapBytes: median(heap) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!global.gc) throw new Error('Use node --expose-gc scripts/measure-data.mjs');
  const results = {};
  for (const [name, text] of Object.entries(await demoParts())) {
    results[name] = measure(text, ['embedded', 'catalog', 'observations'].includes(name));
  }
  for (const name of ['pilot', 'flows', 'series']) {
    for (const [part, rows] of Object.entries(scenario(name))) {
      results[name + '.' + part] = { count: rows.length, ...measure(JSON.stringify(rows), true) };
    }
  }
  console.log(JSON.stringify({ node: process.version, os: [process.platform, release(), process.arch],
    cpu: cpus()[0]?.model, zlib: process.versions.zlib, results }, null, 2));
}
