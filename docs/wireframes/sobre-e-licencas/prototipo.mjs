// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Protótipo local de Sobre e Licenças e privacidade. node prot.mjs <antes.html> <pasta de saída>
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const [src, out] = process.argv.slice(2), page = readFileSync(src, 'utf8').replaceAll('\r\n', '\n');
const start = page.indexOf('<section class="editorial" id="about"'), end = page.indexOf('<script>window.__ATLAS_DATA__', start);
const old = page.slice(start, end);
const cut = (re) => { const m = old.match(re); if (!m) throw new Error('trecho ausente ' + re); return m[1] ?? m[0]; };
const section = id => cut(new RegExp(`<section class="about-section" id="sobre-${id}"[\\s\\S]*?\\n</section>`));
const body = cut(/<h2>Citação, créditos e licenças<\/h2>\n  <p>([\s\S]*?)<\/p>/);
const part = (from, to) => { const a = body.indexOf(from), b = to ? body.indexOf(to) : body.length; if (a < 0 || b < 0) throw new Error(from); return body.slice(a, b).trim(); };
const who = part('Felipe Fonseca (ORCID', 'A base cartográfica'), map = part('A base cartográfica', 'Por trazer'), cite = part('Por trazer', 'O <a'), lic = part('O <a');
const fonts = cut(/<details class="font-credits" id="fontes-tipograficas">[\s\S]*?<\/details>/), names = cut(/<details class="font-credits" id="nomes-de-paises">[\s\S]*?<\/details>/);
const namesText = names.match(/<p>([\s\S]*?)<\/p>/)[0], namesBox = names.replace(namesText, '').replace(/\n\s*\n/, '\n');
const authorship = cut(/<div class="authorship" id="autoria">[\s\S]*?<\/div>/);
const items = [['observatorio','O observatório'],['fundamentacao','Fundamentação teórica'],['metodologia','Metodologia e limites'],['fontes','Fontes'],['acessibilidade','Acessibilidade'],['desenvolvimento','Desenvolvimento e transparência'],['autoria','Autoria e citação']];
const LEGAL = 'Licenças e privacidade';
const index = (list, prefix, label, more = '') => `<nav class="toc" aria-label="${label}"><ol>${list.map(([id, t]) => `<li><a href="#${prefix}${id}">${t}</a></li>`).join('')}${more}</ol></nav>`;
const foot = legal => `<footer class="page-foot">${authorship}<p class="foot-link">${legal ? '<a href="#sobre">Sobre o ModAtlas</a>' : `<a href="#licencas">${LEGAL}</a>`}</p></footer>`;
const about = `<section class="editorial pg" id="about" tabindex="-1" hidden>
<header class="pg-head"><div class="pg-in"><h1>Sobre o ModAtlas</h1>${section('observatorio')}</div></header>
<div class="pg-body">${index(items, 'sobre-', 'Seções de Sobre', `<li class="to-legal"><a href="#licencas">${LEGAL}</a></li>`)}<div class="pg-text">
${['fundamentacao', 'metodologia', 'fontes', 'acessibilidade', 'desenvolvimento'].map(section).join('\n')}
<section class="about-section" id="sobre-autoria" tabindex="-1"><h2>Autoria e citação</h2><p>${who} ${cite}</p></section>
</div></div>${foot(false)}</section>`;
const legalItems = [['codigo','Código, textos e dados'],['mapa','Mapa e limites territoriais'],['nomes','Nomes de países'],['fontes','Fontes tipográficas'],['uso','Uso dos dados'],['privacidade','Privacidade']];
const sec = (id, inner) => `<section class="about-section" id="licencas-${id}" tabindex="-1"><h2>${legalItems.find(i => i[0] === id)[1]}</h2>${inner}</section>`;
const priv = ['O ModAtlas não usa cookies, não pede cadastro e não acompanha a navegação de quem visita a página. As escolhas feitas no mapa ficam no próprio endereço da página, para que a vista possa ser compartilhada.',
 'Como acontece em qualquer site, o servidor recebe o endereço IP de quem acessa, para poder entregar a página, mas não mantém registro das visitas. Só um erro técnico ou uma tentativa de acesso bloqueada pode deixar esse endereço nos registros de manutenção, que são substituídos com o tempo. Quem escreve ao projeto informa nome e e-mail, usados apenas para responder. O servidor é alugado de uma empresa de hospedagem, e as mensagens chegam pelo Gmail.',
 'Felipe Fonseca responde por esses dados, conforme a Lei Geral de Proteção de Dados (LGPD). Pedidos de acesso, correção ou exclusão podem ser enviados a <a href="mailto:modatlas.observatorio@gmail.com">modatlas.observatorio@gmail.com</a>.'];
const legal = `<section class="editorial pg pg-legal" id="legal" tabindex="-1" hidden>
<header class="pg-head"><div class="pg-in"><p class="back"><a href="#sobre">← Sobre o ModAtlas</a></p><h1>${LEGAL}</h1></div></header>
<div class="pg-body">${index(legalItems, 'licencas-', 'Seções de ' + LEGAL)}<div class="pg-text">
${sec('codigo', `<p>${lic}</p>`)}
${sec('mapa', `<p>${map}</p>`)}
${sec('nomes', namesText + namesBox)}
${sec('fontes', fonts)}
${sec('uso', '<p>Os dados se destinam ao ensino e à pesquisa. Para decisões que dependam deles, consulte a fonte indicada na ficha.</p>')}
${sec('privacidade', priv.map(p => `<p>${p}</p>`).join(''))}
</div></div>${foot(true)}</section>`;
const script = `<script>(()=>{
const $=s=>document.querySelector(s),about=$('#about'),legal=$('#legal'),name=document.title;
const go=()=>{const h=location.hash.slice(1),on=h==='licencas'||h.startsWith('licencas-');legal.hidden=!on;
 if(on){for(const p of ['#workspace','#learn','#about'])$(p).hidden=true;for(const a of $('#spaces').children)a.hash==='#sobre'?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  const t=h!=='licencas'&&document.getElementById(h);(t||legal).focus({preventScroll:true});if(t)t.scrollIntoView();else legal.scrollTop=0;}
 document.title=on?'${LEGAL} · ModAtlas':h.startsWith('sobre')?'Sobre · ModAtlas':name;if(!about.hidden||on)art();};
let done=false;const art=()=>{if(done)return;done=true;DRAW};
addEventListener('hashchange',go);go();
for(const root of [about,legal]){const links=[...root.querySelectorAll('.toc li:not(.to-legal) a')],seen=links.map(a=>document.getElementById(a.hash.slice(1)));
 const mark=()=>{const top=root.getBoundingClientRect().top+160;let k=0;seen.forEach((s,i)=>{if(s.getBoundingClientRect().top<top)k=i});if(root.scrollTop+root.clientHeight>=root.scrollHeight-4)k=links.length-1;links.forEach((a,i)=>i===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));const n=links[k].closest('nav');if(n.scrollWidth>n.clientWidth)n.scrollLeft=links[k].offsetLeft-16;};
 root.addEventListener('scroll',mark,{passive:true});new ResizeObserver(mark).observe(root);}
})();</script>`;
// Gravura: a mesma função de src/ui/lessons.mjs. No código final, ela é reaproveitada, sem repetir.
const engrave = `const engrave=(head,turn,radius)=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=1100;c.setAttribute('aria-hidden','true');x.scale(1100/360,1100/360);const l=x.createLinearGradient(0,0,360,360);l.addColorStop(0,'#5082cc');l.addColorStop(.5,'#8ee5dc');l.addColorStop(1,'#3e89ab');Object.assign(x,{globalCompositeOperation:'lighter',strokeStyle:l,lineWidth:.7,globalAlpha:.49});x.translate(180,180);x.rotate(turn);
for(let i=0;i<114;i++){x.beginPath();for(let j=0;j<=88;j++){const a=2*Math.PI*i/114,b=j/88*2*Math.PI,p=radius(a)+53*Math.cos(b),y=26*Math.sin(b);x.lineTo(p*Math.cos(a)-y*Math.sin(a),(p*Math.sin(a)+y*Math.cos(a))*.71+45*Math.sin(b)+18*Math.cos(3*a));}x.stroke();}head.append(c);};`;
const base = `
#about.pg,#legal.pg{padding:0;background:#f5f8f9;scroll-padding-top:24px}
.pg .about-section{margin:0;padding:0;border-radius:0;background:none;box-shadow:none;scroll-margin-top:32px;outline-offset:8px}
.pg .about-section>p,.pg .about-section>.about-refs{max-width:66ch;font-size:17px;line-height:1.65}
.pg .about-section h2{font-size:30px;font-weight:600;line-height:1.15;color:var(--ink);text-wrap:balance}
.pg .about-section>.about-refs{margin-top:22px;padding:0;list-style:none;font-size:14px;line-height:1.55}
.pg .about-refs li+li{margin-top:10px}
.pg .toc ol{list-style:none;margin:0;padding:0}
.pg .toc a{display:block;min-height:44px;align-content:center;color:var(--ink-2);text-decoration:none;font-size:15px}
.pg .toc a:hover{color:var(--ink);text-decoration:underline}
.pg .toc a[aria-current]{color:var(--ink);font-weight:650}
.pg .toc .to-legal a{color:var(--accent);font-weight:600;text-decoration:underline;text-underline-offset:3px}.pg .foot-link a{display:inline-flex;min-height:44px;align-items:center;font-weight:600;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.pg .page-foot{padding:36px 24px 44px;border-top:1px solid var(--line);text-align:center}
.pg .page-foot .authorship{margin:0}.pg .foot-link{margin-top:10px}
.pg .font-credits{margin-top:14px;max-width:760px;font-size:15px}.pg .font-credits summary{color:var(--accent);font-weight:600}
.pg .back a{display:inline-flex;min-height:44px;align-items:center;color:inherit;text-underline-offset:3px;font-size:15px}
@media(prefers-reduced-motion:no-preference){.pg{scroll-behavior:smooth}}
@media(max-width:820px){.pg .about-section>p{font-size:16px;line-height:1.6}.pg .about-section h2{font-size:25px}}
`;
const A = base + `
.pg-head{position:relative;isolation:isolate;overflow:hidden;color:white;background:radial-gradient(ellipse at 88% 20%,#205e6b,transparent 60%),var(--header)}
.pg-in,.pg-body{width:min(1150px,100% - 48px);margin-inline:auto}
.pg-in{padding:64px 0 60px}
.pg-head h1{font-size:clamp(46px,6vw,84px);line-height:.98;color:white}
.pg-head .about-section{margin-top:30px;max-width:56%}
.pg-head .about-section h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pg-head .about-section>p{margin:0;font-size:18px;color:#deeff0}
.pg-head canvas{position:absolute;z-index:-1;right:max(-60px,calc((100% - 1150px)/2 - 120px));top:50%;width:560px;translate:0 -50%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 38%);mask-image:linear-gradient(90deg,transparent,#000 38%)}
.pg-head :focus-visible{outline-color:var(--header-focus)}
.pg-legal .pg-in{padding:20px 0 40px}.pg-legal .pg-head h1{font-size:clamp(38px,4.6vw,62px)}
.pg-body{display:grid;grid-template-columns:236px minmax(0,1fr);gap:72px;padding-block:56px 72px}
.pg .toc{position:sticky;top:32px;align-self:start}
.pg .toc a{padding-inline:14px;border-radius:9px}
.pg .toc a[aria-current]{background:var(--accent-soft)}
.pg-text .about-section+.about-section{margin-top:52px;padding-top:52px;border-top:1px solid var(--line-soft)}
.toc .to-legal{margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
@media(max-width:820px){.pg-in,.pg-body{width:calc(100% - 32px)}.pg-in{padding:28px 0 32px}.pg-head .about-section{max-width:none;margin-top:18px}.pg-head .about-section>p{font-size:16px}
.pg-head canvas{top:-34px;right:-74px;width:215px;translate:none;opacity:.8}.pg-head h1{max-width:5.2em;font-size:44px}.pg-legal .pg-head h1{max-width:9ch;font-size:38px}
.pg-body{display:block;padding-block:20px 44px}.pg .toc{position:static;margin-bottom:32px}.toc .to-legal{margin:0;padding:0;border:0}.pg .toc ol{display:grid;grid-template-columns:1fr 1fr;column-gap:16px}.pg .toc a,.pg .toc a[aria-current]{padding:4px 0;background:none;font-weight:600;color:var(--accent);border-bottom:1px solid var(--line-soft);border-radius:0;height:100%;line-height:1.25}
.pg-text .about-section+.about-section{margin-top:34px;padding-top:34px}}
@media(forced-colors:active){.pg-head canvas{display:none}}
`;
const B = base + `
.pg-head{position:relative;isolation:isolate;overflow:hidden;background:#e8eef3}
.pg-in{width:min(1240px,100% - 64px);margin-inline:auto;padding:52px 0 56px}
.pg-head h1{font-size:clamp(52px,8.4vw,120px);line-height:.94;color:var(--header)}
.pg-head .about-section{display:grid;grid-template-columns:1fr 2fr;gap:48px;margin-top:150px}
.pg-head .about-section>p{margin:0;font-size:18px;color:var(--ink)}
.pg-head svg{position:absolute;z-index:-1;right:-40px;top:-10px;width:min(1050px,86%);height:auto;fill:#c3d3de}
.pg-legal .pg-in{padding:16px 0 36px}.pg-legal .pg-head h1{font-size:clamp(40px,6vw,84px)}
.pg .toc{position:sticky;top:0;z-index:3;background:#f5f8f9;border-block:1px solid var(--line)}
.pg .toc ol{display:flex;gap:4px 20px;width:min(1240px,100% - 64px);margin-inline:auto;flex-wrap:wrap}
.pg .toc a[aria-current]{box-shadow:inset 0 -3px var(--accent)}
.pg .about-section{scroll-margin-top:84px}
.pg-text>.about-section{display:grid;grid-template-columns:1fr 2fr;column-gap:48px;padding:56px max(32px,calc((100% - 1240px)/2))}
.pg-text>.about-section>*{grid-column:2}.pg-text>.about-section>h2{grid-column:1;grid-row:1/span 9;font-size:36px}
.pg-text>.about-section>h2+*{margin-top:4px}
.pg-text>.about-section+.about-section{border-top:1px solid var(--line-soft)}
#sobre-fundamentacao{position:relative;isolation:isolate;overflow:hidden;color:white;background:radial-gradient(ellipse at 0% 90%,#205e6b,transparent 55%),var(--header)!important}
#sobre-fundamentacao h2{color:white!important}#sobre-fundamentacao :is(p,.about-refs){color:#deeff0!important}
#sobre-fundamentacao canvas{grid-column:1/-1;position:absolute;z-index:-1;left:-90px;bottom:-110px;width:440px}

@media(max-width:820px){.pg-in{width:calc(100% - 32px);padding:22px 0 30px}.pg-head h1{font-size:52px;max-width:5.2em}.pg-legal .pg-head h1{font-size:40px;max-width:9ch}.pg-head .about-section{display:block;margin-top:84px}.pg-head .about-section>p{margin-top:12px;font-size:16px}.pg-head svg{width:620px;right:-230px;top:20px}
.pg .toc{overflow-x:auto;scrollbar-width:none}.pg .toc ol{flex-wrap:nowrap;width:max-content;padding-inline:16px}.pg .toc a{white-space:nowrap}
.pg-text>.about-section{display:block;padding:34px 16px}.pg-text>.about-section>h2{font-size:27px}.pg-text>.about-section>h2+*{margin-top:14px}
#sobre-fundamentacao canvas{left:auto;right:-120px;top:-70px;bottom:auto;width:280px;opacity:.5}}
@media(forced-colors:active){#sobre-fundamentacao canvas,.pg-head svg{display:none}}
`;
const draw = {
 a: engrave + `document.querySelectorAll('.pg-head').forEach((h,i)=>i?0:engrave(h,-.7,a=>94+10*Math.sin(3*a)));`,
 b: engrave + `engrave($('#sobre-fundamentacao'),-.7,a=>94+10*Math.sin(3*a));const w=$('#worldmap').closest('svg')??$('#worldmap'),d=[...document.querySelectorAll('#worldmap path.country')].map(p=>p.getAttribute('d')).join('');$('#about .pg-head').insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="'+w.getAttribute('viewBox')+'"><path d="'+d+'"/></svg>');`,
};
const words = t => t.replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
const count = list => list.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map());
const before = count(words(old)), after = count(words(about + legal));
const lost = [...before].filter(([w, n]) => (after.get(w) ?? 0) < n).map(([w, n]) => `${w} (${n}→${after.get(w) ?? 0})`);
console.log('palavras que diminuíram:', lost.join(', ') || 'nenhuma');
const sizes = { antes: gzipSync(page).length };
for (const [k, css] of [['a', A], ['b', B]]) {
  const html = page.slice(0, start) + about + '\n' + legal + '\n' + page.slice(end).replace('</body>', () => script.replace('DRAW', () => draw[k]) + '\n</body>');
  const done = html.replace('</head>', () => `<style>${css}</style>\n</head>`);
  writeFileSync(`${out}/${k}.html`, done); sizes[k] = gzipSync(done).length;
}
console.log(JSON.stringify(sizes));
