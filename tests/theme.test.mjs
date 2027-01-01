// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAMP_STOPS, rampColor } from '../src/legend-scale.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const rootBlock = css => css.match(/^:root \{[\s\S]*?^\}/m)[0];
const styles = read('src/styles.css'), app = read('src/app.css');
const token = name => (rootBlock(styles) + rootBlock(app)).match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`))?.[1];

const linear = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const luminance = hex => { const [r, g, b] = linear(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const VISIONS = {
  tipica: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  cinza: [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]],
};
function oklab(hex, vision) {
  const [r, g, b] = VISIONS[vision].map(row => Math.min(1, Math.max(0, row.reduce((sum, k, i) => sum + k * linear(hex)[i], 0))));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const deltaE = (a, b, vision) => { const x = oklab(a, vision), y = oklab(b, vision); return 100 * Math.hypot(...x.map((v, i) => v - y[i])); };

test('a escala tem os quatro tons aprovados, iguais no mapa e na legenda', () => {
  assert.deepEqual(RAMP_STOPS, [[0, '#c2d2ec'], [1 / 3, '#86a6d6'], [2 / 3, '#426eb0'], [1, '#193e78']]);
  const ramp = rootBlock(styles).match(/--ramp:\s*linear-gradient\(([^;]*)\);/)[1];
  assert.deepEqual([...ramp.matchAll(/#[0-9a-f]{6}/g)].map(x => x[0]), RAMP_STOPS.map(x => x[1]));
  assert.deepEqual([...ramp.matchAll(/([\d.]+)%/g)].map(x => Number(x[1]).toFixed(2)), RAMP_STOPS.map(x => (x[0] * 100).toFixed(2)));
});
test('linha com contorno se distingue de toda a escala em cada visão', () => {
  const line = token('--overlay'), halo = token('--overlay-halo');
  assert.deepEqual([line, halo], ['#63341b', '#ffffff']);
  for (const vision of Object.keys(VISIONS))
    for (let t = 0; t <= 100; t++) {
      const base = rampColor(t / 100);
      assert.ok(Math.max(deltaE(base, line, vision), deltaE(base, halo, vision)) >= 14.5, `${vision} ${t}`);
    }
});
test('cópia do design system tem as mesmas variáveis', () =>
  assert.equal(rootBlock(styles), rootBlock(read('design-systems/atlas-ds/styles.css'))));

test('textos, contornos e foco cumprem o contraste mínimo', () => {
  for (const [front, back, min] of [['--ink', '--paper', 4.5], ['--ink-2', '--paper-2', 4.5], ['--ink-3', '--paper-2', 4.5],
    ['--ink-3', '--ocean', 4.5], ['--ink-3', '--accent-soft', 4.5], ['--ink-4', '--ocean', 4.5], ['--accent-ink', '--accent-soft', 4.5],
    ['--accent', '--paper', 4.5], ['--header-ink', '--header', 4.5], ['--header-active', '--header', 4.5], ['--header-focus', '--header', 3],
    ['--line-strong', '--paper', 3], ['--line-strong', '--paper-2', 3], ['--line-strong', '--ocean', 3], ['--data-bar', '--paper', 3]])
    assert.ok(contrast(token(front), token(back)) >= min, `${front} sobre ${back}`);
});
test('o botão de tema sem função não existe mais', () => {
  assert.doesNotMatch(read('src/index.template.html'), /themeToggle|theme-icon|data-theme/);
  assert.doesNotMatch(read('src/ui/main.mjs'), /themeToggle|syncThemeToggle|dataset\.theme/);
});
