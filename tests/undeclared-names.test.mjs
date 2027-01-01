// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { scan } from './support/scan.mjs';

const GLOBALS = new Set(('AbortController AbortSignal Array Infinity console Boolean Date Error TextDecoder Uint8Array crypto fetch Intl JSON Map Math MutationObserver Number Object Promise RegExp ResizeObserver Set String TypeError URL URLSearchParams WeakMap '
  + 'clearTimeout decodeURIComponent document encodeURIComponent getComputedStyle history innerHeight innerWidth location navigator parseFloat parseInt requestAnimationFrame setTimeout undefined window').split(' '));
const WORDS = new Set(('as async await break case catch class const continue default delete do else export extends false finally for from function get if import in instanceof let new null of return '
  + 'set static super switch this throw true try typeof var void while yield').split(' '));
const NAME = /[\p{L}_$][\p{L}\d_$]*/gu;
// Nomes usados sem declaração nem importação no módulo. Não separa escopos: um nome declarado em qualquer função vale para o
// arquivo inteiro. Nome novo do navegador entra em GLOBALS.
function undeclaredNames(code) {
  const { bare } = scan(code), declared = new Set();
  const add = text => { for (const [name] of text.matchAll(NAME)) declared.add(name); };
  for (const [, name] of bare.matchAll(/\b(?:const|let|var|class|function\s*\*?)\s+([\p{L}_$][\p{L}\d_$]*)/gu)) declared.add(name);
  for (const [, names] of bare.matchAll(/\b(?:const|let|var|import)\s*([[{][^=;]*?[\]}])\s*(?==|of\b|from\b)/g)) add(names);
  for (const [, name] of bare.matchAll(/([\p{L}_$][\p{L}\d_$]*)\s*=>/gu)) declared.add(name);
  // parâmetros: do parêntese que fecha antes de "=>" ou "{" até o que o abre; valor padrão não conta como declaração
  for (const { index } of bare.matchAll(/\)\s*(?:=>|\{)/g)) {
    let depth = 1, from = index;
    while (depth) { from--; if (bare[from] === ')') depth++; else if (bare[from] === '(') depth--; }
    if (/\b(?:if|for|while|switch)\s*$/.test(bare.slice(0, from))) continue;
    add(bare.slice(from, index).replace(/=\s*[^,{}()]+/g, ''));
  }
  for (const [, name] of bare.matchAll(/,\s*([\p{L}_$][\p{L}\d_$]*)\s*=[^=>]/gu)) declared.add(name);
  const used = [...bare.matchAll(NAME)].filter(({ 0: name, index }) => {
    const before = bare.slice(0, index).trimEnd(), after = bare.slice(index + name.length);
    const property = before.endsWith('.') && !before.endsWith('...'), key = /[{,]$/.test(before) && /^\s*:/.test(after);
    return !property && !key && !/\d$/.test(bare.slice(0, index));
  }).map(([name]) => name);
  return [...new Set(used)].filter(name => !declared.has(name) && !GLOBALS.has(name) && !WORDS.has(name));
}

test('módulos da interface só usam nomes declarados ou importados', () => {
  const dir = new URL('../src/ui/', import.meta.url);
  for (const f of readdirSync(dir)) assert.deepEqual(undeclaredNames(readFileSync(new URL(f, dir), 'utf8')), [], f);
});
test('a busca aceita nomes declarados, propriedades, textos e comentários', () => {
  for (const code of ["import { a, b } from './a.mjs';\na(b);", 'const { a, b: [c] } = window; a(c);', 'let p = 1, q = 2; p + q;', 'for (const [k, v] of new Map()) k(v);',
    'function f(a, { b = 1, c } = {}) { return a + b + c; }', 'const f = async (a, ...b) => [a, ...b];', 'const f = a => a.svg;', 'const o = { svg: 1 }; o?.svg;',
    'try { parseInt(1); } catch (error) { throw error; }', "const t = `svg ${1}`; // svg\nconst u = 'svg', r = /svg/;", 'const ação = 1; ação;']) assert.deepEqual(undeclaredNames(code), [], code);
});
test('a busca acusa nomes não declarados', () => {
  for (const code of ['svg.remove();', 'const a = [...svg.children];', 'const a = { ...svg };', 'const a = { svg };', 'const t = `<b>${svg}</b>`;', 'const f = (a = svg) => a;',
    'const a = 1 ? svg : 2;', 'if (svg) { parseInt(1); }', 'svg = 1;', "import { a } from './a.mjs';\na(svg);"]) assert.deepEqual(undeclaredNames(code), ['svg'], code);
});
