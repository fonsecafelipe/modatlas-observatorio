// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Propostas B e C: cor, movimento e painel de acessibilidade sobre os quadros da UX-01.
import { CORES } from './cores.mjs';
import { iniciar, estado, desenhar, ajustarGaveta, mostrarQuadro } from '../ux-01/vistas.mjs';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const sistemaCalmo = matchMedia('(prefers-reduced-motion: reduce)');
const inicial = () => ({ padrao: 'padrao', contraste: false, texto: false, calmo: sistemaCalmo.matches, foco: false });
let proposta = 'B', pref = inicial(), painel = false, icones = null;
const SUAVE = 'cubic-bezier(.23,1,.32,1)', CORPO = 'cubic-bezier(.77,0,.175,1)';

/* ---- cor ---- */
const PADROES = [['padrao', 'Padrão', 'Pensado para todas as visões'], ['vermelhoVerde', 'Vermelho e verde', 'Para protanopia e deuteranopia'],
  ['azulAmarelo', 'Azul e amarelo', 'Para tritanopia'], ['semCor', 'Sem cor', 'Para impressão ou quem não distingue cores']];
function vestir() {
  const b = document.body, { mar, padroes } = CORES[proposta], c = padroes[pref.padrao];
  b.dataset.proposta = proposta;
  const vars = { mar, vazio: c.vazio, linha: c.linha, halo: c.halo, realce: proposta === 'B' ? '#1e1b29' : '#ffffff', pt: proposta === 'B' ? '#1f3180' : '#c6f24f', ponto: proposta === 'B' ? '#1e1b29' : '#c9d4df' };
  c.tons.forEach((t, i) => { vars[`t${i + 1}`] = t; });
  for (const k in vars) b.style.setProperty(`--${k}`, vars[k]);
  for (const k of ['contraste', 'texto', 'calmo', 'foco']) b.toggleAttribute(`data-${k}`, pref[k]);
  $$('[data-proposta]', $('.prancha-topo')).forEach(x => x.setAttribute('aria-pressed', x.dataset.proposta === proposta));
}
const mostra = k => { const c = CORES[proposta].padroes[k]; return `<svg width="92" height="22" aria-hidden="true">${[c.vazio, ...c.tons].map((t, i) => `<rect x="${i * 14}" width="14" height="22" fill="${t}"/>`).join('')}<rect x="74" width="18" height="22" fill="${c.halo}"/><path d="M74 22L84 0M82 22L92 0" stroke="${c.linha}" stroke-width="2"/></svg>`; };

/* ---- peças ---- */
const PESSOA = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="7.2" r="1.1" fill="currentColor"/><path d="M7.5 10.5c3 .9 6 .9 9 0M12 11v3.2m0 0L9.6 18m2.4-3.8 2.4 3.8"/></svg>';
const EIXO = { // carretel, circuito, raio
  'Produção têxtil': '<path d="M6 4h12M6 20h12M8 4v16M16 4v16M8 8l8 2M8 12l8 2M8 16l8 2"/>',
  'Infraestrutura digital': '<rect x="7" y="7" width="10" height="10"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  Energia: '<path d="M13 3 5 13.5h6L10 21l9-11h-6.5z"/>' };
const icEixo = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">${EIXO[n]}</svg>`;
const icTema = id => icones?.querySelector(`#icon-${id}`) ? `<svg class="ic" aria-hidden="true"><use href="#icon-${id}"/></svg>` : '';
const LIGA = [['contraste', 'Alto contraste'], ['texto', 'Texto maior'], ['calmo', 'Reduzir movimento'], ['foco', 'Modo foco: só mapa e legenda']];
const acess = () => `<section class="acess" role="dialog" aria-label="Acessibilidade"><header><h2 tabindex="-1">Acessibilidade</h2><button data-acess>Fechar</button></header>
  <h3 id="ac-cor">Cores do mapa</h3><div role="radiogroup" aria-labelledby="ac-cor">${PADROES.map(([k, n, d]) => `<button class="cor" role="radio" aria-checked="${pref.padrao === k}" data-padrao="${k}"><span>${n}</span><small>${d}</small>${mostra(k)}</button>`).join('')}</div>
  <h3>Leitura</h3>${LIGA.map(([k, n]) => `<button class="liga" role="switch" aria-checked="${pref[k]}" data-liga="${k}"><span>${n}</span><i></i></button>`).join('')}
  <footer>${estado().v.camadas.length && !estado().v.tabela && estado().amb === 'explorar' ? '<button data-ver-tabela>Ver como tabela</button>' : ''}<button data-restaurar>Restaurar</button></footer></section>`;

/* ---- movimento ---- */
let foto = null, momento = null;
const parado = () => pref.calmo || document.hidden;
const escala = () => { const t = $('.tela'); return t ? t.getBoundingClientRect().width / t.offsetWidth : 1; };
const lugar = el => { const t = $('.tela').getBoundingClientRect(), r = el.getBoundingClientRect(), e = escala(); return { x: (r.left - t.left) / e, y: (r.top - t.top) / e, w: r.width / e, h: r.height / e }; };
const chave = v => v.camadas.map(c => `${c.id}/${c.i}`);
const voar = (el, de, para, ms, opc = {}) => { if (!de || !para.w || (Math.abs(de.x - para.x) < 1 && Math.abs(de.y - para.y) < 1 && Math.abs(de.w - para.w) < 1)) return;
  el.style.transformOrigin = '0 0';
  return el.animate([{ transform: `translate(${de.x - para.x}px,${de.y - para.y}px) scale(${opc.soMove ? 1 : de.w / para.w})`, opacity: opc.de ?? 1 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: CORPO, fill: 'backwards' }); };
const surgir = (el, ms = 220, y = 8, delay = 0) => el?.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, delay, easing: SUAVE, fill: 'backwards' });

function antes() {
  const t = $('.tela'); if (!t) { foto = null; return; }
  const { v, formato, amb } = estado(), mapas = $$('.mapa svg');
  foto = { formato, amb, quadroAmb: !!$('.texto-amb'), ch: foto?.agora?.ch || [], comp: foto?.agora?.comp, analise: !!$('.analise'), painel: !!$('.painel'), faixa: !!$('.faixa'), tabela: !!$('.tab-area'), acess: !!$('.acess'),
    mapas: mapas.map(lugar), cores: mapas.length === 1 && !parado() ? new Map($$('path[data-iso]:not(.linhas)', mapas[0]).map(p => [p.dataset.iso, getComputedStyle(p).fill])) : null,
    cartoes: new Map($$('.cartao').map(c => [$('h3', c).dataset.id, lugar(c)])), gaveta: $('.gaveta') ? lugar($('.gaveta')) : null, prop: foto?.agora?.prop };
}
const colunaX = (p, larg) => { const b = p.getBBox(); return Math.min(1, Math.max(0, (b.x + b.width / 2) / larg)); };

// Entrada: em B os países passam por banhos de tinta, do tom mais claro ao seu; em C uma varredura acende o mapa.
function entrada(svg) {
  const vazio = getComputedStyle(document.body).getPropertyValue('--vazio').trim(), tons = [1, 2, 3, 4].map(i => getComputedStyle(document.body).getPropertyValue(`--t${i}`).trim());
  if (proposta === 'C') varredura(svg, 850);
  $$('path[data-dado]:not(.linhas)', svg).forEach(p => { const n = +p.dataset.dado, x = colunaX(p, 1000);
    if (!n) return p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 300, fill: 'backwards' });
    if (proposta === 'B') p.animate([vazio, ...tons.slice(0, n)].map(fill => ({ fill })), { duration: 210 * n, delay: 60 + x * 160, easing: 'ease-out', fill: 'backwards' });
    else p.animate([{ fill: vazio }, { fill: '#ffffff', offset: .35 }, { fill: tons[n - 1] }], { duration: 420, delay: x * 800, easing: 'ease-out', fill: 'backwards' }); });
}
// Segundo tema: em B o contorno chega como um pesponto; em C, com a varredura.
function segundo(svg) {
  if (proposta === 'C') varredura(svg, 850);
  $$('.linhas', svg).forEach(p => { const x = colunaX(p, 1000);
    p.animate(proposta === 'B' ? [{ opacity: 0, fillOpacity: 0, strokeDasharray: '4 3', strokeDashoffset: 28 }, { opacity: 1, fillOpacity: 0, strokeDasharray: '4 3', strokeDashoffset: 8, offset: .55 }, { opacity: 1, fillOpacity: 1, strokeDasharray: '4 3', strokeDashoffset: 0 }]
      : [{ opacity: 0 }, { opacity: 1 }], { duration: proposta === 'B' ? 620 : 260, delay: x * (proposta === 'B' ? 420 : 800), easing: 'ease-out', fill: 'backwards' }); });
}
function varredura(svg, ms) {
  if ($('.varre', svg)) return; // entrar já com dois temas pede uma varredura só
  svg.insertAdjacentHTML('beforeend', '<rect class="varre" x="0" y="-60" width="3" height="700" style="fill:#c6f24f;stroke:none;pointer-events:none"/>');
  const r = $('.varre', svg); r.animate([{ transform: 'translateX(0)', opacity: .9 }, { transform: 'translateX(1000px)', opacity: .9 }], { duration: ms, easing: 'linear' }).finished.finally(() => r.remove());
}
// As linhas do mapa usam cópias dos padrões, ampliadas quando o mapa encolhe: o espaçamento na tela fica constante e a trama densa não vira mancha.
function tramar() {
  const svg = $('.mapa svg'); if (!svg) return;
  const s = lugar(svg).w / 1000, k = Math.max(1, 1 / s), defs = $('.defs defs');
  for (const id of ['l1', 'l2', 'l3', 'z1', 'z2']) {
    let p = $(`#mapa-${id}`);
    if (!p) { p = $(`#${id}`).cloneNode(true); p.id = `mapa-${id}`; defs.append(p); }
    p.setAttribute('patternTransform', `${id[0] === 'l' ? 'rotate(45) ' : ''}scale(${k})`);
  }
  $$('.mapa path[data-iso]').forEach(p => { if (p.style.fill.includes('url(')) p.style.fill = p.style.fill.replace(/#(?=[lz]\d)/, '#mapa-'); });
  // país pequeno ganha contorno mais forte: mesmo sem espaço para as linhas, dá para ver que o segundo tema está ali
  $$('.linhas').forEach(p => { const b = p.getBBox(); p.style.strokeWidth = (Math.max(b.width, b.height) * s < 16 ? 1.8 : 1.1) * Math.min(k, 2); });
}
function depois() {
  const { v, formato, amb } = estado(), ch = chave(v), f = foto, agora = { ch, comp: !!v.comp, prop: proposta }, m = momento; momento = null;
  $$('.cartao h3').forEach((h, n) => { h.dataset.id = ch[n]; h.insertAdjacentHTML('afterbegin', icTema(v.camadas[n]?.id)); });
  tramar();
  const tela = $('.tela');
  if (pref.foco && amb === 'explorar') tela.insertAdjacentHTML('beforeend', '<button class="sai-foco" data-liga="foco">Sair do modo foco</button>');
  tela.insertAdjacentHTML('beforeend', '<div class="dica" aria-hidden="true"></div>');
  if (painel) { tela.insertAdjacentHTML('beforeend', acess()); if (!f?.acess && !parado()) surgir($('.acess'), 220, estado().tela === 'pc' ? -8 : 40); }
  foto = { agora };
  if (parado()) return;
  const svgs = $$('.mapa svg'), mesmo = f && f.formato === formato && f.prop === proposta;
  if (amb !== 'explorar') { if (!mesmo || f.amb !== amb) $$('.pergunta, .sobre section').slice(0, 5).forEach((el, i) => surgir(el, 320, 14, i * 55)); return; }
  if (m === 'entrada' || (svgs.length === 1 && v.camadas.length && (!mesmo || !f.mapas.length && !f.tabela || !f.ch.length))) { entrada(svgs[0]); if (v.camadas[1]) segundo(svgs[0]); $$('.cartao').forEach((c, i) => surgir(c, 320, 14, 350 + i * 90)); return; }
  if (!mesmo) return;
  if (v.comp && !f.comp && f.mapas.length === 1) { // divisão: o mapa único vira dois
    svgs.forEach((s, i) => { s.style.position = 'relative'; s.style.zIndex = 2 - i; voar(s, f.mapas[0], lugar(s), 700, { de: i ? .35 : 1 }); });
    return $$('.etapa header, .etapa .leg').forEach(el => surgir(el, 260, 8, 480)); }
  if (!v.comp && f.comp && f.mapas.length === 2 && svgs[0]) voar(svgs[0], f.mapas[0], lugar(svgs[0]), 560);
  else if (svgs.length === 1 && f.mapas.length === 1) voar(svgs[0], f.mapas[0], lugar(svgs[0]), 320);
  if (svgs.length === 1 && f.ch.length === 1 && ch.length === 2 && f.ch[0] === ch[0]) segundo(svgs[0]);
  else if (svgs.length === 1 && f.cores && f.ch[0] !== ch[0]) $$('path[data-iso]:not(.linhas)', svgs[0]).forEach(p => { const de = f.cores.get(p.dataset.iso), para = getComputedStyle(p).fill;
    if (de && de !== para) p.animate(/url/.test(de + para) ? [{ opacity: 0 }, { opacity: 1 }] : [{ fill: de }, { fill: para }], { duration: 340, easing: 'ease-in-out' }); });
  $$('.cartao').forEach(c => { const de = f.cartoes.get($('h3', c).dataset.id); if (de) voar(c, de, lugar(c), 320, { soMove: true }); else surgir(c, 300, 14, 120); });
  if (!f.painel) surgir($('.painel'), 200, -8);
  if (!f.faixa) surgir($('.faixa'), 220, -10);
  if (!f.analise) $('.analise')?.animate([{ transform: 'translateX(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: SUAVE });
  if (f.gaveta && $('.gaveta')) { const p = lugar($('.gaveta')); if (Math.abs(p.y - f.gaveta.y) > 1) $('.gaveta').animate([{ transform: `translateY(${f.gaveta.y - p.y}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' }); }
}
const listar = () => {
  $$('.lista .linha[data-tema]').forEach(b => $('span', b).insertAdjacentHTML('afterbegin', icTema(b.dataset.tema)));
  $$('.lista>h3').forEach(h => { if (EIXO[h.textContent]) h.insertAdjacentHTML('afterbegin', icEixo(h.textContent)); });
};

/* ---- ações ---- */
const refazer = foco => { vestir(); desenhar(foco); };
const MOMENTOS = { entrada: () => { momento = 'entrada'; mostrarQuadro('tema'); },
  segundo: () => { mostrarQuadro('tema'); setTimeout(() => { mostrarQuadroCom('eletricidade', 1); }, parado() ? 0 : 1100); },
  divisao: () => { mostrarQuadro('tema'); setTimeout(() => $('[data-comparar]:not(:disabled)')?.click(), parado() ? 0 : 1100); } };
function mostrarQuadroCom(id, i) { estado().v.camadas.push({ id, i, rel: false }); desenhar(); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset;
  const meu = fn => { e.stopImmediatePropagation(); fn(); };
  if (k.proposta) return meu(() => { proposta = k.proposta; refazer(); });
  if (k.momento) return meu(() => MOMENTOS[k.momento]());
  if ('acess' in k) return meu(() => { painel = !painel; desenhar(painel ? '.acess h2' : '[data-acess]'); });
  if (k.padrao) return meu(() => { pref.padrao = k.padrao; refazer(`[data-padrao=${k.padrao}]`); });
  if (k.liga) return meu(() => { pref[k.liga] = !pref[k.liga]; if (k.liga === 'foco') painel = false; refazer(k.liga === 'foco' ? '.sai-foco, [data-acess]' : `[data-liga=${k.liga}]`); });
  if ('restaurar' in k) return meu(() => { pref = inicial(); refazer('[data-restaurar]'); });
  if ('verTabela' in k) return meu(() => { painel = false; pref.foco = false; estado().v.tabela = true; refazer('.tab-area'); });
}, true);
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !(painel || pref.foco)) return; e.stopImmediatePropagation(); if (painel) painel = false; else pref.foco = false; refazer('[data-acess]'); }, true);
document.addEventListener('change', e => { if (e.target.id === 'visao') { const t = e.target.value; document.body.style.setProperty('--visao', t ? `url(#v-${t})` : 'none'); $('#quadros').style.filter = t ? `url(#v-${t})` : ''; } });
$('#quadros').addEventListener('mousemove', e => { const d = $('.dica'); if (!d || estado().tela !== 'pc') return;
  const p = e.target.closest?.('path[data-iso]'), l = $('[data-leitor]'), v = estado().v;
  if (!p || !l || !v.camadas.length || !l.textContent.includes(': ')) return d.classList.remove('on');
  const [pais, ...r] = l.textContent.split(': '); d.innerHTML = '<b></b><span></span>'; d.firstChild.textContent = pais; d.lastChild.textContent = r.join(': ');
  const t = $('.tela').getBoundingClientRect(), s = escala(), x = (e.clientX - t.left) / s, y = (e.clientY - t.top) / s, w = $('.tela').offsetWidth;
  d.style.transform = `translate(${x > w - 300 ? x - 16 - d.offsetWidth : x + 16}px,${Math.max(8, y - d.offsetHeight - 12)}px)`; d.classList.add('on'); });

/* gaveta do celular acompanha o dedo e para na altura mais próxima */
let arrasto = null;
document.addEventListener('pointerdown', e => { const b = e.target.closest('.puxar'); if (!b) return; const g = b.closest('.gaveta'); arrasto = { y: e.clientY, g, b, dy: 0, s: escala() }; b.setPointerCapture(e.pointerId); });
document.addEventListener('pointermove', e => { if (!arrasto) return; arrasto.dy = (e.clientY - arrasto.y) / arrasto.s; if (Math.abs(arrasto.dy) > 4) arrasto.g.style.transform = `translateY(${arrasto.dy}px)`; });
document.addEventListener('pointerup', () => { if (!arrasto) return; const { dy, b } = arrasto, ordem = ['baixa', 'media', 'alta'], i = ordem.indexOf(b.dataset.puxar); arrasto = null;
  if (Math.abs(dy) < 5) return;
  document.addEventListener('click', e => { if (e.target.closest('.puxar')) e.stopImmediatePropagation(); }, { capture: true, once: true });
  setTimeout(() => ajustarGaveta(ordem[Math.min(2, Math.max(0, i + (dy < -30 ? 1 : dy > 30 ? -1 : 0) + (dy < -330 ? 1 : dy > 330 ? -1 : 0)))])); });
document.addEventListener('pointercancel', () => { if (arrasto) arrasto.g.style.transform = ''; arrasto = null; });

/* simulação de visão (Machado et al., 2009) */
const MATRIZ = { protanopia: '.152286 1.052583 -.204868 0 0 .114503 .786281 .099216 0 0 -.003882 -.048116 1.051998 0 0', deuteranopia: '.367322 .860646 -.227968 0 0 .280085 .672501 .047413 0 0 -.011820 .042940 .968881 0 0',
  tritanopia: '1.255528 -.076749 -.178779 0 0 -.078411 .930809 .147602 0 0 .004733 .691367 .303900 0 0', cinza: '.2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0' };
document.body.insertAdjacentHTML('beforeend', `<svg class="defs" aria-hidden="true">${Object.entries(MATRIZ).map(([k, m]) => `<filter id="v-${k}" color-interpolation-filters="linearRGB"><feColorMatrix values="${m} 0 0 0 1 0"/></filter>`).join('')}</svg>`);

const txt = await fetch(new URL('../../../src/resource-icons.svg', import.meta.url)).then(r => r.ok ? r.text() : '').catch(() => '');
document.body.insertAdjacentHTML('beforeend', `<svg class="defs" id="icones" aria-hidden="true">${txt}</svg>`); icones = $('#icones');
vestir();
await iniciar({ util: () => `<button class="util" data-acess aria-expanded="${painel}">${PESSOA}<span class="rot"> Acessibilidade</span></button>`, antes, depois, lista: listar });
vestir();
