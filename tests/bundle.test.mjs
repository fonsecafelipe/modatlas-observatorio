// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bundleModules, cssWithoutComments } from '../scripts/bundle.mjs';

const m = (name, code) => ({ name, code });

test('reúne módulos e mantém viva a variável exportada', () => {
  const code = bundleModules([m('a.mjs', 'export let n = 0;\nexport function up() { n++; }'),
    m('ui/b.mjs', "import {\n  n,\n  up\n} from '../a.mjs';\nup();\nsaida.n = n;")]);
  const saida = {};
  vm.runInNewContext(code, { saida });
  assert.equal(saida.n, 1);
});
test('não deixa nomes no objeto global', () => {
  const contexto = {};
  vm.runInNewContext(bundleModules([m('a.mjs', 'export function status() {}')]), contexto);
  assert.equal('status' in contexto, false);
});
for (const [caso, modulos, erro] of [
  ['importação de módulo posterior', [m('a.mjs', "import { x } from './b.mjs';"), m('b.mjs', 'export const x = 1;')], /a\.mjs: importa b\.mjs/],
  ['nome repetido', [m('a.mjs', 'const x = 1;'), m('b.mjs', 'function x() {}')], /b\.mjs: x já existe em a\.mjs/],
  ['importação com outro nome', [m('a.mjs', 'export const x = 1;'), m('b.mjs', "import { x as y } from './a.mjs';")], /outro nome/],
  ['importação de pacote', [m('a.mjs', "import fs from 'node:fs';")], /não aceita/],
  ['importação dinâmica', [m('a.mjs', "const f = () => import('./x.mjs');")], /não aceita/],
  ['exportação em lista', [m('a.mjs', 'const x = 1;\nexport { x };')], /exportação não aceita/],
  ['exportação padrão', [m('a.mjs', 'export default 1;')], /exportação não aceita/],
  ['nome não exportado', [m('a.mjs', 'const x = 1;'), m('b.mjs', "import { x } from './a.mjs';")], /não exporta x/],
  ['módulo repetido', [m('a.mjs', ''), m('a.mjs', '')], /repetido/],
  ['fechamento de script', [m('a.mjs', "const x = '</script>';")], /fechamento de script/],
  ['desestruturação', [m('a.mjs', 'const { x } = {};')], /desestruturação/],
]) test(`recusa ${caso}`, () => assert.throws(() => bundleModules(modulos), erro));

for (const [caso, modulos, erro] of [
  ['função repetida recuada', [m('a.mjs', 'function x() {}'), m('b.mjs', '  function x() {}')], /b\.mjs: .*'x' has already been declared/],
  ['função repetida depois de ponto e vírgula', [m('a.mjs', 'function x() {}'), m('b.mjs', 'const y = 1; function x() {}')], /b\.mjs: .*'x' has already been declared/],
  ['segundo nome repetido', [m('a.mjs', 'const q = 1;'), m('b.mjs', 'const p = 1, q = 2;')], /b\.mjs: .*'q' has already been declared/],
  ['var como segundo nome', [m('a.mjs', 'var x = 1, y = 2;')], /a\.mjs: var não é aceita/],
  ['var dentro de bloco', [m('a.mjs', 'if (true) { var y = 2; }')], /a\.mjs: var não é aceita/],
  ['var com desestruturação', [m('a.mjs', 'function f() { var{ y } = {}; }')], /a\.mjs: var não é aceita/],
  ['importação depois do início', [m('a.mjs', 'export const x = 1;'), m('b.mjs', "const y = 1;\nimport { x } from './a.mjs';")], /b\.mjs: .*importação/],
  ['linha de importação dentro de crase', [m('a.mjs', 'export const x = 1;'), m('b.mjs', "const t = `\nimport { x } from './a.mjs';\n`;")], /b\.mjs: .*importação/],
  ['linha de exportação dentro de crase', [m('a.mjs', 'export const x = 1;\nconst t = `\nexport const y = 1;\n`;')], /a\.mjs: exportação de y dentro de texto ou comentário/],
  ['linha de exportação dentro de comentário', [m('a.mjs', '/*\nexport const y = 1;\n*/')], /a\.mjs: exportação de y dentro de texto ou comentário/],
  ['import.meta', [m('a.mjs', 'const u = import.meta.url;')], /a\.mjs: .*import\.meta/],
  ['await no nível principal', [m('a.mjs', 'const x = 1;\nawait x;')], /a\.mjs: .*await/],
  ['await com parênteses no nível principal', [m('a.mjs', 'const x = 1;\nawait (x);')], /a\.mjs: .*await/],
  ['return no nível principal', [m('a.mjs', 'const x = 1;\nreturn;')], /a\.mjs: .*return/],
  ['comentário HTML, que só um script aceita', [m('a.mjs', 'let y = 1;\nconst x = 2 <!--y;')], /a\.mjs: comentário HTML/],
  ['erro de sintaxe', [m('a.mjs', 'const x = 1;'), m('ui/b.mjs', 'const y = ;')], /ui\/b\.mjs: Unexpected token/],
]) test(`recusa ${caso}`, () => assert.throws(() => bundleModules(modulos), erro));

test('separa módulo sem ponto e vírgula final do seguinte, que começa por parêntese', () => {
  const saida = {};
  vm.runInNewContext(bundleModules([m('a.mjs', 'saida.f = () => 1'), m('b.mjs', '(() => { saida.b = 2; })()')]), { saida });
  assert.equal(saida.f(), 1);
  assert.equal(saida.b, 2);
});
test('aceita comentários antes e entre as importações e mantém os textos', () => {
  const saida = {};
  vm.runInNewContext(bundleModules([m('a.mjs', 'export const x = 1;\nexport const z = 3;'),
    m('b.mjs', "// abre\nimport { x } from './a.mjs';\n/* import { y }\n */\nimport { z } from './a.mjs';\n\nsaida.t = `var(--x)\n  ${x + z}`;")]), { saida });
  assert.equal(saida.t, 'var(--x)\n  4');
});
test('os comentários de linha inteira saem, e ficam a licença e o que faz parte de um texto', () => {
  const code = bundleModules([m('a.mjs', '// SPDX-License-Identifier: AGPL-3.0-only\n// explica o módulo\nexport const t = `linha\n  // dentro do texto\n${[1, // no fim da linha\n  // entre itens\n  2].join()}`;\nsaida.t = t; // fica\n// fim')]);
  const saida = {};
  vm.runInNewContext(code, { saida });
  assert.equal(saida.t, 'linha\n  // dentro do texto\n1,2');
  for (const kept of ['SPDX-License-Identifier', '// dentro do texto', '// no fim da linha', '// fica']) assert.ok(code.includes(kept), kept);
  assert.doesNotMatch(code, /explica o módulo|entre itens|\/\/ fim/);
});
test('no estilo, saem os comentários, e ficam a licença e os textos entre aspas', () => {
  const clean = [['/* SPDX-License-Identifier: X */\n/* a\n b */\n.a { content: "/* c */"; color: red; }\n', '/* SPDX-License-Identifier: X */\n.a { content: "/* c */"; color: red; }\n'],
    ['nav/* x */\n.b{}', 'nav/**/\n.b{}'], ['a{margin:1px/* x */2px}', 'a{margin:1px/**/2px}'], ['a{background:url(img/*.png)}\n/* x */\nb{}', 'a{background:url(img/*.png)}\nb{}'],
    ['/* a */ .b{color:red}\n.c{top:0}\n/* d */\n.e{}', '/**/ .b{color:red}\n.c{top:0}\n.e{}'],
    ["/* SPDX-X d'agua */\na{content:'/* t */'}", "/* SPDX-X d'agua */\na{content:'/* t */'}"]];
  for (const [css, expected] of clean) assert.equal(cssWithoutComments(css), expected);
});
