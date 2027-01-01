// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0
// Aprender (#13): o estado dos cinco cards e as gravuras. Os textos estão em index.template.html e em docs/LEARN-CARDS.md.
import { atlas } from './store.mjs';
import { restoreView } from './catalog.mjs';
import { dom } from './dom.mjs';
import { openedEdition } from './edition.mjs';

// O segundo texto de apoio depende do que abre: tudo (o texto da página) ou só o algodão, como na abertura. Não há texto
// aprovado para os outros casos, como a edição ainda em leitura, e ele não aparece.
export function lessonsNote(open, all) {
  if (open.every(Boolean)) return all;
  return open[0] && !open.slice(1).some(Boolean) ? 'A pergunta do algodão já pode ser aberta. As outras quatro esperam os dados de cada tema.' : '';
}
let noteForAll = null;

// Fechado, o card mostra a gravura, a pergunta e a linha. O texto, "Abrir vista" e as sugestões ficam na parte que se abre.
// Só um fica aberto por vez, e o clicado não sai do lugar (openAlone).
function setOpen(card, open) {
  card.classList.toggle('is-open', open);
  card.querySelector('.lesson-toggle')?.setAttribute('aria-expanded', String(open));
}
// A pergunta só é botão no card que abre. A área de clique é o cabeçalho inteiro (app.css).
function setToggle(card, ready) {
  const title = card.querySelector('h2'), toggle = card.querySelector('.lesson-toggle');
  if (ready === !!toggle) return;
  if (!ready) {
    title.textContent = toggle.textContent;
    return setOpen(card, false);
  }
  const button = document.createElement('button'), body = card.querySelector('.lesson-body');
  body.id = title.id + '-texto';
  button.type = 'button';
  button.className = 'lesson-toggle';
  button.textContent = title.textContent;
  button.setAttribute('aria-controls', body.id);
  title.replaceChildren(button);
  setOpen(card, false);
}
export function toggleLesson(target) {
  const toggle = target.closest('.lesson-toggle');
  if (!toggle) return false;
  const card = toggle.closest('article'), open = toggle.getAttribute('aria-expanded') !== 'true';
  if (!open) setOpen(card, false);
  else openAlone(card, toggle);
  return true;
}
// Um card aberto por vez. O clicado fica onde está: na mesma coluna e na mesma altura, ainda que o outro, ao fechar, encurte a página.
function openAlone(card, toggle) {
  const cards = [...dom.lessons.querySelectorAll('article')], others = cards.filter(item => item !== card);
  const top = toggle.getBoundingClientRect().top, side = getComputedStyle(card).float, own = cards.indexOf(card) % 2 ? 'left' : 'right';
  // Se outro card fecha ou muda de coluna, tudo muda de uma vez: com a animação, a página ficaria curta por um instante, e a rolagem saltaria.
  const swap = others.some(item => item.classList.contains('is-open') || item.classList.contains('is-crossed')) ? cards.map(item => item.querySelector('.lesson-body')) : [];
  for (const body of swap) body.style.transition = 'none';
  for (const item of others) {
    if (item.classList.contains('is-open')) setOpen(item, false);
    item.classList.remove('is-crossed');
  }
  card.classList.toggle('is-crossed', side !== own);
  setOpen(card, true);
  const moved = toggle.getBoundingClientRect().top - top;
  const box = dom.learn.scrollHeight > dom.learn.clientHeight + 1 ? dom.learn : document.scrollingElement;
  if (moved) box.scrollTop += moved;
  for (const body of swap) body.style.transition = '';
}

// Um card só abre quando a edição tem tudo o que a vista dele mostra. Fora disso, fica em preparação: gravura, pergunta,
// linha e etiqueta, sem nada para clicar. Outra edição pode ter o que falta nesta.
// A saída web conhece as etapas antes de abrir a edição: até lá, ou se a leitura falhar, os cinco ficam em preparação.
export function renderLessons() {
  const read = openedEdition() !== null;
  const open = [...dom.lessons.querySelectorAll('article')].map(card => {
    const button = card.querySelector('[data-view]'), ready = read && !restoreView(button.dataset.view, atlas).partial;
    card.classList.toggle('is-soon', !ready);
    card.querySelector('.lesson-body').hidden = !ready;
    setToggle(card, ready);
    card.querySelector('.lesson-soon').hidden = ready;
    return ready;
  });
  noteForAll ??= dom.lessonsNote.textContent;
  dom.lessonsNote.textContent = lessonsNote(open, noteForAll);
  dom.lessonsNote.hidden = !dom.lessonsNote.textContent;
}

// Gravuras do estudo "Atlas vivo" (DDR-021), desenhadas por código. São ilustração, sem medida nem escala.
const ring = (turn, radius) => ({ turn, count: 114, steps: 88, alpha: .49, point: (i, t) => {
  const a = 2 * Math.PI * i / 114, b = t * 2 * Math.PI, x = radius(a) + 53 * Math.cos(b), y = 26 * Math.sin(b);
  return [x * Math.cos(a) - y * Math.sin(a), (x * Math.sin(a) + y * Math.cos(a)) * .71 + 45 * Math.sin(b) + 18 * Math.cos(3 * a)];
} });
const crystal = (turn, sides, twist) => ({ turn, count: 68, steps: sides, alpha: .54, point: (i, t) => {
  const v = i / 67, r = 142 * (1 - .56 * (2 * v - 1) ** 4), a = t * 2 * Math.PI + v * twist;
  return [r * Math.cos(a), 188 * (v - .5) + .48 * r * Math.sin(a)];
} });
const waves = { turn: -.5, count: 80, steps: 180, alpha: .5, point: (i, t) => [(t - .5) * 325, (i - 40) * 2.4 + Math.sin(14 * t + .055 * i) * Math.sin(Math.PI * t) * 88] };
export const ENGRAVINGS = [ring(-.7, a => 94 + 10 * Math.sin(3 * a)), crystal(.38, 6, .95), ring(.3, a => 88 + 23 * Math.cos(5 * a)), crystal(-.52, 4, 2.4), waves];

export function engrave(head, { turn, count, steps, alpha, point }, size = 720, line = .95) {
  const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
  if (!context) return;
  canvas.width = canvas.height = size;
  canvas.setAttribute('aria-hidden', 'true');
  context.scale(size / 360, size / 360);
  const light = context.createLinearGradient(0, 0, 360, 360);
  light.addColorStop(0, '#5082cc');
  light.addColorStop(.5, '#8ee5dc');
  light.addColorStop(1, '#3e89ab');
  Object.assign(context, { globalCompositeOperation: 'lighter', strokeStyle: light, lineWidth: line, globalAlpha: alpha });
  context.translate(180, 180);
  context.rotate(turn);
  for (let i = 0; i < count; i++) {
    context.beginPath();
    for (let j = 0; j <= steps; j++) context.lineTo(...point(i, j / steps));
    context.stroke();
  }
  head.append(canvas);
}

// Só na primeira vez que Aprender abre: quem fica no mapa não paga pelo desenho.
export function drawLessons() {
  if (dom.lessons.querySelector('canvas')) return;
  dom.lessons.querySelectorAll('.lesson-head').forEach((head, i) => engrave(head, ENGRAVINGS[i]));
}
