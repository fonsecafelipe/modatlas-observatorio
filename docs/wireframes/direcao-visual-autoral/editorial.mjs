// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0
// Gravuras da interface. Não representam medidas nem usam a escala do mapa.
const {sin,cos,PI} = Math;
function gravura(host, tipo) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);
  const faixa = tipo === 'trama';
  const w = faixa ? 840 : 360, h = 360;
  canvas.width = w*2;
  canvas.height = h*2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2,2);
  ctx.globalCompositeOperation = 'lighter';
  const luz = ctx.createLinearGradient(0,0,w,h);
  luz.addColorStop(0,'#5082cc');
  luz.addColorStop(.5,'#8ee5dc');
  luz.addColorStop(1,'#3e89ab');
  ctx.strokeStyle = luz;
  ctx.lineWidth = .95;
  const linha = (n, ponto, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for(let j=0;j<=n;j++) ctx.lineTo(...ponto(j/n));
    ctx.stroke();
  };
  if (faixa) {
    for(let i=0;i<112;i++){
      const v=i/111;
      linha(310, t=>[t*w, 165+106*sin(7*t-1.2+2.7*v)+64*cos(11*t-3*v)+72*(v-.5)], .22+.46*v);
    }
    for(let i=0;i<54;i++) {
      const v=i/53;
      linha(310,t=>[t*w,200+120*cos(8*t+2*v)-45*sin(12*t-3*v)],.18);
    }
    return;
  }
  ctx.translate(180,180);
  if (tipo===1 || tipo===3) {
    // Cristais em projeção oblíqua, com contornos concêntricos.
    ctx.rotate(tipo===1 ? .38 : -.52);
    const lados=tipo===1?6:4;
    for(let i=0;i<68;i++){
      const v=i/67, r=142*(1-.56*Math.pow(2*v-1,4));
      linha(lados,j=>{
        const a=j*2*PI+v*(tipo===1?.95:2.4);
        return [r*cos(a), 188*(v-.5)+.48*r*sin(a)];
      }, .54);
    }
  } else if (tipo===4) {
    ctx.rotate(-.5);
    for(let i=0;i<80;i++) linha(180,t=>[(t-.5)*325, (i-40)*2.4+sin(14*t+.055*i)*sin(PI*t)*88], .5);
  } else {
    ctx.rotate(tipo===0?-.7:.3);
    for(let i=0;i<114;i++){
      const a=2*PI*i/114;
      const r=tipo===0 ? 94+10*sin(3*a) : 88+23*cos(5*a);
      linha(88,j=>{
        const b=j*2*PI, x=r+53*cos(b), y=26*sin(b);
        return [x*cos(a)-y*sin(a), (x*sin(a)+y*cos(a))*.71+45*sin(b)+18*cos(3*a)];
      },.49);
    }
  }
}

const textos = {
  observatorio: 'O ModAtlas aproxima a moda das infraestruturas que sustentam a vida digital. O mapa permite acompanhar matérias-primas, comparar etapas de produção e investigar o papel da energia em diferentes territórios.',
  teoria: 'O que aproxima uma roupa, a bateria de um celular e a eletricidade consumida por um centro de dados? As perguntas de Aprender partem de objetos cotidianos para investigar a divisão do trabalho entre territórios.',
  metodologia: 'Cada camada reúne um tema, um indicador e uma unidade de medida. A comparação coloca duas etapas lado a lado. O cruzamento combina tons e linhas no mesmo mapa, com uma legenda para cada indicador.',
  fontes: 'A ficha de cada indicador apresenta a origem, o período, a unidade e a cobertura da medida. Nesta demonstração, os valores são fictícios. A base cartográfica é do Natural Earth.',
  acessibilidade: 'A tabela oferece outra forma de consultar os valores por país. No catálogo, use as setas para percorrer os temas e a seta para a direita para acessar os indicadores. Esc fecha o painel.',
  desenvolvimento: 'A interface está em desenvolvimento. As decisões de projeto, as propostas de alteração e a revisão dos dados são registradas separadamente no repositório do ModAtlas.',
  citacao: 'Ao citar uma investigação, identifique a versão do programa, a vista consultada e as fontes de cada camada. A demonstração serve para conhecer a interface e não fornece resultados de pesquisa.'
};
function sobre(miolo) {
  const indice = miolo.querySelector('.indice');
  const secoes = [...miolo.querySelectorAll('section[data-id]')];
  const abertura = document.createElement('header');
  abertura.className = 'abertura';
  abertura.innerHTML = '<div><h2>Moda e<br>dataficação</h2><p>Um observatório para investigar as relações entre produção têxtil, infraestrutura digital e energia.</p></div>';
  gravura(abertura,'trama');
  miolo.before(abertura);
  const cx = miolo.parentElement;
  for (const secao of secoes) {
    const id = secao.dataset.id;
    const p = document.createElement('p');
    p.textContent = textos[id];
    secao.querySelector('.nota').replaceWith(p);
    const lista = secao.querySelector('ul');
    const detalhes = document.createElement('details');
    detalhes.innerHTML = '<summary>Conteúdo em preparação</summary>';
    detalhes.append(lista);
    secao.append(detalhes);
    if (id==='metodologia') {
      const nota = document.createElement('aside');
      nota.textContent = 'Um país sem dado é diferente de um país com valor zero. Consulte a legenda antes de comparar.';
      detalhes.before(nota);
    }
  }
  const botoes = [...indice.querySelectorAll('[data-secao]')];
  const seletor = indice.querySelector('select');
  function acompanhar(){
    const topo = cx.scrollTop + (seletor ? Math.max(112, indice.offsetHeight + 16) : 42);
    const atual = secoes.findLast(s=>s.offsetTop<=topo) || secoes[0];
    for(const b of botoes) {
      if(b.dataset.secao===atual.dataset.id) b.setAttribute('aria-current','location');
      else b.removeAttribute('aria-current');
    }
    if(seletor) seletor.value=atual.dataset.id;
  }
  cx.addEventListener('scroll',acompanhar,{passive:true});
  acompanhar();
}
function aprender(miolo) {
  miolo.classList.add('galeria');
  const cab = document.createElement('header');
  cab.className = 'abertura-cards';
  cab.append(miolo.querySelector('h2'), miolo.querySelector('.abre'));
  miolo.prepend(cab);
  for(const artigo of miolo.querySelectorAll('.pergunta')){
    const [capa, leitura] = artigo.children;
    capa.className = 'capa';
    leitura.className = 'leitura-card';
    const titulo = capa.querySelector('h3');
    const botao = capa.querySelector('button');
    botao.setAttribute('aria-label','Abrir no mapa — '+titulo.textContent);
    const seta=document.createElement('span');
    seta.setAttribute('aria-hidden','true');
    seta.textContent='↗';
    botao.append(seta);
    gravura(capa,Number(artigo.dataset.card));
    capa.addEventListener('pointermove', e=>{
      if(e.pointerType!=='mouse'||document.body.dataset.movimento==='reduzido') return;
      const r = capa.getBoundingClientRect();
      capa.style.setProperty('--x',100*(e.clientX-r.left)/r.width+'%');
      capa.style.setProperty('--y',100*(e.clientY-r.top)/r.height+'%');
    });
  }
}
export function editorial() {
  const miolo = document.querySelector('.texto-amb .miolo');
  if (!miolo) return;
  const nota = document.querySelector('.direcao>p');
  const area = nota.querySelector('[data-area]');
  if (miolo.classList.contains('sobre')) {
    nota.textContent='Sobre · Texto provisório para revisão editorial. Os tópicos pendentes ficam em cada seção.';
    sobre(miolo);
  } else {
    nota.textContent='Aprender · Cinco perguntas da EDU-01 com vistas editáveis.';
    aprender(miolo);
  }
  nota.append(area);
}
