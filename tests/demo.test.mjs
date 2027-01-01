// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
const root=new URL('../',import.meta.url);
const data=await loadDemoData(fileURLToPath(root));
test('schema do redesign mantém vinte recursos e vinte e sete camadas',()=>{
 assert.equal(data.resources.length,20);assert.equal(data.resources.flatMap(r=>r.stages).length,27);
});
test('apenas fonte sintética e unidades/períodos explícitos',()=>{
 assert.equal(data.catalog.demo_only,true);assert.equal(data.sourceRegistry.length,1);
 for(const l of data.resources.flatMap(r=>r.stages)){
  assert.equal(l.source.source_id,'demo-synthetic');assert.ok(l.reference_period.startsWith('DEMO'));
  assert.ok(l.unit==='u. demo'||l.unit==='planta fictícia');
  for(const v of Object.values(l.values))assert.equal(v.value_origin,'modeled_by_source');
 }
 assert.equal(data.industrialEvidence.entries[0].source_id,'demo-synthetic');
 assert.equal(data.comparabilityAudits.length,0);
});
test('gerador reproduz deterministicamente o payload',async()=>assert.deepEqual(data,await loadDemoData(fileURLToPath(root))));
test('build é exclusivo de demonstração e inclui aviso visível',async()=>{
 execFileSync(process.execPath,['scripts/build.mjs'],{cwd:root});
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(html,/<div class="demo-notice" role="status">Demonstração: dados fictícios, não usar em pesquisa<\/div>/);
 const payload=JSON.parse(html.split('window.__ATLAS_DATA__=')[1].split(';</script>')[0]);
 assert.ok(payload.catalog.demo_only);
 assert.equal(payload.sourceRegistry[0].id,'demo-synthetic');
 assert.equal(payload.photos.length,0);
});
test('aviso de demonstração vem antes do cabeçalho, fora dos três ambientes',async()=>{
 const html=await readFile(new URL('../src/index.template.html',import.meta.url),'utf8');
 assert.match(html,/<div class="demo-notice"[^>]*>[^<]*<\/div>\s*<header class="atlas-head">/);
});
test('estilos versionados não trazem cores por país derivadas de séries',async()=>{
 for(const file of ['design-systems/atlas-ds/styles.css','src/styles.css','src/app.css']){
  const css=await readFile(new URL('../'+file,import.meta.url),'utf8');
  assert.doesNotMatch(css,/#[A-Z]{3}\s*\{[^}]*fill/,file);
 }
});
test('scripts embutidos na página têm sintaxe válida e nenhum import',async()=>{
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const scripts=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 assert.ok(scripts.length>0);
 for(const code of scripts){assert.doesNotMatch(code,/^import\s/m);assert.doesNotThrow(()=>new Function(code));}
});
test('página tem descrição e aviso de falha que a inicialização oculta antes de dar o foco',async()=>{
 const html=await readFile(new URL('../src/index.template.html',import.meta.url),'utf8');
 assert.match(html,/<meta name="description" content="Observatório para ensino e pesquisa em Moda\. Demonstração com dados fictícios\.">/);
 assert.match(html,/id="loadFailure" role="status">ModAtlas precisa de JavaScript/);
 const script = html.match(/<script>([^]*?)<\/script>/)[1];
 for (const hidden of [false, true]) {
   const notice = { hidden: false };
   let complete;
   new Function('document', script)({
     getElementById: id => id === 'loadFailure' && notice,
     addEventListener: (event, callback) => {
       assert.equal(event, 'DOMContentLoaded');
       complete = callback;
     }
   });
   assert.match(notice.textContent, /^Carregando/);
   notice.hidden = hidden;
   complete();
   assert.equal(notice.textContent.startsWith('O mapa não carregou'), !hidden);
 }
 const app=await readFile(new URL('../src/ui/main.mjs',import.meta.url),'utf8');
 assert.match(app,/dom\.loadFailure\.hidden = true;\s*navigate\(location\.hash\.slice\(1\)\);[^\n]*\s*\}\s*if \(typeof document !== 'undefined'\) start\(\);\s*$/);
 const css=await readFile(new URL('../src/app.css',import.meta.url),'utf8');
 assert.match(css,/#loadFailure:not\(\[hidden\]\)[^{]*\{ visibility: hidden; \}/); // é o que torna a ordem obrigatória
});
