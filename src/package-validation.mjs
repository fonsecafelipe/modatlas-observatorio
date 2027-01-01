// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { httpUrl, hasMarkup, observationKey, assertStableSeries, assertTracedCorrections,
  sameSourceEdition, sameEntity, legacyLayer } from './package-identity.mjs';
import { blockedComponents, openWithdrawal, withdrawalErrors } from './package-release.mjs';
import { selectSlice, SliceError, TOTAL_TOLERANCE, hasValue, rowValue, isOtherAggregate } from './slice.mjs';
import { unitInfo } from './units.mjs';

const schemaRoot = fileURLToPath(new URL('../schemas/packages/', import.meta.url));
// O 0.2.0 e o 0.3.0 só guardam os esquemas que mudaram. Os demais continuam no 0.1.0.
const BASE_CONTRACT = '0.1.0', PACKAGE_CONTRACTS = [BASE_CONTRACT, '0.2.0'];
// O 0.3.0 só muda a edição: seleção de camadas, data e DOI. Os pacotes seguem nos contratos anteriores.
// O 0.4.0 acrescenta a nota do indicador ao crédito (#16). As edições novas com seleção usam o último.
export const RELEASE_CONTRACTS = ['0.3.0', '0.4.0'], RELEASE_CONTRACT = RELEASE_CONTRACTS.at(-1);
// Uma regra só para o validador e a barreira: todo contrato de edição depois do 0.3.0 conhece a nota e pode exigi-la.
export const hasNotes = contract => RELEASE_CONTRACTS.indexOf(contract) > 0;
// O esquema de direitos 0.4.0 só traz o estado não comercial (#8) e só vale na pasta própria, seja qual for o contrato da edição.
const RIGHTS_CONTRACT = '0.4.0', DOIS_CONTRACT = '0.3.0';
const schemaFile = (contract, name) => {
  const file = join(schemaRoot, contract, name + '.schema.json');
  return existsSync(file) ? file : join(schemaRoot, BASE_CONTRACT, name + '.schema.json');
};
const schemaRunner = fileURLToPath(new URL('../scripts/check-package-schemas.ps1', import.meta.url));
const resources = JSON.parse(readFileSync(new URL('../fixtures/resource-schema.json', import.meta.url), 'utf8'));
const themes = new Set(resources.map(r => r.id));
const layers = resources.flatMap(r => r.stages.map(s => [r.id, s.id, s.metric, s.stage_type]));
// Teto: meia unidade da última casa declarada.
const toleranceCeiling = precision => 0.5 * 10 ** -precision * (1 + 1e-9);
const rootFiles = ['registry.json','rights.json','revisions.json','dois.json','withdrawals.json','legacy.json','incompatibilities.json','.gitattributes'];
const allowed = ['manifest.json','series.json','sources.json','observations.json','entities.json',
  'methods.json','evidence.json','README.md','CHANGELOG.md'];
const required = ['manifest.json','series.json','sources.json','README.md','CHANGELOG.md'];
const id = /^[a-z][a-z0-9_-]*$/;
const version = /^[0-9]+\.[0-9]+\.[0-9]+$/;
const key = (...values) => JSON.stringify(values);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const doi = /^10\.[0-9]{4,9}\/\S+$/;
const date = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
// Conversões decimais a partir da representação numérica JSON; sem erro binário no empate.
function decimal(n){
  const [mantissa,exp='0']=String(n).split('e');
  const [whole,frac='']=mantissa.split('.');
  const power=Number(exp)-frac.length, value=BigInt(whole+frac);
  return power>=0?[value*10n**BigInt(power),1n]:[value,10n**BigInt(-power)];
}
function roundedConversion(value,method){
  if(!Number.isFinite(value)||!Number.isFinite(method.factor)||method.factor<=0||
    !Number.isSafeInteger(method.precision)||method.precision>15||!Number.isFinite(method.tolerance))return NaN;
  const [a,b]=decimal(Math.abs(value)),[c,d]=decimal(method.factor);
  const numerator=(method.operation==='multiply'?a*c:a*d)*10n**BigInt(method.precision);
  const denominator=method.operation==='multiply'?b*d:b*c;
  const rounded=(2n*numerator+denominator)/(2n*denominator);
  return Math.sign(value)*Number(String(rounded)+'e-'+method.precision);
}
// Razão entre duas medidas da mesma fonte, com o mesmo arredondamento decimal das conversões.
function roundedRatio({numerator,denominator},method){
  const [n,d]=[numerator?.value,denominator?.value];
  if(!Number.isFinite(n)||n<0||!Number.isFinite(d)||d<=0||!Number.isFinite(method.factor)||method.factor<=0||
    !Number.isSafeInteger(method.precision)||method.precision>15||!Number.isFinite(method.tolerance))return NaN;
  const [a,b]=decimal(n),[c,e]=decimal(method.factor),[f,g]=decimal(d);
  const top=a*c*g*10n**BigInt(method.precision),bottom=b*e*f;
  return Number(String((2n*top+bottom)/(2n*bottom))+'e-'+method.precision);
}
const compareVersion = (a,b) => {
  const aa = a.split('.').map(BigInt), bb = b.split('.').map(BigInt);
  for (let i=0;i<3;i++) if (aa[i] !== bb[i]) return aa[i] > bb[i] ? 1 : -1;
  return 0;
};

function runSchemas(jobs) {
  const result = spawnSync('pwsh',['-NoLogo','-NoProfile','-NonInteractive','-File',schemaRunner],
    {input:JSON.stringify(jobs),encoding:'utf8',timeout:120000,windowsHide:true});
  if (result.status !== 0) throw Error();
  const invalid=JSON.parse(result.stdout);
  if (!Array.isArray(invalid) || invalid.some(i=>!Number.isInteger(i)||!jobs[i])) throw Error();
  return invalid;
}

// O retorno nunca contém valores das observações nem mensagens brutas de bibliotecas.
// Forma mínima de dois.json, para quem lê a lista. Os campos são conferidos na validação.
export const validDois=list=>Array.isArray(list)&&list.every(x=>typeof x?.release_id==='string'&&typeof x.doi==='string');

// checkSchemas permite testar as regras semânticas onde não há PowerShell 7. O comando não o usa.
// allowNoncommercial só é ligado em packages-nao-comercial/ (#8), que pede README.md na raiz e aceita o estado novo dos direitos.
// allowScientific só é ligado no destino aprovado para dados reais, packages/ (src/scientific-packages.mjs).
export function validatePackages(root, { checkSchemas = runSchemas, allowScientific = false, allowNoncommercial = false } = {}) {
  root = resolve(root);
  const errors = [], blocked = [], documents = new Map(), jobs = [], packages = new Map(), releases = [];
  const fail = (file, rule, row = null) => errors.push({file, row, rule});
  const children = (p, isDir) => {
    try {
      const st = lstatSync(join(root,p));
      if (st.isSymbolicLink() || !st.isDirectory()) throw Error();
      return readdirSync(join(root,p), {withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))
        .filter(entry => {
          if (entry.isSymbolicLink() || !(isDir ? entry.isDirectory() : entry.isFile())) {
            fail(p+'/'+entry.name,'LAYOUT'); return false;
          }
          return true;
        }).map(e=>e.name);
    } catch { fail(p,'LAYOUT'); return []; }
  };
  const read = (p, schema) => {
    try {
      const path = join(root,p), st = lstatSync(path);
      if (!st.isFile() || st.isSymbolicLink()) throw Error();
      const bytes = readFileSync(path);
      const doc = {bytes, value: schema ? JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) : null};
      documents.set(p,doc);
      if (schema) jobs.push({p,file:path,name:schema});
    } catch { fail(p,'READ'); }
  };
  // Retiradas (#119), lidas antes das pastas: elas dizem quais ausências são esperadas.
  let withdrawals=[];
  if(existsSync(join(root,'withdrawals.json'))){
    try{withdrawals=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(readFileSync(join(root,'withdrawals.json'))));}catch{withdrawals=null;}
    const invalid=withdrawalErrors(withdrawals);
    for(const n of invalid)fail('withdrawals.json','WITHDRAWAL',n||null);
    if(invalid.length)withdrawals=[];
  }
  const reference=x=>key(x.package_id,x.version,x.manifest_sha256);
  // Versões de edições retiradas cuja pasta já saiu: 'pacote/versão' para o resumo do manifesto.
  const absent=withdrawals.filter(x=>x.reinstated===null&&!existsSync(join(root,'releases',x.release_id)));
  const removed=new Map(absent.flatMap(x=>x.packages.map(p=>[p.package_id+'/'+p.version,p.manifest_sha256])));
  const isRemoved=name=>removed.has(name)&&!packages.has(name);
  try {
    if(!lstatSync(root).isDirectory()||lstatSync(root).isSymbolicLink()) throw Error();
    const rootNames=allowNoncommercial?[...rootFiles,'README.md']:rootFiles;
    if(allowNoncommercial&&!existsSync(join(root,'README.md')))fail('README.md','REQUIRED');
    for (const e of readdirSync(root,{withFileTypes:true})) {
      if (rootNames.includes(e.name)) {
        if (!e.isFile() || e.isSymbolicLink()) fail(e.name,'LAYOUT');
      } else if (!e.isDirectory() || e.isSymbolicLink() || !id.test(e.name)) fail(e.name,'LAYOUT');
      else if (e.name !== 'releases') {
        for (const v of children(e.name,true)) {
          const p=e.name+'/'+v;
          if (!version.test(v)) { fail(p,'LAYOUT'); continue; }
          const names=children(p,false);
          for (const name of names) {
            if (!allowed.includes(name)) {fail(p+'/'+name,'LAYOUT'); continue;}
            read(p+'/'+name,name.endsWith('.json') ? name.slice(0,-5) : null);
          }
          for (const name of required) if (!names.includes(name)) fail(p+'/'+name,'REQUIRED');
          packages.set(p,{p,id:e.name,v});
        }
      }
    }
    for (const n of ['registry','rights']) read(n+'.json',n);
    for (const n of ['revisions','dois']) if (existsSync(join(root,n+'.json'))) read(n+'.json',n);
    // O Git não guarda pastas vazias: sem edição alguma, releases/ some.
    for (const r of removed.size&&!existsSync(join(root,'releases')) ? [] : children('releases',true)) {
      const p='releases/'+r;
      if (!id.test(r)) {fail(p,'LAYOUT');continue;}
      const names=children(p,false);
      for (const n of names) if (!['index.json','registry.json','rights.json','selection.json'].includes(n)) fail(p+'/'+n,'LAYOUT');
      for (const n of ['index','registry','rights']) read(p+'/'+n+'.json',n);
      if (names.includes('selection.json')) read(p+'/selection.json','selection');
      releases.push({p,r});
    }
  } catch {fail('.','LAYOUT');}
  if ((!packages.size || !releases.length) && !(removed.size && !packages.size && !releases.length)) fail('.','EMPTY');
  // Cada pasta segue o contrato do seu manifesto ou índice. Os arquivos da raiz seguem o 0.1.0.
  const contractOf = folder => (documents.get(folder+'/manifest.json')??documents.get(folder+'/index.json'))?.value?.contract_version;
  if (!errors.length) {
    for (const {p} of packages.values()) if (!PACKAGE_CONTRACTS.includes(contractOf(p))) fail(p,'CONTRACT');
    for (const {p} of releases) {
      const file=p+'/selection.json', stored=documents.has(file), expected=RELEASE_CONTRACTS.includes(contractOf(p));
      if (!expected&&!PACKAGE_CONTRACTS.includes(contractOf(p))) fail(p,'CONTRACT');
      else if (expected!==stored) fail(file,expected?'REQUIRED':'LAYOUT');
    }
  }
  if (!errors.length) {
    const schemaContract = ({p,name}) => {
      if (name==='rights') return allowNoncommercial?RIGHTS_CONTRACT:BASE_CONTRACT;
      if (name==='dois') return DOIS_CONTRACT;
      return p.includes('/')?contractOf(p.slice(0,p.lastIndexOf('/'))):BASE_CONTRACT;
    };
    for (const job of jobs) job.schema=schemaFile(schemaContract(job),job.name);
    try {
      for (const i of checkSchemas(jobs.map(({p,file,schema})=>({p,file,schema})))) fail(jobs[i].p,'SCHEMA');
    } catch {fail('.','SCHEMA_ENGINE');}
  }
  if (errors.length) return {errors,blocked,checked:jobs.length};

  for (const [p,{value}] of documents) {
    if (value === null) continue;
    if (Array.isArray(value)) value.forEach((row,i)=>{if(hasMarkup(row))fail(p,'MARKUP',i+1);});
    else if (hasMarkup(value)) fail(p,'MARKUP');
  }

  const get = p => documents.get(p)?.value;
  const digest = p => documents.has(p) ? hash(documents.get(p).bytes) : null;
  const list = (p,n) => get(p+'/'+n+'.json') ?? [];
  const unique = (rows, fn, file) => {
    const seen=new Set();
    rows.forEach((row,i)=>{const k=fn(row);if(seen.has(k)) fail(file,'DUPLICATE',i+1);seen.add(k);});
  };
  const index = (rows,fn) => new Map(rows.map(r=>[fn(r),r]));
  const checkDate = (d,f,i) => {if(!date(d))fail(f,'DATE',i);};
  const rightsKey = x=>key(x.source_id,x.edition_id,x.component);
  function rights(rows,f) {
    unique(rows,x=>x.id,f);unique(rows,rightsKey,f);
    rows.forEach((x,i)=>{
      if(x.verified_at!==null) checkDate(x.verified_at,f,i+1);
      if([x.license_url,x.evidence_url].some(url=>url!==null&&!httpUrl(url)))fail(f,'URL',i+1);
      if(x.redistribution_allowed===true&&!['verified_open','verified_conditional','verified_noncommercial'].includes(x.estado)) fail(f,'RIGHTS_CONFLICT',i+1);
      if(['verified_open','verified_noncommercial'].includes(x.estado)&&x.redistribution_allowed===true&&
        (!x.license_id||!x.license_url||!x.evidence_url||!x.verified_at))fail(f,'RIGHTS_EVIDENCE',i+1);
    });
  }
  const current=get('registry.json'), currentRights=get('rights.json');
  unique(current,x=>x.series_id,'registry.json');rights(currentRights,'rights.json');
  const currentById=index(current,x=>x.series_id);
  const allSeries=[], methodDefinitions=new Map(), sourceIdentities=new Map();
  for (const pkg of packages.values()) {
    const {p,id:packageId,v}=pkg, m=get(p+'/manifest.json');
    if(m.package_id!==packageId||m.version!==v)fail(p+'/manifest.json','IDENTITY');
    checkDate(m.first_review,p+'/manifest.json');
    if(m.state==='scientific'&&!allowScientific)fail(p+'/manifest.json','STATE');
    unique(m.files,x=>x.path,p+'/manifest.json');
    const actual=[...documents.keys()].filter(f=>f.startsWith(p+'/')&&f!==p+'/manifest.json').map(f=>f.slice(p.length+1)).sort();
    if(key(...actual)!==key(...m.files.map(f=>f.path).sort()))fail(p+'/manifest.json','INVENTORY');
    for (const [i,f] of m.files.entries()) {
      const d=documents.get(p+'/'+f.path);
      if(!d||d.bytes.length!==f.bytes||hash(d.bytes)!==f.sha256||(d.value===null?null:d.value.length)!==f.records)fail(p+'/manifest.json','DIGEST',i+1);
    }
    const ss=list(p,'series'),so=list(p,'sources'),rows=list(p,'observations'),es=list(p,'entities'),ms=list(p,'methods'),ev=list(p,'evidence');
    Object.assign(pkg,{m,ss,so,rows,es,ev});
    allSeries.push(...ss);
    const sourceKey=x=>key(x.source_id,x.edition_id), entityKey=x=>key(x.kind,x.id), methodKey=x=>key(x.method_id,x.version);
    for(const [n,arr,fn] of [['series',ss,x=>x.series_id],['sources',so,sourceKey],['observations',rows,observationKey],
      ['entities',es,entityKey],['methods',ms,methodKey],['evidence',ev,x=>x.evidence_id]])unique(arr,fn,p+'/'+n+'.json');
    if(!rows.length&&!ev.length)fail(p,'REQUIRED');
    const sm=index(ss,x=>x.series_id),som=index(so,sourceKey),em=index(es,entityKey),mm=index(ms,methodKey);
    ss.forEach((s,i)=>{
      const reg=currentById.get(s.series_id);
      if(!reg||reg.package_id!==packageId||reg.indicator_id!==s.indicator_id||reg.definition_version!==s.definition_version)fail(p+'/series.json','REGISTRY',i+1);
      unique(s.operations,x=>x.operation,p+'/series.json');
      let layered=true;
      try { legacyLayer(s,layers); } catch { layered=false; }
      if(!themes.has(s.theme_id)||!layered)fail(p+'/series.json','THEME',i+1);
    });
    ms.forEach((method,i)=>{
      const k=key(packageId,method.method_id,method.version), fields=key(method.operation,method.factor,method.input_unit,method.output_unit,method.precision,method.tolerance,method.missing);
      if(methodDefinitions.has(k)&&methodDefinitions.get(k)!==fields)fail(p+'/methods.json','METHOD_CHANGE',i+1);
      methodDefinitions.set(k,fields);
      if(!Number.isFinite(method.factor)||!Number.isFinite(method.tolerance)||!Number.isSafeInteger(method.precision)||method.precision>15||method.tolerance>toleranceCeiling(method.precision))fail(p+'/methods.json','NUMBER',i+1);
    });
    so.forEach((s,i)=>{
      // Identidade da publicação é global, inclusive entre pacotes de temas diferentes.
      const sourceId=sourceKey(s), identity=key(s.product_id,s.publisher,s.url);
      if(sourceIdentities.has(sourceId)&&sourceIdentities.get(sourceId)!==identity)fail(p+'/sources.json','SOURCE_IDENTITY',i+1);
      sourceIdentities.set(sourceId,identity);
      checkDate(s.accessed_at,p+'/sources.json',i+1);
      // Endereço fictício só em pacote fictício, e endereço real só em pacote científico.
      if(!httpUrl(s.url)||/\.invalid\.?$/.test(new URL(s.url).hostname)!==(m.state==='synthetic'))fail(p+'/sources.json','SOURCE_URL',i+1);
      unique(s.rights,x=>x.component,p+'/sources.json');
    });
    es.forEach((e,i)=>{
      if(e.kind!=='site')return;
      let previous=null;
      for(const h of e.history){
        checkDate(h.from,p+'/entities.json',i+1);
        if(h.to!==null)checkDate(h.to,p+'/entities.json',i+1);
        if((h.to!==null&&h.to<h.from)||(previous&&(previous.to===null||previous.to>=h.from)))fail(p+'/entities.json','PERIOD',i+1);
        if(!em.has(key('territory',h.territory)))fail(p+'/entities.json','ENTITY',i+1);
        if((h.latitude===null)!==(h.longitude===null)||(h.latitude===null&&h.precision!==null)||(h.latitude!==null&&(Math.abs(h.latitude)>90||Math.abs(h.longitude)>180||h.precision===null)))fail(p+'/entities.json','COORDINATES',i+1);
        previous=h;
      }
    });
    rows.forEach((r,i)=>{
      const f=p+'/observations.json',n=i+1,s=sm.get(r.series_id),source=som.get(sourceKey(r));
      if(!source||!s){fail(f,'REFERENCE',n);return;}
      if(!source.rights.some(link=>link.component==='values'))fail(f,'RIGHTS_REFERENCE',n);
      checkDate(r.start,f,n);checkDate(r.end,f,n);if(r.end<r.start)fail(f,'PERIOD',n);
      const e=r.entity;
      const subjects=e.kind==='flow'?[key('territory',e.origin),key('territory',e.destination)]:[entityKey(e)];
      if(subjects.some(k=>!em.has(k)))fail(f,'ENTITY',n);
      if(key(...Object.keys(r.dimensions).sort())!==key(...[...s.dimensions].sort()))fail(f,'DIMENSIONS',n);
      const needsEvidence=r.status==='reported_zero'||r.origin==='modeled_by_source'||!!r.transformation?.operands;
      if(needsEvidence||r.evidence_id!==null){
        const proof=ev.find(x=>x.evidence_id===r.evidence_id);
        if(!proof||proof.decision!=='supports_value'||proof.series_id!==r.series_id||
          sourceKey(proof)!==sourceKey(r))fail(f,'EVIDENCE',n);
      }
      if(r.original_value===null)return;
      if(!Number.isFinite(r.original_value))fail(f,'NUMBER',n);
      if(!r.transformation){if(r.original_unit!==s.unit)fail(f,'UNIT',n);return;}
      // Multiplicação/divisão preservam zero explícito independentemente da tolerância.
      if(r.status==='reported_zero'&&r.transformation.value!==0)fail(f,'CONVERSION',n);
      const method=mm.get(methodKey(r.transformation));
      if(!method){fail(f,'METHOD',n);return;}
      const {operands}=r.transformation, isRatio=method.operation==='ratio';
      if(isRatio!==!!operands){fail(f,'CONVERSION',n);return;}
      // Na razão, o valor original já está na unidade da série, e as duas medidas usam a unidade de entrada.
      const inputs=isRatio?[operands.numerator?.unit,operands.denominator?.unit]:[r.original_unit];
      if(inputs.some(unit=>unit!==method.input_unit)||method.output_unit!==s.unit||(isRatio&&r.original_unit!==s.unit))fail(f,'UNIT',n);
      // Arredondamento decimal para o piloto (empates afastados de zero).
      const expected=isRatio?roundedRatio(operands,method):roundedConversion(r.original_value,method);
      if(!Number.isFinite(expected)||!Number.isFinite(r.transformation.value)||
        Math.abs(expected-r.transformation.value)>method.tolerance)fail(f,'CONVERSION',n);
    });
    // #7: um recorte com "outros" precisa dos países e de um único total mundial, e as parcelas não passam dele.
    // Outro agregado no mesmo recorte é recusado: um resíduo gravado com id errado viraria um segundo total.
    const cuts=new Map();
    rows.forEach((r,i)=>{
      const k=key(r.series_id,r.source_id,r.edition_id,r.start,r.end,Object.entries(r.dimensions).sort());
      if(!cuts.has(k))cuts.set(k,[]);
      cuts.get(k).push({r,n:i+1});
    });
    for(const cut of cuts.values()){
      const global=cut.filter(x=>x.r.entity.kind==='global');
      const other=global.find(x=>isOtherAggregate(x.r));
      const world=global.filter(x=>!isOtherAggregate(x.r));
      if(world.length>1){fail(p+'/observations.json','AGGREGATE',world[1].n);continue;}
      if(!other)continue;
      const countries=cut.filter(x=>x.r.entity.kind==='territory');
      // Sem número publicado, Outros só precisa estar junto dos países: um recorte inteiro sem dado é válido.
      let wrong=!countries.length;
      if(hasValue(other.r)){
        const total=world.length&&hasValue(world[0].r)?rowValue(world[0].r):null;
        wrong||=total===null||!countries.some(x=>hasValue(x.r));
        // Razão, como rendimento por área, não se soma.
        if(!wrong&&unitInfo(sm.get(other.r.series_id)?.unit)?.additive){
          const parts=[...countries,other].reduce((sum,x)=>sum+(hasValue(x.r)?rowValue(x.r):0),0);
          wrong=parts>total+total*TOTAL_TOLERANCE;
        }
      }
      if(wrong)fail(p+'/observations.json','AGGREGATE',other.n);
    }
    ev.forEach((e,i)=>{
      if(!som.has(sourceKey(e))||(e.series_id!==null&&sm.get(e.series_id)?.theme_id!==e.theme_id))fail(p+'/evidence.json','REFERENCE',i+1);
    });
  }
  // Retiradas e correções de nome ficam fora das versões, com motivo e referência.
  const revisions=get('revisions.json')??[], unusedRevisions=new Set(revisions.map((_,i)=>i));
  revisions.forEach((x,i)=>checkDate(x.decided_on,'revisions.json',i+1));
  const revisionsOf=(packageId,type)=>revisions.map((x,i)=>({...x,i})).filter(x=>x.package_id===packageId&&x.type===type);
  // Nome esperado depois das correções decididas entre duas versões.
  const renamed=(packageId,entity,from,to)=>revisionsOf(packageId,'entity_renamed')
    .filter(x=>key(x.entity.kind,x.entity.id)===key(entity.kind,entity.id)&&compareVersion(x.version,from)>0&&compareVersion(x.version,to)<=0)
    .sort((a,b)=>compareVersion(a.version,b.version))
    .reduce((e,x)=>e.name===x.previous_name?{...e,name:x.name}:e,entity);
  try {assertStableSeries(allSeries);}catch{fail('registry.json','SERIES_CHANGE');}
  for (const entry of current) if(!absent.some(x=>x.series.includes(entry.series_id)&&x.packages.some(p=>p.package_id===entry.package_id&&isRemoved(p.package_id+'/'+p.version)))&&![...packages.values()].some(p=>p.id===entry.package_id&&p.ss.some(x=>x.series_id===entry.series_id)))fail('registry.json','REGISTRY');
  for(const {p,id:pkgId,v,m,rows,so,es,ev} of packages.values()){
    const earlier=[...packages.values()].filter(x=>x.id===pkgId&&compareVersion(x.v,v)<0).sort((a,b)=>compareVersion(b.v,a.v));
    if(earlier.some(x=>x.m.state!==m.state))fail(p+'/manifest.json','STATE');
    // A versão anterior pode ter sido removida com a edição retirada. Sem ela, não há o que comparar.
    const before=m.history.previous,gone=!!before&&isRemoved(pkgId+'/'+before)&&compareVersion(before,v)<0&&(!earlier.length||compareVersion(before,earlier[0].v)>0);
    if(!gone&&((earlier.length&&before!==earlier[0].v)||(!earlier.length&&before)))fail(p+'/manifest.json','HISTORY');
    if(!m.history.previous&&rows.some(r=>r.correction))fail(p+'/observations.json','CORRECTION');
    for(const old of earlier){
      const changed=(n,before,after,keyOf,same)=>{
        const now=index(after,keyOf);
        if(before.some(x=>now.has(keyOf(x))&&!same(x,now.get(keyOf(x)))))fail(p+'/'+n+'.json','REVISION');
      };
      changed('sources',old.so,so,x=>key(x.source_id,x.edition_id),sameSourceEdition);
      changed('entities',old.es,es,x=>key(x.kind,x.id),(a,b)=>sameEntity(renamed(pkgId,a,old.v,v),b));
      changed('evidence',old.ev,ev,x=>x.evidence_id,(a,b)=>JSON.stringify(a)===JSON.stringify(b));
    }
    // Sem a versão anterior, resta conferir a decisão contra a versão que ficou.
    if(gone)revisions.forEach((x,i)=>{
      if(x.package_id!==pkgId||x.version!==v)return;
      const holds=x.type==='entity_renamed'?x.name!==x.previous_name&&es.some(e=>key(e.kind,e.id)===key(x.entity.kind,x.entity.id)&&e.name===x.name)
        :!rows.some(r=>observationKey(r)===observationKey(x.observation));
      if(holds)unusedRevisions.delete(i);
    });
    else if(m.history.previous){
      const prev=packages.get(pkgId+'/'+m.history.previous);
      if(!prev||compareVersion(prev.v,v)>=0)fail(p+'/manifest.json','HISTORY');
      else try{
        const now=new Set(rows.map(observationKey)), was=new Set(prev.rows.map(observationKey)), withdrawn=new Set();
        for(const x of revisionsOf(pkgId,'observation_withdrawn').filter(x=>x.version===v)){
          const k=observationKey(x.observation);
          if(was.has(k)&&!now.has(k)&&!withdrawn.has(k)){withdrawn.add(k);unusedRevisions.delete(x.i);}
        }
        for(const x of revisionsOf(pkgId,'entity_renamed').filter(x=>x.version===v)){
          const named=(list,name)=>list.some(e=>key(e.kind,e.id)===key(x.entity.kind,x.entity.id)&&e.name===name);
          if(x.name!==x.previous_name&&named(prev.es,x.previous_name)&&named(es,x.name))unusedRevisions.delete(x.i);
        }
        assertTracedCorrections(prev.rows.filter(r=>!withdrawn.has(observationKey(r))),prev.v,rows);
        const old=index(prev.rows,observationKey);
        for(const [i,row] of rows.entries()){
          const before=old.get(observationKey(row));
          if(!before&&row.correction)fail(p+'/observations.json','CORRECTION',i+1);
        }
      }catch{fail(p+'/observations.json','CORRECTION');}
    }
  }
  // Decisão que não corresponde a uma mudança real é recusada.
  for(const i of unusedRevisions)if(!isRemoved(revisions[i].package_id+'/'+revisions[i].version))fail('revisions.json','REVISION_RECORD',i+1);
  // Seleção de camadas da edição (desde o 0.3.0). Cada escolha aponta para o que a edição contém, e cada fonte tem crédito.
  // A conversão de cada escolha é conferida à parte, em package-selection.mjs. Devolve as coordenadas bloqueadas.
  function checkSelection(f,{selections,publishers,credits},chosen,rr,contract){
    const sourceKey=x=>key(x.source_id,x.edition_id);
    unique(selections,x=>x.id,f);
    unique(selections,x=>x.layer?key(x.layer.resource_id,x.layer.stage_id):x.id,f);
    unique(selections,x=>key(x.as,x.series_id,x.source_id,x.edition_id,Object.entries(x.dimensions).sort(),x.period.mode,x.period.start,x.period.end),f);
    unique(publishers,x=>x.source_id,f);unique(credits,rightsKey,f);
    const credited=new Set(),detailed=new Set(),coordinates=new Map();
    selections.forEach((x,i)=>{
      const n=i+1,owner=chosen.find(pkg=>pkg.ss.some(s=>s.series_id===x.series_id)),s=owner?.ss.find(s=>s.series_id===x.series_id);
      credited.add(key(x.source_id,x.edition_id,'values'));
      if(x.as==='detail')detailed.add(x.source_id);
      if(x.coordinate_source){
        const id=sourceKey(x.coordinate_source),found=rr.filter(y=>sourceKey(y)===id&&y.component==='coordinates');
        credited.add(key(x.coordinate_source.source_id,x.coordinate_source.edition_id,'coordinates'));
        if(found.length!==1)fail(f,'RIGHTS_REFERENCE',n);
        else coordinates.set(id,{...x.coordinate_source,rights:[{component:'coordinates',rights_id:found[0].id}]});
      }
      if(x.period.mode==='common'){
        checkDate(x.period.start,f,n);checkDate(x.period.end,f,n);
        if(x.period.end<x.period.start)fail(f,'PERIOD',n);
      }
      if(!s||!owner.so.some(y=>sourceKey(y)===sourceKey(x))){fail(f,'REFERENCE',n);return;}
      if(key(...Object.keys(x.dimensions).sort())!==key(...[...s.dimensions].sort()))fail(f,'DIMENSIONS',n);
      const layer=layers.find(([resource,,metric])=>resource===s.theme_id&&metric===s.indicator_id);
      const {resource_id,stage_id,stage_type}=x.layer??{};
      if((x.as==='layer')!==!!x.layer||(x.layer&&key(resource_id,stage_id,s.indicator_id,stage_type)!==key(...layer??[])))fail(f,'LAYER',n);
    });
    // Nem falta nem sobra: o registro descreve só o que a edição oferece.
    const same=(a,b)=>key(...[...a].sort())===key(...[...b].sort());
    if(!same(new Set(publishers.map(x=>x.source_id)),detailed))fail(f,'PUBLISHER');
    if(!same(new Set(credits.map(rightsKey)),credited)||credits.some(x=>!x.text?.trim())||(hasNotes(contract)&&!notesMatch(selections,credits,chosen)))fail(f,'CREDIT');
    return blockedComponents([...coordinates.values()],currentRights,{allowNoncommercial}).length;
  }
  // Nota do indicador (0.4.0): de série oferecida com aquela fonte, uma por série, e obrigatória quando o recorte oferecido
  // traz valor transformado pelo ModAtlas. A existência da nota é conferida aqui, e o que ela diz, na revisão humana.
  function notesMatch(selections,credits,chosen){
    const ofSeries=(source,series_id)=>key(source.source_id,source.edition_id,series_id);
    const offered=new Set(selections.map(x=>ofSeries(x,x.series_id))),noted=new Set();
    for(const credit of credits){
      if(credit.notes===undefined)continue;
      if(credit.component!=='values'||!credit.notes.length)return false;
      for(const note of credit.notes){
        const id=ofSeries(credit,note.series_id);
        if(!note.text?.trim()||!offered.has(id)||noted.has(id))return false;
        noted.add(id);
      }
    }
    return selections.every(x=>noted.has(ofSeries(x,x.series_id))||!transformed(x,chosen));
  }
  function transformed(offer,chosen){
    const pkg=chosen.find(({ss})=>ss.some(s=>s.series_id===offer.series_id));
    if(!pkg)return false;
    try {
      const {rows,totals}=selectSlice({series:pkg.ss,sources:pkg.so,observations:pkg.rows,entities:pkg.es,evidence:pkg.ev},offer);
      return [...rows,...totals].some(r=>r.transformation);
    } catch(error) {
      // Recorte impossível já é recusado por outra regra.
      if(error instanceof SliceError)return false;
      throw error;
    }
  }
  const referenced=new Set(), releaseStates=new Map();
  for(const {p,r} of releases){
    const i=get(p+'/index.json'),reg=get(p+'/registry.json'),rr=get(p+'/rights.json');
    if(i.release_id!==r)fail(p+'/index.json','IDENTITY');
    if(i.registry_sha256!==digest(p+'/registry.json')||i.rights_sha256!==digest(p+'/rights.json'))fail(p+'/index.json','DIGEST');
    unique(i.packages,x=>x.package_id,p+'/index.json');unique(reg,x=>x.series_id,p+'/registry.json');rights(rr,p+'/rights.json');
    const selectedSeries=[],states=new Set(),chosen=[];
    for(const item of i.packages){
      const name=item.package_id+'/'+item.version,pkg=packages.get(name);
      if(!pkg||item.manifest_sha256!==digest(name+'/manifest.json')){fail(p+'/index.json','PACKAGE');continue;}
      referenced.add(name);states.add(pkg.m.state);chosen.push(pkg);
      if(compareVersion(pkg.m.contract_version,i.contract_version)>0)fail(p+'/index.json','CONTRACT');
      selectedSeries.push(...pkg.ss.map(s=>({series_id:s.series_id,package_id:pkg.id,indicator_id:s.indicator_id,definition_version:s.definition_version})));
      for(const src of pkg.so)for(const link of src.rights){
        if(rr.filter(x=>x.id===link.rights_id&&rightsKey(x)===key(src.source_id,src.edition_id,link.component)).length!==1)fail(p+'/rights.json','RIGHTS_REFERENCE');
      }
      const count=blockedComponents(pkg.so,currentRights,{allowNoncommercial}).length;
      if(count)blocked.push({release:r,package:name,components:count});
    }
    // A demonstração fictícia nunca divide uma edição com dados reais.
    if(states.size>1)fail(p+'/index.json','STATE');
    releaseStates.set(r,states);
    const selection=get(p+'/selection.json');
    if(selection){
      checkDate(i.date,p+'/index.json');
      if(i.selection_sha256!==digest(p+'/selection.json'))fail(p+'/index.json','DIGEST');
      const count=checkSelection(p+'/selection.json',selection,chosen,rr,i.contract_version);
      if(count)blocked.push({release:r,package:'coordinates',components:count});
    }
    // Sem a seleção, a mesma edição científica poderia gerar mapas diferentes.
    else if(states.has('scientific'))fail(p+'/index.json','SELECTION');
    const signature=x=>key(x.series_id,x.package_id,x.indicator_id,x.definition_version);
    const rs=new Set(reg.map(signature));
    if(selectedSeries.length!==reg.length||selectedSeries.some(x=>!rs.has(signature(x)))||reg.some(x=>!current.some(c=>signature(c)===signature(x))))fail(p+'/registry.json','REGISTRY');
    unique(selectedSeries,x=>x.series_id,p+'/index.json');
  }
  // A pasta da edição retirada pode ter sido removida à parte. O registro guarda o resumo, os pacotes e o DOI.
  withdrawals.forEach((x,i)=>{
    const f='releases/'+x.release_id+'/index.json';
    const kept=documents.has(f)&&digest(f)===x.index_sha256&&key(...get(f).packages.map(reference))===key(...x.packages.map(reference))&&
      (get(f).selection_sha256??null)===x.selection_sha256&&key(...get('releases/'+x.release_id+'/registry.json').map(s=>s.series_id))===key(...x.series);
    if(documents.has(f)?!kept:!openWithdrawal(withdrawals,x.release_id))fail('withdrawals.json','WITHDRAWAL',i+1);
  });
  // Uma versão removida não reaparece com outro conteúdo.
  for(const [name,manifest] of removed)if(packages.has(name)&&digest(name+'/manifest.json')!==manifest)fail(name,'WITHDRAWAL');
  // O DOI pode ser registrado depois da edição, sem regravar a pasta dela. Edição fictícia não recebe DOI.
  const listed=documents.has('dois.json')?get('dois.json'):[],dois=validDois(listed)?listed:[];
  if(dois!==listed)fail('dois.json','DOI');
  unique(dois,x=>x.release_id,'dois.json');unique(dois,x=>x.doi?.toLowerCase(),'dois.json');
  dois.forEach((x,i)=>{
    checkDate(x.registered_on,'dois.json',i+1);
    const removed=!releaseStates.has(x.release_id)&&openWithdrawal(withdrawals,x.release_id)?.doi===x.doi;
    if(!doi.test(x.doi)||!(removed||releaseStates.get(x.release_id)?.has('scientific')))fail('dois.json','DOI',i+1);
  });
  // O DOI não muda nem some depois da retirada.
  withdrawals.forEach(x=>{
    const now=dois.find(y=>y.release_id===x.release_id)?.doi??null;
    if((x.doi!==null||x.reinstated===null)&&now!==x.doi)fail('dois.json','DOI');
  });
  for(const p of packages.keys())if(!referenced.has(p))fail(p,'UNREFERENCED');
  return {errors,blocked,checked:jobs.length};
}
