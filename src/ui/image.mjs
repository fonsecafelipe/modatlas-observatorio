// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #121: reúne o que está na tela para a imagem da vista. A composição e as recusas ficam em view-image.mjs.
import { legendTicks, binLimits, rampColor, statusCounts } from '../legend-scale.mjs';
import { exportViewImage } from '../view-image.mjs';
import { atlas, compareContexts, isPointStage, release, visibleContexts } from './store.mjs';
import { dom } from './dom.mjs';
import { isDemo } from './edition.mjs';
import { stageStats, STATUS_LABELS } from './format.mjs';
import { limitText, OCCASIONAL_STATUS, otherText, scaleName } from './legend.mjs';
import { STATUS_FILLS } from './map.mjs';

// Largura útil do mapa na imagem, em view-image.mjs: um painel ou dois. Dá às amostras da legenda o tamanho das hachuras do mapa.
const PANEL_WIDTH = { one: 2384, two: 1168 };
const WORLD_WIDTH = 1000;
const visible = paint => paint !== 'none' && paint !== 'transparent' && !/^rgba\(.*, 0\)$/.test(paint);
const patternId = paint => /#([\w-]+)["']?\)/.exec(paint)?.[1] ?? null;
const asPaint = paint => (patternId(paint) ? `url(#${patternId(paint)})` : paint);

// Desenho de um elemento, com as cores já resolvidas. strokeScale leva a espessura de pixels da tela para a unidade do mapa.
const GEOMETRY = ['d', 'x', 'y', 'cx', 'cy', 'r', 'width', 'height', 'transform', 'patternUnits', 'patternTransform'];
export function shapeOf(node, { strokeScale = 1, style = getComputedStyle } = {}) {
  const css = style(node);
  if (css.display === 'none') return null;
  const tag = node.tagName, attrs = {};
  for (const name of GEOMETRY) if (node.getAttribute(name)) attrs[name] = node.getAttribute(name);
  if (tag === 'g' || tag === 'pattern') {
    if (tag === 'pattern') attrs.id = node.id;
    const children = [...node.children].map(child => shapeOf(child, { strokeScale, style })).filter(Boolean);
    return children.length ? { tag, attrs, children } : null;
  }
  if (tag === 'title' || (!visible(css.fill) && !visible(css.stroke))) return null;
  attrs.fill = asPaint(css.fill);
  if (visible(css.stroke)) {
    const scale = css.vectorEffect === 'non-scaling-stroke' ? strokeScale : 1;
    Object.assign(attrs, { stroke: asPaint(css.stroke), 'stroke-width': parseFloat(css.strokeWidth) * scale, 'stroke-linejoin': 'round' });
    if (css.strokeDasharray && css.strokeDasharray !== 'none') attrs['stroke-dasharray'] = css.strokeDasharray.replaceAll('px', '');
  }
  return { tag, attrs };
}

// Na vista ampliada, o traçado completo é pesado: só vai o que toca o recorte. O mapa usa apenas coordenadas absolutas.
export function touches(d, [x, y, width, height]) {
  const n = d.split(/[^\d.-]+/).filter(Boolean).map(Number);
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 1 < n.length; i += 2) {
    left = Math.min(left, n[i]); right = Math.max(right, n[i]);
    top = Math.min(top, n[i + 1]); bottom = Math.max(bottom, n[i + 1]);
  }
  return right >= x && left <= x + width && bottom >= y && top <= y + height;
}

const paintsOf = shapes => shapes.flatMap(({ attrs, children = [] }) => [attrs.fill, attrs.stroke, ...paintsOf(children)]);

const viewBoxOf = svg => svg.getAttribute('viewBox').split(' ').map(Number);
// Parte do mapa que a tela mostra. O quadro tem outra proporção: na vista ampliada, ele mostra também o que passa do
// viewBox, inclusive na margem (left) que centra o país ao lado dos cartões. O mapa inteiro sai sempre no mesmo
// enquadramento. Na comparação, o recorte reúne o dos dois quadros.
export function shownBox([x, y, width, height], frames) {
  if (width >= WORLD_WIDTH) return [x, y, width, height];
  let [x0, y0, x1, y1] = [x, y, x + width, y + height];
  for (const frame of frames) {
    const { width: w, height: h } = frame, left = frame.left ?? 0;
    const scale = Math.min((w - left) / width, h / height);
    if (!(scale > 0)) continue;
    const beside = ((w - left) / scale - width) / 2, above = (h / scale - height) / 2;
    x0 = Math.min(x0, x - beside - left / scale); x1 = Math.max(x1, x + width + beside);
    y0 = Math.min(y0, y - above); y1 = Math.max(y1, y + height + above);
  }
  return [x0, y0, x1 - x0, y1 - y0];
}
const frameOf = svg => {
  const { width, height } = svg.getBoundingClientRect();
  return { width, height, left: parseFloat(getComputedStyle(svg).paddingLeft) || 0 };
};

// Um mapa da tela, com as hachuras que ele ou a legenda usam. strokeScale segue a ampliação, e viewBox, o que se vê.
function mapShapes(svg, legends, viewBox, strokeScale) {
  const drawn = path => touches(path.getAttribute('d'), viewBox);
  const countries = [...svg.querySelectorAll('path.country')].filter(drawn).map(node => shapeOf(node, { strokeScale }));
  const lines = [...svg.querySelectorAll('.overlay-halo, .overlay-country')].map(node => ({ node, shape: shapeOf(node, { strokeScale }) }))
    .filter(({ node, shape }) => shape && drawn(node)).map(({ shape }) => shape);
  // O marcador já vem reduzido na vista ampliada, e a espessura do traço dele acompanha.
  const points = [...svg.querySelectorAll('.industrial-map-point')].map(node => shapeOf(node));
  const shapes = [...countries, ...lines, ...points].filter(Boolean);
  const ids = [...new Set(paintsOf([...shapes, ...legends.flatMap(item => item.swatch)]).map(paint => patternId(paint ?? '')).filter(Boolean))];
  const patterns = ids.map(id => {
    const pattern = shapeOf(document.getElementById(id));
    // As linhas da segunda camada seguem a largura da tela. Na imagem, a largura é sempre a mesma.
    if (id.startsWith('secondary-')) pattern.attrs.patternTransform = pattern.attrs.patternTransform.replace(/^scale\([^)]*\)/, `scale(${strokeScale})`);
    return pattern;
  });
  return { viewBox, shapes: [{ tag: 'defs', children: patterns }, ...shapes] };
}

// Amostras da legenda, desenhadas na unidade do mapa. k: pixels da imagem por unidade, no recorte e no mapa mundial (world), que dá o tamanho dos marcadores. O recuo de 6 centra a amostra na linha do texto.
export function legendItems({ stage, layerState }, { k, world = k, color, counts }) {
  const swatch = (...parts) => [{ tag: 'g', attrs: { transform: `translate(0 6) scale(${k})` }, children: parts.map(({ fill, stroke = null, width = 2 }) => ({ tag: 'rect',
    attrs: { x: 1 / k, y: -13 / k, width: 46 / k, height: 26 / k, fill, ...(stroke ? { stroke, 'stroke-width': width / k } : {}) } })) }];
  const border = color('--line-strong'), present = OCCASIONAL_STATUS.filter(status => counts[status]);
  const absence = label => ({ label, absence: true, swatch: swatch({ fill: color('--no-data'), stroke: border }) });
  if (isPointStage(stage)) {
    const [ink, white] = [color('--ink'), color('--white')];
    const mark = (fill, ring) => [{ tag: 'g', attrs: { transform: `translate(24 6) scale(${world})` }, children: [
      { tag: 'circle', attrs: { r: 7.6, fill: white, ...(ring ? { stroke: color('--ink-2'), 'stroke-width': 1.4, 'stroke-dasharray': '4.5 3' } : {}) } },
      { tag: 'circle', attrs: { r: 4.8, fill, stroke: ink, 'stroke-width': fill === ink ? 1.6 : 2.2 } }] }];
    return [{ label: 'produção efetiva da planta', swatch: mark(ink) }, { label: 'capacidade nominal', swatch: mark(white) },
      { label: 'anel tracejado: posição aproximada da localidade', swatch: mark(ink, true) }, absence('país sem valor nacional')];
  }
  const relative = layerState.scaleMode === 'relative', reported = stageStats(stage).reported;
  if (layerState.role === 'secondary') {
    const limits = binLimits(stage, reported, layerState.scaleMode), line = color('--overlay');
    const bands = [0, 1, 2, 3].filter(i => Number.isFinite(limits[i])).map(i => ({
      label: `${limitText(limits[i], stage, relative)} a ${limitText(limits.slice(i + 1).find(Number.isFinite), stage, relative)} ${stage.unit}`,
      swatch: swatch({ fill: color('--white') }, { fill: `url(#secondary-${i + 1})`, stroke: line })
    }));
    // O mapa não desenha os outros estados na segunda camada: a legenda os nomeia, como o cartão.
    // Só os estados que o mapa mostra.
    return [...bands, ...(counts.reported_zero ? [{ label: 'zero: só o contorno', swatch: swatch({ fill: color('--white'), stroke: line, width: 4 }) }] : []),
      absence(`sem linhas: ${['not_available', ...present].map(status => STATUS_LABELS[status]).join(', ')}`)];
  }
  const tones = relative ? [['menor posição', 0], ['posição intermediária', 0.5], ['maior posição', 1]]
    // O zero informado tem marca própria. O tom mais claro é o dos valores logo acima dele.
    : legendTicks(stage, reported).map(({ value, t }) => [`${value === 0 ? 'próximo de 0' : limitText(value, stage)} ${stage.unit}`, t]);
  return [...tones.map(([label, t]) => ({ label, swatch: swatch({ fill: rampColor(t), stroke: border }) })),
    ...[...(counts.reported_zero ? ['reported_zero'] : []), ...present].map(status => ({ label: status === 'reported_zero' ? 'zero' : STATUS_LABELS[status], swatch: swatch({ fill: STATUS_FILLS[status], stroke: border }) })),
    absence('sem dado')];
}

// Tudo da camada, menos a legenda. fact vem da edição (web-view.mjs). Na demonstração não há, e só o nome da fonte é exigido.
export function imageLayer({ resource, stage, layerState }, fact) {
  const points = isPointStage(stage), label = stage.source?.publisher, other = points ? null : otherText(stage);
  const periods = new Set(Object.values(stage.values ?? {}).map(entry => entry.reference_period).filter(Boolean));
  return { theme: resource.id, stage: stage.id, title: `${resource.label}: ${stage.label}`, unit: stage.unit, period: stage.reference_period,
    scale: points ? 'sem escala nacional' : scaleName({ stage, layerState }), variablePeriod: periods.size > 1, ...(other ? { offMap: other.join('agregado') } : {}),
    use: fact ? fact.selection.use : isDemo() ? 'open' : undefined,
    // O crédito aprovado é sempre exigido na edição científica, mesmo quando a licença não o obriga.
    sources: fact ? fact.credits.map(({ text, note }) => ({ label, attributionRequired: true, credit: text, ...(note === undefined ? {} : { note }) })) : [{ label }] };
}

// Fonte e licença já embutidas na página: a imagem não pede nada à rede.
function textFont() {
  for (const { cssRules } of document.styleSheets) for (const { style } of cssRules) {
    if (!style?.getPropertyValue('font-family').includes('ModAtlas Texto')) continue;
    const data = /base64,([A-Za-z0-9+/=]+)/.exec(style.getPropertyValue('src'))?.[1];
    if (data) return data;
  }
  return undefined;
}
// Largura real na fonte embutida, para as linhas irem até a borda. Sem ela, o compositor estima.
async function textMeasure() {
  const font = (size, weight) => `${weight} ${size}px "ModAtlas Texto"`;
  await Promise.all([400, 700].map(weight => document.fonts?.load(font(32, weight))));
  const context = document.createElement('canvas').getContext?.('2d');
  if (!context || !document.fonts?.check(font(32, 400))) return undefined;
  return (text, size, weight) => { context.font = font(size, weight); return context.measureText(text).width; };
}
export function textFontNotice(all) {
  const own = /\n- (ModAtlas Texto[\s\S]*?)\n- /.exec(all)?.[1], license = /\n-+\nSIL OPEN FONT LICENSE[\s\S]*?(?=\n-+\nUBUNTU FONT)/.exec(all)?.[0];
  return own && license ? `${own}\n\n${license.trim()}` : all;
}

// facts: o que a edição registra sobre cada camada, ou nulo na demonstração.
export function saveImage(format, { url, version, date, facts }) {
  const shown = visibleContexts(), compared = !!compareContexts(), points = isPointStage(shown[0]?.stage);
  const contexts = points ? shown.slice(0, 1) : shown;
  const svgs = compared ? [dom.svg, dom.comparisonMapMount.querySelector('svg')] : [dom.svg];
  const page = getComputedStyle(dom.svg), color = name => page.getPropertyValue(name).trim();
  const zoomed = viewBoxOf(dom.svg), viewBox = shownBox(zoomed, svgs.map(frameOf));
  const strokeScale = zoomed[2] / WORLD_WIDTH, k = (compared ? PANEL_WIDTH.two : PANEL_WIDTH.one) / viewBox[2], world = k * strokeScale;
  const layers = contexts.map((context, i) => ({ ...imageLayer(context, facts?.[i]),
    legend: legendItems(context, { k, world, color, counts: statusCounts(context.stage, dom.mapIsoList) }) }));
  const maps = svgs.map((svg, i) => mapShapes(svg, (compared ? [layers[i]] : layers).flatMap(layer => layer.legend), viewBox, strokeScale));
  const view = { release: release ?? atlas.catalog?.release_id ?? 'demonstracao', softwareVersion: version, date, url, synthetic: isDemo(),
    mode: compared ? 'comparison' : points ? 'points' : contexts.length > 1 ? 'overlay' : 'single', layers, maps,
    fontBase64: textFont(), fontNotice: textFontNotice(document.querySelector('#fontes-tipograficas pre').textContent) };
  // A vista já está copiada: esperar a fonte não muda o que vai para o arquivo.
  return textMeasure().catch(() => undefined).then(measure => exportViewImage({ ...view, measure }, format));
}
