// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: página de aviso para quando todas as edições forem retiradas. Identificadores, datas e DOI são inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { rename, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { publishNotice, publishSite } from '../scripts/publish-web.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { createReader } from '../src/data-reader.mjs';
import { withdrawalNotice, withdrawnOnly } from '../src/withdrawal-notice.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const payload = buildPayload(await loadDemoData(root));
const build = options => publishSite({ root, payload, ...options });
const pilot = await loadWebPilot();
const DOI = '10.0000/exemplo-ficticio';
const gone = { ...pilot, active: null, withdrawn: { 'piloto-a': '2027-01-01', 'piloto-b': '2027-01-10' }, dois: [{ release_id: 'piloto-b', doi: DOI }] };
const one = { 'piloto-b': { withdrawn: '2027-01-10' } };

function folder(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-aviso-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  return path.join(base, 'web');
}
const tree = dir => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort() : []);
// O que fica no destino: a página e o índice das retiradas (#148).
const LEFT = ['data/releases.json', 'index.html'];
const indexOf = out => JSON.parse(readFileSync(path.join(out, 'data/releases.json'), 'utf8'));
const readerAt = out => createReader({ fetchText: async file => readFileSync(path.join(out, 'data', file), 'utf8') });
const page = out => readFileSync(path.join(out, 'index.html'), 'utf8');
const visible = html => html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('uma edição retirada usa o texto aprovado, com o DOI sem link', () => {
  const html = withdrawalNotice(one, { dois: [...gone.dois, { release_id: 'outra', doi: '10.0000/outra' }] }), text = visible(html);
  assert.match(html, /<h1>Edição retirada<\/h1>/);
  assert.ok(text.includes('A edição piloto-b do ModAtlas foi retirada em 10 de janeiro de 2027. Os dados não estão mais disponíveis neste endereço. DOI: ' + DOI));
  assert.ok(!html.includes('10.0000/outra'));
  assert.ok(!visible(withdrawalNotice(one)).includes('DOI'));
});

test('várias edições saem em lista, da retirada mais recente para a mais antiga', () => {
  const text = visible(withdrawalNotice({ 'piloto-a': { withdrawn: '2027-01-01' }, ...one }, { dois: gone.dois }));
  assert.ok(text.includes('Edições retiradas As edições do ModAtlas abaixo foram retiradas. Os dados não estão mais disponíveis neste endereço. ' +
    `piloto-b, retirada em 10 de janeiro de 2027. DOI: ${DOI} piloto-a, retirada em 1º de janeiro de 2027.`), text);
});

test('a página é um arquivo só, sem scripts, links ou pedidos à rede', () => {
  const html = withdrawalNotice(one, { dois: gone.dois });
  assert.doesNotMatch(html, /<script|<svg|<img|<a |@import|url\(|https?:|__ATLAS_DATA__/i);
  assert.match(html, /<html lang="pt-BR">/);
});

test('só a demonstração leva o aviso de dados fictícios', () => {
  assert.match(withdrawalNotice(one, { demo: true }), /Demonstração: dados fictícios, não usar em pesquisa/);
  assert.doesNotMatch(withdrawalNotice(one), /fictícios/);
});

test('identificador, data ou DOI inválido e edição disponível são recusados', () => {
  for (const [index, dois] of [[{}], [{ 'piloto-a': { catalog_sha256: 'a' }, ...one }], [{ '<b>x': { withdrawn: '2027-01-10' } }],
    [{ x: { withdrawn: '2027-02-30' } }], [{ x: { withdrawn: '10/01/2027' } }], [one, [{ release_id: 'piloto-b', doi: 'https://doi.org/x' }]], [one, { 'piloto-b': DOI }]]) {
    assert.throws(() => withdrawalNotice(index, { dois }), /\[NOTICE\]/, JSON.stringify([index, dois]));
  }
});

test('um DOI com sinais de HTML, aceito pelo contrato, sai como texto', () => {
  const index = { ...one, 'piloto-a': { withdrawn: '2027-01-01' } }, dois = [{ release_id: 'piloto-b', doi: '10.0000/x<b>1</b>' }];
  for (const html of [withdrawalNotice(one, { dois }), withdrawalNotice(index, { dois })]) assert.ok(html.includes('10.0000/x&lt;b&gt;1&lt;/b&gt;'));
});

test('só há aviso quando existe retirada e nenhuma edição resta', () => {
  assert.equal(withdrawnOnly({}), false);
  assert.equal(withdrawnOnly({ 'piloto-a': { catalog_sha256: 'a' }, ...one }), false);
  assert.equal(withdrawnOnly(one), true);
});

test('com tudo retirado, o build troca o atlas pelo aviso, deixa só o índice das retiradas, e a volta refaz o atlas', async t => {
  const out = folder(t);
  assert.equal((await build({ out, input: pilot })).notice, false);
  const atlas = tree(out);
  assert.ok(atlas.some(f => f.startsWith('data/')) && atlas.some(f => f.startsWith('map-detail-')));
  const { notice, files } = await build({ out, input: gone });
  assert.deepEqual([notice, files], [true, 1]);
  assert.deepEqual(tree(out), LEFT);
  assert.deepEqual(readdirSync(path.join(out, 'data')), ['releases.json'], 'sem pastas vazias das edições');
  assert.deepEqual(indexOf(out), { active: null, releases: { 'piloto-a': { withdrawn: '2027-01-01' }, 'piloto-b': { withdrawn: '2027-01-10' } } });
  assert.match(page(out), /fictícios/);
  assert.ok(page(out).includes(DOI));
  await build({ out, input: gone });
  assert.deepEqual(tree(out), LEFT);
  await build({ out, input: pilot });
  assert.deepEqual(tree(out), atlas);
  assert.deepEqual(readdirSync(path.dirname(out)), ['web'], 'sem trava nem pasta temporária');
});

test('quem estava com o atlas aberto recebe a data da retirada, e não uma falha de rede', async t => {
  const out = folder(t);
  await build({ out, input: pilot });
  const reader = readerAt(out), { data: { selections: [item] } } = await reader.catalog('piloto-b');
  await reader.read('piloto-b', [item]);
  await build({ out, input: gone });
  for (const read of [() => reader.read('piloto-b', [item]), () => reader.catalog('piloto-b'), () => readerAt(out).catalog('piloto-b')]) {
    await assert.rejects(read(), { code: 'WITHDRAWN', date: '2027-01-10' });
  }
  assert.equal((await reader.releases()).data.active, null);
});

test('o índice do aviso só leva identificador e data', async t => {
  const out = folder(t);
  await publishNotice({ out, index: { 'piloto-b': { withdrawn: '2027-01-10', reason: 'motivo interno' } }, dois: gone.dois, demo: true });
  assert.deepEqual(indexOf(out), { active: null, releases: one });
});

test('política incompleta não impede o aviso de retirada', async t => {
  const scientific = { ...payload, catalog: { ...payload.catalog, demo_only: false } };
  for (const policy of [{}, { decisions: [] }]) {
    const out = folder(t);
    await build({ out, payload: scientific, input: gone, policy });
    assert.deepEqual(tree(out), LEFT);
  }
});

test('o índice entra antes da página, e uma falha entre os dois já deixa a edição como retirada', async t => {
  const out = folder(t);
  await build({ out, input: pilot });
  const before = tree(out), html = page(out);
  const move = (from, to) => (to.endsWith('index.html') ? Promise.reject(new Error('disco')) : rename(from, to));
  await assert.rejects(build({ out, input: gone, move }), /disco/);
  assert.deepEqual([tree(out), page(out)], [before, html]);
  await assert.rejects(readerAt(out).catalog('piloto-b'), { code: 'WITHDRAWN' });
});

test('o aviso vale também quando as pastas das edições já foram removidas', async t => {
  const out = folder(t);
  await build({ out, input: { ...gone, releases: [] } });
  assert.match(page(out), /piloto-a[\s\S]*retirada em 1º de janeiro/);
});

test('com uma edição disponível ou sem retirada registrada, não há aviso', async t => {
  const out = folder(t);
  assert.equal((await build({ out, input: { ...pilot, withdrawn: { 'piloto-a': '2027-01-01' } } })).notice, false);
  const before = page(out);
  await assert.rejects(build({ out, input: { ...pilot, releases: [], active: null } }));
  assert.equal(page(out), before);
});

test('o aviso entra antes da limpeza, e uma falha na troca preserva a página e os dados', async t => {
  const out = folder(t);
  await build({ out, input: pilot });
  const before = tree(out), html = page(out);
  await assert.rejects(build({ out, input: gone, move: () => Promise.reject(new Error('disco')) }), /disco/);
  assert.deepEqual([tree(out), page(out)], [before, html]);
  let during;
  await build({ out, input: gone, move: async (from, to) => { await rename(from, to); during = tree(out); } });
  assert.deepEqual(during, before);
});

test('um arquivo preso não impede a limpeza dos demais, e o erro aparece', async t => {
  const out = folder(t);
  await build({ out, input: pilot });
  const stuck = 'data/piloto-a/catalog.json', remove = file => (file.replaceAll('\\', '/').endsWith(stuck) ? Promise.reject(new Error('preso')) : unlink(file));
  await assert.rejects(build({ out, input: gone, remove }), /Não foi possível apagar: data\/piloto-a\/catalog\.json/);
  assert.deepEqual(tree(out), [stuck, ...LEFT]);
  assert.match(page(out), /Edições retiradas/);
  await build({ out, input: gone });
  assert.deepEqual(tree(out), LEFT);
});

test('duas gravações do aviso ao mesmo tempo não se misturam', async t => {
  const out = folder(t), done = await Promise.allSettled([build({ out, input: gone }), build({ out, input: gone })]);
  assert.deepEqual(done.map(d => d.status).sort(), ['fulfilled', 'rejected']);
  assert.match(done.find(d => d.reason).reason.message, /Outra publicação em curso/);
});

test('fora da demonstração, o aviso não fala em dados fictícios', async t => {
  const out = folder(t);
  await build({ out, input: gone, payload: { ...payload, catalog: { ...payload.catalog, demo_only: false } } });
  assert.doesNotMatch(page(out), /fictícios/);
});

test('sem a marca da edição, o aviso de retirada mantém a menção a dados fictícios', async t => {
  const out = folder(t);
  await build({ out, input: gone, payload: { ...payload, catalog: { ...payload.catalog, demo_only: undefined } } });
  assert.match(page(out), /fictícios/);
});

test('arquivo desconhecido ou link na pasta de dados impede a troca', async t => {
  const out = folder(t);
  await build({ out, input: pilot });
  const html = page(out), strange = path.join(out, 'data/notas.txt');
  writeFileSync(strange, 'não apagar');
  const before = tree(out);
  await assert.rejects(build({ out, input: gone }), /notas\.txt/);
  assert.deepEqual([tree(out), page(out)], [before, html]);
  const linked = folder(t), other = path.join(path.dirname(linked), 'outra');
  mkdirSync(other); mkdirSync(linked);
  writeFileSync(path.join(other, 'releases.json'), 'não apagar');
  symlinkSync(other, path.join(linked, 'data'), 'junction');
  await assert.rejects(build({ out: linked, input: gone }), /é um link/);
  assert.deepEqual(tree(other), ['releases.json']);
});
