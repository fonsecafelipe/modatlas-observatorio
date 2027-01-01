// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { scan } from './support/scan.mjs';

const src = new URL('../src/', import.meta.url);
const files = readdirSync(src, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => /\.m?js$/.test(f));
const read = f => readFileSync(new URL(f, src), 'utf8');

// Procura etiquetas. Comentário HTML fica de fora: maintenance.mjs o usa nos textos do GitHub, fora da página.
const untagged = code => scan(code).found.filter(({ tag, text }) => tag !== 'html' && /<[a-z/]/i.test(text));

// Outras formas de criar HTML a partir de texto. `raw` fica restrito a html.mjs: nenhum arquivo da interface precisa dele.
function otherWriters(code) {
  const { found, bare } = scan(code), names = 'setHTMLUnsafe|createContextualFragment|DOMParser';
  return [...bare.matchAll(new RegExp(`(?<![\\w$])(?:raw|${names})(?![\\w$])`, 'g'))].map(([name]) => name)
    .concat(found.map(({ text }) => text).filter(text => new RegExp(`^(?:${names})$`).test(text)));
}

// Trecho a partir de `from` até o fecho do parêntese aberto antes dele, ou até ";" ou o fim da linha.
function expressionAt(code, bare, from) {
  let depth = 0, to = from;
  for (; to < code.length; to++) {
    if ('([{'.includes(bare[to])) depth++;
    else if (')]}'.includes(bare[to]) && depth-- === 0) break;
    else if (depth === 0 && (bare[to] === ';' || code[to] === '\n')) break;
  }
  return code.slice(from, to).trim();
}
const isSafeCall = text => {
  if (!text.startsWith('safeUrl(')) return false;
  const inner = expressionAt(text, scan(text).bare, 'safeUrl('.length);
  return text === `safeUrl(${inner})`;
};
// Aceita safeUrl(…) ou o nome de uma const visível no ponto de uso, criada com safeUrl(…) e não encoberta por outra.
function isSafeAddress(code, bare, from, text) {
  if (isSafeCall(text)) return true;
  if (!/^[A-Za-z_$][\w$]*$/.test(text)) return false;
  const name = text.replaceAll('$', '\\$'), word = `(?<![\\w$.])${name}(?![\\w$])`;
  const visible = [...bare.slice(0, from).matchAll(new RegExp(`\\bconst\\s+${name}\\s*=`, 'g'))].filter(({ index }) => {
    let depth = 0;
    for (const char of bare.slice(index, from)) { if (char === '{') depth++; if (char === '}' && depth-- === 0) return false; }
    return true;
  }).at(-1);
  if (!visible) return false;
  const start = visible.index + visible[0].length;
  const hidden = new RegExp(`${word}\\s*=>|\\([^()]*${word}[^()]*\\)\\s*=>|\\bfunction\\b[^()]*\\([^()]*${word}[^()]*\\)|\\b(?:const|let|var)\\b[^=;]*${word}`);
  return isSafeCall(expressionAt(code, bare, start)) && !hidden.test(bare.slice(start, from));
}
// Endereços inseridos em href ou src, na marcação ou por código, que não começam por "#", não são constantes nem vêm de safeUrl.
function unsafeAddresses(code) {
  const { found, bare } = scan(code), bad = [];
  for (const { text, values } of found) for (const { at, from, to } of values) {
    const attribute = /(?:^|[\s"'])(?:xlink:)?(?:href|src)\s*=\s*["']?([^"'>]*)$/i.exec(text.slice(0, at));
    if (!attribute || attribute[1].startsWith('#')) continue;
    if (attribute[1] || !/^["']/.test(text.slice(at + 3)) || !isSafeAddress(code, bare, from, code.slice(from, to).trim())) bad.push(code.slice(from, to));
  }
  const byCode = /\.setAttribute(?:NS)?\s*\((?:[^,()]*,)?\s*(['"])(?:xlink:)?(?:href|src)\1\s*,|\.(?:href|src)\s*=(?![=>])/gi;
  for (const match of code.matchAll(byCode)) {
    if (bare[match.index] !== '.') continue;
    const from = match.index + match[0].length, text = expressionAt(code, bare, from);
    if (!/^(['"])[^'"`]*\1$|^`(?:#[^`]*|[^`$]*)`$/.test(text) && !isSafeAddress(code, bare, from, text)) bad.push(text);
  }
  return bad;
}

test('só html.mjs escreve HTML na página', () => {
  for (const f of files.filter(f => f !== 'html.mjs')) {
    assert.doesNotMatch(read(f), /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b|document\.write/, f);
    assert.doesNotMatch(read(f), /\bescapeAttr\b/, f);
  }
});
test('fora de html.mjs, nenhuma outra forma de escrever HTML', () => {
  for (const f of files.filter(f => f !== 'html.mjs')) assert.deepEqual(otherWriters(read(f)), [], f);
});
test('a busca por outras formas de escrever HTML ignora textos e comentários', () => {
  for (const code of ['raw(x)', "raw ('a')", 'lista.map(raw)', 'html`${raw(x)}`', "import { raw } from './html.mjs'", 'no.setHTMLUnsafe(x)',
    "no['setHTMLUnsafe'](x)", 'faixa.createContextualFragment(x)', 'new DOMParser()']) assert.equal(otherWriters(code).length, 1, code);
  assert.deepEqual(otherWriters("// raw(x) e DOMParser\n/* setHTMLUnsafe */ const a = 'texto raw', b = html`<p>raw DOMParser</p>`, rawValue = /raw/;"), []);
});
test('endereço inserido em href ou src vem de safeUrl', () => {
  for (const f of files) {
    const code = read(f);
    // A exportação rasteriza um Blob local, criado no mesmo bloco e revogado em finally.
    const localImage = /const url = URL\.createObjectURL\(svg\);\s*try \{\s*image\.src = url;\s*await image\.decode\(\);/;
    const source = f === 'view-image.mjs' && /finally \{\s*URL\.revokeObjectURL\(url\);\s*\}/.test(code)
      ? code.replace(localImage, '')
      : code;
    assert.deepEqual(unsafeAddresses(source), [], f);
  }
});
test('a conferência dos endereços reconhece origem segura e insegura', () => {
  for (const code of ['html`<a href="${safeUrl(s.url)}">`', 'const u = safeUrl(s.url);\nconst a = u ? html`<a href="${u}">` : 0;', 'html`<use href="#icon-${id}">`',
    'html`<a href="https://a.invalid/">${x}</a>`', "no.setAttribute('href', `#${iso}`);", 'const u = safeUrl(x); no.href = u;', "// no.setAttribute('href', x);\nif (a.href === b) c();"])
    assert.deepEqual(unsafeAddresses(code), [], code);
  for (const code of ['html`<a href="${s.url}">`', "html`<img src='${x}'>`", 'html`<a HREF = "${x}">`', 'html`<a href="https://${x}">`', 'html`<a href="${safeUrl(x) || x}">`',
    'const u = s.url; html`<a href="${u}">`', 'html`<a href="${u}">`', 'let u = safeUrl(x); u = x; html`<a href="${u}">`', 'const u = safeUrl(x) || x; html`<a href="${u}">`',
    'function a() { const u = safeUrl(x); } function b(u) { return html`<a href="${u}">`; }', 'const u = safeUrl(x); lista.map(u => html`<a href="${u}">`);',
    'const u = safeUrl(x); { const u = x; html`<a href="${u}">`; }', "no.setAttribute('href', x);", "no.setAttribute('src', `${x}`);", 'no.href = x;', 'no.src = `${x}`;'])
    assert.equal(unsafeAddresses(code).length, 1, code);
});
test('atributo com valor inserido fica entre aspas', () => {
  for (const f of files) assert.doesNotMatch(read(f), /\s[a-z][a-z-]*=\$\{/, f);
});
// html transforma false em texto vazio; nestes atributos, "false" precisa aparecer.
test('atributo de verdadeiro ou falso converte o valor em texto', () => {
  for (const f of files) assert.doesNotMatch(read(f), /\b(?:aria-(?:pressed|expanded)|data-available)="\$\{(?!String\()/, f);
});
test('a leitura dos textos do código encontra marcação fora de html', () => {
  const lines = code => untagged(code).map(item => item.line);
  assert.deepEqual(lines('const a = `<b>${x}</b>`;'), [1]);
  assert.deepEqual(lines('const a = html`<b>${x ? `<i>${y}</i>` : \'\'}</b>`;'), [1]);
  assert.deepEqual(lines('html`<b>${list.map(x => {\n return `a<br>${x}`; })}</b>`;'), [2]);
  assert.deepEqual(lines("html`<b>${'<i>'}</b>`;"), [1]);
  assert.deepEqual(lines('// `<b>${x}`\nconst r = /[`/]<b>/; html`<b>${`${a} < ${b}`}</b>`;'), []);
});
test('toda marcação usa html', () => {
  // Nos módulos de fora da interface, como a barreira de publicação, etiqueta sem valor inserido é texto de conferência.
  const isInterface = f => f.endsWith('.js') || f.startsWith('ui/');
  for (const f of files) assert.deepEqual(untagged(read(f)).filter(({ text }) => isInterface(f) || text.includes('${}')).map(({ line, text }) => `${f}:${line} ${text.slice(0, 60)}`), []);
});
