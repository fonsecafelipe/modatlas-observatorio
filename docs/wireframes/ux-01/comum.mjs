// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0
// Partes comuns às rodadas. Temas e mapa vêm das fontes do repositório, para o wireframe não duplicar o catálogo.
const raiz = new URL('../../../', import.meta.url);
const ler = async p => { const r = await fetch(new URL(p, raiz)); if (!r.ok) throw new Error(p); return r; };
export const EIXOS = { materiais: 'Produção têxtil', infraestrutura: 'Infraestrutura digital', energia: 'Energia' };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const norma = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let temas = [], paises = {};
export async function carregar() {
  let texto;
  [temas, paises, texto] = await Promise.all([
    ler('fixtures/resource-schema.json').then(r => r.json()), ler('fixtures/countries.json').then(r => r.json()), ler('src/map.svg').then(r => r.text())]);
  const svg = new DOMParser().parseFromString(texto, 'image/svg+xml').documentElement;
  svg.removeAttribute('id'); svg.setAttribute('aria-label', 'Mapa-múndi');
  // o mapa se repete na prancha: o id vira data-iso
  svg.querySelectorAll('path').forEach(p => { p.dataset.iso = p.id; p.dataset.nome = p.querySelector('title')?.textContent || p.id; p.removeAttribute('id'); p.replaceChildren(); });
  return { temas, paises, mapa: svg.outerHTML };
}

export const filtrar = q => temas.filter(t => (q.eixo === 'todos' || t.family === q.eixo) &&
  norma([t.label, ...t.stages.map(s => s.label)].join(' ')).includes(norma(q.texto)));
export const resumo = t => !t.stages.length ? 'Sem mapa' : t.stages.length === 1 ? esc(t.stages[0].label) : `${t.stages.length} indicadores`;
export const ficha = (t, titulo = true) => `<div class="ficha">${titulo ? `<h3>${esc(t.label)}</h3>` : ''}` + (t.stages.length
  ? `<p>${t.stages.length === 1 ? 'Um indicador disponível' : 'Escolha um indicador'}</p>` + t.stages.map((s, i) => `<div class="ind"><b>${esc(s.label)}</b>
      <dl><dt>Unidade</dt><dd>${s.stage_type === 'industrial_points' ? 'instalação fictícia' : 'u. demo'}</dd><dt>Período</dt><dd>fictício, sem ano real</dd>
      <dt>Mapa</dt><dd>${s.stage_type === 'industrial_points' ? 'pontos de instalações' : 'países'}</dd></dl>
      <button class="ver" data-ver="${esc(t.id)}" data-i="${i}">Ver no mapa</button></div>`).join('')
  : `<p>Este tema ainda não tem mapa na demonstração. A ausência de mapa não significa produção zero.</p><button class="ver leve" data-contexto>Ler o contexto do tema</button>`) + '</div>';

export const eixosHtml = q => `<div class="eixos" role="group" aria-label="Filtrar por eixo">${[['todos', 'Todos'], ...Object.entries(EIXOS)]
  .map(([id, n]) => `<button data-eixo="${id}" aria-pressed="${q.eixo === id}">${n}</button>`).join('')}</div>`;
export const buscaHtml = '<input class="busca" type="search" aria-label="Buscar tema ou indicador" placeholder="Buscar tema ou indicador">';

export function listaHtml(q, arvore) {
  const achados = filtrar(q);
  if (!achados.length) return '<div class="vazio"><p>Nenhum tema encontrado.</p><br><button class="ver leve" data-limpar>Limpar busca e filtros</button></div>';
  return Object.entries(EIXOS).map(([id, nome]) => {
    const itens = achados.filter(t => t.family === id);
    if (!itens.length) return '';
    const aberto = !arvore || q.abertos.has(id) || q.texto;
    const linhas = itens.map(t => { const sel = q.tema === t.id;
      return `<li><button class="linha" data-tema="${esc(t.id)}" ${arvore ? `aria-expanded="${sel}"` : `aria-pressed="${sel}"`}><span>${esc(t.label)}</span><small>${resumo(t)}</small></button>${arvore && sel ? `<div class="dentro">${ficha(t, false)}</div>` : ''}</li>`; }).join('');
    return (arvore ? `<button class="linha" data-ramo="${id}" aria-expanded="${!!aberto}"><span>${aberto ? '−' : '+'} ${nome}</span><small>${itens.length} temas</small></button>`
      : `<h3>${nome}</h3>`) + (aberto ? `<ul${arvore ? ' style="padding-left:12px"' : ''}>${linhas}</ul>` : '');
  }).join('');
}

/* Os cards vêm de LEARN-CARDS.md, a fonte única dos textos do Aprender. */
const marcas = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\[(.+?)\]\((.+?)\)/g, '$1');
export async function carregarCards() {
  const md = (await (await ler('docs/LEARN-CARDS.md')).text()).replace(/\r/g, '');
  const refs = [...md.matchAll(/^\| ([^|]+) \| (Cards? [^|]+) \|/gm)].map(m => ({ obra: marcas(m[1]), cards: m[2].match(/\d/g) }));
  return [...md.matchAll(/^## (\d)\. (.+)\n([\s\S]*?)(?=^## )/gm)].map(([, n, pergunta, corpo]) => {
    const campo = r => marcas((corpo.match(r) || [])[1] || '');
    const card = { n, pergunta, texto: marcas(corpo.trim().split('\n\n')[0]), aula: campo(/\*\*Para conduzir em aula:\*\* (.+)/), outra: campo(/\*\*Outra vista:\*\* (.+)/),
      ler: campo(/\*\*Ao ler:\*\* (.+)/), url: (corpo.match(/`(\?.+?)`/) || [])[1], refs: refs.filter(r => r.cards.includes(n)).map(r => r.obra) };
    if (!card.texto || !card.aula || !card.outra || !card.ler || !card.url) throw new Error(`Card ${n} incompleto em LEARN-CARDS.md`);
    return card;
  });
}
