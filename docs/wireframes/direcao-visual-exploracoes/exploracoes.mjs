// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { iniciar, desenhar, estado } from '../ux-01/vistas.mjs';
export const ESTUDOS = {
  atlas: { mar:'#e5e9e4', vazio:'#faf6ed', tons:['#bad1c9','#7eaaa3','#3c7775','#133e43'], linha:'#7d3318', halo:'#fffaf1', realce:'#151f24', pt:'#173c41', ponto:'#173c41' },
  arquivo: { mar:'#e9edf3', vazio:'#fdfdfd', tons:['#c2d2ec','#86a6d6','#426eb0','#193e78'], linha:'#63341b', halo:'#ffffff', realce:'#162033', pt:'#193e78', ponto:'#193e78' },
  laboratorio: { mar:'#e3e7e0', vazio:'#fdfcf8', tons:['#cfdbc0','#9caf83','#647b46','#273c24'], linha:'#5c294e', halo:'#ffffff', realce:'#182519', pt:'#362338', ponto:'#362338' }
};
const CINZA={mar:'#e3e3e3',vazio:'#fff',tons:['#d0d0d0','#a1a1a1','#686868','#303030'],linha:'#131313',halo:'#fff',realce:'#000',pt:'#000',ponto:'#000'};
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
let estudo='atlas', semCor=false, icons=null;
function aplicar() {
  document.body.dataset.proposta=estudo;
  const c=semCor?CINZA:ESTUDOS[estudo];
  for(const [k,v] of Object.entries(c)) if(k!=='tons') document.body.style.setProperty('--'+k,v);
  c.tons.forEach((v,i)=>document.body.style.setProperty('--t'+(i+1),v));
  $$('[data-estudo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.estudo===estudo)));
}
// O desenho dos temas vem dos símbolos existentes do projeto.
const EIXOS={
 'Produção têxtil':'<path d="M5 4h14M5 20h14M8 4v16M16 4v16M8 7l8 3M8 11l8 3M8 15l8 3"/>',
 'Infraestrutura digital':'<rect x="7" y="7" width="10" height="10"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
 'Energia':'<path d="m13 3-8 11h6l-1 7 9-12h-7z"/>'};
const ic=(p)=>'<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const temaIcone=id=>id&&icons?.querySelector('#icon-'+id)?'<svg class="icone" aria-hidden="true"><use href="#icon-'+id+'"/></svg>':'';
function listar() {
  $$('.lista .linha[data-tema]').forEach(b=>{const s=$('span',b);if(s&&!$('.icone',s)) s.insertAdjacentHTML('afterbegin',temaIcone(b.dataset.tema));});
  $$('.lista>h3').forEach(h=>{if(EIXOS[h.textContent])h.insertAdjacentHTML('afterbegin',ic(EIXOS[h.textContent]));});
}
function decorar() {
  const {v,amb}=estado();
  $$('.cartao h3').forEach(h=>{if(!$('.icone',h)){const c=v.camadas[$$('.cartao h3').indexOf(h)];if(c)h.insertAdjacentHTML('afterbegin',temaIcone(c.id));}});
  // O aviso fica sempre visível; as cores cartográficas não indicam ações.
  if(amb==='explorar') $$('.mapa svg').forEach(svg=>{
    const w=svg.getBoundingClientRect().width;
    const tela=$('.tela'), escala=tela.getBoundingClientRect().width/tela.offsetWidth;
    const fator=Math.max(1,1000/(w/escala||1000));
    for(const id of ['l1','l2','l3','z1','z2']){
      const novo='mapa-'+id;
      let p=document.getElementById(novo);
      if(!p){const orig=document.getElementById(id);p=orig.cloneNode(true);p.id=novo;orig.parentNode.append(p);}
      p.setAttribute('patternTransform',(id[0]==='l'?'rotate(45) ':'')+'scale('+fator+')');
    }
    $$('path[data-iso]',svg).forEach(p=>{
      if(p.style.fill.includes('url('))p.style.fill=p.style.fill.replace(/#(?=[lz]\d)/,'#mapa-');
      if(p.classList.contains('linhas'))p.style.strokeWidth=String(Math.min(2.5,1.15*fator));
    });
  });
}
document.addEventListener('click', e=>{const b=e.target.closest('[data-estudo]');if(!b)return; estudo=b.dataset.estudo;aplicar();});
$('#paleta').addEventListener('change',e=>{semCor=e.target.value==='cinza';aplicar();});
const svg=await fetch(new URL('../../../src/resource-icons.svg',import.meta.url)).then(r=>r.ok?r.text():'').catch(()=> '');
if(svg){const box=document.createElement('div');box.className='defs';box.setAttribute('aria-hidden','true');box.innerHTML=svg;document.body.append(box);icons=box;}
aplicar();
await iniciar({depois:decorar,lista:listar});
