// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { editorial } from './editorial.mjs';
import { catalogo } from './catalogo.mjs';
import { iniciar, estado } from '../ux-01/vistas.mjs';
import { MAPA, CINZA, DIRECOES, elementosNovos } from '../direcao-b-refinamentos/tokens.mjs';
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const params=new URLSearchParams(location.search);
const refino='institucional'; let icons=null, anterior=[], manualReduzido=false;
const media=matchMedia('(prefers-reduced-motion: reduce)');
const reduzir=$('#reduzir');
const reduzido=()=>manualReduzido || media.matches;
function aplicarPreferencia() {
  document.body.dataset.movimento = reduzido() ? 'reduzido' : 'normal';
  if (reduzido()) $$('.tela [data-entra]').forEach(el=>el.removeAttribute('data-entra'));
  reduzir.checked = reduzido();
  reduzir.disabled = media.matches;
  reduzir.title = media.matches ? 'Preferência de movimento reduzido do sistema ativa.' : '';
}
function aplicarTokens() {
  document.body.dataset.refino=refino;
  const {tokens}=DIRECOES.analitico, tempo=180, distancia=5;
  for(const tela of $$('.tela')) {
    for(const [k,v] of Object.entries(tokens)) tela.style.setProperty('--'+k,v);
    tela.style.setProperty('--tempo',tempo+'ms');
    tela.style.setProperty('--distancia',distancia+'px');
  }
  const mapa=$('#paleta').value==='cinza'?CINZA:MAPA;
  for(const [k,v] of Object.entries(mapa)) if(k!=='tons') document.body.style.setProperty('--'+k,v);
  mapa.tons.forEach((v,i)=>document.body.style.setProperty('--t'+(i+1),v));
  $$('[data-refino]').filter(el=>el.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.refino===refino)));
}
const TRAÇOS={
  explorar:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  aprender:'<path d="M12 5v15M3 4h5c2 0 4 1 4 3 0-2 2-3 4-3h5v15h-5c-2 0-4 1-4 2 0-1-2-2-4-2H3z"/>',
  sobre:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  temas:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  cruzar:'<rect x="3" y="3" width="12" height="12" rx="2"/><rect x="9" y="9" width="12" height="12" rx="2"/>',
  comparar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M6 12h3M15 12h3"/>',
  mapa:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  tabela:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  analise:'<path d="M4 20V4M4 20h16M8 16v-4M13 16V8M18 16V5"/>',
  compartilhar:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8 11 7.8-4.5M8 13l7.8 4.5"/>',
  limpar:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  textil:'<path d="M5 4h14M5 20h14M8 4v16M16 4v16M8 7l8 3M8 11l8 3M8 15l8 3"/>',
  digital:'<rect x="7" y="7" width="10" height="10"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  energia:'<path d="m13 3-8 11h6l-1 7 9-12h-7z"/>'
};
const ic=k=>'<svg class="icone ico-funcao" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">'+TRAÇOS[k]+'</svg>';
const temaIcone=id=>id&&icons?.querySelector('#icon-'+id)?'<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#icon-'+id+'"/></svg>':'';
const eixos={'Produção têxtil':'textil','Infraestrutura digital':'digital','Energia':'energia'};
function listar() {
  $$('.lista .linha[data-tema]').forEach(b=>{const s=$('span',b);if(s&&!$('.icone',s)) s.insertAdjacentHTML('afterbegin',temaIcone(b.dataset.tema));});
  $$('.lista>h3').forEach(h=>{if(eixos[h.textContent]&&!$('.icone',h))h.insertAdjacentHTML('afterbegin',ic(eixos[h.textContent]));});
}
const acoes={
  'nav [data-amb="explorar"]':'explorar','nav [data-amb="aprender"]':'aprender','nav [data-amb="sobre"]':'sobre',
  '[data-painel="novo"]':'temas','[data-painel="somar"]':'cruzar','[data-comparar]':'comparar',
  '[data-rep="mapa"]':'mapa','[data-rep="tabela"]':'tabela','[data-analise]':'analise',
  '[data-compartilhar]':'compartilhar','[data-limpar-vista]':'limpar'
};
function decorar() {
  aplicarTokens();
  const {v,amb}=estado();
  $$('.pc .marca:not(.volta)').forEach(b=>{
    if(!$('.posicionamento',b)) b.insertAdjacentHTML('beforeend','<small class="posicionamento">Observatório para ensino e pesquisa em Moda</small>');
  });
  $$('.tela .busca').forEach(input=>{
    if(input.parentElement.classList.contains('campo-busca'))return;
    const wrap=document.createElement('div');
    wrap.className='campo-busca';
    input.before(wrap);
    wrap.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>';
    wrap.append(input);
  });
  for(const [sel,k] of Object.entries(acoes)) $$('.tela '+sel).forEach(b=>{if(!$('.icone',b)) b.insertAdjacentHTML('afterbegin',ic(k));});
  $$('.cartao h3').forEach((h,i)=>{if(!$('.icone',h)&&v.camadas[i])h.insertAdjacentHTML('afterbegin',temaIcone(v.camadas[i].id));});
  if(amb==='explorar') $$('.mapa svg').forEach((svg,i)=>{
    const w=svg.getBoundingClientRect().width;
    const tela=$('.tela'), escala=tela.getBoundingClientRect().width/tela.offsetWidth;
    const fator=Math.max(1,1000/(w/escala||1000));
    for(const id of ['l1','l2','l3','z1','z2']){
      const novo='refino-'+i+'-'+id, orig=document.getElementById(id);
      if(!orig)continue;
      let p=document.getElementById(novo);
      if(!p){p=orig.cloneNode(true);p.id=novo;orig.parentNode.append(p);}
      p.setAttribute('patternTransform',(id[0]==='l'?'rotate(45) ':'')+'scale('+fator+')');
    }
    $$('path[data-iso]',svg).forEach(p=>{
      if(p.style.fill.includes('url('))p.style.fill=p.style.fill.replace(/#(?=[lz]\d)/,'#refino-'+i+'-');
      if(p.classList.contains('linhas'))p.style.strokeWidth=String(Math.min(2.5,1.15*fator));
    });
  });
}
// Anima apenas o aparecimento de um componente novo; nunca o preenchimento dos valores,
// a escala, a mudança de países ou o mapa inteiro.
const componentes=()=>$$('.tela :is(.painel,.analise,.cartao,.fichario,.tab-area,.pergunta)').map(el=>{
  const titulo=el.querySelector('h2,h3,h4')?.textContent||'';
  const contexto=el.parentElement.closest('.analise,.gaveta,.pilha,.texto-amb')?.className||'';
  const detalhe=el.matches('.cartao')?el.querySelector('p')?.textContent||'':'';
  return {el,id:el.className+'|'+contexto+'|'+titulo+'|'+detalhe};
});
function antes(){anterior=componentes().map(x=>x.id);}
function depois(){
  editorial();
  decorar();
  if(reduzido()||!anterior.length)return;
  const atual=componentes(), novos=new Set(elementosNovos(anterior,atual.map(x=>x.id)));
  atual.forEach(({el,id})=>{if(novos.has(id)&&!el.parentElement.closest('[data-entra]'))el.dataset.entra='';});
}
document.addEventListener('animationend',e=>{if(e.animationName==='entrada'&&e.target instanceof HTMLElement)e.target.removeAttribute('data-entra');});
$('#paleta').addEventListener('change',aplicarTokens);
reduzir.addEventListener('change',()=>{manualReduzido=reduzir.checked;aplicarPreferencia();});
media.addEventListener('change',aplicarPreferencia);
const svg=await fetch(new URL('../../../src/resource-icons.svg',import.meta.url)).then(r=>r.ok?r.text():'').catch(()=> '');
if(svg){const box=document.createElement('div');box.className='defs';box.setAttribute('aria-hidden','true');box.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>'+svg+'</defs></svg>';document.body.append(box);icons=box;}
aplicarPreferencia();aplicarTokens();
await iniciar({antes,depois,lista:listar,catalogo});
// Atalhos da prancha para conferir exatamente o mesmo quadro e formato.
const formatos=['pc','pc-compacto','celular','celular-compacto'];
if(formatos.includes(params.get('tela'))) $('.grupo [data-tela="'+params.get('tela')+'"]').click();
const quadro=$('#quadro');
if([...quadro.options].some(o=>o.value===params.get('quadro'))){quadro.value=params.get('quadro');quadro.dispatchEvent(new Event('change',{bubbles:true}));}

if(params.get('painel')==='temas') {
  ($('.tela [data-painel="novo"]') || $('.tela [data-aba="Temas"]'))?.click();
}