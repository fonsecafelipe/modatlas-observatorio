// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #88. Pedidos da página web em duas visitas seguidas, num Chrome limpo, e projeção fictícia com todos os territórios do mapa.
// Uso, depois de npm run build:web: node scripts/measure-cache.mjs <executável do Chrome>
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createWebReader } from '../src/web-entry.mjs';

const [chrome] = process.argv.slice(2);
if (!chrome) throw new Error('Informe o executável do Chrome.');
const VIEW = '/?layers=eletricidade:geracao:absolute,eletricidade:intensidade-carbono:absolute';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function visits(origin) {
  const profile = mkdtempSync(path.join(tmpdir(), 'modatlas-chrome-'));
  const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let close = () => browser.kill();
  try {
    const address = await new Promise((resolve, reject) => {
      let text = '';
      browser.on('error', reject);
      browser.on('exit', () => reject(new Error('O Chrome fechou antes da medição.')));
      browser.stderr.on('data', data => { text += data; const found = /ws:\/\/\S+/.exec(text); if (found) resolve(found[0]); });
    });
    const tabs = await (await fetch(`http://${new URL(address).host}/json`)).json();
    const socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
    await once(socket, 'open');
    let last = 0;
    const waiting = new Map();
    socket.onmessage = ({ data }) => { const { id, result } = JSON.parse(data); waiting.get(id)?.(result); };
    const send = (method, params = {}) => new Promise(resolve => { waiting.set(++last, resolve); socket.send(JSON.stringify({ id: last, method, params })); });
    close = () => { send('Browser.close'); };
    const requests = `JSON.stringify(performance.getEntriesByType('resource').filter(e => e.name.includes('/data/'))
      .map(e => ({ arquivo: new URL(e.name).pathname.replace('/data/', ''), bytes: e.transferSize })))`;
    for (const [name, url] of [['Entrada neutra, primeira visita', '/'], ['Duas camadas, primeira visita', VIEW], ['Duas camadas, segunda visita', VIEW]]) {
      await send('Page.navigate', { url: origin + url });
      await pause(2500);
      const rows = JSON.parse((await send('Runtime.evaluate', { expression: requests, returnByValue: true })).result.value);
      if (!rows.length) throw new Error('A página não pediu dados. Rode npm run build:web antes.');
      console.log(name);
      console.table(rows);
    }
  } finally {
    // O Chrome fechado por conta própria solta os arquivos do perfil. A limpeza não pode encobrir um erro da medição.
    close();
    if (browser.exitCode === null && browser.pid) await Promise.race([once(browser, 'exit'), pause(5000)]);
    browser.kill();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); }
    catch { console.warn(`Apague a pasta temporária ${profile}.`); }
  }
}

// O piloto cobre poucos territórios. Repete as linhas de um deles em todos os do mapa, com valores inventados e diferentes,
// para a compressão não parecer melhor do que seria.
async function projection() {
  const pilot = await loadWebPilot(), { packages: [pkg] } = pilot.releases.find(r => r.index.release_id === pilot.active);
  const countries = Object.keys(JSON.parse(readFileSync(new URL('../fixtures/countries.json', import.meta.url), 'utf8')));
  const known = new Set(pkg.entities.map(e => e.id)), added = countries.filter(id => !known.has(id));
  const rows = pkg.observations.filter(r => r.entity.kind === 'territory' && r.entity.id === 'BRA');
  const entity = pkg.entities.find(e => e.id === 'BRA');
  for (const [i, id] of added.entries()) {
    pkg.entities.push({ ...entity, id, name: 'Território fictício ' + id });
    pkg.observations.push(...rows.map(r => ({ ...r, entity: { ...r.entity, id }, original_value: r.original_value === null ? null : Number((r.original_value * (0.1 + (i * 0.6180339) % 1)).toFixed(4)) })));
  }
  const files = buildArtifacts(pilot);
  const fetch = async url => { const text = files.get(url.replace('data/', '').split('?')[0]); return { ok: text !== undefined, text: async () => text }; };
  const { data: { selections } } = await createWebReader({ fetch }).catalog(pilot.active), pick = selections.slice(0, 2);
  const parts = [...files].filter(([name]) => pick.some(s => name === `${pilot.active}/observations/${s.series_id}--${s.source_id}--${s.edition_id}.json`));
  const times = [];
  for (let i = 0; i < 21; i++) {
    const reader = createWebReader({ fetch }), start = performance.now();
    await reader.read(pilot.active, pick);
    times.push(performance.now() - start);
  }
  console.log('Projeção fictícia, duas camadas');
  console.table([{ territorios: countries.length, pedidos_de_valores: parts.length, bytes: parts.reduce((n, [, text]) => n + Buffer.byteLength(text), 0),
    bytes_gzip: parts.reduce((n, [, text]) => n + gzipSync(text).length, 0), leitura_ms: Number(times.sort((a, b) => a - b)[10].toFixed(1)) }]);
}

const server = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url)), '--web'], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
try {
  await visits(String((await once(server.stdout, 'data'))[0]).match(/http:\/\/\S+/)[0]);
  await projection();
} finally { server.kill(); }
