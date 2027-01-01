// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0
import { html, safeUrl } from './html.mjs';
import { creditTexts, periodText } from './citation.mjs';
import { artifactKey } from './data-reader.mjs';
// #120: textos da página que dependem da edição. O modelo traz sempre os da demonstração, e a montagem os troca
// só quando a edição declara que não é fictícia. Textos aprovados pelo responsável em 24/12/2026.
const NOTICES = [
  ['Observatório para ensino e pesquisa em Moda. Demonstração com dados fictícios.', 'Observatório para ensino e pesquisa em Moda.'],
  ['<div class="demo-notice" role="status">Demonstração: dados fictícios, não usar em pesquisa</div>', '<p class="edition-line" id="editionLine"></p>'],
  ['Com dados fictícios, as vistas mostram como o atlas funciona e não respondem às perguntas.',
    'As vistas ajudam a investigar cada uma, sem esgotar a resposta.'],
  ['Todos os números desta versão são fictícios e foram criados para testar a interface, por isso não descrevem países ou instalações reais. As fontes reais estão em conferência de direitos e serão incorporadas à medida que forem autorizadas.',
    'A ficha de cada camada identifica a fonte, a cobertura e o método. Só entram no atlas fontes com direitos conferidos.'],
  ['Por trazer números fictícios, esta versão não deve ser citada como fonte.',
    'Ao usar um valor do mapa, cite a fonte dele, além da edição do ModAtlas.']
];

// Sem a marca, ou com outro valor, a página mantém os avisos.
export const isScientific = catalog => catalog?.demo_only === false;

// Nomes e descrições de temas também aparecem na página. Os da demonstração não podem seguir para uma edição científica.
export function assertEditionTexts({ catalog, resources = [] }) {
  if (!isScientific(catalog)) return;
  const texts = [catalog.title, catalog.subtitle, catalog.notice, catalog.sources_note, ...(catalog.families ?? []).flatMap(f => [f.label, f.description]),
    ...resources.flatMap(r => [r.label, r.description, r.availability_note, ...(r.stages ?? []).map(s => s.label)])];
  const found = texts.find(text => /fict[íi]ci|demonstraç|(?<![a-z])demo(?![a-z])/i.test((text ?? '').normalize('NFC')));
  if (found) throw new Error(`Texto de demonstração em edição científica: ${found.slice(0, 80)}`);
}

// O que só uma edição declara: aviso no topo, nota em Sobre > Fontes e Aprender fora da navegação.
function editionExtras(template, { notice, sources_note, learn }) {
  let page = template;
  const change = (mark, text) => {
    const found = page.match(mark);
    if (!found) throw new Error(`Ponto do modelo ausente: ${mark.source.slice(0, 40)}`);
    page = page.replace(mark, () => text(found[0]));
  };
  if (notice) change(/<p class="edition-line" id="editionLine"><\/p>/, line => html`<div class="demo-notice" role="status">${notice}</div>\n`.toString() + line);
  if (sources_note) change(/<section class="about-section" id="sobre-fontes"[^>]*>\s*<h2>Fontes<\/h2>/, head => head + html`\n  <p>${sources_note}</p>`);
  if (learn === false) change(/<a href="#aprender">[\s\S]*?<\/a>/, () => '');
  return page;
}

const SOURCES = /<section class="about-section" id="sobre-fontes"[^>]*>[\s\S]*?\n<\/section>/, INDEX = '<li><a href="#sobre-fontes">Fontes</a></li>';
const day = value => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value)).replace(/^1 /, '1º ');

// #92: no arquivo único, uma seção de Sobre diz qual edição ele traz, o que contém, os créditos e o que a cópia não faz.
// files: os artefatos embutidos, de uma só edição. resources: os temas da página, com os rótulos dela.
export function portableTemplate(template, files, resources) {
  const { active } = JSON.parse(files.get('releases.json')), { data: { date, selections } } = JSON.parse(files.get(`${active}/catalog.json`));
  const theme = id => resources.find(r => r.id === id)?.label ?? id;
  const credits = selections.map(s => JSON.parse(files.get(`${active}/metadata/${artifactKey(s)}.json`)));
  const block = html`


<section class="about-section" id="sobre-copia" tabindex="-1">
  <h2>Cópia para uso sem internet</h2>
  <p>Este arquivo traz a edição ${active} do ModAtlas${date && `, de ${day(date)}`}, e abre sem internet.</p>
  <p>Indicadores desta cópia:</p>
  <ul class="about-refs">${selections.map(s => html`<li>${theme(s.theme_id)}: ${s.label} (${s.unit}), ${periodText(s.periods)}</li>`)}</ul>
  <p>Fontes dos dados:</p>
  <ul class="about-refs">${creditTexts(credits).map(text => html`<li>${text}</li>`)}</ul>
  <p>A cópia não se atualiza. Ela não recebe correções, edições novas nem o aviso de que a edição foi retirada. Antes de usar os valores em aula ou em pesquisa, confira no endereço do ModAtlas se a edição continua disponível.</p>
</section>`;
  if (!SOURCES.test(template) || template.split(INDEX).length !== 2) throw new Error('Ponto do modelo ausente: Sobre > Fontes');
  const link = html`<li><a href="#sobre-copia">Cópia sem internet</a></li>`;
  return template.replace(INDEX, item => item + '\n  ' + link).replace(SOURCES, section => section + block);
}

export function editionTemplate(template, catalog) {
  let page = template;
  for (const [demo, scientific] of NOTICES) {
    if (page.split(demo).length !== 2) throw new Error(`Aviso de dados fictícios ausente ou repetido no modelo: ${demo.slice(0, 40)}`);
    if (isScientific(catalog)) page = page.replace(demo, () => scientific);
  }
  return isScientific(catalog) ? editionExtras(page, catalog) : page;
}

// #47: prévia ao compartilhar o link (Open Graph) e descrição para buscadores (Schema), com textos já aprovados em Sobre.
// Só na página web de uma edição. O endereço público e a imagem só entram na versão da abertura.
export const PREVIEW_MARK = '<!-- previa-de-link -->\n';
const PREVIEW_TITLE = 'ModAtlas · Observatório para ensino e pesquisa em Moda';
const PREVIEW_TEXT = 'No mapa, cada pessoa monta a própria vista para investigar relações materiais, energéticas, territoriais e comerciais da produção têxtil.';
// A versão da abertura é a edição que declara `opening: true` nos seus textos. Sem a marca, a página não anuncia endereço nenhum.
export const PUBLIC_ADDRESS = 'https://modatlas.duckdns.org/';
export const isOpening = catalog => isScientific(catalog) && catalog.opening === true;
const IMAGE_ALT = 'Nome do ModAtlas ao lado de um desenho de linhas curvas, em azul.';
// image: nome do arquivo ao lado da página, só na abertura.
export function linkPreview(image = null) {
  const fields = { 'og:type': 'website', 'og:site_name': 'ModAtlas', 'og:locale': 'pt_BR', 'og:title': PREVIEW_TITLE, 'og:description': PREVIEW_TEXT,
    ...(image && { 'og:url': PUBLIC_ADDRESS, 'og:image': PUBLIC_ADDRESS + image, 'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': IMAGE_ALT }) };
  const app = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'ModAtlas', description: PREVIEW_TEXT, ...(image && { url: PUBLIC_ADDRESS, image: PUBLIC_ADDRESS + image }), inLanguage: 'pt-BR',
    applicationCategory: 'EducationalApplication', isAccessibleForFree: true,
    author: { '@type': 'Person', name: 'Felipe Fonseca', sameAs: 'https://orcid.org/0000-0003-2130-9739' },
    license: ['https://www.gnu.org/licenses/agpl-3.0.html', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'] };
  return { meta: html`${Object.entries(fields).map(([property, content]) => html`<meta property="${property}" content="${content}">\n`)}${image && html`<link rel="canonical" href="${safeUrl(PUBLIC_ADDRESS)}">\n`}`.toString(), app };
}
