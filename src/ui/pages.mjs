// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Sobre e Licenças e privacidade: título da aba, gravura e seção marcada no índice.
import { dom } from './dom.mjs';
import { engrave, ENGRAVINGS } from './lessons.mjs';
const TITLES = { aprender: 'Aprender', sobre: 'Sobre', licencas: 'Licenças e privacidade' };
let site;

// O título da aba diz a página aberta, também ao leitor de tela. No Explorar, vale o da página.
export function pageTitle(space) {
  site ??= document.title;
  document.title = TITLES[space] ? `${TITLES[space]} · ModAtlas` : site;
}

// A gravura do primeiro card, maior. Só na primeira vez que Sobre abre: quem fica no mapa não paga pelo desenho.
export function drawAbout() {
  const head = dom.about.querySelector('.page-head');
  if (!head.querySelector('canvas')) engrave(head, ENGRAVINGS[0], 1100, .7);
}

// Linha de leitura: perto do alto da área visível. No último trecho da rolagem ela desce até o fim da área,
// para que as últimas seções, que não chegam ao alto, também sejam marcadas.
export function readingLine({ top, bottom, scroll, max }) {
  const start = top + 160, stretch = Math.min(bottom - start, max), left = max - scroll;
  return stretch > 0 && left < stretch ? start + (1 - left / stretch) * (bottom - start) : start;
}
export const currentSection = (tops, line) => Math.max(0, tops.findLastIndex(top => top <= line));

// Em janela baixa, quem rola é a página inteira.
const boxOf = page => (page.scrollHeight > page.clientHeight + 1 ? page : document.scrollingElement);

// Seção aberta pelo endereço: vale até a leitura sair do lugar.
let opened = null;
export function markSection(section) {
  const page = [dom.about, dom.legal].find(item => !item.hidden);
  if (!page) return;
  const box = boxOf(page);
  if (page === dom.about) reading = box.scrollTop;
  const whole = box !== page, frame = page.getBoundingClientRect();
  if (section !== undefined) opened = section && { section, scroll: box.scrollTop };
  if (opened && opened.scroll !== box.scrollTop) opened = null;
  const links = [...page.querySelectorAll('.toc a[href*="-"]')], sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const line = readingLine({ top: Math.max(0, frame.top), bottom: whole ? innerHeight : frame.bottom, scroll: box.scrollTop, max: box.scrollHeight - box.clientHeight });
  const current = opened ? sections.indexOf(opened.section) : currentSection(sections.map(item => item.getBoundingClientRect().top), line);
  links.forEach((link, i) => {
    if (i !== current) return link.removeAttribute('aria-current');
    if (link.hasAttribute('aria-current')) return;
    link.setAttribute('aria-current', 'true');
    // Em janela baixa e larga, o índice também rola.
    const toc = link.closest('.toc'), view = toc.getBoundingClientRect(), at = link.getBoundingClientRect();
    if (at.bottom > view.bottom) toc.scrollTop += at.bottom - view.bottom;
    else if (at.top < view.top) toc.scrollTop += at.top - view.top;
  });
}

// Os textos longos de licença vêm no fim do arquivo e vão para o quadro que os abre.
export function placeLicenses() {
  for (const source of document.querySelectorAll('[data-license]')) {
    document.getElementById(source.dataset.license).append(...source.children);
    source.remove();
  }
}

// Quem volta de Licenças e privacidade encontra Sobre no ponto em que parou.
// A posição é a da última rolagem em Sobre: ao avançar no histórico, o navegador pode mexer na rolagem antes do aviso.
let reading = 0, left = null;
export function leaveAbout(space) {
  left = { space, scroll: reading };
}
export function returnToAbout(space) {
  if (!left || (space !== 'sobre' && space !== left.space)) return false;
  boxOf(dom.about).scrollTop = left.scroll;
  return true;
}

export function bindPages(navigate) {
  document.addEventListener('DOMContentLoaded', placeLicenses);
  // O endereço não muda ao clicar de novo na mesma seção, e o navegador não avisaria.
  document.addEventListener('click', event => {
    const link = event.target.closest('.toc a');
    if (!link || link.hash !== location.hash || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    navigate(link.hash.slice(1));
  });
  let waiting = false;
  const later = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; markSection(); });
  };
  // A rolagem não sobe pelo documento: só a captura vê a da página e a da janela.
  window.addEventListener('scroll', later, { capture: true, passive: true });
  window.addEventListener('resize', later);
  // Pela navegação principal, Sobre abre no alto.
  dom.spaces.addEventListener('click', () => { left = null; });
}
