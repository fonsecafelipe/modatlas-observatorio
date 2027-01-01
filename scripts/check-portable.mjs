// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #92. Ensaio do arquivo único aberto do computador (file://), com a rede desligada, comparado à saída web da mesma edição. Só leitura.
// Uso: node scripts/check-portable.mjs <executável do Chrome> [pasta do arquivo único] [pasta da saída web]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const [chrome, portable = path.join(root, 'dist/portable'), web = path.join(root, 'dist/web')] = process.argv.slice(2);
if (!chrome) throw new Error('Informe o executável do Chrome.');
const file = path.resolve(portable, 'index.html');
// O último endereço pede uma camada que a edição não oferece, e o penúltimo, uma edição que não está na cópia.
const VIEWS = ['?layers=eletricidade:geracao:absolute', '?layers=eletricidade:renovaveis:absolute,eletricidade:geracao:absolute', '?layers=eletricidade:intensidade-carbono:relative',
  '?release=ausente&layers=eletricidade:geracao:absolute', '?layers=eletricidade:ausente:absolute'];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Mapa, ficha do país, tabela, aviso e edição, como a pessoa os vê.
const LOOK = `(async () => {
  const el = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms)), text = node => node?.innerText?.replace(/\\s+/g, ' ').trim() ?? '';
  const map = [...document.querySelectorAll('#worldmap path.country')].filter(p => p.dataset.value).map(p => [p.dataset.iso || p.id, p.dataset.value, p.dataset.status, p.getAttribute('aria-label')]);
  const country = document.querySelector('#worldmap path.country#BRA');
  if (map.length) country.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await wait(400);
  const card = text(el('countryContent')), pressed = !el('showTable').disabled;
  if (pressed) el('showTable').click();
  await wait(200);
  const rows = [...document.querySelectorAll('#rows tr')].map(text);
  // Ampliar pede o contorno integral, embutido no arquivo único.
  let detail = '';
  if (map.length) {
    document.querySelector('[data-zoom="in"]').click();
    for (let i = 0; i < 100 && (!detail || detail.startsWith('Carregando')); i++) { await wait(100); detail = document.querySelector('.map-zoom-notice [role=status]').textContent; }
    detail += ' ' + document.getElementById('BRA').getAttribute('d').length;
  }
  return JSON.stringify({ map, card, rows, detail, notice: text(document.querySelector('#resourceHint:not([hidden])')), release: new URLSearchParams(location.search).get('release'),
    about: el('sobre-copia')?.textContent.replace(/\\s+/g, ' ').trim() ?? '' });
})()`;

async function browse(address, offline) {
  const profile = mkdtempSync(path.join(tmpdir(), 'modatlas-chrome-'));
  const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--disable-background-networking', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const debug = await new Promise((resolve, reject) => {
      let text = '';
      browser.on('error', reject);
      browser.on('exit', () => reject(new Error('O Chrome fechou antes do ensaio.')));
      browser.stderr.on('data', data => { text += data; const found = /ws:\/\/\S+/.exec(text); if (found) resolve(found[0]); });
    });
    const tabs = await (await fetch(`http://${new URL(debug).host}/json`)).json();
    const socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
    await once(socket, 'open');
    let last = 0;
    const waiting = new Map(), errors = [], requests = [];
    socket.onmessage = ({ data }) => {
      const { id, result, error, method, params } = JSON.parse(data);
      if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      // Conta também arquivo vizinho: o arquivo único não pode depender de nada ao lado.
      if (method === 'Network.requestWillBeSent' && !/^(data|blob|about):/.test(params.request.url) && params.request.url.split(/[?#]/)[0] !== address) requests.push(params.request.url);
      waiting.get(id)?.(error ? Promise.reject(new Error(error.message)) : result);
    };
    const send = (method, params = {}) => new Promise(resolve => { waiting.set(++last, resolve); socket.send(JSON.stringify({ id: last, method, params })); });
    const value = async expression => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    for (const domain of ['Page', 'Runtime', 'Network']) await send(domain + '.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    if (offline) await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    const seen = [];
    for (const view of VIEWS) {
      await send('Page.navigate', { url: address + view });
      for (const limit = Date.now() + 20000; !(await value("document.readyState === 'complete' && document.getElementById('loadFailure')?.hidden === true"));) {
        if (Date.now() > limit) throw new Error('A página não abriu em 20 s: ' + view);
        await pause(100);
      }
      await pause(900); // leitura da edição, avisos e transições
      seen.push(JSON.parse(await value(LOOK)));
    }
    send('Browser.close').catch(() => {});
    return { seen, errors, requests };
  } finally {
    if (browser.exitCode === null) await Promise.race([once(browser, 'exit'), pause(3000)]);
    browser.kill();
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); } catch { console.warn(`Apague a pasta temporária ${profile}.`); }
  }
}

const server = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), '--web', path.resolve(web)], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
let online;
try { online = await browse(String((await once(server.stdout, 'data'))[0]).match(/http:\/\/\S+/)[0] + '/', false); } finally { server.kill(); }
const local = await browse(pathToFileURL(file).href, true), failures = [];
const check = (ok, text) => { console.log(`${ok ? 'passou' : 'FALHOU'} · ${text}`); if (!ok) failures.push(text); };
VIEWS.forEach((view, i) => {
  const { about, ...copy } = local.seen[i], { about: none, ...served } = online.seen[i], filled = copy.map.length > 0;
  check(isDeepStrictEqual(copy, served), `${view}: mapa (${copy.map.length} países com valor), ficha, tabela (${copy.rows.length} linhas) e aviso iguais aos da web`);
  if (i < 3) check(copy.detail.startsWith('Detalhe integral'), `${view}: mapa ampliado com o contorno integral`);
  check(i < 3 ? filled && copy.rows.length > 1 && copy.card !== '' && !copy.notice : !filled && copy.notice !== '', `${view}: ${i < 3 ? 'vista aberta na edição ' + copy.release : 'recusada com aviso: ' + copy.notice}`);
  check(about.includes('Cópia para uso sem internet') && !none, `${view}: Sobre identifica a cópia`);
});
check(!local.requests.length, `nenhum pedido à rede nem a arquivo vizinho no arquivo único (${local.requests.length}); na web, ${online.requests.length}`);
check(!local.errors.length && !online.errors.length, `nenhum erro na página${[...local.errors, ...online.errors].map(e => '\n  ' + e).join('')}`);
console.log(`Tamanho do arquivo único: ${statSync(file).size} bytes.`);
if (failures.length) process.exitCode = 1;
