// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Reúne módulos ES em um único script, sem dependências externas.
// Aceita só importação nomeada e relativa, no início do módulo: import { a, b } from './arquivo.mjs';
import path from 'node:path';
import vm from 'node:vm';

const HEAD = /\s+|\/\/.*|\/\*[\s\S]*?\*\/|import\s*\{([^}]*)\}\s*from\s*'(\.[^']+)';?[ \t]*$/my;
const DECLARATION = /^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORTED = /^export\s+(?=(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*))/gm;

// O bloco faz o JavaScript recusar qualquer nome repetido, também de função.
const wrap = (open, body, close) => `${open}\n'use strict';\n{\n${body}\n}\n${close}`;
// Só confere a sintaxe, sem executar. No bloco static, await e return no nível principal são erros, como em um módulo.
function syntaxError(body) {
  for (const code of [wrap('(() => {', body, '})();'), wrap('class Modules { static {', body, '} }')]) {
    try { new vm.Script(code, { filename: 'bundle' }); } catch (error) { return error; }
  }
  return null;
}

// Os comentários ficam no repositório e saem da página, onde pesavam 24 KB comprimidos (#47). Só saem linhas inteiras de comentário.
// Um ")" no lugar de um comentário quebra a sintaxe. Se não quebrar, a linha faz parte de um texto, e fica. A licença (SPDX) também fica.
function withoutComments(body) {
  const lines = body.split('\n');
  return lines.filter((line, i) => !/^\s*\/\/(?! SPDX-)/.test(line) || !syntaxError(lines.with(i, ')').join('\n'))).join('\n');
}
// No CSS, sai o comentário que ocupa linhas inteiras. Entre duas partes de uma regra, fica vazio, porque ainda as separa.
const CSS_PART = /\/\* SPDX-[\s\S]*?\*\/|url\([^)]*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^[ \t]*\/\*(?! SPDX-)(?:(?!\*\/)[\s\S])*\*\/[ \t]*\n|\/\*[\s\S]*?\*\//gm;
export const cssWithoutComments = css => css.replace(CSS_PART, part => (!/^\s*\/\*(?! SPDX-)/.test(part) ? part : part.endsWith('\n') ? '' : '/**/'));

export function bundleModules(modules) {
  const seen = new Map(), owner = new Map(), parts = [];
  for (const { name, code } of modules) {
    const fail = reason => { throw new Error(`[BUNDLE] ${name}: ${reason}`); };
    const source = code.replaceAll('\r\n', '\n');
    if (seen.has(name)) fail('módulo repetido na lista.');
    if (/<\/script/i.test(source)) fail('contém fechamento de script.');
    if (/<!--|^\s*-->/m.test(source)) fail('comentário HTML, que muda de sentido em um script.');
    if (/\bvar(?=\s|[[{]|\/\*)/.test(source)) fail('var não é aceita; use const ou let.');
    if (/^(?:export\s+)?(?:const|let)\s*[[{]/m.test(source)) fail('desestruturação no nível principal.');
    // Importações só no cabeçalho, entre comentários: dali em diante, uma linha igual pode ser parte de um texto.
    let head = '', at = 0;
    for (let match; HEAD.lastIndex = at, match = HEAD.exec(source); at = HEAD.lastIndex) {
      const [text, names, from] = match;
      if (!from) { head += text; continue; }
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(name), from));
      if (!seen.has(target)) fail(`importa ${target}, que está fora da lista ou vem depois.`);
      for (const item of names.split(',').map(x => x.trim()).filter(Boolean)) {
        if (!/^[A-Za-z_$][\w$]*$/.test(item)) fail(`importação com outro nome: ${item}.`);
        if (!seen.get(target).has(item)) fail(`${target} não exporta ${item}.`);
      }
    }
    const rest = source.slice(at);
    if (/^\s*import\b(?!\.)|\bimport\s*\(/m.test(rest)) fail('forma ou posição de importação não aceita.');
    for (const [, item] of source.matchAll(DECLARATION)) {
      if (owner.has(item)) fail(`${item} já existe em ${owner.get(item)}.`);
      owner.set(item, name);
    }
    const body = head + rest, exported = [...body.matchAll(EXPORTED)], plain = text => text.replace(EXPORTED, '');
    // Um ")" no lugar de "export" quebra a sintaxe do código, mas não a de um texto ou comentário.
    for (const { 0: word, 1: item, index } of exported) {
      if (!syntaxError(`${plain(body.slice(0, index))})${plain(body.slice(index + word.length))}`)) fail(`exportação de ${item} dentro de texto ou comentário.`);
    }
    seen.set(name, new Set(exported.map(match => match[1])));
    if (/^\s*export\b/m.test(plain(body))) fail('forma de exportação não aceita.');
    parts.push(`// ${name}\n${withoutComments(plain(body)).trim()}\n;`);
    const error = syntaxError(parts.join('\n\n'));
    if (error) fail(`${error.message} Trecho: ${error.stack.split('\n')[1].trim()}`);
  }
  return wrap('(() => {', parts.join('\n\n'), '})();');
}
