// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { validatePackages as validate } from '../src/package-validation.mjs';
import { checkImmutability, isBootstrapChange } from '../src/package-immutability.mjs';
import { spawnSync, execFileSync } from 'node:child_process';

// Sem PowerShell 7, fora do CI, testa só as regras semânticas. No CI a ausência falha.
const semanticOnly=spawnSync('pwsh',['-NoProfile','-Command','exit']).status!==0&&!process.env.CI;
const validatePackages=root=>validate(root,semanticOnly?{checkSchemas:()=>[]}:{});

const original=new URL('../fixtures/packages/',import.meta.url);
const packagePath='demo-celulose/1.0.0/';
const release='releases/demo-a/';
const digest=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'modatlas-d02-'));
  copyTree(original,root);
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const get=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
  const put=(p,x)=>writeFileSync(join(root,p),JSON.stringify(x,null,2)+'\n');
  const bytes=p=>readFileSync(join(root,p));
  const mutate=(n,fn)=>{
    const p=packagePath+n+'.json',x=get(p);fn(x);put(p,x);
    // Simula um colaborador que recalcula todos os resumos após adulterar dados.
    const m=get(packagePath+'manifest.json'),f=m.files.find(f=>f.path===n+'.json');
    f.sha256=digest(bytes(p));f.bytes=bytes(p).length;f.records=x.length;
    put(packagePath+'manifest.json',m);
    const i=get(release+'index.json');i.packages[0].manifest_sha256=digest(bytes(packagePath+'manifest.json'));
    put(release+'index.json',i);
  };
  return {root,get,put,mutate,bytes};
}
test('D02 valida as duas edições e mantém publicação bloqueada',()=>{
  const x=validatePackages(fileURLToPath(original));
  assert.equal(x.errors.length,0,JSON.stringify(x.errors));
  assert.equal(x.checked,22);
  assert.deepEqual(x.blocked.map(b=>b.components),[2,2]);
});
test('D02 rejeita tipos inválidos mesmo com inventário atualizado',{skip:semanticOnly&&'requer PowerShell 7.4+ (pwsh)'},t=>{
  const f=fixture(t);f.mutate('observations',x=>{x[0].original_value='segredo-ficticio';});
  const x=validatePackages(f.root);
  assert.ok(x.errors.some(e=>e.rule==='SCHEMA'));
  assert.ok(!JSON.stringify(x).includes('segredo-ficticio'));
});
test('D02 rejeita data impossível',t=>{
  const f=fixture(t);f.mutate('observations',x=>{x[0].start='2023-02-31';});
  const x=validatePackages(f.root);
  assert.ok(x.errors.some(e=>['SCHEMA','DATE'].includes(e.rule)));
});
test('D02 rejeita duplicidade, fontes órfãs, períodos e conversões',t=>{
  const f=fixture(t);
  f.mutate('observations',x=>{
    x[0].end='2022-12-31';
    x[0].transformation=null; // kg sem conversão para t
    x[1].transformation.value=500;
    x.push({...x[1], original_value:12});
    x.push({...x[1], source_id:'orfao'});
    x.push({...x[1], entity:{kind:'territory',id:'XZZ'}});
    x.push({...x[1], dimensions:{grade:'demo'}});
    x.push({...x[1], start:'2022-01-01',transformation:{...x[1].transformation,method_id:'orfao'}});
  });
  const x=validatePackages(f.root), rules=x.errors.map(e=>e.rule);
  for(const rule of ['DUPLICATE','REFERENCE','PERIOD','UNIT','CONVERSION','ENTITY','DIMENSIONS','METHOD','CORRECTION'])
    assert.ok(rules.includes(rule),rule+' '+JSON.stringify(x.errors));
});
test('D02 rejeita estado de direito contraditório e ID ambíguo',t=>{
  const f=fixture(t),r=f.get('rights.json');
  r[0].estado='restricted';r[0].redistribution_allowed=true;
  r.push({...r[1],id:r[0].id});
  f.put('rights.json',r);
  const x=validatePackages(f.root);
  assert.ok(x.errors.some(e=>e.rule==='RIGHTS_CONFLICT'));
  assert.ok(x.errors.some(e=>e.rule==='DUPLICATE'));
});
test('D02 recusa remoção do manifesto e corrupção de arquivo',t=>{
  const f=fixture(t);
  writeFileSync(join(f.root,packagePath+'README.md'),'corrompido');
  assert.ok(validatePackages(f.root).errors.some(e=>e.rule==='DIGEST'));
  rmSync(join(f.root,packagePath+'manifest.json'));
  assert.ok(validatePackages(f.root).errors.some(e=>e.rule==='REQUIRED'));
});
test('D02 recusa versão sem índice e registro global incompatível',t=>{
  const f=fixture(t),r=f.get('registry.json');
  r[0].package_id='outro';f.put('registry.json',r);
  rmSync(join(f.root,'releases/demo-b'),{recursive:true});
  const rules=validatePackages(f.root).errors.map(e=>e.rule);
  assert.ok(rules.includes('REGISTRY'));assert.ok(rules.includes('UNREFERENCED'));
});
test('D02 bloqueia uso após revogação sem invalidar a edição histórica',t=>{
  const f=fixture(t),r=f.get('rights.json');
  Object.assign(r[0],{estado:'verified_open',redistribution_allowed:true,commercial_use_allowed:true,derivatives_allowed:true,license_id:'demo',license_url:'https://alfa.invalid/licenca',evidence_url:'https://alfa.invalid/evidencia',verified_at:'2026-01-15'});
  f.put('rights.json',r);
  const before=validatePackages(f.root);assert.deepEqual(before.errors,[]);assert.deepEqual(before.blocked.map(b=>b.components),[1,1]);
  r[0].estado='restricted';r[0].redistribution_allowed=false;
  f.put('rights.json',r);
  const x=validatePackages(f.root);
  assert.deepEqual(x.errors,[]);assert.deepEqual(x.blocked.map(b=>b.components),[2,2]);
});

test('D02 bloqueia direitos abertos sem evidência',t=>{
  const f=fixture(t),r=f.get('rights.json');r[0].estado='verified_open';r[0].redistribution_allowed=true;f.put('rights.json',r);
  assert.ok(validatePackages(f.root).errors.some(e=>e.rule==='RIGHTS_EVIDENCE'));
});
test('D02 recusa histórico reiniciado e fontes sem vínculo aos valores',t=>{
  const f=fixture(t),p='demo-celulose/1.1.0/manifest.json',m=f.get(p);
  m.history={debut_reason:'novo início indevido'};f.put(p,m);
  const r='releases/demo-b/index.json',i=f.get(r);i.packages[0].manifest_sha256=digest(f.bytes(p));f.put(r,i);
  f.mutate('sources',x=>{x[0].rights[0].component='metadata';});
  const rules=validatePackages(f.root).errors.map(e=>e.rule);
  for(const r of ['HISTORY','RIGHTS_REFERENCE'])assert.ok(rules.includes(r),r);
});
test('D02 valida arredondamento decimal em empate',t=>{
  const f=fixture(t);
  f.mutate('methods',x=>{x[0].precision=2;});
  f.mutate('observations',x=>{x[0].original_value=1005;x[0].transformation.value=1.01;});
  assert.ok(!validatePackages(f.root).errors.some(e=>e.rule==='CONVERSION'));
  f.mutate('observations',x=>{x[0].transformation.value=1;});
  assert.ok(validatePackages(f.root).errors.some(e=>e.rule==='CONVERSION'));
});

const rulesAfter=(t,edit)=>{const f=fixture(t);edit(f);return validatePackages(f.root).errors.map(e=>e.rule);};
// Altera um arquivo da segunda versão e refaz os resumos.
function mutateNext(f,n,fn){
  const d='demo-celulose/1.1.0/',p=d+n+'.json',x=f.get(p);fn(x);f.put(p,x);
  const m=f.get(d+'manifest.json'),entry=m.files.find(e=>e.path===n+'.json');
  Object.assign(entry,{sha256:digest(f.bytes(p)),bytes:f.bytes(p).length,records:x.length});f.put(d+'manifest.json',m);
  const i=f.get('releases/demo-b/index.json');i.packages[0].manifest_sha256=digest(f.bytes(d+'manifest.json'));
  f.put('releases/demo-b/index.json',i);
}

test('D02 limita a tolerância à precisão declarada',t=>{
  const rules=rulesAfter(t,f=>{
    f.mutate('methods',x=>{x[0].tolerance=1000000;});
    f.mutate('observations',x=>{x[0].transformation.value=999;});
  });
  assert.ok(rules.includes('NUMBER'));
  assert.ok(!rulesAfter(t,f=>f.mutate('methods',x=>{x[0].tolerance=0.0005;})).includes('NUMBER'));
});
test('D02 exige evidência para zero e modelagem',t=>{
  for(const edit of [x=>{x[2].evidence_id=null;},x=>{x[2].evidence_id='demo-limite';},x=>{x[0].origin='modeled_by_source';}])
    assert.ok(rulesAfter(t,f=>f.mutate('observations',edit)).includes('EVIDENCE'),String(edit));
});
test('D02 confere tema e camada da série',t=>{
  for(const theme of ['algodao','tema-inventado']){
    const rules=rulesAfter(t,f=>{
      f.mutate('series',x=>{x[0].theme_id=theme;});
      f.mutate('evidence',x=>x.forEach(e=>{e.theme_id=theme;}));
    });
    assert.ok(rules.includes('THEME'),theme);
  }
});
test('D02 recusa correção sem mudança e revisão silenciosa de fonte, entidade ou evidência',t=>{
  const invented={previous_version:'1.0.0',previous_value:999999,previous_status:'not_available',reason:'x'};
  assert.ok(rulesAfter(t,f=>mutateNext(f,'observations',x=>{x[0].correction=invented;})).includes('CORRECTION'));
  for(const [name,edit] of [['sources',x=>{x[0].publisher='Outro';}],['entities',x=>{x[0].name='Outro';}],
    ['entities',x=>{x[0].mappable=false;}],['evidence',x=>{x[1].reason='Outra justificativa';}]])
    assert.ok(rulesAfter(t,f=>mutateNext(f,name,edit)).includes('REVISION'),name+' '+edit);
  assert.ok(!rulesAfter(t,f=>mutateNext(f,'sources',x=>{x[0].accessed_at='2026-02-01';})).includes('REVISION'));
});
test('D02 protege versões incorporadas mesmo sem validador na base',t=>{
  const repo=mkdtempSync(join(tmpdir(),'modatlas-d02-git-'));
  t.after(()=>rmSync(repo,{recursive:true,force:true}));
  const git=(...a)=>execFileSync('git',['-c','user.name=teste','-c','user.email=teste@example.invalid','-c','core.autocrlf=false',...a],{cwd:repo,encoding:'utf8'}).trim();
  const version=join(repo,'fixtures/packages/demo/1.0.0');
  mkdirSync(version,{recursive:true});writeFileSync(join(version,'README.md'),'original\n');
  git('init','-q');git('add','-A');git('commit','-qm','sem validador');
  const before=git('rev-parse','HEAD');
  mkdirSync(join(repo,'src'));writeFileSync(join(repo,'src/package-validation.mjs'),'\n');
  git('add','-A');git('commit','-qm','com validador');
  const base=git('rev-parse','HEAD');
  writeFileSync(join(version,'README.md'),'reescrito\n');
  assert.deepEqual(checkImmutability(repo,before).map(e=>e.rule),['IMMUTABLE']);
  assert.deepEqual(checkImmutability(repo,base).map(e=>e.rule),['IMMUTABLE']);
  assert.deepEqual(checkImmutability(repo,'0'.repeat(40)).map(e=>e.rule),['BASE']);
  writeFileSync(join(version,'extra.json'),'{}');
  assert.deepEqual(checkImmutability(repo,base).map(e=>e.file).sort(),
    ['fixtures/packages/demo/1.0.0/README.md','fixtures/packages/demo/1.0.0/extra.json']);
  git('add','-A');git('commit','-qm','alteração indevida');
  assert.equal(checkImmutability(repo,base).length,2);
});

test('D02 limita a exceção do piloto à base e aos oito hashes revisados',()=>{
  const base='919bf2d20660b596d171b2ee32a150f616f57043';
  const paths=['demo-celulose/1.0.0','demo-celulose/1.1.0'].flatMap(d=>
    ['evidence.json','manifest.json','observations.json'].map(n=>d+'/'+n))
    .concat(['releases/demo-a/index.json','releases/demo-b/index.json']);
  for(const path of paths){
    const file='fixtures/packages/'+path,bytes=readFileSync(new URL(path,original));
    assert.equal(isBootstrapChange(base,file,bytes),true);
    assert.equal(isBootstrapChange('596698e0c83079a24ab9032b7336fcd105662d69',file,bytes),false);
    assert.equal(isBootstrapChange(base,file,Buffer.concat([bytes,Buffer.from('\n')])),false);
    assert.equal(isBootstrapChange(base,'fixtures/packages/demo-celulose/1.0.0/README.md',bytes),false);
  }
});

test('D02 preserva zero explícito mesmo com tolerância diferente de zero',t=>{
  const f=fixture(t);
  for(const mutate of [f.mutate,(n,fn)=>mutateNext(f,n,fn)]){
    mutate('methods',x=>{x[0].tolerance=0.0005;});
    mutate('observations',x=>{x[2].transformation.value=0;});
  }
  assert.deepEqual(validatePackages(f.root).errors,[]);
  for(const mutate of [f.mutate,(n,fn)=>mutateNext(f,n,fn)])
    mutate('observations',x=>{x[2].transformation.value=0.0004;});
  const errors=validatePackages(f.root).errors;
  assert.equal(errors.filter(e=>e.rule==='CONVERSION'&&e.row===3).length,2);
});

function refreshPackage(f, directory){
  const p=directory+'/';
  const m=f.get(p+'manifest.json');
  for(const e of m.files){
    const bytes=f.bytes(p+e.path);
    e.sha256=digest(bytes);e.bytes=bytes.length;
    e.records=e.path.endsWith('.json')?f.get(p+e.path).length:null;
  }
  f.put(p+'manifest.json',m);
  return {package_id:m.package_id,version:m.version,manifest_sha256:digest(f.bytes(p+'manifest.json'))};
}

test('D02 mantém referência da última correção em registros inalterados',t=>{
  const f=fixture(t),dir='demo-celulose/1.2.0',n=dir+'/';
  mutateNext(f,'observations',x=>{
    x[0].original_value=1400;x[0].transformation.value=1.4;
    x[0].correction={previous_version:'1.0.0',previous_value:1250,previous_status:'reported',reason:'teste'};
  });
  copyTree(join(f.root,'demo-celulose/1.1.0'),join(f.root,dir));
  copyTree(join(f.root,'releases/demo-b'),join(f.root,'releases/demo-c'));
  const m=f.get(n+'manifest.json');m.version='1.2.0';m.history={previous:'1.1.0'};f.put(n+'manifest.json',m);
  const r='releases/demo-c/index.json',i=f.get(r);i.release_id='demo-c';
  i.packages=[refreshPackage(f,dir)];f.put(r,i);
  assert.deepEqual(validatePackages(f.root).errors,[]);
  const o=f.get(n+'observations.json');o[0].correction=null;f.put(n+'observations.json',o);
  i.packages=[refreshPackage(f,dir)];f.put(r,i);
  assert.ok(validatePackages(f.root).errors.some(e=>e.rule==='CORRECTION'&&e.file===n+'observations.json'));
});

test('D02 confere identidade global de fonte entre pacotes, preservando papéis locais',t=>{
  const f=fixture(t),dir='demo-outro/1.0.0',p=dir+'/';
  copyTree(join(f.root,packagePath),join(f.root,dir));
  for(const name of ['series','observations','evidence']){
    const file=p+name+'.json',rows=f.get(file);
    for(const row of rows)if(row.series_id==='demo-polpa')row.series_id='demo-outra';
    f.put(file,rows);
  }
  const m=f.get(p+'manifest.json');m.package_id='demo-outro';f.put(p+'manifest.json',m);
  const current=f.get('registry.json'),entry={...current[0],series_id:'demo-outra',package_id:'demo-outro'};
  current.push(entry);f.put('registry.json',current);
  copyTree(join(f.root,'releases/demo-b'),join(f.root,'releases/demo-c'));
  const r='releases/demo-c/',reg=f.get(r+'registry.json');reg.push(entry);f.put(r+'registry.json',reg);
  const i=f.get(r+'index.json');i.release_id='demo-c';i.registry_sha256=digest(f.bytes(r+'registry.json'));
  const src=f.get(p+'sources.json');src[0].role='validator';src[0].locator='Outra tabela fictícia';f.put(p+'sources.json',src);
  i.packages.push(refreshPackage(f,dir));f.put(r+'index.json',i);
  assert.deepEqual(validatePackages(f.root).errors,[]);
  for(const [field,value] of [['publisher','Instituto diferente'],['url','https://outro.invalid/demo'],['product_id','outro-produto']]){
    const changed=structuredClone(src);changed[0][field]=value;f.put(p+'sources.json',changed);
    i.packages[1]=refreshPackage(f,dir);f.put(r+'index.json',i);
    assert.ok(validatePackages(f.root).errors.some(e=>e.rule==='SOURCE_IDENTITY'&&e.file===p+'sources.json'),field);
  }
});
test('URL recusa endereço de direitos que não seja http ou https, sem reproduzir o texto', t => {
  for (const file of ['rights.json', 'releases/demo-a/rights.json']) {
    for (const field of ['license_url', 'evidence_url']) {
      for (const url of ['javascript:segredo', 'data:text/html,segredo', '//segredo.invalid', 'segredo', 'https://', 'https://a segredo', 'https://a.invalid/a|segredo']) {
        const f = fixture(t), rows = f.get(file);
        rows[0][field] = url;
        f.put(file, rows);
        const x = validatePackages(f.root);
        assert.ok(x.errors.some(e => e.rule === 'URL' && e.file === file && e.row === 1), `${file} ${field} ${url}`);
        assert.ok(!JSON.stringify(x).includes('segredo'));
      }
    }
  }
});
test('URL aceita http, https e ausência', t => {
  for (const url of ['http://alfa.invalid/x', 'https://alfa.invalid/x?y=1', null]) {
    const f = fixture(t), rows = f.get('rights.json');
    rows[0].license_url = url;
    f.put('rights.json', rows);
    assert.ok(!validatePackages(f.root).errors.some(e => e.rule === 'URL'), String(url));
  }
});
test('MARKUP recusa marcação HTML nos textos, sem reproduzir o texto', t => {
  for (const text of ['<b>segredo</b>', '<img src=x onerror=segredo', '<!-- segredo -->', '<!DOCTYPE segredo>', '</p>segredo', '<B>segredo', '<?xml segredo']) {
    const f = fixture(t);
    f.mutate('sources', rows => { rows[0].locator = text; });
    const x = validatePackages(f.root);
    assert.ok(x.errors.some(e => e.rule === 'MARKUP' && e.file === packagePath + 'sources.json' && e.row === 1), text);
    assert.ok(!JSON.stringify(x).includes('segredo'));
  }
});
test('MARKUP aceita aspas e sinais comuns', t => {
  const f = fixture(t);
  f.mutate('sources', rows => { rows[0].locator = `"A" & 'B' -> C, < 0,5, <0,5, a < b > c`; });
  assert.ok(!validatePackages(f.root).errors.some(e => e.rule === 'MARKUP'));
});
test('MARKUP alcança texto aninhado', t => {
  const f = fixture(t);
  f.mutate('series', rows => { rows[0].operations[0].reason = '<b>segredo</b>'; });
  const x = validatePackages(f.root);
  assert.ok(x.errors.some(e => e.rule === 'MARKUP' && e.file === packagePath + 'series.json' && e.row === 1));
  assert.ok(!JSON.stringify(x).includes('segredo'));
});
test('MARKUP alcança arquivo que não é lista', t => {
  const f = fixture(t), file = packagePath + 'manifest.json', manifest = f.get(file);
  manifest.history.debut_reason = '<b>segredo</b>';
  f.put(file, manifest);
  const x = validatePackages(f.root);
  assert.ok(x.errors.some(e => e.rule === 'MARKUP' && e.file === file && e.row === null));
  assert.ok(!JSON.stringify(x).includes('segredo'));
});

// #7: "outros" é o id reservado do agregado residual da fonte. Cada caso parte de um pacote que passa.
function aggregates(t, change = () => {}) {
  const f = fixture(t);
  // A versão mais nova do pacote, para a mudança não parecer uma correção de versão posterior.
  const folder = 'demo-celulose/1.1.0/';
  const edit = (n, fn) => {
    const x = f.get(folder + n + '.json'); fn(x); f.put(folder + n + '.json', x);
    const m = f.get(folder + 'manifest.json'), file = m.files.find(y => y.path === n + '.json');
    file.sha256 = digest(f.bytes(folder + n + '.json')); file.bytes = f.bytes(folder + n + '.json').length; file.records = x.length;
    f.put(folder + 'manifest.json', m);
    const index = f.get('releases/demo-b/index.json'); index.packages[0].manifest_sha256 = digest(f.bytes(folder + 'manifest.json'));
    f.put('releases/demo-b/index.json', index);
  };
  const world = { kind: 'global', id: 'mundo-ficticio' }, other = { kind: 'global', id: 'outros' };
  edit('entities', x => { x.push({ ...world, name: 'Mundo fictício' }, { ...other, name: 'Outros' }, { kind: 'global', id: 'demais', name: 'Demais' }); });
  edit('observations', x => {
    // Outros e Mundo entram no mesmo recorte da primeira linha, a do território XAA.
    const like = (entity, value) => ({ ...x[0], entity, original_value: value * 1000, status: 'reported', flag: null, origin: 'reported', revision_state: 'unspecified', correction: null, evidence_id: null,
      transformation: { ...x[0].transformation, value } });
    const added = { world: like(world, 10), other: like(other, 3), like };
    x.push(added.world, added.other);
    change(x, added);
  });
  return { rules: validatePackages(f.root).errors.map(e => e.rule) };
}

test('o agregado Outros é aceito com os países e o total mundial no mesmo recorte', t => {
  assert.deepEqual(aggregates(t).rules, []);
});

test('a folga de arredondamento vale para Outros, e um recorte sem número não é recusado', t => {
  const sized = value => aggregates(t, (x, a) => { a.world.original_value = 10000; a.world.transformation = { ...a.world.transformation, value: 10 };
    a.other.original_value = value * 1000; a.other.transformation = { ...a.other.transformation, value }; }).rules;
  // Os países do recorte somam 1,25 t; o total publicado é 10 t.
  assert.ok(!sized(8.78).includes('AGGREGATE'));
  assert.ok(sized(8.9).includes('AGGREGATE'));
  const empty = aggregates(t, (x, a) => {
    const cut = x.filter(r => r.source_id === x[0].source_id && r.start === x[0].start && JSON.stringify(r.dimensions) === JSON.stringify(x[0].dimensions));
    for (const r of cut) Object.assign(r, { original_value: null, transformation: null, status: 'not_available', reason: 'Fictício.', evidence_id: null });
  });
  assert.ok(!empty.rules.includes('AGGREGATE'), empty.rules.join());
});

test('o agregado Outros é recusado em dobro, sem os países, sem o total ou confundido com ele', t => {
  const without = (x, id) => x.splice(0, x.length, ...x.filter(r => r.entity.id !== id));
  const cases = {
    'duas linhas': (x, a) => x.push({ ...a.other, flag: 'E' }),
    'sem os países': x => x.splice(0, x.length, ...x.filter(r => r.entity.kind !== 'territory' || r.source_id !== x[0].source_id)),
    'sem o total mundial': x => without(x, 'mundo-ficticio'),
    'total gravado como Outros': x => { without(x, 'outros'); x.find(r => r.entity.id === 'mundo-ficticio').entity = { kind: 'global', id: 'outros' }; },
    'resíduo com outro id': (x, a) => { a.other.entity = { kind: 'global', id: 'demais' }; },
    'países sem valor': x => x.forEach(r => { if (r.entity.kind === 'territory' && r.source_id === x[0].source_id && r.start === x[0].start) Object.assign(r, { original_value: null, transformation: null, status: 'not_available', reason: 'Fictício.', evidence_id: null }); }),
    'dois totais mundiais': (x, a) => x.push({ ...a.world, entity: { kind: 'global', id: 'demais' } }),
    'parcelas acima do total': (x, a) => { a.other.original_value = 9000; a.other.transformation = { ...a.other.transformation, value: 9 }; }
  };
  for (const [name, change] of Object.entries(cases)) {
    const { rules } = aggregates(t, change);
    assert.ok(rules.includes(name === 'duas linhas' ? 'DUPLICATE' : 'AGGREGATE'), name + ' ' + rules.join());
  }
});
