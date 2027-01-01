// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Composição da #121. O chamador fornece a geometria e os estilos resolvidos da vista,
// somente após a barreira de publicação. Nenhuma referência à página entra no arquivo.
import { creditTexts } from './citation.mjs';
import { html } from './html.mjs';

const WIDTH = 2400;
// Só o bastante para nada encostar na borda: o artigo já tem margem.
const MARGIN = 8;
// Corpos em px da imagem. A 16 cm de largura, a coluna de uma A4, 2400 px dão 5,3 px por ponto:
// título 9 pt, unidade e legenda 7,2 pt, créditos 6 pt.
const TITLE = 48, LABEL = 38, FOOT = 32;
const ROW = 50, FOOT_ROW = 40;
const NOTICE = 'DADOS FICTÍCIOS';
// Texto e regra da categoria não comercial (#8).
const NONCOMMERCIAL = 'Contém dados de uso não comercial.';
const BASE = 'Base cartográfica: Natural Earth 5.1.2, escala 1:50 milhões.';
const TAGS = new Set(['g', 'defs', 'path', 'rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'pattern', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'use', 'text', 'tspan']);
const ATTRIBUTES = new Set(('d x y x1 y1 x2 y2 dx dy cx cy r rx ry fx fy fr width height points transform fill fill-rule fill-opacity stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset opacity vector-effect id clip-path clip-rule clipPathUnits patternUnits patternContentUnits patternTransform gradientUnits gradientTransform offset stop-color stop-opacity text-anchor font-size font-weight dominant-baseline href').split(' '));

function required(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`Falta ${field} na exportação.`);
  // Controles incompatíveis com XML 1.0.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(value)) throw new TypeError(`Texto inválido em ${field}.`);
  return value.trim();
}

// Cor já resolvida, como a de getComputedStyle: variável, currentColor ou imagem não valem fora da página.
const COLOR = /^(?:none|transparent|#[\da-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([\w\s.,%/+-]+\))$/i;
const PAINTS = new Set(['fill', 'stroke', 'stop-color']);

const idsOf = shapes => shapes.flatMap(({ attrs = {}, children = [] }) => [attrs.id, ...idsOf(children)]).filter(id => id !== undefined);

function renderGeometry({ tag, attrs = {}, children = [], text }, prefix, ids) {
  if (!TAGS.has(tag)) throw new TypeError('Elemento cartográfico não suportado.');
  const attributes = Object.entries(attrs).map(([name, value]) => {
    if (!ATTRIBUTES.has(name)) throw new TypeError(`Atributo cartográfico não suportado: ${name}.`);
    // Coordenada sem número desenharia o mapa errado, e a barra invertida esconderia url() em um valor CSS.
    if (typeof value !== 'string' && !Number.isFinite(value)) throw new TypeError(`Valor inválido em ${name}.`);
    let content = required(String(value), name);
    if (/\\|\bNaN\b|\bundefined\b|\bInfinity\b/.test(content)) throw new TypeError(`Valor inválido em ${name}.`);
    if (name === 'id' || name === 'href' || /url\s*\(/i.test(content)) {
      const match = (name === 'id' ? /^([\w.-]+)$/u : name === 'href'
        ? /^#([\w.-]+)$/u : /^url\((?:"#([\w.-]+)"|#([\w.-]+))\)$/u).exec(content), own = match?.[1] ?? match?.[2];
      if (!match || !ids.has(own)) throw new TypeError('Referência cartográfica inválida.');
      const id = prefix + own;
      content = name === 'id' ? id : name === 'href' ? `#${id}` : `url(#${id})`;
    } else if (PAINTS.has(name) && !COLOR.test(content)) throw new TypeError(`Cor não resolvida em ${name}.`);
    return html` ${name}="${content}"`;
  });
  return html`<${tag}${attributes}>${text == null ? '' : required(String(text), 'texto do mapa')}${children.map(child => renderGeometry(child, prefix, ids))}</${tag}>`;
}

// Sem a medida do navegador (view.measure), vale a estimativa: largura máxima por classe de caractere, em frações do corpo, medida na Saira em 400 e 700.
// As classes incluem letras que a interface não exibe. As escapadas não exigem glifos novos no recorte.
const charWidth = char => (/[ !',.:;Iijl\u00ecí\u00ee\u00ef·‘’|]/u.test(char) ? 0.33
  : /[()\-1\[\]_{}frtJ\/°\u00b2³\u00cc\u00ce\u00cfÍ]/u.test(char) ? 0.43
    : /[%MWmw@\u00c6\u00e6—…\u00bc\u00bd\u00be]/u.test(char) ? 1 : /[csz\u00e7ç*?^"–“”]/u.test(char) ? 0.53
      : /[a-zàáâã\u00e4\u00e5\u00e8éê\u00ebóôõúü\u00fd\u00ff\u0107CEFLT$+7<=>]/u.test(char) ? 0.61
        : /[02345689]/u.test(char) ? 0.69 : char <= '\u024f' ? 0.74 : 1.4);
const estimate = (text, size) => Array.from(text).reduce((sum, char) => sum + charWidth(char), 0) * size;
// Folga sobre a medida, para a quebra não passar da borda em outro navegador.
const SLACK = 1.015;
// Fixa no SVG a largura medida: um programa que ignore a fonte embutida aperta a linha em vez de cortá-la.
// Sem a medida do navegador, não há largura exata a fixar.
const fixedWidth = (measure, text, size, weight = 400) => (measure
  ? html` textLength="${Math.round(measure(text, size, weight) * 10) / 10}" lengthAdjust="spacingAndGlyphs"` : '');

// Quebra por palavras e divide as que não cabem (por exemplo, URLs), sem perder caracteres.
function wrap(textWidth, value, width, size, weight = 400) {
  const lines = [];
  // O espaço inseparável não quebra: prende o rótulo ao começo de um endereço comprido.
  for (const word of value.split(/[ \t\n\r]+/u).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, size, weight) <= width) { lines[lines.length - 1] += ` ${word}`; continue; }
    let part = '';
    for (const char of word) {
      if (part && textWidth(part + char, size, weight) > width) { lines.push(part); part = ''; }
      part += char;
    }
    lines.push(part);
  }
  return lines.map(line => line.replaceAll('\u00a0', ' '));
}

// O crédito aprovado é a citação da fonte e já traz edição e licença: sai como está, uma vez, com as notas dos
// indicadores na vista. Sem crédito, o nome, a edição e a licença entram separados. Na demonstração, só o nome é exigido.
function sourceLines(layers, synthetic) {
  return creditTexts(layers.map(layer => {
    if (!Array.isArray(layer.sources) || !layer.sources.length) throw new TypeError('Falta fonte da camada.');
    return { credits: layer.sources.map(({ label: name, edition, license, attributionRequired, credit, note }) => {
      const label = required(name, 'nome da fonte');
      if (typeof attributionRequired !== 'boolean' && !(synthetic && attributionRequired === undefined)) {
        throw new TypeError(`Falta regra de atribuição de ${label}.`);
      }
      const part = (value, field) => (synthetic && value === undefined ? '' : required(value, field));
      const text = attributionRequired || credit ? required(credit, `crédito obrigatório de ${label}`)
        : [label, part(edition, 'edição da fonte'), part(license, 'licença da fonte')].filter(Boolean).join(' · ');
      return { text, ...(note === undefined ? {} : { note: required(note, `nota de ${label}`) }) };
    }) };
  }));
}

// O arquivo aberto do computador tem no endereço o nome do usuário e das pastas: a imagem leva só a vista.
function shownAddress(value) {
  let url;
  try { url = new URL(value); } catch { throw new TypeError('Endereço da vista inválido na exportação.'); }
  return /^https?:$/.test(url.protocol) ? value : `cópia local, sem endereço público${url.search && ` · ${url.search}`}`;
}

function filenamePart(value) {
  const part = required(value, 'identificador').normalize('NFC').replace(/[^\p{L}\p{N}_.-]+/gu, '-');
  if (!/[\p{L}\p{N}]/u.test(part)) throw new TypeError('Identificador inválido.');
  return part;
}

// Unidade, período e tipo de escala, uma vez cada.
const metaLine = layer => `${required(layer.unit, 'unidade')} · ${required(layer.period, 'período')} · ${required(layer.scale, 'escala')}`
  + (layer.variablePeriod ? ' · Período varia por país.' : '');
// Cabeçalho do painel com uma camada. Com duas no mesmo mapa, o título de cada uma abre a sua legenda,
// que assim diz quem é a cor e quem é a hachura.
function panelHead(textWidth, layers, width) {
  if (layers.length > 1) return [];
  return [...wrap(textWidth, layers[0].title, width, TITLE, 700).map(text => ({ text, size: TITLE, weight: 700 })),
    ...wrap(textWidth, metaLine(layers[0]), width, LABEL).map(text => ({ text, size: LABEL, weight: 400 }))];
}
const headHeight = head => head.reduce((sum, line) => sum + Math.round(line.size * 1.25), 0);

// Legenda de uma camada: os itens correm na linha e quebram quando não cabem.
// named abre a legenda com o título e o resto do cabeçalho, quando o mapa tem duas camadas.
function legendBlock(layer, { textWidth, measure, width, prefix, ids, named }) {
  if (!Array.isArray(layer.legend) || !layer.legend.length) throw new TypeError('Falta legenda da camada.');
  if (!layer.legend.some(item => item.absence === true)) throw new TypeError('Falta a marca de ausência de dado na legenda.');
  const out = [];
  let x = 0, y = LABEL;
  const fit = needed => { if (x > 0 && x + needed > width) { x = 0; y += ROW; } };
  if (named) {
    for (const line of wrap(textWidth, `${layer.title} · ${metaLine(layer)}`, width, LABEL, 700)) {
      out.push(html`<text x="0" y="${y}" font-size="${LABEL}" font-weight="700"${fixedWidth(measure, line, LABEL, 700)}>${line}</text>`);
      y += ROW;
    }
  }
  for (const { label, swatch } of layer.legend) {
    const lines = wrap(textWidth, required(label, 'rótulo da legenda'), width - 68, LABEL);
    const needed = 60 + Math.max(...lines.map(line => textWidth(line, LABEL)));
    fit(needed);
    out.push(html`<g transform="translate(${x + 4} ${y - 19})">${swatch.map(shape => renderGeometry(shape, prefix, ids))}</g>`);
    lines.forEach((line, i) => { if (i) y += ROW; out.push(html`<text x="${x + 62}" y="${y}" font-size="${LABEL}"${fixedWidth(measure, line, LABEL)}>${line}</text>`); });
    x += needed + 36;
  }
  if (layer.offMap !== undefined) {
    const lines = wrap(textWidth, required(layer.offMap, 'frase do que está fora do mapa')
      // O valor e a unidade, entre parênteses, ficam na mesma linha.
      .replace(/\([^)]*\)/g, part => part.replaceAll(' ', '\u00a0')), width, LABEL);
    fit(lines.length === 1 ? textWidth(lines[0], LABEL) : width);
    lines.forEach((line, i) => { if (i) y += ROW; out.push(html`<text x="${x}" y="${y}" font-size="${LABEL}"${fixedWidth(measure, line, LABEL)}>${line}</text>`); });
  }
  return { svg: out, height: y + 14 };
}

// headRoom: altura reservada ao cabeçalho. Na comparação, o maior alinha os dois mapas.
function exportMapPanel({ textWidth, measure, map, layers, head, width, index, synthetic, headRoom }) {
  const prefix = `mapa-${index}-`;
  const viewBox = map.viewBox;
  if (!Array.isArray(viewBox) || viewBox.length !== 4 || !viewBox.every(Number.isFinite)
    || viewBox[2] <= 0 || viewBox[3] <= 0 || !Array.isArray(map.shapes) || !map.shapes.length) {
    throw new TypeError('Falta geometria válida do mapa.');
  }
  // Definições no painel ficam disponíveis ao mapa e às amostras da legenda.
  const definitions = map.shapes.filter(shape => shape.tag === 'defs');
  const geometry = map.shapes.filter(shape => shape.tag !== 'defs');
  const ids = new Set(idsOf(map.shapes));
  const mapTop = headRoom ? headRoom + 16 : 0;
  const mapHeight = Math.round(width * viewBox[3] / viewBox[2]);
  let y = mapTop + mapHeight + 20;
  const legends = layers.map(layer => {
    const block = legendBlock(layer, { textWidth, measure, width, prefix, ids, named: layers.length > 1 });
    const at = y;
    y += block.height;
    return html`<g transform="translate(0 ${at})">${block.svg}</g>`;
  });
  let baseline = 0;
  const headSvg = head.map(line => {
    const step = Math.round(line.size * 1.25), at = baseline + line.size;
    baseline += step;
    return html`<text x="0" y="${at}" font-size="${line.size}" font-weight="${line.weight}"${fixedWidth(measure, line.text, line.size, line.weight)}>${line.text}</text>`;
  });
  const svg = html`${definitions.map(shape => renderGeometry(shape, prefix, ids))}${headSvg}
    <rect y="${mapTop}" width="${width}" height="${mapHeight}" fill="#edf2f3"/>
    <svg y="${mapTop}" width="${width}" height="${mapHeight}" viewBox="${viewBox.join(' ')}">${geometry.map(shape => renderGeometry(shape, prefix, ids))}</svg>
    ${synthetic ? html`<text x="${width - 25}" y="${mapTop + mapHeight - 24}" text-anchor="end" font-size="36" fill="#862b14" stroke="#fff" stroke-width="8" paint-order="stroke" font-weight="700">${NOTICE}</text>` : ''}
    ${legends}`;
  return { svg, height: y };
}

/**
 * view: { release, softwareVersion, url, date, synthetic, mode, layers, maps, fontBase64, fontNotice, measure }.
 * measure(texto, corpo, peso), opcional, dá a largura em px na fonte da imagem.
 * Cada camada tem theme, stage, title, unit, period, scale, use, variablePeriod, sources e legend.
 * use é o da seleção no catálogo: 'open' ou 'noncommercial'. Sem ele, a exportação é recusada.
 * scale é o nome da escala na tela ("escala linear", "escala relativa"). Em pontos, "sem escala nacional".
 * Cada fonte tem label, edition, license, attributionRequired, credit e, quando o indicador tiver, note.
 * credit e note são o text e o note dos metadados da série, sem mudança.
 * O crédito sai como está. Sem crédito, entram label, edition e license. Na demonstração, só label é exigido.
 * offMap, quando houver, é a frase da legenda sobre o agregado "Outros", que não está no mapa.
 * Um item da legenda, o da ausência de dado, traz absence: true.
 * Um mapa por painel, com viewBox e shapes. Cada amostra da legenda recebe swatch
 * no mesmo formato de shapes, com origem no centro esquerdo e largura útil de 48 px.
 * Forneça as definições compartilhadas em defs de primeiro nível em map.shapes.
 * IDs são únicos por painel. Use referências url(#id) e cores já resolvidas, sem var().
 * A URL é texto no rodapé. Fora de http e https, só a consulta (?release=...) entra na imagem.
 * A fonte é fonts/text.woff2 (Saira, pesos 400 a 700). fontNotice leva o aviso
 * e a licença dela, a SIL OFL 1.1, que ficam nos metadados do SVG.
 */
export function composeViewSvg(view) {
  const { layers, maps, synthetic, mode, fontBase64 } = view;
  const expectedLayers = { single: 1, overlay: 2, comparison: 2, points: 1 }[mode];
  if (!Number.isInteger(expectedLayers) || layers?.length !== expectedLayers
    || maps?.length !== (mode === 'comparison' ? 2 : 1) || typeof synthetic !== 'boolean') {
    throw new TypeError('Vista incompleta para exportação.');
  }
  if (typeof fontBase64 !== 'string' || !/^d09GMg[A-Za-z0-9+/]*={0,2}$/u.test(fontBase64)) {
    throw new TypeError('Falta a fonte WOFF2 da imagem.');
  }
  const fontNotice = required(view.fontNotice, 'aviso e licença da fonte tipográfica');
  const release = required(view.release, 'edição');
  const viewUrl = shownAddress(required(view.url, 'endereço da vista'));
  const titles = layers.map(layer => required(layer.title, 'título da camada'));
  const name = ['modatlas', filenamePart(release), ...layers.map(layer =>
    `${filenamePart(layer.theme)}-${filenamePart(layer.stage)}`),
  // As mesmas duas etapas podem ser cruzadas ou comparadas: são imagens diferentes.
  ...(mode === 'comparison' ? ['comparacao'] : [])].join('_');
  if (!layers.every(layer => layer.use === 'open' || layer.use === 'noncommercial')) throw new TypeError('Falta o uso permitido da camada.');
  const notices = [synthetic && NOTICE, layers.some(layer => layer.use === 'noncommercial') && NONCOMMERCIAL].filter(Boolean);
  const sources = sourceLines(layers, synthetic);
  const gap = 48;
  const textWidth = view.measure ? (text, size, weight) => view.measure(text, size, weight) * SLACK : estimate;
  const width = (WIDTH - 2 * MARGIN - (maps.length - 1) * gap) / maps.length;
  const shown = maps.map((_, index) => (mode === 'comparison' ? [layers[index]] : layers));
  const heads = shown.map(group => panelHead(textWidth, group, width));
  const headRoom = Math.max(...heads.map(headHeight));
  const panels = maps.map((map, index) => exportMapPanel({ textWidth, measure: view.measure, map, index, width, synthetic, headRoom, layers: shown[index], head: heads[index] }));
  // Parágrafos que ocupam a largura toda. Cada fonte começa na sua linha.
  const footer = [
    ...notices, ...sources.map(source => `Fonte: ${source}`),
    `${BASE} Edição: ${release} · Software: ${required(view.softwareVersion, 'versão do software')} · Imagem de ${required(view.date, 'data')}`,
    `Vista:\u00a0${viewUrl}`
  ].flatMap(line => wrap(textWidth, line, WIDTH - 2 * MARGIN, FOOT));
  const footerTop = MARGIN + Math.max(...panels.map(p => p.height)) + 12;
  // Depois da última linha, só a descida das letras.
  const height = footerTop + footer.length * FOOT_ROW + 4 + MARGIN;
  const svg = html`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-labelledby="titulo descricao">
    <title id="titulo">${titles.join(' / ')}</title>
    <desc id="descricao">${notices.map(notice => `${notice.replace(/\.$/, '')}. `)}Vista do ModAtlas, edição ${release}. ${layers.map(layer => `${layer.title} (${layer.unit}), ${layer.period}, ${layer.scale}`).join('. ')}.</desc>
    <metadata>${fontNotice}
Vista: ${viewUrl}</metadata>
    <style>@font-face{font-family:AtlasExport;src:url(data:font/woff2;base64,${fontBase64}) format("woff2");font-weight:400 700} text{font-family:AtlasExport,sans-serif}</style>
    <rect width="${WIDTH}" height="${height}" fill="#fff"/>
    ${panels.map((p, i) => html`<g fill="#18252a" transform="translate(${MARGIN + i * (width + gap)} ${MARGIN})">${p.svg}</g>`)}
    <line x1="${MARGIN}" x2="${WIDTH - MARGIN}" y1="${footerTop}" y2="${footerTop}" stroke="#9ba9ad"/>
    ${footer.map((line, i) => html`<text x="${MARGIN}" y="${footerTop + (i + 1) * FOOT_ROW}" font-size="${FOOT}" fill="#18252a"${fixedWidth(view.measure, line, FOOT)}>${line}</text>`)}
  </svg>`.toString();
  return { name, svg, width: WIDTH, height };
}

async function rasterize(svg, { width, height }) {
  const image = new Image();
  const url = URL.createObjectURL(svg);
  try {
    image.src = url;
    await image.decode();
    const offscreen = typeof OffscreenCanvas !== 'undefined'
      && typeof OffscreenCanvas.prototype.convertToBlob === 'function';
    const canvas = offscreen ? new OffscreenCanvas(width, height) : document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas indisponível para exportação.');
    context.drawImage(image, 0, 0, width, height);
    const png = offscreen ? canvas.convertToBlob({ type: 'image/png' })
      : new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    return await png;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Entrega somente arquivos completos. A interface cria o download após a resolução.
export async function exportViewImage(view, format, png = rasterize) {
  if (format !== 'svg' && format !== 'png') throw new TypeError('Formato de imagem inválido.');
  const result = composeViewSvg(view);
  const svg = new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' });
  const blob = format === 'svg' ? svg : await png(svg, { width: result.width, height: result.height });
  if (format === 'png' && (!(blob instanceof Blob) || blob.type !== 'image/png' || !blob.size)) {
    throw new Error('Não foi possível gerar a imagem PNG.');
  }
  return { filename: `${result.name}.${format}`, blob };
}
