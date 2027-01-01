// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { buildPayload, renderAtlas } from '../scripts/render.mjs';
import { SHARED_COMPONENTS } from '../src/publication-gate.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const { fonts } = JSON.parse(readFileSync(new URL('../src/fonts/fonts.json', import.meta.url), 'utf8'));
const html = await renderAtlas({ root, payload: buildPayload(await loadDemoData(root)) });
const styles = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const fontBytes = file => readFileSync(new URL('../src/fonts/' + file, import.meta.url));
const changed = read => fonts.filter(f => createHash('sha256').update(read(f.file)).digest('hex') !== f.sha256).map(f => f.file);
// O mesmo critério de used_characters em scripts/subset-fonts.py: fora os controles e os separadores de linha.
const needsGlyph = c => /[^\x00-\x7f]/.test(c) && !/[\p{C}\p{Zl}\p{Zp}]/u.test(c);

test('cada recorte vai embutido e a folha de estilo não busca nada pela rede', () => {
  const faces = [...styles.matchAll(/@font-face \{ font-family: '([^']+)'; font-weight: ([\d ]+);/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(faces, fonts.map(f => [f.family, f.weight]));
  assert.deepEqual([...styles.matchAll(/url\(\s*['"]?(?!data:|#)[^)]*\)/g)].map(m => m[0]), []);
  assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com|@import/);
});

test('cada papel da DDR-022 usa a sua família', () => {
  const families = new Set(fonts.map(f => f.family));
  for (const role of ['logo', 'title', 'text', 'label', 'num']) {
    const family = styles.match(new RegExp(`--font-${role}: '([^']+)'`))?.[1];
    assert.ok(families.has(family), role);
  }
  assert.doesNotMatch(styles, /--serif|--sans\b|'Inter'|Source Serif/);
});

test('os recortes não usam nome reservado e seguem a regra da Ubuntu', () => {
  for (const { family } of fonts) {
    assert.doesNotMatch(family, /Saira|WDXL|Lubrifont/);
    if (family.includes('Ubuntu')) assert.match(family, /^Ubuntu Mono derivative \S/);
  }
});

// Caractere novo na interface ou nos dados pede novo recorte: python scripts/subset-fonts.py PASTA.
// Unidades, nomes e créditos da saída web chegam em arquivos, fora do HTML.
const webData = [...buildArtifacts(await loadWebPilot()).values()].join('');
test('os recortes cobrem os caracteres da página e dos dados web', () => {
  const page = html.replace(/<style>[\s\S]*?<\/style>/, '').replaceAll(/<pre class="font-license"[^>]*>[\s\S]*?<\/pre>/g, '');
  const used = [...new Set(page + webData)].filter(needsGlyph);
  for (const { file, characters, not_in_source } of fonts) {
    if (file === 'logo.woff2') { assert.deepEqual([...'ModAtlas'].filter(c => !characters.includes(c)), []); continue; }
    assert.deepEqual(used.filter(c => !characters.includes(c) && !not_in_source.includes(c)), [], file);
  }
});

test('os avisos e os textos das duas licenças acompanham a página', () => {
  const credits = html.match(/<pre class="font-license">([\s\S]*?)<\/pre>/)[1];
  for (const phrase of ['SIL OPEN FONT LICENSE Version 1.1', 'UBUNTU FONT LICENCE Version 1.0',
    'with reserved font name "Saira"', 'Copyright 2011 Canonical Ltd', 'WDXL Lubrifont Project Authors'])
    assert.ok(credits.includes(phrase), phrase);
});

test('cada WOFF2 é o que o manifesto registrou, e uma troca é detectada', () => {
  assert.deepEqual(changed(fontBytes), []);
  assert.deepEqual(changed(file => fontBytes(file === 'text.woff2' ? 'logo.woff2' : file)), ['text.woff2']);
});

test('os espaços inseparáveis entram nos recortes', () => {
  for (const space of ['\u00a0', '\u202f']) {
    assert.ok(needsGlyph(space));
    for (const { file, characters, not_in_source } of fonts.filter(f => f.file !== 'logo.woff2'))
      assert.ok(characters.includes(space) || not_in_source.includes(space), `${file} U+${space.codePointAt(0).toString(16)}`);
  }
});

test('cada família embutida tem componente na barreira de publicação', () => {
  const declared = SHARED_COMPONENTS.filter(c => c.component === 'font').map(c => c.source_id);
  assert.deepEqual(new Set(fonts.map(f => f.rights_source)), new Set(declared));
});
