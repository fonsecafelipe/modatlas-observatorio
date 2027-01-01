// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #47. Somente HTML de demonstração local. Não grava nem publica uma nova saída.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [modulePath, executablePath, ...paths] = process.argv.slice(2);
if (!paths.length) throw new Error('Informe o módulo puppeteer-core, Chrome e um ou mais HTMLs de demonstração.');
const { default: puppeteer } = await import(pathToFileURL(resolve(modulePath)));
const cases = [];
for (const [index, path] of paths.entries()) {
  const html = await readFile(path);
  if (!html.includes('"demo_only":true') || !html.includes('Demonstração: dados fictícios')) {
    throw new Error('Esperado o build de demonstração.');
  }
  for (const [encoding, body] of [['identity', html], ['gzip', gzipSync(html)], ['br', brotliCompressSync(html)]]) {
    cases.push({ index, encoding, body });
  }
}

async function measure(browser, origin, item) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.setCacheEnabled(false);
    await page.emulateCPUThrottling(4);
    await page.emulateNetworkConditions({ download: 62500, upload: 31250, latency: 400 });
    const errors = [];
    page.on('pageerror', () => errors.push('script'));
    page.on('request', req => {
      if (req.isNavigationRequest() && new URL(req.url()).origin === origin) return req.continue();
      if (req.url().startsWith('data:')) return req.continue();
      errors.push('recurso adicional');
      return req.abort();
    });
    await page.setRequestInterception(true);
    await page.evaluateOnNewDocument(() => {
      new PerformanceObserver(list => {
        window.lastPaint = list.getEntries().at(-1).startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new MutationObserver((_, observer) => {
        if (!document.getElementById('loadFailure')?.hidden) return;
        window.atlasReady = performance.now();
        observer.disconnect();
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    });
    await page.goto(origin + '/?layers=algodao:producao:absolute', { timeout: 60000 });
    await new Promise(resolve => setTimeout(resolve, 1200));
    const result = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        bytes: nav.encodedBodySize, end: nav.responseEnd, ready: window.atlasReady,
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        lcp: window.lastPaint, buttons: document.querySelectorAll('#worldmap path.country[role=button]').length
      };
    });
    if (errors.length || result.bytes !== item.body.length || !result.buttons || !result.ready || !result.lcp || !result.fcp) {
      throw new Error('Medição incompleta: ' + JSON.stringify({ errors, result }));
    }
    return result;
  } finally { await page.close(); }
}

let current;
const server = createServer((req, res) => {
  if (!current || req.url !== '/?layers=algodao:producao:absolute') return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'Content-Encoding': current.encoding, 'Content-Length': current.body.length });
  res.end(current.body);
});
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--disable-background-networking', '--disable-sync'] });
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  console.log(await browser.version());
  for (let round = 0; round < 3; round++) {
    for (const item of cases) {
      current = item;
      const result = await measure(browser, origin, item);
      console.log(JSON.stringify({ round, index: item.index, encoding: item.encoding, ...result }));
    }
    cases.push(cases.shift());
  }
} finally {
  server.close();
  await browser.close();
}
