// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #138: gaveta do celular com o dedo e página ajustada ao teclado. Os botões continuam a fazer o mesmo.
import { restingSize, visibleArea } from './gestures.mjs';
import { dom } from './dom.mjs';

const phone = () => window.matchMedia('(max-width: 820px) and (min-height: 560.02px)').matches;
const LOW = 92; // o mesmo da folha de estilos
const SETTLE_MS = 180;

// sizes: tamanhos possíveis agora. begin: a gaveta vai se mover. settle: tamanho em que ela parou, ou nulo se o gesto foi interrompido.
export function bindDrawer({ sizes, begin, settle }) {
  const { reading, workspace } = dom;
  let drag = null, finish = null, moved = false;
  const place = height => reading.style.setProperty('--drawer', `${Math.round(height)}px`);
  function end(size) {
    finish = null;
    delete workspace.dataset.dragging;
    for (const name of ['--drawer', '--stage-gap']) reading.style.removeProperty(name);
    settle(size);
  }
  function interrupt() {
    drag = null;
    if (moved) end(null);
  }
  reading.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return; // um segundo dedo não interfere no gesto em curso
    if (drag) interrupt();
    moved = false;
    if (event.button !== 0 || !event.target.closest('#handle, #tabs') || !phone()) return;
    finish?.();
    drag = { id: event.pointerId, y: event.clientY, start: reading.offsetHeight, last: [event.clientY, event.timeStamp], speed: 0 };
  });
  window.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!event.buttons) return interrupt(); // o botão do mouse foi solto fora da janela
    const { clientY, timeStamp } = event;
    if (!moved) {
      if (Math.abs(clientY - drag.y) < 6) return;
      moved = true;
      drag.y = clientY; // sem salto quando a gaveta começa a andar
      const full = workspace.clientHeight, middle = full * (workspace.dataset.mode === 'neutral' ? 0.48 : 0.4);
      const all = { low: LOW, middle, high: full * 0.94 };
      drag.sizes = Object.fromEntries(sizes().map(name => [name, all[name]]));
      // O mapa não encolhe além do que perde com a gaveta média: dali em diante ela passa por cima dele.
      reading.style.setProperty('--stage-gap', `${Math.round(middle)}px`);
      place(drag.start);
      workspace.dataset.dragging = 'finger';
      begin();
    }
    const [y, time] = drag.last;
    if (timeStamp > time) {
      drag.speed = (y - clientY) / (timeStamp - time);
      drag.last = [clientY, timeStamp];
    }
    const heights = Object.values(drag.sizes);
    drag.height = Math.max(Math.min(...heights), Math.min(Math.max(...heights), drag.start + drag.y - clientY));
    place(drag.height);
  });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, event => {
    if (drag?.id !== event.pointerId) return;
    if (type === 'pointercancel' || !moved) return interrupt();
    const { sizes: stops, height, speed, last } = drag;
    drag = null;
    // O dedo que parou antes de soltar não leva velocidade.
    const size = restingSize(height, event.timeStamp - last[1] > 80 ? 0 : speed, stops);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-focus-mode');
    if (still) return end(size);
    workspace.dataset.dragging = 'settling';
    place(stops[size]);
    const timer = setTimeout(() => end(size), SETTLE_MS);
    finish = () => { clearTimeout(timer); end(size); };
  });
  // Arrastar pelo botão ou por uma aba não é tocar neles. Pelo teclado, detail é zero.
  reading.addEventListener('click', event => {
    if (moved && event.detail) event.stopImmediatePropagation();
    moved = false;
  }, true);
}

// Com o teclado aberto, a página ocupa só a parte visível, para a busca e os resultados caberem acima dele.
export function bindKeyboard() {
  const viewport = window.visualViewport, root = document.documentElement;
  if (!viewport) return;
  function fit() {
    const typing = !!document.activeElement?.matches('#query, #countrySearch');
    const area = phone() || root.hasAttribute('data-keyboard')
      ? visibleArea({ innerHeight: window.innerHeight, viewport, typing, open: root.hasAttribute('data-keyboard') }) : null;
    root.toggleAttribute('data-keyboard', !!area);
    for (const key of ['top', 'height']) {
      if (area) root.style.setProperty(`--visible-${key}`, `${area[key]}px`);
      else root.style.removeProperty(`--visible-${key}`);
    }
  }
  for (const type of ['resize', 'scroll']) viewport.addEventListener(type, fit);
}
