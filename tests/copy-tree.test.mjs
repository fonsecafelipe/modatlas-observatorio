import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { copyTree } from '../src/copy-tree.mjs';

// A pasta de trabalho tem acento de propósito: é onde o fs.cpSync do Node 22 caía.
function folder(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-cópia-ç-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const from = path.join(base, 'origem');
  mkdirSync(path.join(from, 'sub', 'vazia'), { recursive: true });
  writeFileSync(path.join(from, 'é.txt'), 'um');
  writeFileSync(path.join(from, 'sub', 'b.txt'), 'dois');
  return { base, from, to: path.join(base, 'destino') };
}
const read = (...p) => readFileSync(path.join(...p), 'utf8');

test('copia a pasta inteira em caminho com acento, sobrescreve arquivo e mantém o que já havia', t => {
  const { from, to } = folder(t);
  mkdirSync(to);
  writeFileSync(path.join(to, 'é.txt'), 'velho');
  writeFileSync(path.join(to, 'fica.txt'), 'fica');
  copyTree(from, to);
  assert.deepEqual([read(to, 'é.txt'), read(to, 'sub', 'b.txt'), read(to, 'fica.txt'), readdirSync(path.join(to, 'sub', 'vazia'))], ['um', 'dois', 'fica', []]);
});

test('copia um arquivo, aceita endereço URL e respeita o filtro', t => {
  const { from, to } = folder(t);
  copyTree(pathToFileURL(path.join(from, 'é.txt')), path.join(to, 'novo', 'x.txt'));
  assert.equal(read(to, 'novo', 'x.txt'), 'um');
  copyTree(from, path.join(to, 'sem-sub'), { filter: source => path.basename(source) !== 'sub' });
  assert.deepEqual(readdirSync(path.join(to, 'sem-sub')), ['é.txt']);
});

test('atalho é recusado na origem e no destino, e nada é gravado através dele', t => {
  const { base, from, to } = folder(t), outside = path.join(base, 'fora');
  mkdirSync(outside);
  writeFileSync(path.join(outside, 'segredo.txt'), 'x');
  const link = path.join(from, 'atalho');
  symlinkSync(outside, link, 'junction');
  assert.throws(() => copyTree(from, to), /não aceita atalhos/);
  rmSync(link);
  mkdirSync(to, { recursive: true });
  symlinkSync(outside, path.join(to, 'sub'), 'junction');
  assert.throws(() => copyTree(from, to), /não aceita atalhos/);
  assert.deepEqual(readdirSync(outside), ['segredo.txt']);
});

test('falha se a origem faltar ou se o destino estiver dentro dela', t => {
  const { base, from, to } = folder(t), alias = path.join(base, 'outro-nome');
  assert.throws(() => copyTree(path.join(from, 'ausente'), to), { code: 'ENOENT' });
  assert.equal(existsSync(to), false);
  symlinkSync(from, alias, 'junction');
  for (const inside of [from, path.join(from, 'sub', 'copia'), path.join(from, '..copia'), path.join(alias, 'copia')]) {
    assert.throws(() => copyTree(from, inside), /própria origem/);
  }
});

// No Linux do CI a cópia do Node não cai, então só este teste impede que ela volte.
test('o código não volta a usar fs.cpSync', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const found = ['src', 'scripts', 'tests'].flatMap(dir => readdirSync(path.join(root, dir), { recursive: true })
    .filter(name => name.endsWith('.mjs')).map(name => path.join(dir, name)))
    .filter(file => new RegExp('\\bcpSync\\s*[(,}]').test(read(root, file)));
  assert.deepEqual(found, []);
});
