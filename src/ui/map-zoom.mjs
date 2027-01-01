// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { html, setHtml } from '../html.mjs';
import { wheelFactor, createPinch } from './gestures.mjs';

// A vista mundial mantém o enquadramento do mapa. A ampliada alcança os extremos polares.
const worldBox = [0,0,1000,520];
const bounds = [0,-4,1000,644];
const zoomLimit = 256;

// Escala das hachuras: constante na tela durante a ampliação e, fora dela, nunca abaixo do desenho original.
export function patternFactor(screenScale, viewWidth = worldBox[2]) {
  return Math.max(viewWidth/worldBox[2], 0.8/screenScale);
}

export function mapWindow(scale, x, y) {
  if (scale===1) return [...worldBox];
  const [left,top,w,h] = bounds;
  const width = worldBox[2]/scale, height = worldBox[3]/scale;
  return [Math.max(left,Math.min(left+w-width,x-width/2)),
    Math.max(top,Math.min(top+h-height,y-height/2)),width,height];
}

// Caixa do agrupamento principal: o maior polígono e os que ficam a até 100 unidades dele. Ilhas
// distantes e territórios ultramarinos não puxam o enquadramento para o oceano.
export function focusBox(d) {
  const rings = d.split('M').slice(1).map(ring=>{
    const n = ring.split(/[^0-9.-]+/).filter(Boolean).map(Number);
    return Array.from({length:n.length/2},(_,i)=>[n[2*i],n[2*i+1]]);
  });
  const boxOf = points=>{
    const xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
  };
  const area = r=>Math.abs(r.slice(1).reduce((s,[x,y],i)=>s+x*r[i][1]-y*r[i][0],0));
  const main = boxOf(rings.reduce((a,b)=>area(b)>area(a) ? b : a));
  const center = ([x,y,w,h])=>[x+w/2,y+h/2];
  const [mx,my] = center(main);
  return boxOf(rings.filter(r=>{
    const [x,y] = center(boxOf(r));
    return Math.hypot(x-mx,y-my)<100;
  }).flat());
}

// O toque captura o ponteiro no país; perder essa captura para o mapa não encerra o arrasto.
export function endsDrag(drag, e) {
  return drag?.id===e.pointerId && (e.type!=='lostpointercapture' || e.target===drag.map);
}

export async function readMapDetail(source, ids, cache='default') {
  let text = source.content.textContent;
  if (!text) {
    const digest = source.dataset.sha256;
    if (!/^[0-9a-f]{64}$/.test(digest)) throw new Error('Identificador inválido');
    const response = await fetch('./map-detail-' + digest + '.json', {
      mode:'same-origin', redirect:'error', cache, signal:AbortSignal.timeout(60000)
    });
    if (!response.ok) throw new Error('Mapa indisponível');
    const bytes = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(hash, n=>n.toString(16).padStart(2,'0')).join('') !== digest) throw new Error('Mapa divergente');
    text = new TextDecoder().decode(bytes);
  }
  const shapes = JSON.parse(text);
  if (Object.keys(shapes).length !== ids.length ||
      ids.some(id=>typeof shapes[id] !== 'string' || !/^M[LMZ0-9., -]+Z$/.test(shapes[id]))) {
    throw new Error('Mapa incompleto');
  }
  return shapes;
}

let mapZoomController;
let resetZoom;
let holdView = false;
// Fechar uma ficha devolve o foco ao país ou à instalação sem deslocar a vista que a pessoa deixou.
export function keepView(action) {
  holdView = true;
  try { action(); } finally { holdView = false; }
}
export function syncMapZoom(dom, nameFor, updatePatterns) {
  mapZoomController ??= createMapZoom(dom, nameFor, updatePatterns);
  mapZoomController();
}

// Para as ações que trocam a vista inteira, como abrir um card ou limpar o mapa.
export function resetMapZoom() { resetZoom?.(); }

function createMapZoom(dom, nameFor, updatePatterns) {
  const { svg, mapCanvas, mapIsoList } = dom;
  const source = document.getElementById('mapDetail');
  const world = Object.fromEntries([...svg.querySelectorAll('path.country')].map(p=>[p.id,p.getAttribute('d')]));
  const toolbar = document.createElement('div');
  toolbar.className = 'map-zoom';
  toolbar.setAttribute('role','group');
  toolbar.setAttribute('aria-label','Navegação no mapa');
  setHtml(toolbar,html`
    <select aria-label="Localizar território no mapa">
      <option value="">Localizar território</option>
      ${[...mapIsoList].sort((a,b)=>nameFor(a).localeCompare(nameFor(b),'pt-BR')).map(id=>html`<option value="${id}">${nameFor(id)}</option>`)}
    </select>
    <button type="button" aria-label="Diminuir mapa" data-zoom="out">−</button>
    <button type="button" title="Voltar ao mapa mundial" aria-label="Voltar ao mapa mundial" data-zoom="reset">Mundo</button>
    <button type="button" aria-label="Ampliar mapa" data-zoom="in">+</button>
    <span class="map-zoom-notice"><span role="status"></span>
    <button type="button" data-zoom="retry" hidden>Tentar novamente</button></span>`);
  mapCanvas.before(toolbar);
  const locate = toolbar.querySelector('select');
  const status = toolbar.querySelector('[role=status]');
  const button = key=>toolbar.querySelector('[data-zoom="'+key+'"]');
  let box = worldBox, scale = 1, failed = false;
  let detail = null, pending = null;
  // Padrões de estado da primeira camada: encolhem com a vista para manter o tamanho da legenda.
  const statePatterns = [...document.querySelectorAll('pattern[id^="pat-"]')].map(p=>[p,p.getAttribute('patternTransform')||'']);
  const rendered = new WeakMap();

  function sync() {
    const shapes = scale > 1 && detail ? detail : world;
    mapCanvas.classList.toggle('zoomed',scale>1);
    for (const [pattern,base] of statePatterns) {
      const value = scale===1 ? base : ('scale('+(1/scale)+') '+base).trim();
      if (value) pattern.setAttribute('patternTransform',value);
      else pattern.removeAttribute('patternTransform');
    }
    toolbar.classList.toggle('world',scale===1);
    for (const map of mapCanvas.querySelectorAll('svg.mapa-svg')) {
      map.setAttribute('viewBox',box.join(' '));
      for (const group of [map,map.querySelector('#secondaryOverlay')]) {
        if (!group || rendered.get(group) === shapes) continue;
        const paths = group === map ? 'path.country' : 'path[data-iso]';
        for (const path of group.querySelectorAll(paths)) {
          const d = shapes[path.dataset.iso || path.id];
          if (d && path.getAttribute('d') !== d) path.setAttribute('d',d);
        }
        rendered.set(group,shapes);
      }
      const ref = map.querySelector('#highlightClip use')?.getAttribute('href')?.slice(1);
      if (ref && shapes[ref]) map.querySelectorAll('path.destaque').forEach(p=>p.setAttribute('d',shapes[ref]));
      map.querySelectorAll('.industrial-map-point').forEach(p=>{
        const translate = p.getAttribute('transform').split(' scale(')[0];
        p.setAttribute('transform',translate+' scale('+(1/scale)+')');
      });
    }
    const defs = svg.querySelector('defs[data-atlas-overlay]');
    if (defs) updatePatterns(defs);
    mapCanvas.querySelectorAll('.zoom-target').forEach(path=>path.classList.remove('zoom-target'));
    if (locate.value && scale>1) {
      document.getElementById(locate.value).classList.add('zoom-target');
      dom.comparisonMapMount.querySelector('[data-iso="'+locate.value+'"]')?.classList.add('zoom-target');
    }
    // aria-disabled em vez de disabled: o foco do teclado continua no botão.
    button('out').setAttribute('aria-disabled',scale===1);
    button('in').setAttribute('aria-disabled',scale===zoomLimit);
    button('reset').textContent = scale===1 ? 'Mundo' : Math.max(1.1,scale).toLocaleString('pt-BR',{maximumFractionDigits:1})+'×';
    button('reset').setAttribute('aria-label',button('reset').textContent+(scale===1 ? ', mapa mundial' : ', voltar ao mapa mundial'));
    button('retry').hidden = scale===1 || !failed;
    const label = scale===1 ? '' : failed ? 'Detalhe indisponível. Vista simplificada.' :
      detail ? 'Detalhe integral' : 'Carregando detalhe…';
    if (status.textContent !== label) status.textContent = label;
  }

  function requestDetail(cache) {
    if (detail || pending) return;
    failed = false;
    pending = readMapDetail(source,mapIsoList,cache)
      .then(result=>{ detail=result; })
      .catch(()=>{ failed=true; })
      .finally(()=>{ pending=null; sync(); });
    sync();
  }

  function zoom(next,x=box[0]+box[2]/2,y=box[1]+box[3]/2) {
    scale = Math.min(zoomLimit,Math.max(1,next));
    box = mapWindow(scale,x,y);
    if (scale===1) locate.value='';
    sync();
    if (scale>1 && !failed) requestDetail();
  }
  resetZoom = ()=>{ if (scale>1) zoom(1); };
  button('in').onclick = ()=>zoom(scale*2);
  button('out').onclick = ()=>zoom(scale/2);
  button('reset').onclick = ()=>zoom(1);
  // 'reload' descarta uma cópia corrompida que o navegador tenha guardado.
  button('retry').onclick = ()=>{ button('reset').focus(); requestDetail('reload'); };
  locate.onchange = ()=>{
    if (!locate.value) return zoom(1);
    const [x,y,w,h] = focusBox(world[locate.value]);
    // A folga cobre a diferença entre o contorno simplificado e o integral.
    zoom(Math.max(2,Math.floor(Math.min(500/w,320/h))),x+w/2,y+h/2);
  };

  function pan(dx,dy) {
    box = mapWindow(scale,box[0]+box[2]/2+dx,box[1]+box[3]/2+dy);
    locate.value='';
    mapCanvas.querySelectorAll('.zoom-target').forEach(path=>path.classList.remove('zoom-target'));
    for (const map of mapCanvas.querySelectorAll('svg.mapa-svg')) map.setAttribute('viewBox',box.join(' '));
  }
  function arrows(e) {
    if (scale===1 || e.target===locate || e.altKey || e.ctrlKey || e.metaKey) return;
    const move = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!move) return;
    e.preventDefault();
    pan(move[0]*box[2]/4,move[1]*box[3]/4);
  }
  toolbar.addEventListener('keydown',arrows);
  mapCanvas.addEventListener('keydown',arrows);
  mapCanvas.addEventListener('focusin',e=>{
    if (holdView || scale===1 || !e.target.matches('path.country, .industrial-map-point') || !e.target.matches(':focus-visible')) return;
    let cx;
    let cy;
    if (e.target.matches('.industrial-map-point')) {
      // O transform começa por translate(x y), a posição do marcador.
      [cx,cy] = e.target.getAttribute('transform').split(')')[0].split(/[^0-9.-]+/).filter(Boolean).map(Number);
    } else {
      const [x,y,w,h] = focusBox(world[e.target.id]);
      cx=x+w/2; cy=y+h/2;
    }
    // Sob os botões, os avisos ou os cartões, o país está dentro da vista e não se vê.
    const m = e.target.closest('svg.mapa-svg')?.getScreenCTM();
    const covered = m && document.elementFromPoint?.(m.a*cx+m.e,m.d*cy+m.f)?.closest('.toolgroup, #resourceHint, #lessonReturn, #readBody');
    if (covered || cx<box[0] || cx>box[0]+box[2] || cy<box[1] || cy>box[1]+box[3]) {
      pan(cx-box[0]-box[2]/2,cy-box[1]-box[3]/2);
    }
  },true);
  const pointAt = (map,x,y)=>{
    const m = map.getScreenCTM();
    return [(x-m.e)/m.a,(y-m.f)/m.d];
  };
  // Amplia e põe o ponto do mapa sob a mão. A área do mapa pode mudar de tamanho ao sair da vista mundial, por isso a posição é medida depois.
  function zoomTo(next,map,[px,py],x,y) {
    zoom(next<1.03 && next<scale ? 1 : next);
    if (scale===1) return;
    const [nx,ny] = pointAt(map,x,y);
    pan(px-nx,py-ny);
  }
  // Onde a própria página ou a área dos mapas rola, a roda continua a rolar, e Ctrl com a roda amplia.
  const lowWindow = window.matchMedia('(max-height: 560px)');
  const scrolls = ()=>lowWindow.matches || mapCanvas.scrollHeight>mapCanvas.clientHeight+1 && window.getComputedStyle(mapCanvas).overflowY==='auto';
  mapCanvas.addEventListener('wheel',e=>{
    const map = e.target.closest('svg.mapa-svg');
    if (!map || !e.deltaY || !e.ctrlKey && (scrolls() || scale===1 && e.deltaY>0)) return;
    e.preventDefault();
    zoomTo(scale*wheelFactor(e),map,pointAt(map,e.clientX,e.clientY),e.clientX,e.clientY);
  },{passive:false});

  let drag, suppressClick=false;
  // Com dois dedos, a pinça amplia, reduz e desloca, com o mesmo ponto do mapa entre eles.
  const hands = createPinch();
  let pinch = null, touched = null;
  function grip(start) {
    pinch = start && {scale,point:pointAt(touched,start.x,start.y)};
    if (pinch) drag=null;
  }
  mapCanvas.addEventListener('touchstart',e=>{
    if (e.touches.length>1 && e.cancelable && e.target.closest('svg.mapa-svg')) e.preventDefault();
  },{passive:false});
  mapCanvas.addEventListener('pointerdown',e=>{
    const map = e.target.closest('svg.mapa-svg');
    if (e.pointerType!=='touch' || !map) return;
    touched=map;
    grip(hands.down(e.pointerId,{x:e.clientX,y:e.clientY},e.isPrimary));
  });
  window.addEventListener('pointermove',e=>{
    const now = hands.move(e.pointerId,{x:e.clientX,y:e.clientY});
    if (now && pinch) zoomTo(pinch.scale*now.ratio,touched,pinch.point,now.x,now.y);
  });
  for (const type of ['pointerup','pointercancel']) window.addEventListener(type,e=>{
    const lifted = hands.up(e.pointerId);
    if (!lifted) return;
    grip(lifted.start);
    // O dedo que ficou continua a arrastar.
    if (lifted.left && scale>1) drag={...lifted.left,map:touched};
  });
  mapCanvas.addEventListener('pointerdown',e=>{
    suppressClick=hands.count()>1;
    const map = e.target.closest('svg.mapa-svg');
    if (scale===1 || !map || !e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,map};
  });
  mapCanvas.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId || !e.buttons) return;
    const dx=drag.x-e.clientX, dy=drag.y-e.clientY;
    if (!suppressClick && Math.hypot(dx,dy)<4) return;
    if (!suppressClick) drag.map.setPointerCapture(e.pointerId);
    suppressClick=true;
    const unit=drag.map.getScreenCTM().a;
    pan(dx/unit,dy/unit);
    drag.x=e.clientX;
    drag.y=e.clientY;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    mapCanvas.addEventListener(type,e=>{if (endsDrag(drag,e)) drag=null;});
  }
  // Solto fora do mapa antes da captura, o arrasto não pode ficar pendurado.
  for (const type of ['pointerup','pointercancel']) window.addEventListener(type,e=>{if (drag?.id===e.pointerId) drag=null;});
  mapCanvas.addEventListener('click',e=>{
    if (suppressClick && e.detail) e.stopImmediatePropagation();
    suppressClick=false;
  },true);
  return sync;
}
