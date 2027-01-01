// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #92: arquivo único para uso sem internet, com os dados de uma edição embutidos e a mesma leitura da saída web. Tudo é fictício.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific, simulate } from '../fixtures/scientific-copy.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { preparePortableAuthorization, prepareWebAuthorization, publishPortable } from '../scripts/publish-web.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { assertEmbedded, checkWebOutput, serializeFiles, SHARED_COMPONENTS } from '../src/publication-gate.mjs';
import { createPortableReader } from '../src/portable-reader.mjs';
import { createWebReader } from '../src/web-entry.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pilot = await loadWebPilot();
const demo = buildPayload(await loadDemoData(root)), real = asScientific(buildPayload(await loadDemoData(root)));
const science = () => simulate(structuredClone(pilot));
const code = c => e => e.code === c;

function folder(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-92-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  return path.join(base, 'portatil');
}
const page = out => readFileSync(path.join(out, 'index.html'), 'utf8');
const embedded = html => {
  const found = [...html.matchAll(/window\.__ATLAS_FILES__=(\{.*?\});\n/gs)];
  assert.equal(found.length, 1);
  return JSON.parse(found[0][1]);
};
function policy(target, change = {}) {
  const shared = SHARED_COMPONENTS.map(c => ({ ...pilot.rights[0], ...c, id: `${c.source_id}--${c.component}`, license_id: `demo-${c.component}` }));
  const decisions = [...structuredClone(pilot.rights), ...shared];
  const editions = [...new Map(decisions.map(d => [d.source_id, { source_id: d.source_id, edition_id: d.edition_id, edition_identified: true }])).values()];
  return { decisions, editions, authorizations: [], target, ...change };
}
const sign = drafts => drafts.map(d => ({ ...d, decided_by: 'Pessoa fictícia', decided_at: '2027-01-05' }));

test('o arquivo único leva só a edição ativa, com o mapa detalhado e sem nada ao lado', async t => {
  const out = folder(t), { page: size } = await publishPortable({ root, out, payload: demo, input: pilot });
  assert.deepEqual(readdirSync(out), ['index.html']);
  const html = page(out), files = embedded(html);
  assert.equal(size, Buffer.byteLength(html));
  assert.deepEqual([...new Set(Object.keys(files).map(name => name.split('/')[0]))].sort(), ['piloto-b', 'releases.json']);
  assert.deepEqual(Object.keys(JSON.parse(files['releases.json']).releases), ['piloto-b']);
  assert.ok(html.match(/<template id="mapDetail"[^>]*>([^<]+)<\/template>/)[1].length > 1e6);
  for (const name of ['data', `map-detail-${'a'.repeat(64)}.json`]) {
    mkdirSync(path.join(out, name));
    await assert.rejects(publishPortable({ root, out, payload: demo, input: pilot }), /saída web/, name);
    rmSync(path.join(out, name), { recursive: true });
  }
  assert.equal(page(out), html);
  // A mesma página sem valores da saída web.
  assert.ok(JSON.parse(html.match(/window\.__ATLAS_DATA__=(\{.*?\});<\/script>/)[1]).resources.every(r => r.stages.every(s => s.values === undefined)));
});

test('a leitura embutida dá o mesmo resultado da saída web, com os mesmos erros', async t => {
  const out = folder(t);
  await publishPortable({ root, out, payload: demo, input: pilot });
  const files = buildArtifacts(pilot), refuse = () => { throw new Error('O portátil não acessa a rede.'); };
  const portable = createWebReader({ state: 'synthetic', fetch: refuse, embedded: embedded(page(out)) });
  const web = createWebReader({ state: 'synthetic', fetch: async url => {
    const text = files.get(url.split('?')[0].slice('data/'.length));
    return { ok: text !== undefined, text: async () => text };
  } });
  const { data: { selections } } = await web.catalog('piloto-b'), [first] = selections;
  assert.ok(selections.length > 1);
  assert.deepEqual(await portable.catalog('piloto-b'), await web.catalog('piloto-b'));
  assert.deepEqual(await portable.read('piloto-b', selections), await web.read('piloto-b', selections));
  for (const s of selections) assert.deepEqual(await portable.metadata('piloto-b', s.series_id, s.source_id, s.edition_id), await web.metadata('piloto-b', s.series_id, s.source_id, s.edition_id));
  for (const [change, error] of [[{ series_id: 'demo-ausente' }, 'SERIES'], [{ edition_id: 'ed-2020' }, 'SOURCE_CHOICE'], [{ as: 'context' }, 'SELECTION'],
    [{ period: { mode: 'common', start: '1999-01-01', end: '1999-12-31' } }, 'PERIOD_CHOICE'], [{ dimensions: { x: 'y' } }, 'DIMENSION_CHOICE']]) {
    for (const reader of [portable, web]) await assert.rejects(reader.read('piloto-b', [{ ...first, ...change }]), code(error), error);
  }
  // Outra edição pedida no endereço não está na cópia.
  await assert.rejects(portable.catalog('piloto-a'), code('RELEASE_UNKNOWN'));
});

test('o leitor embutido recusa edição de outro estado e arquivo ausente ou alterado', async () => {
  const files = Object.fromEntries(buildArtifacts(pilot));
  await assert.rejects(createPortableReader(files, { state: 'scientific' }).catalog('piloto-b'), code('INTEGRITY'));
  const { 'piloto-b/catalog.json': catalog, ...missing } = files;
  await assert.rejects(createPortableReader(missing, { state: 'synthetic' }).catalog('piloto-b'), code('UNAVAILABLE'));
  await assert.rejects(createPortableReader({ ...files, 'piloto-b/catalog.json': catalog + ' ' }, { state: 'synthetic' }).catalog('piloto-b'), code('INTEGRITY'));
  await assert.rejects(createPortableReader({}, {}).releases(), code('UNAVAILABLE'));
});

test('a página lê os dados embutidos sem ser avisada, e só no estado que declara', async t => {
  const embeddedFiles = Object.fromEntries(buildArtifacts(pilot));
  await assert.rejects(createWebReader({ state: 'scientific', embedded: embeddedFiles }).catalog('piloto-b'), code('INTEGRITY'));
  t.after(() => { delete globalThis.__ATLAS_FILES__; });
  globalThis.__ATLAS_FILES__ = embeddedFiles;
  const refuse = () => { throw new Error('O arquivo único não acessa a rede.'); };
  assert.equal((await createWebReader({ state: 'synthetic', fetch: refuse }).catalog('piloto-b')).release_id, 'piloto-b');
});

test('texto dos dados não vira marcação nem código no arquivo', async t => {
  const out = folder(t), input = structuredClone(pilot), hostile = `</script><script>alert(1)</script><!-- \u2028 $& $\` "aspas"`;
  const { selection } = input.releases.find(r => r.index.release_id === 'piloto-b');
  selection.credits[0].text = hostile;
  selection.selections[0].label = hostile;
  await publishPortable({ root, out, payload: demo, input });
  const html = page(out), files = embedded(html);
  assert.ok(!html.includes('<script>alert(1)') && !html.includes('<!-- \u2028'));
  assert.ok(Object.values(files).some(text => JSON.stringify(JSON.parse(text)).includes(JSON.stringify(hostile).slice(1, -1))));
  const about = html.match(/id="sobre-copia"[\s\S]*?<\/section>/)[0];
  assert.equal(about.split('&lt;/script&gt;&lt;script&gt;alert(1)').length, 3, 'crédito e rótulo saem como texto');
  // Um texto que imite um ponto da montagem impede a gravação.
  selection.credits[0].text = 'Fonte {{DATA}}';
  await assert.rejects(publishPortable({ root, out, payload: demo, input }));
  assert.equal(page(out), html);
});

test('a conferência final acusa dados embutidos diferentes dos aprovados', () => {
  const files = buildArtifacts(pilot), good = `<script>window.__ATLAS_FILES__=${serializeFiles(files)};\n</script>`;
  assert.doesNotThrow(() => assertEmbedded(good, files));
  for (const bad of ['<script></script>', good + good, good.replace('piloto-b', 'piloto-c'), good.replace('<script>', '<script>0;')]) assert.throws(() => assertEmbedded(bad, files), /OUTPUT/);
});

test('sem o cálculo de resumos do navegador, só o arquivo único abre', async t => {
  const files = buildArtifacts(pilot), original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  t.after(() => Object.defineProperty(globalThis, 'crypto', original));
  Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
  assert.equal((await createPortableReader(Object.fromEntries(files), { state: 'synthetic' }).catalog('piloto-b')).release_id, 'piloto-b');
  await assert.rejects(createWebReader({ fetch: async url => ({ ok: true, text: async () => files.get(url.split('?')[0].slice(5)) }) }).catalog('piloto-b'), code('INSECURE'));
});

test('o arquivo diz em Sobre a edição, as camadas, os créditos e os limites da cópia', async t => {
  const out = folder(t);
  await publishPortable({ root, out, payload: demo, input: pilot });
  const about = page(out).match(/<section class="about-section" id="sobre-copia"[\s\S]*?<\/section>/)[0];
  assert.ok(page(out).includes('<a href="#sobre-copia">Cópia sem internet</a>'));
  for (const text of ['piloto-b', '23 de dezembro de 2026', 'Geração fictícia (TWh), 2025', 'Participação renovável fictícia (%), 2025', 'Observatório elétrico fictício, edição 2026',
    'Na participação renovável fictícia, um valor é calculado pelo ModAtlas.', 'não recebe correções', 'retirada']) assert.ok(about.includes(text), text);
  assert.equal(about.split('Observatório elétrico fictício, edição 2026').length, 2, 'o crédito sai uma vez');
});

test('a saída web não leva dados embutidos nem o texto da cópia', async () => {
  const { assembleAtlas } = await import('../scripts/render.mjs'), { buildShell, offeredStages } = await import('../src/web-shell.mjs');
  const { html } = await assembleAtlas(root, buildShell(demo, offeredStages(buildArtifacts(pilot))), true);
  assert.ok(!html.includes('window.__ATLAS_FILES__='));
  assert.ok(!html.includes('Cópia para uso sem internet'));
});

test('a edição com dados reais simulados só sai com autorização do destino portátil', async t => {
  const out = folder(t), input = science(), args = { root, out, payload: real, input };
  await assert.rejects(publishPortable(args), /POLICY/);
  await assert.rejects(publishPortable({ ...args, policy: policy('html') }), /AUTHORIZATION/);
  // A autorização da saída web, assinada, não vale aqui, nem com o destino trocado.
  const web = sign(await prepareWebAuthorization({ root, payload: real, input, policy: policy('web') }));
  await assert.rejects(publishPortable({ ...args, policy: policy('web', { authorizations: web }) }), /POLICY/);
  await assert.rejects(publishPortable({ ...args, policy: policy('html', { authorizations: web.map(a => ({ ...a, target: 'html' })) }) }), /AUTHORIZATION/);
  assert.equal(existsSync(path.join(out, 'index.html')), false);

  const drafts = await preparePortableAuthorization({ root, payload: real, input, policy: policy('html') });
  assert.deepEqual(drafts.map(d => [d.release_id, d.target]), [['piloto-b', 'html']]);
  await assert.rejects(publishPortable({ ...args, policy: policy('html', { authorizations: drafts }) }), /POLICY/, 'o rascunho não autoriza');
  const signed = policy('html', { authorizations: sign(drafts) });
  await publishPortable({ ...args, policy: signed });
  const written = page(out);
  for (const field of ['data_sha256', 'payload_sha256', 'assets_sha256', 'html_sha256']) {
    const other = policy('html', { authorizations: signed.authorizations.map(a => ({ ...a, [field]: '0'.repeat(64) })) });
    await assert.rejects(publishPortable({ ...args, policy: other }), /AUTHORIZATION/, field);
  }
  const { data_sha256, ...without } = signed.authorizations[0];
  await assert.rejects(publishPortable({ ...args, policy: policy('html', { authorizations: [without] }) }), /AUTHORIZATION/);
  // Um só componente sem direito aberto impede o arquivo inteiro, e o anterior fica.
  for (const id of ['demo-rede', 'mapa-base--geometry', 'unicode-cldr--names']) {
    const closed = structuredClone(signed);
    Object.assign(closed.decisions.find(d => d.id === id), { estado: 'restricted', redistribution_allowed: false });
    const rights = structuredClone(input.rights).map(r => (r.id === id ? closed.decisions.find(d => d.id === id) : r));
    await assert.rejects(publishPortable({ ...args, input: { ...input, rights }, policy: closed }), /RIGHTS|BLOCKED/, id);
    const missing = { ...signed, authorizations: signed.authorizations.map(a => ({ ...a, rights_ids: a.rights_ids.filter(x => x !== id) })) };
    await assert.rejects(publishPortable({ ...args, policy: missing }), /AUTHORIZATION/, id);
  }
  assert.equal(page(out), written);
});

test('o destino portátil recusa uso não comercial, mais de uma edição e falta de edição ativa', async t => {
  const { buildShell, offeredStages } = await import('../src/web-shell.mjs'), out = folder(t);
  const rules = (files, target) => [...new Set(checkWebOutput({ shell: buildShell(demo, offeredStages(files)), files, target }).map(e => e.rule))];
  assert.deepEqual(rules(buildArtifacts(pilot), 'web'), []);
  assert.deepEqual(rules(buildArtifacts(pilot), 'html'), ['ARTIFACTS']);
  const one = pilot.releases.filter(r => r.index.release_id === pilot.active);
  assert.deepEqual(rules(buildArtifacts({ ...pilot, releases: one }), 'html'), []);
  assert.deepEqual(rules(buildArtifacts({ ...pilot, releases: one, active: null }), 'html'), ['ARTIFACTS']);
  assert.deepEqual(rules(buildArtifacts({ ...pilot, releases: one }), 'outro'), ['POLICY']);
  const restricted = pilot.rights.map(r => ({ ...r, estado: 'verified_noncommercial', commercial_use_allowed: false }));
  await assert.rejects(publishPortable({ root, out, payload: demo, input: { ...pilot, rights: restricted } }), code('BLOCKED'));
  const input = simulate(structuredClone({ ...pilot, releases: one, rights: restricted })), closed = policy('html');
  closed.decisions.splice(0, pilot.rights.length, ...structuredClone(restricted));
  const files = buildArtifacts({ ...input, scientific: true, noncommercial: true }), shell = buildShell(real, offeredStages(files));
  const found = checkWebOutput({ shell, files, policy: closed, target: 'html', requireAuthorization: false }).map(e => e.rule);
  assert.ok(found.includes('USE') && found.includes('RIGHTS'), found.join());
  for (const input of [{ ...pilot, active: null }, { ...pilot, withdrawn: { 'piloto-b': '2027-01-10' } }]) await assert.rejects(publishPortable({ root, out, payload: demo, input }), /edição ativa/);
  const { withdrawn, ...unknown } = pilot;
  await assert.rejects(publishPortable({ root, out, payload: demo, input: unknown }), /edições retiradas/);
  assert.equal(existsSync(path.join(out, 'index.html')), false);
});
