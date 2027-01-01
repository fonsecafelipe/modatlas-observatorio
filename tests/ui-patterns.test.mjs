// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { dom } from '../src/ui/dom.mjs';
import { readFile } from 'node:fs/promises';
import { setOverlayPattern, playMoment } from '../src/ui/map.mjs';

test('orientação conserva a escala móvel das quatro faixas e dispensa camada ativa', () => {
  dom.workspace = { dataset: {} };
  dom.svg = { querySelector: () => null };
  setOverlayPattern('horizontal');
  assert.equal(dom.workspace.dataset.pattern, 'horizontal');
  const patterns = Array.from({ length: 4 }, () => ({
    setAttribute(key, value) { this[key] = value; }
  }));
  dom.svg.querySelector = () => ({ querySelectorAll: () => patterns });
  dom.svg.getScreenCTM = () => ({ a: 0.4 });
  for (const [value, angle] of [['horizontal', 45], ['diagonal', 0], ['unknown', 0]]) {
    setOverlayPattern(value);
    for (const pattern of patterns) {
      assert.equal(pattern.patternTransform, 'scale(2) rotate(' + angle + ')');
    }
  }
});

const css = await readFile(new URL('../src/app.css', import.meta.url), 'utf8');

test('as três primeiras faixas da legenda mostram números de linhas diferentes na horizontal', () => {
  const height = Number(css.match(/\.patterns i \{ height: (\d+)px/)[1]) - 2; // sem as bordas
  const lines = [1, 2, 3].map(bin => {
    const step = Number(css.match(new RegExp(`\\.amostra--padrao-${bin} \\{[^}]*?var\\(--overlay\\) \\d+px (\\d+)px`))[1]);
    return Math.floor(height / step);
  });
  assert.ok(lines[0] >= 2 && lines[0] < lines[1] && lines[1] < lines[2], lines.join(', '));
});

test('cada momento de movimento depende de um atributo que sai sozinho', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const node = { dataset: {} };
  playMoment(node, 'arriving');
  t.mock.timers.tick(200);
  playMoment(node, 'arriving'); // repetir antes do fim renova o prazo
  t.mock.timers.tick(200);
  assert.equal(node.dataset.arriving, 'true');
  t.mock.timers.tick(100);
  assert.deepEqual(node.dataset, {});
  for (const [name, attribute] of [['entry', 'enter'], ['overlay', 'arriving'], ['split', 'splitting']]) {
    assert.match(css, new RegExp(`\\[data-${attribute}\\][^{]*\\{ animation: atlas-${name} `));
  }
});
