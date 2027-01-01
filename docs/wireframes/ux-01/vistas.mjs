// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0
// Quadros da rodada 2, usados por rodada-2.html (em cinza) e por ../direcao-visual (com cor e movimento).
import { esc, norma, ficha, eixosHtml, buscaHtml, listaHtml, carregar, carregarCards } from './comum.mjs';
import { projectIndustrialPoint } from '../../../src/industrial-points.mjs';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const CINZAS = ['#e2e2e2', '#c6c6c6', '#a6a6a6', '#838383'].map((c, i) => `var(--t${i + 1},${c})`), VAZIO = 'var(--vazio,#fff)';
// ../direcao-visual usa estes ganchos para pôr cor e movimento sem alterar os quadros
const gancho = { util: () => '', antes() {}, depois() {}, lista() {} };
const PERIODO = 'fictício, sem ano real';
let temas = [], paises = {}, mapa = '';
const tema = id => temas.find(t => t.id === id);
const nac = t => t.stages.map((s, i) => i).filter(i => t.stages[i].stage_type !== 'industrial_points');

/* ---- estado da vista ---- */
const nova = (camadas = [], comp = null) => ({ camadas, comp, ficha: null, aviso: null, pais: '', tabela: false, analise: false, painel: null, gaveta: null, aba: 'Temas' });
const C = (id, i = 0) => ({ id, i, rel: false });
const PRONTAS = { // as vistas prontas repetem três cards do Aprender
  neutro: () => nova(), tema: () => nova([C('algodao', 0)]),
  cruzar: () => nova([C('carvao', 0), C('eletricidade', 1)]), comparar: () => nova([C('litio', 0)], [0, 1]),
  pontos: () => nova([C(PONTOS, 0)]),
  pais: () => Object.assign(PRONTAS.cruzar(), { ficha: { tipo: 'pais', iso: 'BGR' } }),
  indicador: () => Object.assign(PRONTAS.tema(), { ficha: { tipo: 'ind', n: 0 } }),
  sitio: () => Object.assign(PRONTAS.pontos(), { ficha: { tipo: 'sitio', n: 0 } }),
  parcial: () => Object.assign(PRONTAS.tema(), { aviso: { texto: 'Este link foi aberto em parte. Algodão está no mapa. O outro tema do link, “silicio”, não existe nesta versão.', bts: [['Entendi', 'ok'], ['Limpar vista', 'limpar']] } }),
  erro: () => Object.assign(PRONTAS.tema(), { aviso: { texto: 'Não foi possível carregar Lítio, Mineração. O mapa continua com Algodão.', bts: [['Tentar de novo', 'tentar'], ['Deixar como está', 'ok']], alvo: ['litio', 0, 'novo'] } }),
  conflito: () => Object.assign(PRONTAS.cruzar(), { aviso: conflito([PONTOS, 0]) }),
};
const PONTOS = 'fibras-celulosicas-manufaturadas';
const conflito = alvo => ({ texto: 'Este tema mostra instalações em pontos e não cruza com temas por país. O mapa não mudou.', bts: [['Abrir só este tema', 'so'], ['Manter como está', 'ok']], alvo: [...alvo, 'novo'] });
// Instalações inventadas. A primeira repete a da demonstração.
const SITIOS = [
  { nome: 'Instalação fictícia A', pais: 'BRA', lat: -15, lon: -50, exata: false, medidas: [['Capacidade nominal', '321 u. demo']] },
  { nome: 'Instalação fictícia B', pais: 'AUT', lat: 48, lon: 14, exata: true, medidas: [['Produção efetiva', '210 u. demo'], ['Capacidade nominal', '400 u. demo']] },
  { nome: 'Instalação fictícia C', pais: 'IND', lat: 22, lon: 78, exata: true, medidas: [['Produção efetiva', '145 u. demo']] },
];
const SOBRE = [['observatorio', 'O observatório', ['Origem, finalidade, autoria e escopo']], ['teoria', 'Fundamentação teórica', ['Texto a redigir na EDU-01']],
  ['metodologia', 'Metodologia', ['Organização dos indicadores', 'Cartografia e modos de representação', 'Estados do dado, comparabilidade e limites']],
  ['fontes', 'Fontes e rastreabilidade', ['Registro de fontes e papéis', 'Proveniência, acesso, direitos e restrições']], ['acessibilidade', 'Acessibilidade', ['Recursos disponíveis e limites conhecidos']],
  ['desenvolvimento', 'Desenvolvimento e transparência', ['Repositório, versões e contribuição', 'Assistência de IA']], ['citacao', 'Citação, créditos e licenças', ['Como citar o programa, a vista e as fontes, separadamente']]];
const DIMENSOES = { pc: [1440, 810], 'pc-compacto': [1024, 768], celular: [390, 844], 'celular-compacto': [320, 700] };
let formato = 'pc';
let v = nova(), tela = 'pc', desfazer = null, amb = 'explorar', origem = null, anterior = null, retorno = null, secao = 'observatorio', cards = [], rolagem = 0, q = { texto: '', eixo: 'todos', tema: null };
const avisar = t => { $('#aviso').textContent = t; };
const ponto = c => tema(c.id).stages[c.i].stage_type === 'industrial_points';
const emPontos = () => v.camadas.length === 1 && ponto(v.camadas[0]);
const nomePais = iso => paises[iso] || $(`path[data-iso="${iso}"]`)?.dataset.nome || iso;
const foto = () => structuredClone({ v, origem, anterior });
const daUrl = url => { const p = new URLSearchParams(url), etapa = (id, e) => tema(id).stages.findIndex(s => s.id === e);
  const cs = p.get('layers').split(',').map(t => { const [id, e] = t.split(':'); return C(id, etapa(id, e)); });
  return nova(cs, p.get('mode') === 'stages' ? p.get('compare').split(',').map(e => etapa(cs[0].id, e)) : null); };
const nome = c => `${tema(c.id).label}, ${tema(c.id).stages[c.i].label}`;

/* ---- valores fictícios, só para preencher o mapa ---- */
const num = t => { let h = 2166136261; for (const x of t) { h ^= x.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; };
const valores = c => { const r = {}; for (const iso of Object.keys(paises)) { const h = num(`wire/${c.id}/${c.i}/${iso}`); if (h % 9 < 4) r[iso] = h % 23 === 0 ? 0 : 100 + (h >>> 8) % 900; } return r; };
const classe = (x, n) => Math.min(n - 1, Math.floor((x - 100) / (900 / n)));
const maior = d => Math.max(...Object.values(d));
const mostrar = (c, d, iso) => !(iso in d) ? 'sem dado' : d[iso] === 0 ? '0 (zero reportado)' : c.rel ? `${Math.round(d[iso] / maior(d) * 100)}% do maior valor` : `${d[iso]} u. demo`;

function pintar(el, camadas) {
  const svg = $('svg', el);
  if (camadas[0] && ponto(camadas[0])) return SITIOS.forEach((x, n) => { const { x: cx, y: cy } = projectIndustrialPoint(x.lat, x.lon), prod = x.medidas.some(m => m[0].startsWith('Produção'));
    svg.insertAdjacentHTML('beforeend', `<g data-sitio="${n}" role="button" tabindex="0" aria-label="${x.nome}, ${paises[x.pais]}"><circle cx="${cx}" cy="${cy}" r="${tela === 'pc' ? 18 : 59}" fill="transparent"/>${x.exata ? '' : `<circle class="halo" cx="${cx}" cy="${cy}" r="${tela === 'pc' ? 15 : 27}"/>`}<circle class="sitio ${prod ? 'prod' : ''}" cx="${cx}" cy="${cy}" r="${tela === 'pc' ? 7 : 13}"/></g>`); });
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'camada2'); if (camadas[1]) svg.append(g);
  camadas.forEach((c, n) => { const d = valores(c);
    $$('path[data-iso]:not(.linhas)', svg).forEach(p => { const x = d[p.dataset.iso];
      if (n === 0) { p.style.fill = x === undefined ? VAZIO : x === 0 ? 'url(#z1)' : CINZAS[classe(x, 4)]; if (x !== undefined) p.dataset.dado = x === 0 ? 0 : classe(x, 4) + 1; }
      else if (x !== undefined) { const o = p.cloneNode(); o.classList.add('linhas'); o.style.fill = x === 0 ? 'url(#z2)' : `url(#l${classe(x, 3) + 1})`; g.append(o); } }); });
}
function legenda(c, papel) {
  if (ponto(c)) return `<div class="leg">${[['<circle class="sitio prod" cx="12" cy="12" r="7"/>', 'produção'], ['<circle class="sitio" cx="12" cy="12" r="7"/>', 'só capacidade'], ['<circle class="halo" cx="12" cy="12" r="10"/>', 'local aproximado']].map(([f, t]) => `<div><svg width="24" height="24">${f}</svg><span>${t}</span></div>`).join('')}</div>`;
  const d = valores(c), pontas = c.rel ? [`${Math.round(100 / maior(d) * 100)}%`, '100%'] : ['100', '999'];
  const caixas = papel === 'linhas' ? [1, 2, 3].map(i => `url(#l${i})`) : CINZAS, w = papel === 'linhas' ? 40 : 30;
  const um = (f, t) => `<div><svg width="28" height="16"><rect x=".5" y=".5" width="27" height="15" style="fill:${f}" stroke="#777"/></svg><span>${t}</span></div>`;
  return `<div class="leg"><div><svg width="${w * caixas.length + 1}" height="16">${caixas.map((f, i) => `<rect x="${i * w + .5}" y=".5" width="${w}" height="15" style="fill:${f}" stroke="#777"/>`).join('')}</svg><span class="pontas"><b>${pontas[0]}</b><b>${pontas[1]}</b></span></div>
    ${um(papel === 'linhas' ? 'url(#z2)' : 'url(#z1)', 'zero')}${um(VAZIO, papel === 'linhas' ? 'sem dado: sem linhas' : 'sem dado')}</div>`;
}
const cartao = (c, n) => { const dois = v.camadas.length > 1, papel = n ? 'linhas' : 'cor';
  return `<article class="cartao"><h3>${esc(tema(c.id).label)}${dois ? `<small>em ${papel === 'cor' ? 'tons' : 'linhas'}</small>` : ''}</h3><p>${esc(tema(c.id).stages[c.i].label)}</p><p>${ponto(c) ? `${SITIOS.length} instalações` : c.rel ? '% do maior valor' : 'u. demo'} · ${PERIODO}</p>${legenda(c, papel)}
    <div class="bt"><button data-ficha="${n}">Ficha</button>${ponto(c) ? '' : `<button data-escala="${n}">Escala ${c.rel ? 'absoluta' : 'relativa'}</button>`}<button data-trocar="${n}">Trocar</button><button data-remover="${n}">Remover</button></div></article>`; };
const comparadas = () => v.comp.map(i => ({ ...v.camadas[0], i, rel: false }));
const emVista = () => v.comp ? comparadas() : v.camadas;
const podeComparar = () => v.camadas.length && nac(tema(v.camadas[0].id)).length > 1;

const analise = () => emPontos() ? `<section><h3>${SITIOS.length} instalações</h3><p class="nota">São casos documentados. Não formam total nem posição de país.</p>${SITIOS.map((x, n) => `<div class="barra"><button class="texto-l" data-sitio="${n}">${x.nome}</button><span>${paises[x.pais]}</span></div>`).join('')}</section>` : emVista().map(c => { const d = valores(c), top = Object.entries(d).sort((a, b) => b[1] - a[1]).slice(0, 5), m = maior(d);
  return `<section><h3>${esc(tema(c.id).label)}</h3><p class="nota">${esc(tema(c.id).stages[c.i].label)}. ${Object.keys(d).length} países com dado. Os cinco maiores:</p>${top.map(([iso, x]) => `<div class="barra"><button class="texto-l" data-pais="${iso}">${esc(paises[iso])}</button><span>${x}</span><i style="width:${x / m * 100}%"></i></div>`).join('')}</section>`; }).join('');
function tabela() {
  if (emPontos()) return `<table><caption>${SITIOS.length} instalações documentadas. Período: ${PERIODO}.</caption><thead><tr><th>Instalação</th><th>País</th><th>Medidas</th><th>Local</th></tr></thead><tbody>${SITIOS.map((x, n) => `<tr><td><button class="texto-l" data-sitio="${n}">${x.nome}</button></td><td>${paises[x.pais]}</td><td>${x.medidas.map(m => m.join(': ')).join('<br>')}</td><td>${x.exata ? 'exato' : 'aproximado'}</td></tr>`).join('')}</tbody></table>`;
  const cs = emVista(), ds = cs.map(valores), isos = Object.keys(paises).filter(i => norma(v.pais) ? norma(paises[i]).includes(norma(v.pais)) : ds.some(d => i in d)).sort((a, b) => paises[a].localeCompare(paises[b], 'pt'));
  return `<table><caption>${v.pais ? `${isos.length} ${isos.length === 1 ? 'país encontrado' : 'países encontrados'}` : `${isos.length} países com dado em pelo menos um indicador`}. Período: ${PERIODO}.</caption><thead><tr><th>País</th>${cs.map(c => `<th class="n">${esc(tema(c.id).label)}: ${esc(tema(c.id).stages[c.i].label)}</th>`).join('')}</tr></thead><tbody>${isos.map(i => `<tr><td><button class="texto-l" data-pais="${i}">${esc(paises[i])}</button></td>${cs.map((c, n) => `<td class="n">${mostrar(c, ds[n], i)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const LIMITE = 'As duas etapas têm medidas próprias. A comparação mostra onde cada uma se concentra; os valores não se somam.';
const etapas = () => `<div class="lado">${v.comp.map((i, lado) => { const t = tema(v.camadas[0].id), c = { ...v.camadas[0], i, rel: false };
  return `<section class="etapa"><header>${tela === 'pc' ? '' : `<b>${esc(t.label)}</b>`}<select data-etapa="${lado}" aria-label="Etapa do ${lado ? 'segundo' : 'primeiro'} mapa">${nac(t).map(k => `<option value="${k}" ${k === i ? 'selected' : ''} ${k === v.comp[1 - lado] ? 'disabled' : ''}>${esc(t.stages[k].label)}</option>`).join('')}</select><span>u. demo · ${PERIODO}</span></header><div class="mapa" data-mapa="${lado}">${mapa}</div>${legenda(c, 'cor')}</section>`; }).join('')}</div>`;

/* ---- fichas e avisos ---- */
const fecharF = t => `<div class="tit-f"><h3 tabindex="-1">${t}</h3><button data-fechar-ficha>Fechar</button></div>`;
const linhas = pares => `<dl>${pares.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
function fichaHtml() {
  const f = v.ficha; if (!f) return '';
  if (f.tipo === 'sitio') { const x = SITIOS[f.n]; return `<div class="fichario">${fecharF(x.nome)}${linhas([['País', paises[x.pais]], ['Local', x.exata ? 'Ponto exato da instalação' : 'Aproximado: centro da localidade'], ...x.medidas, ['Período', PERIODO], ['Fonte', 'ModAtlas, dados fictícios']])}<p>Capacidade é o que a instalação pode produzir. Produção é o que ela produziu.</p></div>`; }
  if (f.tipo === 'ind') { const c = v.camadas[f.n], card = origem === null ? null : cards[origem]; return `<div class="fichario">${fecharF(esc(tema(c.id).label))}${linhas([['Indicador', esc(tema(c.id).stages[c.i].label)], ['Definição', 'Medida fictícia para teste de interface'], ['Unidade', ponto(c) ? 'uma por instalação' : 'u. demo'], ['Período', PERIODO], ['Cobertura', ponto(c) ? `${SITIOS.length} instalações` : `${Object.keys(valores(c)).length} países com dado`], ['Fonte', 'ModAtlas, dados fictícios'], ['Método', 'Números gerados por programa'], ['Direitos', 'Não se aplica a dados fictícios']])}${card ? `<p><b>Ao ler:</b> ${card.ler}</p>` : ''}<p><button class="texto-l" data-sobre="metodologia">Como os dados são tratados</button></p></div>`; }
  const cs = emVista(), outros = temas.flatMap(t => nac(t).map(i => C(t.id, i))).filter(c => !cs.some(o => o.id === c.id && o.i === c.i)).filter(c => f.iso in valores(c));
  return `<div class="fichario">${fecharF(esc(nomePais(f.iso)))}${cs.map(c => `<h4>${esc(tema(c.id).label)}</h4>${linhas([['Indicador', esc(tema(c.id).stages[c.i].label)], ['Valor', mostrar(c, valores(c), f.iso)], ['Período', PERIODO], ['Fonte', 'ModAtlas, dados fictícios']])}`).join('')}
    ${outros.length ? `<details><summary>Outros ${outros.length} indicadores com dado</summary><ul>${outros.map(c => `<li><span>${esc(nome(c))}</span><span>${valores(c)[f.iso] || 'zero'}</span></li>`).join('')}</ul></details>` : ''}</div>`;
}
const faixa = () => v.aviso ? `<div class="faixa" role="status"><p>${v.aviso.texto}</p><div>${v.aviso.bts.map(([t, a]) => `<button data-av="${a}">${t}</button>`).join('')}</div></div>` : '';
const voltaCard = () => origem === null || amb !== 'explorar' ? '' : `<div class="tira"><button data-volta-card>← Voltar ao card</button><p>${esc(cards[origem].pergunta)}</p>${anterior ? '<button data-retomar>Retomar o mapa anterior</button>' : ''}</div>`;

/* ---- Aprender e Sobre ---- */
const oQueAbre = u => { const x = daUrl(u), t = c => esc(tema(c.id).label); return x.comp ? `Compara duas etapas: ${x.comp.map(i => esc(tema(x.camadas[0].id).stages[i].label)).join(' e ')}` : `Cruza dois temas: ${x.camadas.map(t).join(' e ')}`; };
const aprender = () => `<div class="texto-amb"><div class="miolo"><h2>Aprender</h2><p class="abre">Cinco perguntas para abrir no mapa. Com dados fictícios, as vistas mostram como o atlas funciona e não respondem às perguntas.</p>${cards.map((c, i) => `<article class="pergunta" data-card="${i}"><div><h3>${esc(c.pergunta)}</h3><small>${oQueAbre(c.url)}</small><button class="ver" data-abrir-card="${i}">Abrir no mapa</button></div><div><p>${c.texto}</p>
  ${[['Para conduzir em aula', c.aula], ['Outra vista', c.outra], ['Ao ler', c.ler], ['Referências', `<ul>${c.refs.map(x => `<li>${x}</li>`).join('')}</ul>`]].map(([t, x]) => `<details><summary>${t}</summary><div>${x}</div></details>`).join('')}</div></article>`).join('')}</div></div>`;
const sobre = pc => `<div class="texto-amb"><div class="miolo sobre"><nav class="indice" aria-label="Seções de Sobre">${retorno ? '<button data-retorno style="text-decoration:underline">← Voltar ao mapa</button>' : ''}${pc ? SOBRE.map(([id, t]) => `<button data-secao="${id}" ${id === secao ? 'aria-current="true"' : ''}>${t}</button>`).join('') : `<select data-ir aria-label="Ir para a seção">${SOBRE.map(([id, t]) => `<option value="${id}" ${id === secao ? 'selected' : ''}>${t}</option>`).join('')}</select>`}</nav><div>${SOBRE.map(([id, t, it]) => `<section data-id="${id}"><h2 tabindex="-1">${t}</h2><p class="nota">Tópicos previstos:</p><ul>${it.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div></div></div>`;
const irSecao = id => { secao = id; const cx = $('.texto-amb'), el = $(`[data-id="${id}"]`); cx.scrollTop = el.offsetTop - (tela === 'pc' ? 0 : 110); $$('[data-secao]').forEach(b => b.toggleAttribute('aria-current', b.dataset.secao === id)); $('h2', el).focus({ preventScroll: true }); };

/* ---- telas ---- */
const demo = '<div class="demo">Demonstração: dados fictícios, não usar em pesquisa</div>';
const nav = () => [['explorar', 'Explorar'], ['aprender', 'Aprender'], ['sobre', 'Sobre']].map(([id, t]) => `<button data-amb="${id}" ${amb === id ? 'aria-current="page"' : ''}>${t}</button>`).join('');
const cabPc = () => `${demo}<div class="cab"><button class="marca" data-amb="explorar">ModAtlas</button><nav aria-label="Principal">${nav()}</nav>${gancho.util()}<button class="util">Português</button><button class="util">Ajuda</button></div>`;
const cabCel = () => `${demo}<div class="cab">${amb === 'explorar' && origem !== null ? '<button class="marca volta" data-volta-card>← Voltar ao card</button>' : '<button class="marca" data-amb="explorar">ModAtlas</button>'}${gancho.util()}<button class="util">PT</button><button class="util">Ajuda</button></div>`;
const baseCel = () => `<nav class="base" aria-label="Principal">${nav()}</nav>`;
const alterna = () => `<div class="par" role="group" aria-label="Representação"><button data-rep="mapa" aria-pressed="${!v.tabela}">Mapa</button><button data-rep="tabela" aria-pressed="${v.tabela}" ${v.camadas.length ? '' : 'disabled'}>Tabela</button></div>`;
const fonte = () => `<div class="fonte"><span data-leitor>${v.camadas.length ? emPontos() ? `${tela === 'pc' ? 'Clique' : 'Toque'} em uma marca para abrir a ficha` : tela === 'pc' ? 'Passe pelo mapa para ler um país' : 'Toque em um país para ler o valor' : 'Nenhum tema no mapa'}</span><span>${v.camadas.length ? `Fonte: ${tela === 'pc' ? 'ModAtlas, ' : ''}dados fictícios · ` : ''}Base: Natural Earth</span></div>`;
const INTENCAO = () => v.painel === 'somar' ? `Cruzar ${esc(tema(v.camadas[0].id).label)} com outro tema` : v.painel?.startsWith('trocar') ? `Trocar ${esc(tema(v.camadas[+v.painel.slice(6)].id).label)}` : '';
const centro = () => v.tabela ? `<div class="tab-area" tabindex="0">${emPontos() ? '' : `<input class="busca-pais" type="search" aria-label="Buscar país" placeholder="Buscar país" value="${esc(v.pais)}">`}<div data-tabela>${tabela()}</div></div>` : v.comp ? etapas() : `<div class="mapa" data-mapa="todos">${mapa}</div>`;

function telaPc() {
  const tem = v.camadas.length, lado = tem && (v.analise || v.ficha);
  if (amb !== 'explorar') return cabPc() + (amb === 'aprender' ? aprender() : sobre(true));
  return `${cabPc()}${voltaCard()}
  <div class="corpo"><div class="palco ${v.comp || v.tabela || lado ? '' : 'simples'}">${centro()}${faixa()}
    <div class="controles">${v.comp ? `<div class="acoes"><button data-sair>Sair da comparação</button><strong>${esc(tema(v.camadas[0].id).label)}</strong></div>` : tem ? `<div class="acoes"><button data-painel="novo">Temas</button><button data-painel="somar" ${tem > 1 ? 'disabled title="Esta demonstração cruza dois temas por vez"' : emPontos() ? 'disabled title="Instalações em pontos não cruzam com temas por país"' : ''}>Cruzar com outro tema</button><button data-comparar ${podeComparar() ? '' : 'disabled title="Este tema tem um só indicador"'}>Comparar etapas</button></div>` : '<div class="inicio"><button class="abrir" data-painel="novo">Temas</button><p>Escolha um tema para começar.</p></div>'}
    <div class="vista">${alterna()}${tem ? `<button data-analise aria-pressed="${v.analise}">Análise</button><button data-limpar-vista>Limpar</button>` : ''}<button data-compartilhar>Compartilhar</button></div></div>
    ${tem && !v.comp && !v.tabela && !lado ? `<div class="pilha">${v.camadas.map(cartao).join('')}</div>` : ''}
    ${v.painel ? `<section class="painel" aria-label="Temas"><div class="topo">${INTENCAO() ? `<p class="intencao">${INTENCAO()}</p>` : ''}${buscaHtml}<button class="fechar" data-fechar>Fechar</button>${eixosHtml(q)}</div><div class="rolagem lista"></div><div class="rolagem previa"></div></section>` : ''}
    ${v.comp ? `<div class="limite">${LIMITE}</div>` : ''}${fonte()}</div>${lado ? `<aside class="analise" aria-label="Fichas, legenda e análise">${fichaHtml()}${v.comp ? '' : v.camadas.map(cartao).join('')}${v.analise ? analise() : ''}</aside>` : ''}</div>`;
}
const ALTURAS = { alta: '64px', media: '358px', baixa: 'calc(100% - 82px)' };
const compacto = () => formato === 'celular-compacto';
const repouso = () => v.comp || (compacto() && v.tabela) ? 'baixa' : 'media';
const gaveta = () => compacto() && v.aviso && !v.aviso.aberta ? 'baixa' : v.gaveta || repouso();
function telaCel() {
  if (amb !== 'explorar') return cabCel() + (amb === 'aprender' ? aprender() : sobre(false)) + baseCel();
  const tem = v.camadas.length, g = gaveta(), aba = v.aba;
  const conteudo = v.ficha ? `<div class="corpo-g">${fichaHtml()}</div>` : aba === 'Temas' ? `<div class="corpo-g plano"><div class="topo">${INTENCAO() ? `<p class="intencao">${INTENCAO()}</p>` : ''}${buscaHtml}${g === 'alta' ? eixosHtml(q) : ''}</div><div class="rolagem lista"></div></div>`
    : `<div class="corpo-g">${!tem ? `<p>${aba === 'Legenda' ? 'A legenda aparece' : 'A análise aparece'} quando houver um tema no mapa.</p>` : aba === 'Análise' ? analise() : v.comp ? `<p>${LIMITE}</p><br><div class="gav-acoes"><button data-compartilhar>Compartilhar</button>${anterior ? '<button data-retomar>Retomar o mapa anterior</button>' : ''}<button data-limpar-vista>Limpar vista</button></div>`
      : v.camadas.map(cartao).join('') + `<div class="gav-acoes"><button data-painel="somar" ${tem > 1 || emPontos() ? 'disabled' : ''}>Cruzar com outro tema</button><button data-comparar ${podeComparar() ? '' : 'disabled'}>Comparar etapas</button>${anterior ? '<button data-retomar>Retomar o mapa anterior</button>' : ''}<button data-limpar-vista>Limpar vista</button></div>`}</div>`;
  return `${cabCel()}
  <div class="corpo"><div class="palco"><div class="vista">${alterna()}${v.comp ? '<button data-sair>Sair da comparação</button>' : '<button data-compartilhar>Compartilhar</button>'}</div>${centro()}${v.comp ? '' : fonte()}${faixa()}</div>
    <section class="gaveta" data-gaveta="${g}" style="top:${ALTURAS[g]}" aria-label="Temas e leitura"><button class="puxar" data-puxar="${g}">${g === 'baixa' ? 'Abrir' : g === 'media' ? 'Ampliar' : 'Voltar ao mapa'}</button><div class="abas" role="group" aria-label="Painéis">${['Temas', 'Legenda', 'Análise'].map(a => `<button data-aba="${a}" aria-pressed="${a === aba && !v.ficha}">${a}</button>`).join('')}</div>${g === 'baixa' ? '' : conteudo}</section></div>${baseCel()}`;
}
const NOTAS = {
  neutro: { pc: 'O mapa abre sem tema.', celular: 'O mapa vem primeiro. A gaveta fica embaixo, com três abas.' },
  tema: { pc: 'O cartão do tema fica sobre o Pacífico Sul, sem cobrir nenhum país. Ao abrir a Análise, o cartão vai para o painel ao lado.', celular: 'Depois da escolha, a gaveta passa sozinha para a Legenda.' },
  cruzar: { pc: 'O primeiro tema aparece em tons e o segundo em linhas. Cada um tem cartão e escala próprios. Abra a Análise para tirar os cartões de cima do mapa.', celular: 'Os dois cartões ficam na aba Legenda.' },
  comparar: { pc: 'Dois mapas do mesmo tema, lado a lado. O país apontado fica marcado nos dois.', celular: 'Os mapas ficam um acima do outro, e a gaveta se recolhe.' },
};
Object.assign(NOTAS, {
  pontos: { pc: 'Cada marca é uma instalação. Cheia: há produção medida. Vazia: só capacidade. Tracejada: local aproximado.', celular: 'As marcas são maiores para o toque. A lista fica na aba Análise.' },
  pais: { pc: 'Clique em um país, no mapa, na tabela ou na análise. A ficha abre ao lado e o mapa continua à vista.', celular: 'A ficha abre na gaveta, com o mapa ainda visível.' },
  indicador: { pc: 'A ficha diz o que o número mede, de onde vem e quais são seus limites.', celular: 'A mesma ficha, na gaveta.' },
  sitio: { pc: 'A ficha separa capacidade de produção e diz se o local é exato.', celular: 'A mesma ficha, na gaveta.' },
  aviso: { pc: 'O aviso diz o que aconteceu e o que fazer.', celular: 'O aviso fica sobre o mapa até você responder.' },
  aprender: { pc: 'Os cinco textos vêm de LEARN-CARDS.md. A condução da aula fica recolhida.', celular: 'Os mesmos textos, em uma coluna.' },
  card: { pc: 'A faixa lembra a pergunta e leva de volta ao card. Se havia outro mapa antes, ele pode ser retomado.', celular: 'O retorno ao card ocupa o lugar da marca. Retomar o mapa anterior fica na aba Legenda.' },
  sobre: { pc: 'Uma página só, com índice fixo. Os textos ainda serão escritos; aqui estão os tópicos aprovados.', celular: 'O índice vira uma lista no topo.' },
});
const qual = () => amb !== 'explorar' ? amb : v.aviso ? 'aviso' : v.ficha ? { pais: 'pais', ind: 'indicador', sitio: 'sitio' }[v.ficha.tipo] : origem !== null ? 'card' : v.comp ? 'comparar' : emPontos() ? 'pontos' : ['neutro', 'tema', 'cruzar'][v.camadas.length];

function desenhar(foco) {
  gancho.antes();
  document.body.dataset.tela = tela;
  document.body.dataset.formato = formato;
  const k = qual(), pc = tela === 'pc';
  if (k !== 'aviso') $('#quadro').value = k;
  $$('.grupo [data-tela]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tela === formato));
  $('#quadros').innerHTML = `<section class="direcao ${pc ? 'pc' : 'cel'}" data-d="C"><p>${formato === 'pc-compacto' ? 'Em 1024 px: botões em uma faixa e cartões fora do mapa. Com painel ao lado, os botões passam a duas faixas.' : formato === 'celular-compacto' ? 'Em 320 px: gaveta e mapa em áreas separadas, com rolagem própria; botões dos cards quebram em duas colunas.' : NOTAS[k][tela]} <span data-area></span></p><div class="moldura"><div class="tela">${pc ? telaPc() : telaCel()}</div></div></section>`;
  $$('[data-mapa]').forEach(el => pintar(el, el.dataset.mapa === 'todos' ? v.camadas : [comparadas()[+el.dataset.mapa]]));
  lista(); escalar(); if (v.ficha?.tipo === 'pais') marcar(v.ficha.iso);
  gancho.depois();
  if (foco) $(foco)?.focus({ preventScroll: true });
}
function lista() {
  const el = $('.lista'); if (!el) return; const t = tema(q.tema), pc = tela === 'pc';
  el.innerHTML = !pc && t ? `<button class="linha" data-voltar><span>← Todos os temas</span></button>${ficha(t)}` : listaHtml(q, false);
  const p = $('.previa'); if (p) p.innerHTML = t ? ficha(t) : '<p>Passe por um tema para ver a prévia.</p>';
  gancho.lista();
}
function escalar() {
  const sec = $('.direcao'); if (!sec) return; const [w, h] = DIMENSOES[formato], m = $('.moldura', sec), e = Math.min(1, m.clientWidth / w);
  $('.tela').style.transform = `scale(${e})`; m.style.height = `${h * e}px`;
  const s = $('.mapa svg')?.getBoundingClientRect(); $('[data-area]').textContent = s ? `${v.comp ? 'Cada mapa' : 'Mapa'}: ${Math.round(s.width / e)}\u00a0×\u00a0${Math.round(s.height / e)}\u00a0px.` : '';
}

/* ---- ações ---- */
const fecharPainel = () => { v.painel = null; q = { texto: '', eixo: 'todos', tema: null }; };
function aplicar(id, i, como = v.painel || 'novo') {
  const novo = C(id, i), n = como.startsWith('trocar') ? +como.slice(6) : como === 'somar' ? 1 : 0;
  if (como !== 'novo' && ponto(novo) && v.camadas.length + (como === 'somar') > 1) { fecharPainel(); v.aba = 'Legenda'; v.gaveta = 'media'; v.aviso = conflito([id, i]); return desenhar('.faixa button'); }
  const repetida = v.camadas.some((c, k) => c.id === id && c.i === i && (como === 'somar' || k !== n));
  if (como !== 'novo' && repetida) return avisar(`“${nome(novo)}” já está no mapa. Nada mudou.`);
  if (como === 'novo') v.camadas = [novo]; else v.camadas[n] = novo;
  v.comp = v.ficha = v.aviso = null; fecharPainel(); v.gaveta = 'media'; v.aba = 'Legenda';
  avisar(`No mapa: ${v.camadas.map(nome).join(' + ')}.`); desenhar('.cartao button');
}
function marcar(iso) {
  $$('.realce').forEach(x => x.remove());
  $$('[data-mapa]').forEach(m => { const o = $(`path[data-iso="${iso}"]`, m)?.cloneNode(); if (!o) return; o.setAttribute('class', 'realce'); delete o.dataset.iso; o.removeAttribute('style'); $('svg', m).append(o); });
}
let voltarFoco = null;
function abrirFicha(f, foco) { v.ficha = f; voltarFoco = foco; if (tela !== 'pc') v.gaveta = f.tipo === 'ind' ? 'alta' : 'media'; desenhar('.fichario h3'); }
function fecharFicha() { v.ficha = null; if (tela !== 'pc') v.gaveta = repouso(); desenhar(voltarFoco); }
function abrirCard(i) {
  if (origem === null && v.camadas.length) anterior = structuredClone(v);
  origem = i; v = daUrl(cards[i].url); v.aba = 'Legenda'; amb = 'explorar'; fecharPainel(); avisar(''); desenhar('[data-volta-card]');
}
function irAmb(a) { if (amb === 'aprender') rolagem = $('.texto-amb').scrollTop; amb = a; fecharPainel(); if (a !== 'sobre') retorno = null; desenhar(`[data-amb="${a}"]`); if (a === 'aprender') $('.texto-amb').scrollTop = rolagem; }
function limparVista() { desfazer = foto(); v = nova(); v.aviso = { texto: 'Vista limpa.', bts: [['Desfazer', 'desfazer'], ['Fechar', 'ok']] }; fecharPainel(); avisar(''); desenhar('.faixa button'); }
function mostrarQuadro(k) {
  origem = anterior = retorno = desfazer = null; amb = 'explorar'; fecharPainel(); avisar('');
  if (k === 'aprender' || k === 'sobre') { v = nova(); amb = k; rolagem = 0; secao = 'observatorio'; }
  else if (k === 'card') { v = PRONTAS.tema(); return abrirCard(2); }
  else { v = PRONTAS[k](); if (k !== 'neutro') v.aba = 'Legenda'; if (v.ficha && tela !== 'pc') v.gaveta = v.ficha.tipo === 'ind' ? 'alta' : 'media'; }
  desenhar();
}
document.addEventListener('click', e => {
  if (!mapa) return;
  const pais = e.target.closest('path[data-iso]'), sitio = e.target.closest('[data-sitio]');
  if (sitio) return abrirFicha({ tipo: 'sitio', n: +sitio.dataset.sitio }, `[data-sitio="${sitio.dataset.sitio}"]`);
  if (pais && v.camadas.length && !emPontos()) return abrirFicha({ tipo: 'pais', iso: pais.dataset.iso }, '[data-rep=tabela]');
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset;
  if (k.tela) { formato = k.tela; tela = formato.startsWith('pc') ? 'pc' : 'celular'; fecharPainel(); if (tela === 'celular') { v.gaveta = null; v.aba = v.camadas.length ? 'Legenda' : 'Temas'; } return desenhar(); }
  if (!b.closest('.tela')) return;
  if (k.av) { const a = v.aviso; v.aviso = null;
    if (k.av === 'desfazer') { ({ v, origem, anterior } = desfazer); desfazer = null; avisar('Vista recuperada.'); return desenhar('[data-limpar-vista], [data-aba]'); }
    if (k.av === 'limpar') return limparVista();
    if (k.av === 'tentar' || k.av === 'so') return aplicar(...a.alvo);
    return desenhar('[data-painel], [data-aba]'); }
  if (k.amb) return irAmb(k.amb);
  if (k.pais) return abrirFicha({ tipo: 'pais', iso: k.pais }, `[data-pais="${k.pais}"]`);
  if (k.ficha) return abrirFicha({ tipo: 'ind', n: +k.ficha }, `[data-ficha="${k.ficha}"]`);
  if ('fecharFicha' in k) return fecharFicha();
  if (k.sobre) { retorno = true; amb = 'sobre'; desenhar(); return irSecao(k.sobre); }
  if ('retorno' in k) { retorno = null; amb = 'explorar'; return desenhar('[data-sobre], [data-amb=explorar]'); }
  if (k.secao) return irSecao(k.secao);
  if (k.abrirCard) return abrirCard(+k.abrirCard);
  if ('voltaCard' in k) { const i = origem; amb = 'aprender'; desenhar(); const el = $(`[data-card="${i}"]`); $('.texto-amb').scrollTop = el.offsetTop - 12; return $('.ver', el).focus({ preventScroll: true }); }
  if ('retomar' in k) { desfazer = foto(); v = anterior; anterior = origem = null; v.aviso = { texto: 'Mapa anterior retomado.', bts: [['Voltar ao mapa do card', 'desfazer'], ['Fechar', 'ok']] }; return desenhar('.faixa button'); }
  if (k.painel) { fecharPainel(); v.ficha = v.aviso = null; v.painel = k.painel; v.aba = 'Temas'; v.gaveta = 'alta'; return desenhar('.busca'); }
  if (k.trocar) { fecharPainel(); v.ficha = v.aviso = null; v.painel = 'trocar' + k.trocar; v.aba = 'Temas'; v.gaveta = 'alta'; return desenhar('.busca'); }
  if ('fechar' in k) { fecharPainel(); return desenhar('[data-painel]'); }
  if (k.eixo) { q.eixo = k.eixo; q.tema = null; $$('[data-eixo]').forEach(x => x.setAttribute('aria-pressed', x === b)); return lista(); }
  if ('limpar' in k) { q = { texto: '', eixo: 'todos', tema: null }; return desenhar('.busca'); }
  if ('voltar' in k) { const id = q.tema; q.tema = null; lista(); return $(`[data-tema="${id}"]`)?.focus({ preventScroll: true }); }
  if (k.ver) return aplicar(k.ver, +k.i);
  if (k.tema) { const t = tema(k.tema); if (t.stages.length === 1) return aplicar(t.id, 0); q.tema = t.id; if (tela !== 'pc' && v.gaveta !== 'alta') { v.gaveta = 'alta'; return desenhar('[data-voltar]'); } lista(); return $(tela === 'pc' ? `[data-tema="${t.id}"]` : '[data-voltar]')?.focus({ preventScroll: true }); }
  if (k.remover) { v.ficha = v.aviso = null; const sai = v.camadas.splice(+k.remover, 1)[0], fica = v.camadas[0];
    avisar(fica ? `${tema(sai.id).label} saiu.${k.remover === '0' ? ` ${tema(fica.id).label} passou das linhas para os tons.` : ''}` : `${tema(sai.id).label} saiu. O mapa voltou ao neutro.`);
    if (!fica) { v.aba = 'Temas'; v.tabela = v.analise = false; } return desenhar(fica ? '[data-remover]' : '[data-painel], .busca'); }
  if (k.escala) { const c = v.camadas[+k.escala]; c.rel = !c.rel; return desenhar(`[data-escala="${k.escala}"]`); }
  if ('comparar' in k) { v.ficha = v.aviso = null; v.comp = nac(tema(v.camadas[0].id)).slice(0, 2); if (v.camadas[0].i !== v.comp[0] && nac(tema(v.camadas[0].id)).includes(v.camadas[0].i)) v.comp = [v.camadas[0].i, v.comp[0]]; v.gaveta = 'baixa';
    avisar(v.camadas.length > 1 ? `O cruzamento com ${tema(v.camadas[1].id).label} fica suspenso e volta quando você sair da comparação.` : ''); return desenhar('[data-etapa]'); }
  if ('sair' in k) { v.comp = v.ficha = null; v.gaveta = 'media'; avisar(`De volta a: ${v.camadas.map(nome).join(' + ')}.`); return desenhar('[data-comparar]'); }
  if (k.rep) { v.tabela = k.rep === 'tabela'; if (compacto()) v.gaveta = null; return desenhar(`[data-rep=${k.rep}]`); }
  if ('analise' in k) { v.analise = !v.analise; return desenhar('[data-analise]'); }
  if ('limparVista' in k) return limparVista();
  if (k.aba) { v.ficha = null; v.aba = k.aba; if (k.aba !== 'Temas') fecharPainel(); if (gaveta() === 'baixa') v.gaveta = 'media'; if (v.aviso) v.aviso.aberta = true; return desenhar(`[data-aba="${k.aba}"]`); }
  if (k.puxar) { v.gaveta = { baixa: 'media', media: 'alta', alta: v.comp || compacto() ? 'baixa' : 'media' }[k.puxar]; if (v.aviso) v.aviso.aberta = k.puxar !== 'alta'; return desenhar('[data-puxar]'); }
  avisar('Este botão ainda não tem quadro nesta rodada.');
});
document.addEventListener('change', e => { if (e.target.id === 'quadro') return mostrarQuadro(e.target.value); if ('ir' in e.target.dataset) return irSecao(e.target.value); const s = e.target.dataset.etapa; if (s === undefined) return; v.comp[+s] = +e.target.value; desenhar(`[data-etapa="${s}"]`); });
document.addEventListener('input', e => { if (e.target.matches('.busca')) { q.texto = e.target.value; q.tema = null; lista(); } if (e.target.matches('.busca-pais')) { v.pais = e.target.value; $('[data-tabela]').innerHTML = tabela(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && v.painel) { fecharPainel(); v.gaveta = 'media'; return desenhar('[data-painel]'); }
  if (e.key === 'Escape' && v.ficha && amb === 'explorar') return fecharFicha();
  const x = e.target.closest?.('g[data-sitio]'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrirFicha({ tipo: 'sitio', n: +x.dataset.sitio }, `[data-sitio="${x.dataset.sitio}"]`); }
});
const previa = e => { const b = e.target.closest?.('[data-tema]'); if (tela !== 'pc' || !b || q.tema === b.dataset.tema) return; q.tema = b.dataset.tema;
  $$('[data-tema]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.previa').innerHTML = ficha(tema(q.tema)); };
document.addEventListener('mouseover', e => {
  if (!gancho.catalogo) previa(e);
  const p = e.target.closest?.('path[data-iso]');
  if (!p || !v.camadas.length || emPontos()) return v.ficha?.tipo === 'pais' ? marcar(v.ficha.iso) : $$('.realce').forEach(x => x.remove());
  const iso = p.dataset.iso, cs = emVista(); marcar(iso);
  const l = $('[data-leitor]'); if (l) l.textContent = `${nomePais(iso)}: ` + cs.map(c => `${tema(c.id).stages[c.i].label}, ${mostrar(c, valores(c), iso)}`).join(' · ');
});
document.addEventListener('focusin', previa);
addEventListener('resize', escalar);
const CONTROLES = `<label class="grupo"><span>Quadro</span><select id="quadro">
    <optgroup label="Explorar"><option value="neutro">Mapa neutro</option><option value="tema">Um tema</option><option value="cruzar">Cruzamento</option><option value="comparar">Comparação</option><option value="pontos">Instalações em pontos</option></optgroup>
    <optgroup label="Fichas"><option value="pais">Ficha do país</option><option value="indicador">Ficha do indicador</option><option value="sitio">Ficha da instalação</option></optgroup>
    <optgroup label="Avisos"><option value="parcial">Link aberto em parte</option><option value="erro">Erro de carga</option><option value="conflito">Escolha incompatível</option></optgroup>
    <optgroup label="Outros ambientes"><option value="aprender">Aprender</option><option value="card">Vista aberta por um card</option><option value="sobre">Sobre</option></optgroup></select></label>
  <div class="grupo" role="group" aria-label="Tela"><span>Tela</span>
    <button data-tela="pc">1440 × 810</button><button data-tela="pc-compacto">1024 × 768</button><button data-tela="celular">390 × 844</button><button data-tela="celular-compacto">320 × 700</button></div>`;
const DEFS = `<svg class="defs" aria-hidden="true"><defs>
  <pattern id="l1" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="p-halo" d="M0 0V11"/><path class="p-linha" d="M0 0V11"/></pattern>
  <pattern id="l2" width="6.5" height="6.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="p-halo" d="M0 0V6.5"/><path class="p-linha" d="M0 0V6.5"/></pattern>
  <pattern id="l3" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="p-halo" d="M0 0V3.6"/><path class="p-linha" d="M0 0V3.6"/></pattern>
  <pattern id="z1" width="5" height="5" patternUnits="userSpaceOnUse"><rect class="p-vazio" width="5" height="5"/><circle class="p-ponto" cx="2.5" cy="2.5" r="1"/></pattern>
  <pattern id="z2" width="13" height="13" patternUnits="userSpaceOnUse"><circle class="p-halo" cx="6.5" cy="6.5" r="2.2" fill="none"/><circle class="p-anel" cx="6.5" cy="6.5" r="2.2" fill="none"/></pattern>
</defs></svg>`;
export const estado = () => ({ v, tela, formato, amb, paises });
export const ajustarGaveta = g => { v.gaveta = g; if (v.aviso) v.aviso.aberta = g !== 'baixa'; desenhar('[data-puxar]'); };
export { desenhar, mostrarQuadro };
export async function iniciar(ganchos = {}, quadro = 'tema') {
  Object.assign(gancho, ganchos);
  gancho.catalogo?.({ previa, fecharPainel, fecharFicha });
  $('[data-controles]').outerHTML = CONTROLES; document.body.insertAdjacentHTML('afterbegin', DEFS);
  try { ({ temas, paises, mapa } = await carregar()); cards = await carregarCards(); v = PRONTAS[quadro](); v.aba = 'Legenda'; } catch (e) { console.error(e); $('#quadros').textContent = 'Não foi possível ler o mapa e os temas. Abra esta página por um servidor local, como explica o README desta pasta.'; }
  if (mapa) desenhar();
}
