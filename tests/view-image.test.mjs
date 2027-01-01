// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bundleModules } from '../scripts/bundle.mjs';
import { APP_MODULES } from '../scripts/render.mjs';
import { composeViewSvg, exportViewImage } from '../src/view-image.mjs';

const fontBase64 = readFileSync(new URL('../src/fonts/text.woff2', import.meta.url)).toString('base64');
const fontNotice = ['NOTICE.txt', 'licenses/OFL-Saira.txt'].map(file =>
  readFileSync(new URL('../src/fonts/' + file, import.meta.url), 'utf8')).join('\n');
const layer = {
  theme: 'algodao', stage: 'producao', title: 'Algodão & produção', unit: 't',
  period: '2024–2025', scale: 'escala logarítmica', use: 'open', variablePeriod: true,
  sources: [{
    label: 'Exemplo', edition: '2025', license: 'CC BY 4.0',
    credit: 'Crédito fictício', attributionRequired: true
  }],
  legend: [
    { label: 'De 1 a 10', swatch: [{ tag: 'rect', attrs: { width: 48, height: 20, fill: 'url(#rampa)' } }] },
    { label: 'Sem dado', absence: true, swatch: [{ tag: 'rect', attrs: { width: 48, height: 20, fill: '#ddd' } }] }
  ]
};
const map = {
  viewBox: [20, 10, 120, 70],
  shapes: [
    { tag: 'defs', children: [{ tag: 'pattern', attrs: { id: 'rampa', width: 5, height: 5 } }] },
    { tag: 'path', attrs: { d: 'M30 20h20v10Z', fill: 'url(#rampa)' } }
  ]
};
const alternate = { ...layer, stage: 'consumo', title: 'Consumo', unit: 'kg', period: '2023', variablePeriod: false };
const view = {
  release: 'demo-b', softwareVersion: '0.3.0', date: '2026-12-30',
  url: 'https://example.invalid/?release=demo-b&layers=algodao', synthetic: true,
  mode: 'single', layers: [layer], maps: [map], fontBase64, fontNotice
};

test('SVG autocontido preserva recorte, legenda, fontes e avisos', async () => {
  const { filename, blob } = await exportViewImage(view, 'svg');
  assert.equal(filename, 'modatlas_demo-b_algodao-producao.svg');
  const svg = await blob.text();
  for (const fragment of [
    '<title id="titulo">Algodão &amp; produção</title>', '<desc id="descricao">',
    'viewBox="20 10 120 70"', 'width="2400"', '#fff', '<metadata>', 'SIL OPEN FONT LICENSE', 'data:font/woff2;base64,',
    'Sem dado', '2024–2025', '>t · 2024–2025 · escala logarítmica', 'font-weight:400 700',
    'Crédito fictício', 'Natural Earth 5.1.2', 'demo-b', '0.3.0', '2026-12-30',
    '?release=demo-b&amp;layers=algodao', 'url(#mapa-0-rampa)'
  ]) assert.ok(svg.includes(fragment), fragment);
  assert.equal([...svg.matchAll(/>DADOS FICTÍCIOS<\/text>/g)].length, 2);
});

test('URL longa permanece íntegra nos metadados do SVG', () => {
  const url = 'https://example.invalid/atlas/?release=demo-b&layers=algodao%3Aproducao%3Aabsolute%2Cenergia%3Aparticipacao-renovaveis%3Aabsolute&country=BRA&mode=comparison';
  const { svg } = composeViewSvg({ ...view, url, mode: 'comparison', layers: [layer, alternate], maps: [map, map] });
  const metadata = svg.match(/<metadata>([\s\S]*?)<\/metadata>/u)?.[1];
  assert.ok(metadata?.includes('Vista: ' + url.replaceAll('&', '&amp;')));
});

const texts = svg => [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map(match => match[1]);
const footerText = svg => texts(svg.slice(svg.lastIndexOf('<line '))).join(' ');
// Um trecho por painel, até a linha do rodapé.
const panels = svg => svg.slice(0, svg.lastIndexOf('<line ')).split('<g fill="#18252a"').slice(1);

test('rodapé inteiro, sem perder texto na quebra', () => {
  const credit = 'INSTITUTO FICTÍCIO DE ESTATÍSTICA, DEPARTAMENTO DE ECONOMIA, '.repeat(6) + 'fim do crédito.';
  const { svg } = composeViewSvg({ ...view, layers: [{ ...layer, sources: [{ ...layer.sources[0], credit }] }] });
  assert.equal(footerText(svg), `DADOS FICTÍCIOS Fonte: ${credit} Base cartográfica: Natural Earth 5.1.2, escala 1:50 milhões. `
    + `Edição: demo-b · Software: 0.3.0 · Imagem de 2026-12-30 Vista: ${view.url.replace('&', '&amp;')}`);
  // No Chrome, maiúsculas da Saira ocupam cerca de 18,2 px neste corpo, e 2.384 px úteis comportam 130 delas.
  for (const line of texts(svg.slice(svg.lastIndexOf('<line '))).filter(line => /DEPARTAMENTO/.test(line))) assert.ok(line.length <= 126, line);
  const label = 'rótulo comprido da faixa '.repeat(12).trim();
  const long = composeViewSvg({ ...view, layers: [{ ...layer, legend: [{ ...layer.legend[0], label }, layer.legend[1]] }] }).svg;
  assert.ok(texts(panels(long)[0]).join(' ').includes(label));
});

test('sem crédito, a fonte traz nome, edição e licença, e a demonstração dispensa os dois últimos', () => {
  const bare = { label: 'Exemplo', edition: 'edição 7', license: 'CC0 1.0', attributionRequired: false };
  const from = (source, synthetic) => composeViewSvg({ ...view, synthetic, layers: [{ ...layer, sources: [source] }] }).svg;
  assert.ok(footerText(from(bare, false)).includes('Fonte: Exemplo · edição 7 · CC0 1.0 Base cartográfica:'));
  assert.ok(footerText(from({ label: 'Exemplo' }, true)).includes('Fonte: Exemplo Base cartográfica:'));
  assert.throws(() => from({ ...bare, edition: undefined }, false), /edição da fonte/);
  assert.throws(() => from({ ...bare, license: undefined }, false), /licença da fonte/);
  assert.throws(() => from({ ...bare, attributionRequired: undefined }, false), /regra de atribuição/);
});

test('avisos saem só quando valem, no mapa, no rodapé e na descrição', () => {
  const real = composeViewSvg({ ...view, synthetic: false }).svg, demo = composeViewSvg(view).svg;
  assert.doesNotMatch(real, /DADOS FICTÍCIOS|não comercial/);
  assert.match(demo, /<desc id="descricao">DADOS FICTÍCIOS\. Vista/);
  const mixed = composeViewSvg({ ...view, synthetic: false, mode: 'overlay', layers: [layer, { ...alternate, use: 'noncommercial' }] }).svg;
  assert.match(mixed, /<desc id="descricao">Contém dados de uso não comercial\. Vista/);
  assert.match(footerText(mixed), /^Contém dados de uso não comercial\. Fonte:/);
  for (const use of [undefined, 'outro']) assert.throws(() => composeViewSvg({ ...view, layers: [{ ...layer, use }] }), /uso permitido/);
});

test('cada painel da comparação traz só a sua camada, com fundo opaco e a proporção do mapa', () => {
  const { svg } = composeViewSvg({ ...view, mode: 'comparison', layers: [layer, alternate], maps: [map, map] });
  const [first, second] = panels(svg).map(panel => texts(panel).join(' '));
  assert.ok(first.includes('Algodão &amp; produção') && !first.includes('Consumo'));
  assert.ok(second.includes('Consumo') && !second.includes('Algodão &amp; produção'));
  assert.ok(first.includes('Período varia por país.') && !second.includes('Período varia por país.'));
  assert.match(svg, /<rect width="2400" height="\d+" fill="#fff"\/>/);
  assert.ok(composeViewSvg(view).svg.includes(`width="2384" height="${Math.round(2384 * 70 / 120)}" viewBox="20 10 120 70"`));
});

test('a frase sobre "Outros" sai no painel da sua camada, depois da legenda, e quebra sem perder texto', () => {
  const offMap = 'Fora do mapa: “Outros”, agregado da fonte fictícia '.repeat(4).trim();
  const [first, second] = panels(composeViewSvg({ ...view, mode: 'comparison', layers: [layer, { ...alternate, offMap }], maps: [map, map] }).svg);
  assert.doesNotMatch(first, /Fora do mapa/);
  const own = texts(second).filter(text => text !== 'DADOS FICTÍCIOS').join(' ');
  assert.ok(own.endsWith(`Sem dado ${offMap}`), own);
  assert.throws(() => composeViewSvg({ ...view, layers: [{ ...layer, offMap: '' }] }), /fora do mapa/);
});

test('na comparação, os mapas ficam alinhados mesmo quando só um título quebra', () => {
  const long = { ...alternate, title: 'Título fictício comprido, em duas linhas do painel' };
  const { svg, name } = composeViewSvg({ ...view, mode: 'comparison', layers: [layer, long], maps: [map, map] });
  const tops = [...svg.matchAll(/<svg y="(\d+)"/g)].map(match => match[1]);
  assert.equal(tops.length, 2);
  assert.equal(tops[0], tops[1]);
  assert.match(name, /algodao-producao_algodao-consumo_comparacao$/);
});

test('recusa legenda sem ausência, cor não resolvida e referência inexistente', () => {
  assert.throws(() => composeViewSvg({ ...view, layers: [{ ...layer, legend: [layer.legend[0]] }] }), /marca de ausência/);
  const painted = fill => composeViewSvg({ ...view, maps: [{ ...map, shapes: [map.shapes[0], { tag: 'path', attrs: { d: 'M0 0h1', fill } }] }] }).svg;
  for (const fill of ['var(--no-data)', 'currentColor', 'image-set("https://example.invalid/a")']) assert.throws(() => painted(fill), /Cor não resolvida/);
  assert.throws(() => painted('url(#nada)'), /Referência cartográfica inválida/);
  for (const fill of ['rgb(1, 2, 3)', 'color(srgb 0.1 0.2 0.3 / 0.5)', 'none']) assert.ok(painted(fill).includes(`fill="${fill}"`));
  assert.ok(painted('url("#rampa")').includes('fill="url(#mapa-0-rampa)"'));
});

test('arquivo local não expõe o caminho do computador', () => {
  const { svg } = composeViewSvg({ ...view, url: 'file:///C:/Users/Pessoa/modatlas.html?release=demo-b&layers=algodao' });
  assert.ok(svg.includes('Vista: cópia local, sem endereço público · ?release=demo-b&amp;layers=algodao'));
  assert.doesNotMatch(svg, /Pessoa|file:/);
  assert.throws(() => composeViewSvg({ ...view, url: 'sem endereço' }), /Endereço da vista inválido/);
});

test('crédito comum sai uma vez, com a nota só do indicador na vista', () => {
  const text = 'Fonte Exemplo, edição de 2025, CC BY 4.0.';
  const source = { label: 'Fonte Exemplo', edition: 'ed-2025', license: 'CC-BY-4.0', credit: text, attributionRequired: true };
  const noted = { ...layer, sources: [{ ...source, note: 'Nota do indicador.' }] };
  const plain = { ...alternate, sources: [source] };
  const footer = layers => composeViewSvg({ ...view, mode: 'overlay', layers }).svg;
  const both = footer([noted, plain]);
  assert.equal(both.split(text).length - 1, 1);
  assert.ok(footerText(both).includes(`Fonte: ${text} Nota do indicador. Base cartográfica:`));
  assert.doesNotMatch(both, /ed-2025|CC-BY-4\.0/);
  assert.doesNotMatch(composeViewSvg({ ...view, layers: [plain] }).svg, /Nota do indicador/);
  assert.throws(() => footer([{ ...noted, sources: [{ ...source, note: ' ' }] }, plain]), /nota de Fonte Exemplo/);
});

test('recusa camada sem escala e valor que desenharia errado', () => {
  assert.throws(() => composeViewSvg({ ...view, layers: [{ ...layer, scale: undefined }] }), /Falta escala/);
  for (const attrs of [{ cx: NaN }, { cx: undefined }, { transform: 'translate(NaN 2)' }, { fill: '\\75rl(https://example.invalid/a)' }]) {
    const shapes = [map.shapes[0], { tag: 'circle', attrs }];
    assert.throws(() => composeViewSvg({ ...view, maps: [{ ...map, shapes }] }), /Valor inválido/);
  }
});

test('cruzamento, comparação e pontos conservam mapas e legendas', () => {
  const layers = [layer, alternate];
  const overlay = composeViewSvg({ ...view, mode: 'overlay', layers });
  assert.match(overlay.name, /algodao-producao_algodao-consumo$/);
  assert.match(overlay.svg, /Consumo · kg · 2023/);
  assert.doesNotMatch(overlay.svg, /mapa-1-rampa/);
  const comparison = composeViewSvg({ ...view, mode: 'comparison', layers, maps: [map, map] });
  for (const index of [0, 1]) {
    assert.ok(comparison.svg.includes(`id="mapa-${index}-rampa"`));
    assert.ok(comparison.svg.includes(`url(#mapa-${index}-rampa)`));
  }
  const point = { tag: 'circle', attrs: { cx: 50, cy: 50, r: 4, fill: '#742' } };
  const points = composeViewSvg({ ...view, mode: 'points', maps: [{ ...map, shapes: [map.shapes[0], point] }] });
  assert.ok(points.svg.includes('<circle cx="50" cy="50" r="4"'));
});

test('recusa crédito ausente antes de iniciar a rasterização e recusa SVG ativo', async () => {
  const sources = [{ ...layer.sources[0], credit: ' ' }];
  await assert.rejects(exportViewImage({ ...view, layers: [{ ...layer, sources }] }, 'png', () => {
    assert.fail('A rasterização não deve começar.');
  }), /crédito obrigatório/);
  const activeMap = { ...map, shapes: [map.shapes[0], { tag: 'use', attrs: { href: 'https://example.invalid/map.svg' } }] };
  assert.throws(() => composeViewSvg({ ...view, maps: [activeMap] }), /Referência cartográfica inválida/);
  const script = { ...map, shapes: [map.shapes[0], { tag: 'script', text: 'throw 0' }] };
  assert.throws(() => composeViewSvg({ ...view, maps: [script] }), /Elemento cartográfico/);
});

test('PNG recebe o mesmo SVG em 2400 px e nenhum resultado parcial em caso de erro', async () => {
  const fakePng = new Blob(['png'], { type: 'image/png' });
  const result = await exportViewImage(view, 'png', async (blob, size) => {
    assert.equal(await blob.text(), composeViewSvg(view).svg);
    assert.equal(size.width, 2400);
    return fakePng;
  });
  assert.deepEqual(result, { filename: 'modatlas_demo-b_algodao-producao.png', blob: fakePng });
  await assert.rejects(exportViewImage(view, 'png', () => new Blob([], { type: 'image/png' })), /gerar a imagem/);
  await assert.rejects(exportViewImage(view, 'png', () => { throw new Error('Falha de imagem.'); }), /Falha de imagem/);
});

test('o módulo de exportação é compatível com os módulos da página', () => {
  assert.ok(APP_MODULES.includes('view-image.mjs'));
  const modules = APP_MODULES.map(name => ({
    name, code: readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
  }));
  assert.doesNotThrow(() => new Function(bundleModules(modules)));
});

test('o cruzamento compartilha as quatro hachuras do mapa com a legenda', () => {
  const patterns = [1, 2, 3, 4].map(number => ({
    tag: 'pattern',
    attrs: { id: `hachura-${number}`, width: 5, height: 5, patternUnits: 'userSpaceOnUse' },
    children: [{ tag: 'path', attrs: { d: 'M0 0l5 5', stroke: '#555' } }]
  }));
  const swatches = patterns.map(({ attrs: { id } }) => ({
    label: id,
    swatch: [{ tag: 'rect', attrs: { width: 48, height: 20, fill: `url(#${id})` } }]
  }));
  const overlay = composeViewSvg({
    ...view, mode: 'overlay',
    layers: [layer, { ...alternate, legend: [...swatches, layer.legend[1]] }],
    maps: [{ ...map, shapes: [
      { ...map.shapes[0], children: [...map.shapes[0].children, ...patterns] },
      map.shapes[1],
      ...patterns.map(({ attrs: { id } }, index) => ({
        tag: 'path', attrs: { d: `M${30 + index * 10} 20h8v8Z`, fill: `url(#${id})` }
      }))
    ] }]
  });
  // Com duas camadas, o título de cada uma abre a sua legenda, uma vez só.
  const headings = texts(overlay.svg).filter(text => / · .* · /.test(text));
  assert.deepEqual(headings.slice(0, 2).map(text => text.split(' · ')[0]), ['Algodão &amp; produção', 'Consumo']);
  const mapStart = overlay.svg.indexOf('<svg y=');
  const mapEnd = overlay.svg.indexOf('</svg>', mapStart);
  for (const { attrs: { id } } of patterns) {
    const reference = `url(#mapa-0-${id})`;
    assert.ok(overlay.svg.indexOf(`id="mapa-0-${id}"`) < mapStart);
    assert.ok(overlay.svg.slice(mapStart, mapEnd).includes(reference));
    assert.ok(overlay.svg.slice(mapEnd).includes(reference));
  }
  assert.ok(overlay.svg.slice(mapEnd).includes('Sem dado'));
});

test('a legenda corre na linha, e o valor entre parênteses não se separa da unidade', () => {
  const offMap = 'Fora do mapa: “Outros”, agregado fictício de uma fonte de ensaio com nome comprido (1.234,0 mil t)';
  const { svg } = composeViewSvg({ ...view, mode: 'comparison', layers: [layer, { ...alternate, offMap }], maps: [map, map] });
  const rows = [...panels(svg)[1].matchAll(/<text x="\d+(?:\.\d+)?" y="(\d+)" font-size="38">([^<]*)<\/text>/g)];
  const at = label => rows.find(([, , text]) => text === label)[1];
  assert.equal(at('De 1 a 10'), at('Sem dado'));
  assert.ok(rows.some(([, , text]) => text.includes('(1.234,0 mil t)')), rows.map(row => row[2]).join('|'));
});

test('com a medida do navegador, a linha vai até a borda menos a folga', () => {
  const credit = 'aaaaaaaaa '.repeat(60).trim();
  const long = { ...view, layers: [{ ...layer, sources: [{ ...layer.sources[0], credit }] }] };
  // Medida fictícia: 10 px por caractere. Sobram 2.384 px, e a folga de 1,5% deixa 234 caracteres.
  const lines = texts(composeViewSvg({ ...long, measure: text => text.length * 10 }).svg).filter(text => text.startsWith('aaaaaaaaa'));
  assert.equal(Math.max(...lines.map(line => line.length)), 229);
});

test('nas quatro formas, nenhuma linha passa da largura do painel ou da imagem', () => {
  const measure = text => text.length * 17;
  const long = text => `${text} `.repeat(14).trim();
  const wide = { ...layer, title: long('Título comprido'), offMap: long('Fora do mapa'), legend: [{ ...layer.legend[0], label: long('faixa') }, layer.legend[1]] };
  for (const [mode, layers] of [['single', [wide]], ['overlay', [wide, { ...wide, stage: 'consumo' }]], ['comparison', [wide, { ...wide, stage: 'consumo' }]], ['points', [wide]]]) {
    const { svg } = composeViewSvg({ ...view, mode, layers, maps: mode === 'comparison' ? [map, map] : [map], measure });
    const inside = (part, width) => {
      const lines = [...part.matchAll(/<text x="([\d.]+)" [^>]*textLength="([\d.]+)"/g)];
      assert.ok(lines.length, mode);
      for (const [line, x, length] of lines) assert.ok(Number(x) + Number(length) <= width, `${mode}: ${line}`);
    };
    for (const panel of panels(svg)) inside(panel, mode === 'comparison' ? 1168 : 2384);
    inside(svg.slice(svg.lastIndexOf('<line ')), 2392);
  }
  assert.ok(!composeViewSvg(view).svg.includes('textLength'), 'sem a medida, nada a fixar');
});
