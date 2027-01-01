// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #138: contas dos gestos e do teclado do celular. Não acessa a página.

// Quanto a roda amplia ou reduz. Um passo do mouse fica perto de 25%. A pinça no touchpad chega como Ctrl com passos pequenos.
export function wheelFactor({ deltaY, deltaMode = 0, ctrlKey = false }) {
  const pixels = deltaY * [1, 33, 400][deltaMode];
  const step = ctrlKey && Math.abs(pixels) < 50 ? pixels * 0.01 : pixels * 0.0022;
  return Math.exp(-Math.max(-0.5, Math.min(0.5, step)));
}

export const between = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) });

// Dedos sobre o mapa. Só com dois há pinça: ratio diz quanto eles se afastaram desde o começo dela.
export function createPinch() {
  const fingers = new Map();
  let start = null;
  const begin = () => (start = fingers.size === 2 ? between([...fingers.values()]) : null);
  // down e o start de up trazem o começo da pinça, ou nulo.
  function down(id, point, primary) {
    if (primary) fingers.clear();
    fingers.set(id, point);
    return begin();
  }
  function move(id, point) {
    if (!fingers.has(id)) return null;
    fingers.set(id, point);
    if (!start) return null;
    const { x, y, distance } = between([...fingers.values()]);
    return { x, y, ratio: distance / start.distance };
  }
  // left: o dedo que ficou sozinho depois de uma pinça. Com três, ao sair um, a pinça recomeça com os outros dois.
  function up(id) {
    if (!fingers.delete(id)) return null;
    const pinched = !!start, rest = [...fingers];
    return { start: begin(), left: pinched && rest.length === 1 ? { id: rest[0][0], ...rest[0][1] } : null };
  }
  return { down, move, up, count: () => fingers.size };
}

// Tamanho em que a gaveta para: o mais próximo de onde ela chegaria com a velocidade do dedo, em px por ms.
export function restingSize(height, speed, sizes) {
  const reach = height + speed * 150;
  return Object.entries(sizes).reduce((best, item) => (Math.abs(item[1] - reach) < Math.abs(best[1] - reach) ? item : best))[0];
}

// O Safari do iPhone não encolhe a página quando o teclado abre: só a parte visível diminui.
// Página ampliada pela pinça também reduz a parte visível e não conta como teclado.
export function visibleArea({ innerHeight, viewport, typing, open }) {
  if (!viewport || viewport.scale > 1.05 || innerHeight - viewport.height < 120 || !(typing || open)) return null;
  return { top: Math.round(viewport.offsetTop), height: Math.round(viewport.height) };
}
