// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: comando que monta a página da edição a partir de packages/. O CSV, os valores e as autorizações são inventados.
// Nada aqui lê a edição real: retirá-la não pode fazer um teste falhar e atrasar a retirada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { copyTree } from '../src/copy-tree.mjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildEdition, draftEdition } from '../scripts/edition.mjs';
import { emberPage } from '../scripts/ember-page.mjs';
import { packageFolder } from '../scripts/package-folders.mjs';
import { readWebPolicy } from '../scripts/publish-web.mjs';
import { withdrawRelease } from '../src/package-store.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const RELEASE = 'eletricidade-2025';

function temp(t, base = tmpdir()) {
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(path.join(base, 'teste-edicao-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const HEADER = ['Area', 'ISO 3 code', 'Year', 'Area type', 'Electricity source', 'Generation (TWh)', 'Share of generation (%)', 'Emissions intensity (gCO2e/kWh)'];
const lines = code => [['Área ' + code, code, 2025, 'Country or economy', 'Total generation', 40, 100, 300],
  ['Área ' + code, code, 2025, 'Country or economy', 'Renewables', 10, 25, '']];
const csv = Buffer.from([HEADER, ...lines('BRA'), ...lines('URY')].map(row => row.join(',')).join('\n') + '\n');

// Uma pasta de pacotes com a edição ativa, como packages/ e maintenance/scientific/, feita do CSV inventado.
async function edition(t) {
  const out = path.join(temp(t, path.join(root, 'local')), 'ember');
  await emberPage({ root, csv, sha256: createHash('sha256').update(csv).digest('hex'), out, date: '2026-12-24' });
  const folder = { ...packageFolder(root, { scientific: true }), root: path.join(out, 'packages'), activeFile: path.join(out, 'active-release.json') };
  return { folder, out: path.join(temp(t), 'saida') };
}
const files = dir => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort();
const withdraw = (folder, release_id = RELEASE) => withdrawRelease({ root: folder.root, activeFile: folder.activeFile, release_id,
  reason: 'Ensaio', decided_by: 'Pessoa fictícia', date: '2027-01-05' });

// Rascunho feito a partir dos pacotes, assinado só na memória.
async function signed(t, folder) {
  const made = await draftEdition({ root, folder, out: path.join(temp(t, path.join(root, 'local')), 'edicao') });
  const draft = JSON.parse(readFileSync(made.authorization, 'utf8')), policy = await readWebPolicy(root);
  const sign = change => ({ ...policy, authorizations: draft.map(a => ({ ...a, decided_by: 'Pessoa fictícia', decided_at: '2027-01-05', ...change })) });
  return { ...made, draft, sign };
}

test('o rascunho sai dos pacotes e, assinado, a saída é a mesma página conferida', async t => {
  const { folder, out } = await edition(t), { page, draft, sign } = await signed(t, folder);
  const build = policy => buildEdition({ root, out, folder, policy });
  assert.deepEqual(draft.map(a => [a.release_id, a.target]), [[RELEASE, 'web']]);
  assert.ok(!('decided_by' in draft[0]) && !('decided_at' in draft[0]));
  // O rascunho informa se o registro já tem estes arquivos exatos, com todos os direitos usados.
  const local = temp(t, path.join(root, 'local')), informed = async (name, policy) => (await draftEdition({ root, folder, out: path.join(local, name), policy })).authorized;
  assert.equal(await informed('sem', { ...sign(), authorizations: [] }), false);
  assert.equal(await informed('com', sign()), true);
  for (const change of [{ release_id: 'outra' }, ...['data_sha256', 'payload_sha256', 'assets_sha256', 'html_sha256'].map(key => ({ [key]: 'f'.repeat(64) }))]) {
    const [key] = Object.keys(change);
    assert.equal(await informed('outra-' + key, sign(change)), false, key);
  }
  assert.equal(await informed('uso', sign({ use: 'noncommercial' })), false, 'autorização de uso não comercial');
  assert.equal(await informed('menos', sign({ rights_ids: draft[0].rights_ids.slice(1) })), false);
  await assert.rejects(build({ ...sign(), authorizations: draft }), /POLICY/);
  await assert.rejects(build({ ...sign(), authorizations: [] }), /AUTHORIZATION/);
  for (const key of ['data_sha256', 'payload_sha256', 'assets_sha256', 'html_sha256']) {
    await assert.rejects(build(sign({ [key]: 'f'.repeat(64) })), /AUTHORIZATION/, key);
  }
  assert.equal(existsSync(out), false);
  assert.equal((await build(sign())).notice, false);
  assert.deepEqual(files(out), files(page));
  assert.equal(files(out).filter(name => /^map-detail-[0-9a-f]{64}\.json$/.test(name)).length, 1);
  for (const name of files(page)) assert.deepEqual(readFileSync(path.join(out, name)), readFileSync(path.join(page, name)), name);
});

test('o rascunho só é gravado em local/', async t => {
  const base = temp(t);
  for (const out of [path.join(base, 'edicao'), path.join(root, 'dist/edicao-rascunho'), path.join(root, 'local')]) {
    await assert.rejects(draftEdition({ root, out }), /só é gravado dentro de local/, out);
  }
  assert.deepEqual(files(base), []);
});

test('pacote alterado, edição sem textos aprovados e pasta sem edição são recusados', async t => {
  const { folder, out } = await edition(t), build = () => buildEdition({ root, out, folder });
  const file = path.join(folder.root, 'ember-eletricidade/1.0.0/README.md'), text = readFileSync(file, 'utf8');
  writeFileSync(file, text + '\n');
  await assert.rejects(build(), e => /Pacotes recusados/.test(e.message) && e.errors.length > 0);
  writeFileSync(file, text);

  const active = JSON.parse(readFileSync(folder.activeFile, 'utf8')), releases = path.join(folder.root, 'releases');
  copyTree(path.join(releases, RELEASE), path.join(releases, 'outra-edicao'));
  writeFileSync(folder.activeFile, JSON.stringify({ ...active, release_id: 'outra-edicao' }));
  await assert.rejects(build(), /outra-edicao.*textos de página aprovados/);

  rmSync(folder.activeFile);
  await assert.rejects(build(), /Não há edição ativa nem retirada/);
  await assert.rejects(draftEdition({ root, out: path.join(root, 'local/sem-edicao'), folder }), /Não há edição ativa/);
  assert.equal(existsSync(out), false);
});

test('com a edição retirada, a mesma saída vira a página de aviso, sem os dados', async t => {
  const { folder, out } = await edition(t), { sign } = await signed(t, folder);
  await buildEdition({ root, out, folder, policy: sign() });
  assert.ok(files(out).some(name => name.startsWith('data/' + RELEASE)) && files(out).some(name => name.startsWith('map-detail-')));
  withdraw(folder);
  // A retirada não depende da validação nem da autorização, e vale mesmo com a pasta da edição já removida.
  rmSync(path.join(folder.root, 'releases', RELEASE), { recursive: true });
  const urgent = { ...folder, check: () => { throw new Error('não deve ser chamada'); }, rights: () => { throw new Error('não deve ser chamada'); } };
  assert.equal((await buildEdition({ root, out, folder: urgent, policy: null })).notice, true);
  assert.deepEqual(files(out), ['data/releases.json', 'index.html']);
  assert.deepEqual(JSON.parse(readFileSync(path.join(out, 'data/releases.json'), 'utf8')), { active: null, releases: { [RELEASE]: { withdrawn: '2027-01-05' } } });
  const page = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(page, /A edição eletricidade-2025 do ModAtlas foi retirada em 5 de janeiro de 2027/);
  assert.doesNotMatch(page, /dados fictícios/);
  await assert.rejects(draftEdition({ root, out: path.join(root, 'local/sem-edicao'), folder }), /Não há edição ativa/);
});

test('sem política informada, vale o registro do repositório', async t => {
  const { folder, out } = await edition(t), { draft, sign } = await signed(t, folder), other = temp(t);
  // Cópia do que a montagem lê, com um registro próprio: o teste não depende das autorizações reais.
  for (const name of ['src', 'fixtures', 'docs/licensing', 'CITATION.cff', 'LICENSES']) copyTree(path.join(root, name), path.join(other, name));
  const register = lines => writeFileSync(path.join(other, 'docs/licensing/release-authorizations.json'), JSON.stringify(lines));
  const build = () => buildEdition({ root: other, out, folder });
  register([]);
  await assert.rejects(build(), /AUTHORIZATION/);
  register(draft);
  await assert.rejects(build(), /POLICY/);
  assert.equal(existsSync(out), false);
  register(sign().authorizations);
  assert.equal((await build()).notice, false);
});

test('outra edição retirada aparece só com a data, e a ativa continua', async t => {
  const { folder } = await edition(t), releases = path.join(folder.root, 'releases'), old = path.join(releases, 'edicao-antiga');
  copyTree(path.join(releases, RELEASE), old);
  const index = path.join(old, 'index.json');
  writeFileSync(index, JSON.stringify({ ...JSON.parse(readFileSync(index, 'utf8')), release_id: 'edicao-antiga' }));
  withdraw(folder, 'edicao-antiga');
  // A cópia não passa no validador, que tem testes próprios. Aqui importa só o que chega à página.
  const { page } = await signed(t, { ...folder, check: () => ({ errors: [] }) });
  const list = JSON.parse(readFileSync(path.join(page, 'data/releases.json'), 'utf8'));
  assert.equal(list.active, RELEASE);
  assert.deepEqual(list.releases['edicao-antiga'], { withdrawn: '2027-01-05' });
  assert.ok(!files(page).some(name => name.includes('edicao-antiga')));
});

test('registro da edição ativa ilegível é recusado com orientação, sem tocar na saída', async t => {
  const { folder, out } = await edition(t);
  withdraw(folder);
  for (const bad of ['{', 'null']) {
    writeFileSync(folder.activeFile, bad);
    await assert.rejects(buildEdition({ root, out, folder }), /active-release\.json.*Recupere-o pelo Git/, bad);
  }
  assert.equal(existsSync(out), false);
});

test('a página de aviso traz o DOI, e dois.json ilegível é recusado sem tocar na saída', async t => {
  const { folder, out } = await edition(t), dois = path.join(folder.root, 'dois.json');
  withdraw(folder);
  for (const bad of ['{', '{}', '[{"release_id":1}]']) {
    writeFileSync(dois, bad);
    await assert.rejects(buildEdition({ root, out, folder }), /dois\.json ilegível/, bad);
  }
  assert.equal(existsSync(out), false);
  writeFileSync(dois, JSON.stringify([{ release_id: RELEASE, doi: '10.1234/exemplo' }]));
  await buildEdition({ root, out, folder });
  assert.match(readFileSync(path.join(out, 'index.html'), 'utf8'), /DOI: 10\.1234\/exemplo/);
});

test('sem comando conhecido, só mostra o uso', () => {
  for (const args of [[], ['publicar'], ['build', 'outra-pasta']]) {
    const { status, stderr } = spawnSync(process.execPath, [path.join(root, 'scripts/edition.mjs'), ...args], { encoding: 'utf8' });
    assert.equal(status, 2, args.join(' '));
    assert.match(stderr, /Uso: npm run edition/);
  }
});
