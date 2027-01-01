// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #47: monta as duas opções da imagem que aparece quando o link é compartilhado, em 1200 × 630, sem dado nenhum.
// Uso: node docs/wireframes/imagem-de-link/imagem.mjs <pasta de saída>. Grava opcao-a.html e opcao-b.html, para capturar em um navegador com janela de 1200 × 630.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url)), out = process.argv[2];
if (!out) throw new Error('Informe a pasta de saída.');
const font = name => readFileSync(`${root}src/fonts/${name}`).toString('base64');
const map = readFileSync(root + 'src/map.svg', 'utf8').replace(/viewBox="[^"]*"/, 'viewBox="0 0 1000 520"');
// As mesmas gravuras de Aprender e de Sobre.
const lessons = readFileSync(root + 'src/ui/lessons.mjs', 'utf8').replaceAll('\r\n', '\n');
const engraving = lessons.slice(lessons.indexOf('const ring ='), lessons.indexOf('// Só na primeira vez que Aprender abre')).replaceAll('export ', '');
const page = (style, body, script = '') => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Logo;src:url(data:font/woff2;base64,${font('logo.woff2')})}@font-face{font-family:Texto;src:url(data:font/woff2;base64,${font('text.woff2')})}
html,body{margin:0}main{position:relative;isolation:isolate;box-sizing:border-box;width:1200px;height:630px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding-left:84px}
b{font:400 150px/1 Logo}span{font:400 36px/1.35 Texto;margin-top:22px;max-width:12em}${style}</style><main>${body}</main>${script && `<script>${script}</script>`}`;
const words = '<b>ModAtlas</b><span>Observatório para ensino e pesquisa em Moda</span>';
// O mapa fica fora da área visível na opção A: a captura espera por ele.
const shown = map.replace('<svg', '<svg data-mapa');

writeFileSync(path.join(out, 'opcao-a.html'), page(`main{color:#fff;background:radial-gradient(ellipse at 88% 30%,#205e6b,transparent 62%),#101f32}span{color:#deeff0}
canvas{position:absolute;z-index:-1;right:-70px;top:50%;width:720px;translate:0 -50%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 34%)}[data-mapa]{display:none}`, words + shown,
`${engraving}\nengrave(document.querySelector('main'), ENGRAVINGS[0], 1440, .7);`));
writeFileSync(path.join(out, 'opcao-b.html'), page(`main{color:#101f32;background:#f5f8f9;flex-direction:row;align-items:center;justify-content:flex-start;gap:28px;padding:474px 0 0 70px}
b{font-size:104px}span{font-size:31px;margin:0;max-width:none;padding-left:28px;border-left:2px solid #205e6b;color:#205e6b}[data-mapa]{position:absolute;z-index:-2;left:128px;top:4px;width:944px;height:491px}[data-mapa] path{fill:#9fcfd0;stroke:#f5f8f9;stroke-width:.7}`, words + shown));
