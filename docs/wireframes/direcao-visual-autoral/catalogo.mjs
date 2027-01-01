// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { estado, desenhar } from '../ux-01/vistas.mjs';

const $ = s => document.querySelector(s);
const linha = '[data-tema]';
const ativo = '.painel [data-tema][aria-pressed=true]';

// O vértice fica no último ponto sobre a linha ativa. A base acompanha
// o painel real, inclusive quando a prancha está reduzida por transform.
export function aCaminho(origem, anterior, ponto, painel) {
  const largura = painel.left - origem.x;
  if (largura <= 0 || ponto.x <= origem.x || ponto.x < anterior.x || ponto.x > painel.left) return false;
  const t = (ponto.x - origem.x) / largura;
  return ponto.y >= origem.y + (painel.top - 6 - origem.y) * t &&
         ponto.y <= origem.y + (painel.bottom + 6 - origem.y) * t;
}

export function catalogo({ previa, fecharPainel, fecharFicha }) {
  let origem, anterior, timer, pendente;
  function cancelar() {
    clearTimeout(timer);
    origem = anterior = pendente = null;
    $('.painel')?.removeAttribute('data-em-transito');
  }
  function selecionar(botao, ponto) {
    cancelar();
    if (!botao?.isConnected) return;
    if (!botao.matches(ativo)) {
      previa({ target: botao });
      $('.previa').scrollTop = 0;
    }
    origem = anterior = ponto;
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const painel = e.target.closest('.painel');
    if (!painel || !e.target.closest('.lista')) {
      if (origem) cancelar();
      return;
    }
    const botao = e.target.closest(linha);
    const ponto = { x: e.clientX, y: e.clientY };
    if (botao?.matches(ativo)) return selecionar(botao, ponto);
    if (origem && $(ativo) && aCaminho(origem, anterior, ponto, $('.previa').getBoundingClientRect())) {
      anterior = ponto;
      painel.dataset.emTransito = '';
      // Se o cursor parar em outra linha, a intenção passou a ser essa linha.
      clearTimeout(timer);
      pendente = botao;
      timer = setTimeout(() => selecionar(pendente, ponto), 300);
    } else if (botao) selecionar(botao, ponto);
    else cancelar();
  });
  document.addEventListener('scroll', cancelar, true);
  window.addEventListener('blur', cancelar);
  window.addEventListener('resize', cancelar);
  document.addEventListener('pointerdown', cancelar, true);
  document.addEventListener('focusin', e => {
    if (e.target.matches('.painel [data-tema]')) {
      cancelar();
      $('.previa').scrollTop = 0;
    }
  });
  function fechar() {
    const {v, tela} = estado();
    const origem = v.painel || 'novo';
    fecharPainel();
    if (tela !== 'pc') {
      v.gaveta = 'baixa';
      v.aba = v.camadas.length ? 'Legenda' : 'Temas';
      return desenhar('[data-puxar]');
    }
    const seletor = origem.startsWith('trocar') ? '[data-trocar="'+origem.slice(6)+'"]' : '[data-painel="'+origem+'"]';
    desenhar($(seletor) ? seletor : '[data-painel]');
  }
  function menu() {
    return $('.painel') || $('.gaveta .corpo-g.plano')?.closest('.gaveta');
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const item = e.target.closest('details[open]') || $('.texto-amb details[open]');
      if (item) {
        item.open = false;
        item.querySelector('summary').focus();
      } else if (menu()) fechar();
      else if ($('.faixa [data-av=ok]')) $('.faixa [data-av=ok]').click();
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const b = e.target.closest('.painel [data-tema]');
    if (b && ['ArrowDown','ArrowUp'].includes(e.key)) {
      const linhas = [...document.querySelectorAll('.painel [data-tema]')];
      linhas[linhas.indexOf(b) + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
    } else if (b && e.key === 'ArrowRight') $('.previa button')?.focus();
    else if (e.key === 'ArrowLeft' && e.target.closest('.previa')) $(ativo)?.focus();
    else return;
    e.preventDefault();
  }, true);
  document.addEventListener('click', e => {
    const el = e.target;
    for (const item of document.querySelectorAll('.tela details[open]')) {
      if (!item.contains(el)) item.open = false;
    }
    const painel = menu();
    const ficha = $('.fichario');
    const aviso = $('.faixa');
    const fora = painel || ficha || aviso;
    if (!fora || fora.contains(el)) return;
    // O primeiro clique no mapa dispensa a superfície, sem selecionar o país por baixo.
    const controle = el.closest('button,select,input,label,a,summary');
    if (painel) fechar();
    else if (ficha) fecharFicha();
    else aviso.querySelector('[data-av=ok]')?.click();
    if (!controle || controle.matches('[data-analise][aria-pressed=true]')) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
}
