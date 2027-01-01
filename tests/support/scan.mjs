// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Leitura de código para os testes. Não é um teste: node --test só executa *.test.mjs.
import assert from 'node:assert/strict';

// Lista os textos do código (aspas e crases), sem comentários nem expressões regulares.
// Em uma crase, `text` traz só a parte fixa, com ${} no lugar de cada valor inserido; `values` diz onde cada valor está
// em `text` (at) e no código (from, to). `bare` é o código com textos, comentários e expressões regulares em branco.
export function scan(code) {
  const found = [], open = [], bare = Array(code.length).fill(' ');
  let i = 0, before = ''; // código já lido, sem espaços no fim: diz se "/" abre uma expressão regular
  const template = item => {
    for (; i < code.length; i++) {
      if (code[i] === '\\') { item.text += code.slice(i, i + 2); i++; }
      else if (code[i] === '`') { i++; before = '`'; found.push(item); return; }
      else if (code[i] === '$' && code[i + 1] === '{') { item.values.push({ at: item.text.length, from: i + 2 }); item.text += '${}'; i += 2; before = '{'; open.push({ item, depth: 0 }); return; }
      else item.text += code[i];
    }
    throw new Error(`crase sem fim na linha ${item.line}`);
  };
  while (i < code.length) {
    const char = code[i], line = () => code.slice(0, i).split('\n').length;
    if (code.startsWith('//', i)) { i = (code.indexOf('\n', i) + 1 || code.length + 1) - 1; continue; }
    if (code.startsWith('/*', i)) { i = code.indexOf('*/', i) + 2; continue; }
    if (char === '`') { const item = { tag: before.match(/[\w$]+$/)?.[0] ?? '', text: '', values: [], line: line() }; i++; template(item); continue; }
    if (char === "'" || char === '"') {
      const item = { tag: '', text: '', values: [], line: line() };
      for (i++; code[i] !== char; i++) { item.text += code[i]; if (code[i] === '\\') item.text += code[++i]; }
      i++; before = char; found.push(item); continue;
    }
    if (char === '/' && /(?:^|[(,=:[!&|?{};+*%<>~^-]|\b(?:return|typeof|case))$/.test(before)) {
      let inClass = false;
      for (i++; code[i] !== '/' || inClass; i++) {
        if (code[i] === '\\') i++; else if (code[i] === '[') inClass = true; else if (code[i] === ']') inClass = false;
      }
      i++; before = '/'; continue;
    }
    const top = open.at(-1);
    if (top && char === '{') top.depth++;
    if (top && char === '}' && top.depth-- === 0) { open.pop(); top.item.values.at(-1).to = i; i++; template(top.item); continue; }
    if (!/\s/.test(char)) before = (before + char).slice(-20); else if (/\w$/.test(before) && /\w/.test(code[i + 1] ?? '')) before += ' ';
    bare[i] = char; i++;
  }
  assert.equal(open.length, 0);
  return { found, bare: bare.join('') };
}
