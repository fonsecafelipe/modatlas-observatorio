// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wheelFactor, between, createPinch, restingSize, visibleArea } from '../src/ui/gestures.mjs';
import { dom } from '../src/ui/dom.mjs';
import { bindDrawer, bindKeyboard } from '../src/ui/drawer.mjs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('a roda amplia para cima e reduz para baixo, com passos parecidos em mouse e touchpad', () => {
  assert.ok(wheelFactor({ deltaY: -100 }) > 1.2 && wheelFactor({ deltaY: -100 }) < 1.3);
  assert.ok(Math.abs(wheelFactor({ deltaY: -100 }) * wheelFactor({ deltaY: 100 }) - 1) < 1e-9, 'ir e voltar dá no mesmo');
  assert.ok(Math.abs(wheelFactor({ deltaY: -3, deltaMode: 1 }) - wheelFactor({ deltaY: -99 })) < 1e-9, 'três linhas valem um passo');
  assert.equal(wheelFactor({ deltaY: -0.25, deltaMode: 2 }), wheelFactor({ deltaY: -100 }), 'página');
  assert.ok(wheelFactor({ deltaY: -5, ctrlKey: true }) > wheelFactor({ deltaY: -5 }), 'pinça no touchpad');
  assert.equal(wheelFactor({ deltaY: -100, ctrlKey: true }), wheelFactor({ deltaY: -100 }));
  assert.ok(wheelFactor({ deltaY: -9999 }) < 1.7, 'um giro brusco não atravessa o mapa');
});

test('entre dois dedos: o ponto do meio e a distância, nunca zero', () => {
  assert.deepEqual(between([{ x: 0, y: 0 }, { x: 30, y: 40 }]), { x: 15, y: 20, distance: 50 });
  assert.equal(between([{ x: 5, y: 5 }, { x: 5, y: 5 }]).distance, 1);
});

test('a gaveta para no tamanho mais próximo, e a velocidade do dedo conta', () => {
  const sizes = { low: 92, middle: 282, high: 662 };
  assert.deepEqual([100, 200, 300, 460, 500].map(h => restingSize(h, 0, sizes)), ['low', 'middle', 'middle', 'middle', 'high']);
  assert.equal(restingSize(300, 2, sizes), 'high');
  assert.equal(restingSize(270, -1, sizes), 'low');
  assert.equal(restingSize(300, 0, { low: 92, high: 662 }), 'low', 'com Temas aberto não há tamanho médio');
});

test('só o teclado muda a área da página, e não a ampliação nem a barra do navegador', () => {
  const at = (height, more = {}) => visibleArea({ innerHeight: 844, typing: true, open: false, viewport: { height, scale: 1, offsetTop: 30.4 }, ...more });
  assert.deepEqual(at(420), { top: 30, height: 420 });
  assert.equal(at(780), null);
  assert.equal(at(420, { typing: false }), null);
  assert.deepEqual(at(420, { typing: false, open: true }), { top: 30, height: 420 }, 'tocar num resultado não desfaz a área antes do clique');
  assert.equal(at(844, { open: true }), null);
  assert.equal(at(0, { viewport: { height: 420, scale: 2, offsetTop: 0 } }), null);
  assert.equal(at(0, { viewport: undefined }), null);
});

// Sem navegador nos testes, a ligação à página é conferida no código e nas folhas de estilo.
test('os gestos ficam no mapa e no alto da gaveta, e nada depende só deles', () => {
  const zoom = read('src/ui/map-zoom.mjs'), drawer = read('src/ui/drawer.mjs'), main = read('src/ui/main.mjs'), template = read('src/index.template.html');
  const styles = read('src/app.css'), mapStyles = read('src/map-zoom.css');
  assert.match(zoom, /mapCanvas\.addEventListener\('wheel'/);
  assert.match(zoom, /!e\.ctrlKey && \(scrolls\(\) \|\| scale===1 && e\.deltaY>0\)\) return;\n    e\.preventDefault\(\);/);
  for (const key of ['in', 'out', 'reset']) assert.match(zoom, new RegExp(`button\\('${key}'\\)\\.onclick = `));
  assert.match(drawer, /event\.target\.closest\('#handle, #tabs'\)/);
  assert.match(main, /dom\.handle\.onclick = /);
  assert.match(main, /sizes: \(\) => \(panel === 'topics' \? \['low', 'high'\] : \['low', 'middle', 'high'\]\)/);
  assert.match(main, /if \(panel === 'topics' && size === 'low'\) return closeTopics\(\);/);
  assert.match(main, /\n  bindKeyboard\(\);/);
  assert.match(main, /event\.pointerType === 'touch'\) return hideTooltip\(\);/);
  assert.match(zoom, /zoomTo\(pinch\.scale\*now\.ratio,touched,pinch\.point,now\.x,now\.y\)/);
  assert.match(zoom, /const \[nx,ny\] = pointAt\(map,x,y\);\n    pan\(px-nx,py-ny\);/);
  assert.match(mapStyles, /max-height: 560px\) \{ #mapCanvas:not\(\.zoomed\) \.mapa-svg \{ touch-action: pan-x pan-y; \}/);
  assert.match(mapStyles, /#mapCanvas\.is-comparing:not\(\.zoomed\) \.mapa-svg \{ touch-action: pan-x pan-y; \}/);
  assert.match(styles, /#handle, #tabs button \{ touch-action: none; \}/);
  assert.match(mapStyles, /#mapCanvas \.mapa-svg \{ touch-action: none; \}/);
  assert.equal((styles + mapStyles).match(/touch-action: none/g).length, 2, 'só no mapa e no alto da gaveta');
  assert.doesNotMatch(template.match(/<meta name="viewport"[^>]*>/)[0], /user-scalable|maximum-scale/);
});

test('no celular, nenhum campo tem letra menor que 16 px', () => {
  assert.match(read('src/app.css'), /@media \(max-width:820px\), \(pointer:coarse\) \{\n  :is\(#query, #countrySearch, #compareBar select, #shareContent input\) \{ font-size: 16px; \}/);
  assert.match(read('src/map-zoom.css'), /@media \(max-width: 820px\), \(pointer: coarse\) \{ #stage \.map-zoom select \{ font-size: 16px; \} \}/);
});

test('a pinça mede do começo, para com um terceiro dedo e recomeça quando ele sai', () => {
  const hands = createPinch(), p = (x, y = 0) => ({ x, y });
  assert.equal(hands.down(1, p(0), true), null);
  assert.equal(hands.move(1, p(10)), null, 'um dedo não é pinça');
  assert.equal(hands.down(2, p(110), false).distance, 100);
  assert.deepEqual(hands.move(2, p(210)), { x: 110, y: 0, ratio: 2 }, 'afastar amplia');
  assert.equal(hands.move(2, p(60)).ratio, 0.5, 'juntar reduz');
  assert.equal(hands.move(9, p(0)), null);
  assert.equal(hands.down(3, p(500), false), null);
  assert.equal(hands.move(2, p(70)), null);
  assert.deepEqual(hands.up(3), { start: { x: 40, y: 0, distance: 60 }, left: null });
  assert.deepEqual(hands.up(1), { start: null, left: { id: 2, x: 70, y: 0 } });
  assert.equal(hands.up(1), null);
  assert.equal(hands.count(), 1);
  hands.down(4, p(0), true);
  assert.equal(hands.count(), 1, 'um primeiro dedo novo descarta os que se perderam');
});

// Página mínima, com o que a gaveta e o teclado usam.
function page(t, { still = true, narrow = true } = {}) {
  const saved = ['window', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]), old = { ...dom };
  t.after(() => saved.forEach(([key, own]) => (own ? Object.defineProperty(globalThis, key, own) : delete globalThis[key])));
  t.after(() => { for (const key of Object.keys(dom)) delete dom[key]; Object.assign(dom, old); });
  const hub = () => { const all = {}; return { all, addEventListener: (type, fn) => (all[type] ??= []).push(fn), fire: (type, event) => (all[type] ?? []).forEach(fn => fn(event)) }; };
  const styled = () => { const kept = {}; return { kept, setProperty: (k, v) => { kept[k] = v; }, removeProperty: k => { delete kept[k]; } }; };
  const reading = { ...hub(), style: styled(), offsetHeight: 280 }, workspace = { dataset: { mode: 'layers' }, clientHeight: 700 }, marks = new Set();
  const viewport = { ...hub(), height: 844, scale: 1, offsetTop: 0 };
  const window = { ...hub(), innerHeight: 844, visualViewport: viewport, matchMedia: query => ({ matches: query.includes('reduce') ? still : narrow }) };
  const root = { style: styled(), hasAttribute: name => marks.has(name), toggleAttribute: (name, on) => { if (on) marks.add(name); else marks.delete(name); } };
  const document = { documentElement: root, activeElement: null };
  for (const [key, value] of Object.entries({ window, document })) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  Object.assign(dom, { reading, workspace });
  let clock = 0;
  const event = (y, more = {}) => ({ pointerId: 1, isPrimary: true, button: 0, buttons: 1, clientY: y, timeStamp: clock += 100, target: { closest: selector => selector.includes('#tabs') }, ...more });
  const click = (detail = 1) => { let stopped = false; reading.fire('click', { detail, stopImmediatePropagation: () => { stopped = true; } }); return stopped; };
  return { reading, workspace, window, viewport, root, document, event, click, marks };
}
const clean = ({ reading, workspace }) => assert.deepEqual([reading.style.kept, workspace.dataset.dragging], [{}, undefined], 'nada do arrasto pode sobrar');

test('a gaveta segue o dedo, para num tamanho e não ativa a aba arrastada', t => {
  const p = page(t), settled = [];
  let begun = 0;
  bindDrawer({ sizes: () => ['low', 'middle', 'high'], begin: () => begun++, settle: size => settled.push(size) });
  const gesture = (...ys) => { p.reading.fire('pointerdown', p.event(ys[0])); for (const y of ys.slice(1)) p.window.fire('pointermove', p.event(y)); };
  gesture(500, 497);
  p.window.fire('pointerup', p.event(497));
  assert.deepEqual([settled, begun, p.click()], [[], 0, false], 'um toque continua a ser toque');
  gesture(500, 490, 390);
  assert.deepEqual([p.reading.style.kept['--drawer'], p.workspace.dataset.dragging, begun], ['380px', 'finger', 1], 'para cima, cresce');
  p.window.fire('pointermove', p.event(-900));
  assert.equal(p.reading.style.kept['--drawer'], '658px', 'não passa do maior');
  p.window.fire('pointerup', p.event(-900));
  assert.deepEqual([settled, p.click(), p.click()], [['high'], true, false]);
  clean(p);
  gesture(500, 510, 700);
  p.window.fire('pointerup', p.event(700));
  assert.equal(settled.at(-1), 'low');
  assert.equal(p.click(0), false, 'o teclado sempre ativa');
  gesture(500, 490, 400);
  p.window.fire('pointercancel', p.event(400));
  assert.equal(settled.at(-1), null);
  clean(p);
});

test('segundo dedo, botão solto fora da janela e gesto novo não prendem a gaveta', t => {
  const p = page(t), settled = [];
  bindDrawer({ sizes: () => ['low', 'middle', 'high'], begin: () => {}, settle: size => settled.push(size) });
  const start = () => { p.reading.fire('pointerdown', p.event(500)); for (const y of [490, 340]) p.window.fire('pointermove', p.event(y)); };
  start();
  const height = p.reading.style.kept['--drawer'], other = { pointerId: 2, isPrimary: false };
  p.reading.fire('pointerdown', p.event(600, other));
  p.window.fire('pointermove', p.event(100, other));
  p.window.fire('pointermove', p.event(337));
  assert.equal(parseInt(p.reading.style.kept['--drawer']) - parseInt(height), 3, 'sem salto');
  p.window.fire('pointerup', p.event(100, other));
  assert.equal(settled.length, 0);
  p.window.fire('pointerup', p.event(337));
  assert.equal(settled.length, 1);
  clean(p);
  start();
  p.window.fire('pointermove', p.event(300, { buttons: 0 }));
  assert.equal(settled.at(-1), null);
  clean(p);
  start();
  p.reading.fire('pointerdown', p.event(500));
  assert.equal(settled.at(-1), null);
  clean(p);
});

test('com animação, um gesto novo conclui a anterior', t => {
  const p = page(t, { still: false }), settled = [];
  t.mock.timers.enable({ apis: ['setTimeout'] });
  bindDrawer({ sizes: () => ['low', 'middle', 'high'], begin: () => {}, settle: size => settled.push(size) });
  const up = () => { p.reading.fire('pointerdown', p.event(500)); for (const y of [490, 200]) p.window.fire('pointermove', p.event(y)); p.window.fire('pointerup', p.event(200)); };
  up();
  assert.deepEqual([settled, p.workspace.dataset.dragging, p.reading.style.kept['--drawer']], [[], 'settling', '658px']);
  p.reading.fire('pointerdown', p.event(500));
  assert.deepEqual(settled, ['high']);
  t.mock.timers.tick(1000);
  assert.deepEqual(settled, ['high'], 'uma vez só');
  clean(p);
});

test('fora do celular em pé, a gaveta não se arrasta nem a página se ajusta ao teclado', t => {
  const p = page(t, { narrow: false });
  bindDrawer({ sizes: () => ['low'], begin: () => assert.fail(), settle: () => assert.fail() });
  p.reading.fire('pointerdown', p.event(500));
  p.window.fire('pointermove', p.event(300));
  bindKeyboard();
  p.document.activeElement = { matches: () => true };
  p.viewport.height = 420;
  p.viewport.fire('resize');
  assert.equal(p.marks.size, 0);
});

test('nos dois campos de busca, a página se ajusta ao teclado e volta ao fechar', t => {
  const p = page(t);
  bindKeyboard();
  for (const id of ['#query', '#countrySearch']) {
    p.document.activeElement = { matches: selector => selector.split(', ').includes(id) };
    Object.assign(p.viewport, { height: 420, offsetTop: 60 });
    p.viewport.fire('resize');
    assert.deepEqual([[...p.marks], p.root.style.kept], [['data-keyboard'], { '--visible-top': '60px', '--visible-height': '420px' }]);
    p.document.activeElement = null;
    p.viewport.fire('scroll');
    assert.equal(p.marks.size, 1);
    p.viewport.height = 844;
    p.viewport.fire('resize');
    assert.deepEqual([p.marks.size, p.root.style.kept], [0, {}]);
  }
});
