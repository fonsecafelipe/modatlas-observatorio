// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { endsDrag, focusBox, mapWindow, patternFactor, readMapDetail } from '../src/ui/map-zoom.mjs';
import { buildPayload, publishAtlas, renderAtlas } from '../scripts/render.mjs';
import { sha256 } from '../src/publication-gate.mjs';
import { readShapes } from '../scripts/verify-map.mjs';

const root = fileURLToPath(new URL('..',import.meta.url));
const data = buildPayload(await loadDemoData(root));
const ids = Object.keys(data.countries);
const detail = await readFile(join(root,'src/map-detail.json'),'utf8');
const hash = sha256(detail);
const source = {content:{textContent:''},dataset:{sha256:hash}};

test('Vista mundial conserva o enquadramento e a ampliada alcança os extremos polares', async ()=>{
  assert.deepEqual(mapWindow(1,0,900),[0,0,1000,520]);
  assert.deepEqual(mapWindow(2,-800,-800),[0,-4,500,260]);
  assert.deepEqual(mapWindow(2,1800,1800),[500,380,500,260]);
  const points = readShapes(await readFile(join(root,'src/map.svg'),'utf8')).flatMap(s=>s.rings.flat());
  for(const [,y] of points) assert(y>=-4 && y<=640);
});

test('Web separa o detalhe identificado por SHA-256 e verifica a resposta antes de usá-la', async t=>{
  const out=await mkdtemp(join(tmpdir(),'atlas-web-'));
  t.after(()=>rm(out,{recursive:true,force:true}));
  await publishAtlas({root,out,payload:data,web:true});
  const html=await readFile(join(out,'index.html'),'utf8');
  const name='map-detail-'+hash+'.json';
  assert.deepEqual((await readdir(out)).sort(),['index.html',name]);
  assert(html.includes('data-sha256="'+hash+'"></template>'));
  assert(!html.includes(detail));
  const bytes=await readFile(join(out,name));
  t.mock.method(globalThis,'fetch',async path=>{
    assert.equal(path,'./'+name);
    return new Response(bytes);
  });
  assert.deepEqual(await readMapDetail(source,ids),JSON.parse(detail));
  globalThis.fetch.mock.mockImplementation(async()=>new Response('{}'));
  await assert.rejects(readMapDetail(source,ids),/divergente/);
  globalThis.fetch.mock.mockImplementation(async()=>new Response(null,{status:404}));
  await assert.rejects(readMapDetail(source,ids),/indisponível/);
});

test('Portátil inclui o arquivo integral sem requisição e recusa geometria incompleta', async t=>{
  const html=await renderAtlas({root,payload:data});
  const textContent=html.match(/<template id="mapDetail"[^>]*>([^<]+)<\/template>/)[1];
  assert.equal(textContent,detail);
  t.mock.method(globalThis,'fetch',()=>assert.fail('Acesso à rede no portátil'));
  assert.deepEqual(await readMapDetail({content:{textContent}},ids),JSON.parse(detail));
  await assert.rejects(readMapDetail({content:{textContent:'{}'}},ids),/incompleto/);
});

test('hachuras conservam o desenho original na vista mundial e o tamanho na tela ao ampliar', () => {
  assert.equal(patternFactor(1.9), 1);
  assert.equal(patternFactor(0.4), 2);
  // Ampliar 4× multiplica a escala de tela e divide a largura da vista.
  for (const screen of [1.9, 0.4]) assert.equal(patternFactor(screen * 4, 250) * 4, patternFactor(screen));
});

test('Localizar enquadra o agrupamento principal de quem cruza o antimeridiano', () => {
  const paths = JSON.parse(detail);
  for (const id of ['NZL','FJI','KIR','USA','RUS']) {
    const [,,width] = focusBox(paths[id]);
    assert(width<=500,id);
  }
  // Auckland, Washington e Moscou em coordenadas do mapa.
  for (const [id,px,py] of [['NZL',985,442],['USA',286,162],['RUS',605,100]]) {
    const [x,y,w,h] = focusBox(paths[id]);
    assert(px>=x && px<=x+w && py>=y && py<=y+h,id);
  }
  assert.deepEqual(focusBox('M1.00,2.00 L5.00,2.00 L5.00,8.00 L1.00,2.00 Z'),[1,2,4,6]);
});
test('Arrasto por toque sobrevive à troca da captura para o mapa', () => {
  const map = {}, drag = {id:7,map};
  assert.equal(endsDrag(drag,{type:'lostpointercapture',pointerId:7,target:{}}),false);
  assert.equal(endsDrag(drag,{type:'lostpointercapture',pointerId:7,target:map}),true);
  assert.equal(endsDrag(drag,{type:'pointerup',pointerId:7,target:{}}),true);
  assert.equal(endsDrag(drag,{type:'pointerup',pointerId:8,target:map}),false);
});

test('Localizar ignora territórios ultramarinos distantes', () => {
  const paths = JSON.parse(detail);
  for (const id of ['FRA','NLD']) assert(focusBox(paths[id])[2]<=60,id);
  // Paris e Amsterdã.
  for (const [id,px,py] of [['FRA',507,126],['NLD',514,113]]) {
    const [x,y,w,h] = focusBox(paths[id]);
    assert(px>=x && px<=x+w && py>=y && py<=y+h,id);
  }
});
