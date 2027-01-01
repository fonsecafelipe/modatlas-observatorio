// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #47. Abertura da página web em rede lenta, com o mesmo perfil da WEB-02. Só leitura: não grava nem publica.
// Uso: node scripts/measure-web.mjs <executável do Chrome> <pasta da página> [outra pasta...]
// A pasta é a de npm run build:web (dist/web) ou a da prévia em local/.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const [chrome, ...folders] = process.argv.slice(2);
if (!folders.length) throw new Error('Informe o executável do Chrome e ao menos uma pasta.');
const ROUNDS = 3, VIEW = '/?layers=eletricidade:geracao:absolute';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Partes do HTML, em bytes, para saber de onde vem o peso. gzip de cada parte isolada: a soma difere um pouco do total.
function parts(folder) {
  const html = readFileSync(path.join(folder, 'index.html'), 'utf8'), size = text => ({ bytes: Buffer.byteLength(text), gzip: gzipSync(text).length });
  const all = expression => (html.match(expression) ?? []).join('');
  const fonts = all(/@font-face \{[^}]*\}/g), detail = all(/<template id="mapDetail"[\s\S]*?<\/template>/g);
  const rest = html.replaceAll(/@font-face \{[^}]*\}/g, '').replace(/<template id="mapDetail"[\s\S]*?<\/template>/, '');
  const map = (rest.match(/<path[^>]*\bcountry\b[^>]*>/g) ?? []).join('');
  return { total: size(html), fontes: size(fonts), mapa_da_abertura: size(map), mapa_detalhado_embutido: size(detail),
    estilos: size((rest.match(/<style>[\s\S]*?<\/style>/g) ?? []).join('')), scripts: size((rest.match(/<script[\s\S]*?<\/script>/g) ?? []).join('')) };
}

const OBSERVE = `new PerformanceObserver(list => { window.lastPaint = list.getEntries().at(-1).startTime; })
    .observe({ type: 'largest-contentful-paint', buffered: true });
  new MutationObserver((_, observer) => { if (!document.getElementById('loadFailure')?.hidden) return; window.atlasReady ??= performance.now(); observer.disconnect(); })
    .observe(document, { subtree: true, attributes: true, attributeFilter: ['hidden'] });`;
const RESULT = `JSON.stringify((() => {
  const nav = performance.getEntriesByType('navigation')[0], data = performance.getEntriesByType('resource').filter(e => e.name.includes('/data/'));
  return { corpo: nav.encodedBodySize, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, fim_html: nav.responseEnd,
    pronta: window.atlasReady, pedidos_dados: data.length, valores: data.filter(e => e.name.includes('/observations/')).length, fim_dados: Math.max(0, ...data.map(e => e.responseEnd)), lcp: window.lastPaint,
    territorios: document.querySelectorAll('#worldmap path.country[role=button]').length };
})())`;

async function open(origin) {
  const profile = mkdtempSync(path.join(tmpdir(), 'modatlas-chrome-'));
  const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--disable-background-networking', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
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
    const waiting = new Map(), errors = [];
    socket.onmessage = ({ data }) => {
      const { id, result, error, method, params } = JSON.parse(data);
      if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.text);
      waiting.get(id)?.(error ? Promise.reject(new Error(error.message)) : result);
    };
    const send = (method, params = {}) => new Promise(resolve => { waiting.set(++last, resolve); socket.send(JSON.stringify({ id: last, method, params })); });
    await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 62500, uploadThroughput: 31250 });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVE });
    await send('Page.navigate', { url: origin + VIEW });
    const value = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
    for (const limit = Date.now() + 90000; !(await value('!!window.atlasReady'));) {
      if (Date.now() > limit) throw new Error('A página não ficou pronta em 90 s.');
      await pause(200);
    }
    // Espera os dados pararem de chegar: três leituras iguais, com 0,5 s entre elas.
    for (let same = 0, before = -1; same < 3;) {
      await pause(500);
      const now = await value("performance.getEntriesByType('resource').filter(e => e.responseEnd > 0).length");
      same = now === before ? same + 1 : 0; before = now;
    }
    const result = JSON.parse(await value(RESULT));
    if (errors.length || !result.territorios || !result.lcp || !result.valores) throw new Error('Medição incompleta: ' + JSON.stringify({ errors, result }));
    send('Browser.close').catch(() => {});
    return result;
  } finally {
    if (browser.exitCode === null) await Promise.race([once(browser, 'exit'), pause(3000)]);
    browser.kill();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); } catch { console.warn(`Apague a pasta temporária ${profile}.`); }
  }
}

const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const serve = fileURLToPath(new URL('./serve.mjs', import.meta.url)), rows = folders.map(() => []);
for (const folder of folders) { console.log(folder); console.table(parts(folder)); }
for (let round = 0; round < ROUNDS; round++) for (const [i, folder] of folders.entries()) {
  const server = spawn(process.execPath, [serve, '--web', path.resolve(folder)], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  try { rows[i].push(await open(String((await once(server.stdout, 'data'))[0]).match(/http:\/\/\S+/)[0])); } finally { server.kill(); }
}
console.log(`Medianas de ${ROUNDS} aberturas, em ms e bytes, com gzip.`);
console.table(rows.map(list => Object.fromEntries(Object.keys(list[0]).map(key => [key, Math.round(median(list.map(r => r[key])))]))));
