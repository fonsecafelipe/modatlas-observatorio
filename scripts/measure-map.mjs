// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Ensaio local de geometria. Não substitui src/map.svg nem grava o HTML.
import { readFile, cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { buildPayload, renderAtlas } from './render.mjs';
import { readShapes, project } from './verify-map.mjs';
import { candidate, assertCoverage, reassemble, verifiedGeoJSON } from './verify-map-50m.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const probes = [[34.46,31.50],[35.204,31.904]].map(project); // Cidade de Gaza e Ramala
const size = s => ({ bytes: Buffer.byteLength(s), gzip: gzipSync(s).length });

export async function variants(file,preview) {
  const reference = await verifiedGeoJSON(file);
  const old = await readFile(join(root,'src/map.svg'),'utf8');
  const historic = readShapes(old).length === 177;
  const labels = historic ? undefined : JSON.parse(await readFile(join(root,'fixtures/countries.json')));
  const next = candidate(old,reference,labels);
  // Sobre fe864fa o primeiro candidato reproduz a linha de base do ensaio histórico.
  const inputs = [['50m',next]];
  if (historic) inputs.unshift(['110m',old]);
  if (preview) {
    const geo = reassemble(reference,await verifiedGeoJSON(preview,true));
    const compact = candidate(old,geo,labels);
    assertCoverage(next,compact);
    inputs.push(['preview',historic ? compact : compact+'\n']);
  }
  const data = await loadDemoData(root);
  assert.equal(data.catalog.demo_only,true);
  const temp = await mkdtemp(join(tmpdir(),'ne50-'));
  const result = {};
  try {
    await cp(join(root,'src'),join(temp,'src'),{recursive:true});
    for (const [key,map] of inputs) {
      const dir = temp;
      await writeFile(join(temp,'src/map.svg'),map);
      const payload = buildPayload(structuredClone(data));
      const shapes = readShapes(map);
      for (const {id} of shapes) payload.countries[id] ??= id;
      payload.countries.PSE = 'Palestina';
      // Compara apenas o peso inicial. O teste não aciona a ampliação.
      const html = await renderAtlas({root:dir,payload,web:true});
      result[key] = { html, gzip:gzipSync(html), stats:{
        paths:shapes.length, points:shapes.reduce((n,s)=>n+s.rings.flat().length,0),
        pse:shapes.find(s=>s.id==='PSE').rings.length, map:size(map), html:size(html)
      }};
    }
  } finally { await rm(temp,{recursive:true,force:true}); }
  return result;
}

async function sample(browser,url,key,slow) {
  const page = await browser.newPage();
  try {
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.setViewport(slow ? {width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}
      : {width:1440,height:900});
    await page.setCacheEnabled(false);
    if (slow) {
      await page.emulateCPUThrottling(4);
      await page.emulateNetworkConditions({download:62500,upload:31250,latency:400});
    }
    await page.goto(url + key + '?layers=algodao:producao:absolute',{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>document.querySelector('#loadFailure').hidden, {timeout:10000});
    await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0);
    const metrics = await page.evaluate(async points=>{
      const frame = () => new Promise(resolve=>requestAnimationFrame(resolve));
      await document.fonts.ready;
      await frame();
      await frame();
      await new Promise(resolve=>setTimeout(resolve,500));
      const path = document.querySelector('#worldmap #PSE');
      const nav = performance.getEntriesByType('navigation')[0];
      const result = {response:nav.responseEnd, loaded:nav.loadEventEnd,
        fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        paths:document.querySelectorAll('#worldmap path.country').length,
        inside:points.map(([x,y])=>path.isPointInFill(new DOMPoint(x,y))),
        width:path.getBoundingClientRect().width};
      const start = performance.now();
      path.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      result.handler = performance.now()-start;
      await frame();
      await frame();
      result.frames = performance.now()-start;
      result.selected = document.querySelector('#countryDrawerTitle').textContent;
      result.open = document.querySelector('#countryPanel').classList.contains('is-open');
      return result;
    },probes);
    assert.deepEqual(errors,[]);
    assert.equal(metrics.selected,'Palestina');
    assert(metrics.open);
    assert.equal(metrics.paths,key==='110m'?177:242);
    if(key!=='110m') assert.deepEqual(metrics.inside,[true,true]);
    return metrics;
  } finally { await page.close(); }
}

async function main([geojson,puppeteerPath,executablePath,repeats='3',preview]) {
  const versions = await variants(geojson,preview);
  for (const [k,v] of Object.entries(versions)) console.log(k,v.stats);
  if (!puppeteerPath) return;
  const {default:puppeteer} = await import(pathToFileURL(resolve(puppeteerPath)));
  const browser = await puppeteer.launch({executablePath,headless:true});
  const server = createServer((req,res)=>{
    const key = req.url.split('?')[0].slice(1);
    if(!Object.hasOwn(versions,key)) return res.writeHead(404).end();
    const bytes = versions[key].gzip;
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Encoding':'gzip',
      'Content-Length':bytes.length,'Cache-Control':'no-store'}).end(bytes);
  });
  try {
    console.log(await browser.version(),process.version);
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const url='http://127.0.0.1:'+server.address().port+'/';
    for(const slow of [false,true]) {
      const keys=Object.keys(versions);
      const runs=Object.fromEntries(keys.map(k=>[k,[]]));
      for(let i=0;i<Number(repeats);i++) {
        for(const key of [...keys.slice(i%keys.length),...keys.slice(0,i%keys.length)]) {
          const m=await sample(browser,url,key,slow);
          console.log(key,slow,JSON.stringify(m));
          runs[key].push(m);
        }
      }
      for(const [key,rows] of Object.entries(runs)) {
        const median={};
        for(const field of ['response','loaded','fcp','handler','frames']) {
          const vals=rows.map(r=>r[field]).sort((a,b)=>a-b);
          assert(vals.every(Number.isFinite));
          median[field]=vals[Math.floor(vals.length/2)];
        }
        console.log('median',key,slow,JSON.stringify(median));
      }
    }
  } finally { server.close(); await browser.close(); }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
