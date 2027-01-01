// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: saída web de uma edição científica simulada. Dados, decisões e autorizações são inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific, simulate } from '../fixtures/scientific-copy.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { prepareWebAuthorization, publishSite, readWebPolicy } from '../scripts/publish-web.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { checkWebOutput, SHARED_COMPONENTS } from '../src/publication-gate.mjs';
import { createWebReader } from '../src/web-entry.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pilot = await loadWebPilot();
const demo = buildPayload(await loadDemoData(root)), real = asScientific(buildPayload(await loadDemoData(root)));
const refused = message => e => e.code === 'BLOCKED' && message.test(e.message);
const states = (...list) => { // estado dos pacotes de cada edição, na ordem
  const input = structuredClone(pilot);
  input.releases.forEach((r, i) => r.packages.forEach(p => { p.state = list[i] ?? list[0]; }));
  return input;
};
const science = () => simulate(structuredClone(pilot));
const catalogs = files => [...files].filter(([name]) => name.endsWith('/catalog.json')).map(([, text]) => JSON.parse(text));

// Decisões abertas para tudo o que a página usa.
function policy(change = {}) {
  const shared = SHARED_COMPONENTS.map(c => ({ ...pilot.rights[0], ...c, id: `${c.source_id}--${c.component}`, license_id: `demo-${c.component}`, attribution_required: c.component === 'font' }));
  const decisions = [...structuredClone(pilot.rights), ...shared];
  const editions = [...new Map(decisions.map(d => [d.source_id, { source_id: d.source_id, edition_id: d.edition_id, edition_identified: true }])).values()];
  return { decisions, editions, authorizations: [], target: 'web', ...change };
}
const sign = drafts => drafts.map(d => ({ ...d, decided_by: 'Pessoa fictícia', decided_at: '2027-01-05' }));
async function authorized(input = science(), payload = real) {
  return policy({ authorizations: sign(await prepareWebAuthorization({ root, payload, input, policy: policy() })) });
}
function folder(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-cientifica-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  return path.join(base, 'web');
}

test('pacote científico só é montado com pedido expresso', () => {
  for (const scientific of [undefined, false, 1, 'sim']) assert.throws(() => buildArtifacts({ ...science(), scientific }), refused(/só admite pacotes fictícios/), String(scientific));
  assert.deepEqual(catalogs(buildArtifacts({ ...science(), scientific: true })).map(c => c.data.state), ['scientific', 'scientific']);
  assert.deepEqual(catalogs(buildArtifacts(pilot)).map(c => c.data.state), ['synthetic', 'synthetic']);
});

test('estados misturados são recusados na edição e na saída', () => {
  for (const scientific of [false, true]) {
    assert.throws(() => buildArtifacts({ ...states('scientific', 'synthetic'), scientific }), refused(/./), `edições, ${scientific}`);
    const input = science(), [first] = input.releases;
    first.packages.push({ ...structuredClone(first.packages[0]), package_id: 'outro', state: 'synthetic', series: [] });
    assert.throws(() => buildArtifacts({ ...input, scientific }), refused(/./), `pacotes, ${scientific}`);
  }
  assert.throws(() => buildArtifacts({ ...pilot, scientific: true }), refused(/só admite pacotes científicos/));
  assert.throws(() => buildArtifacts({ ...states('approved'), scientific: true }), refused(/./));
  // Da retirada só sai a data.
  const files = buildArtifacts({ ...states('synthetic', 'scientific'), scientific: true, withdrawn: { 'piloto-a': '2027-01-10' } });
  assert.deepEqual(catalogs(files).map(c => c.data.state), ['scientific']);
});

test('edição científica sem seleção registrada é recusada', () => {
  const input = science();
  for (const r of input.releases) { r.offered = r.selection.selections; r.selection = null; }
  assert.throws(() => buildArtifacts({ ...input, scientific: true }), refused(/seleção registrada/));
});

test('o leitor devolve o estado da edição', async () => {
  for (const [files, state] of [[buildArtifacts(pilot), 'synthetic'], [buildArtifacts({ ...science(), scientific: true }), 'scientific']]) {
    assert.equal((await createReader({ fetchText: async f => files.get(f) }).catalog('piloto-b')).data.state, state);
  }
});

test('a edição científica autorizada é gravada, com o crédito dos componentes compartilhados', async t => {
  const out = folder(t), result = await publishSite({ root, out, payload: real, input: science(), policy: await authorized() });
  assert.equal(result.notice, false);
  const page = JSON.parse(readFileSync(path.join(out, 'index.html'), 'utf8').split('window.__ATLAS_DATA__=')[1].split(';</script>')[0]);
  assert.equal(page.catalog.demo_only, false);
  assert.deepEqual(page.sourceRegistry.map(s => s.id).sort(), SHARED_COMPONENTS.map(c => c.source_id).sort());
  assert.equal(JSON.parse(readFileSync(path.join(out, 'data/piloto-b/catalog.json'), 'utf8')).data.state, 'scientific');
});

test('sem política, sem autorização ou com autorização de outro conteúdo, nada é gravado', async t => {
  const out = folder(t), publish = (rules, input = science(), payload = real) => publishSite({ root, out, payload, input, policy: rules });
  const good = await authorized(), [first, second] = good.authorizations;
  await assert.rejects(publish(null), /POLICY/);
  await assert.rejects(publish(policy()), /AUTHORIZATION/);
  await assert.rejects(publish({ ...good, authorizations: [first] }), /AUTHORIZATION/, 'uma edição sem autorização');
  for (const key of ['data_sha256', 'payload_sha256', 'assets_sha256', 'html_sha256']) {
    await assert.rejects(publish({ ...good, authorizations: [first, { ...second, [key]: 'f'.repeat(64) }] }), /AUTHORIZATION/, key);
  }
  await assert.rejects(publish({ ...good, authorizations: [first, { ...second, rights_ids: second.rights_ids.slice(1) }] }), /AUTHORIZATION/);
  const changed = science();
  changed.releases[1].doi = '10.1234/exemplo';
  await assert.rejects(publish(good, changed), /AUTHORIZATION/);
  await assert.rejects(publish(good, pilot), e => e.code === 'BLOCKED', 'dados fictícios em página científica');
  await assert.rejects(publish(good, science(), demo), e => e.code === 'BLOCKED', 'dados científicos na demonstração');
  assert.equal(existsSync(out), false);
});

test('a preparação devolve o que falta conferir, sem gravar nem autorizar', async t => {
  const input = science(), drafts = await prepareWebAuthorization({ root, payload: real, input, policy: policy() });
  assert.deepEqual(drafts.map(d => Object.keys(d).sort()), Array(2).fill(['assets_sha256', 'data_sha256', 'html_sha256', 'payload_sha256', 'release_id', 'rights_ids', 'target']));
  assert.deepEqual(drafts.map(d => [d.release_id, d.target]), [['piloto-a', 'web'], ['piloto-b', 'web']]);
  assert.deepEqual(new Set(drafts[0].rights_ids), new Set([pilot.rights[0].id, ...SHARED_COMPONENTS.map(c => `${c.source_id}--${c.component}`)]));
  // Só os direitos que cada edição usa, sem os de outra edição nem os que a página não emprega.
  const apart = science(), renamed = value => JSON.parse(JSON.stringify(value).replaceAll('demo-rede', 'outra-rede'));
  apart.releases[1] = renamed(apart.releases[1]);
  apart.rights = [...apart.rights, ...renamed(apart.rights)];
  const wide = policy(), [own] = pilot.rights, other = renamed(own), unused = { ...own, id: 'sem-uso', source_id: 'sem-uso' };
  wide.decisions.push(other, unused);
  wide.editions.push(...[other, unused].map(({ source_id, edition_id }) => ({ source_id, edition_id, edition_identified: true })));
  const data = (await prepareWebAuthorization({ root, payload: real, input: apart, policy: wide })).map(d => d.rights_ids.filter(id => [own.id, other.id, unused.id].includes(id)));
  assert.deepEqual(data, [[own.id], [other.id]]);
  // Sem quem decidiu, o rascunho não vale como autorização.
  await assert.rejects(publishSite({ root, out: folder(t), payload: real, input, policy: policy({ authorizations: drafts }) }), /POLICY/);
  const closed = policy();
  closed.decisions.find(d => d.component === 'geometry').estado = 'verified_conditional';
  await assert.rejects(prepareWebAuthorization({ root, payload: real, input, policy: closed }), /RIGHTS/);
  await assert.rejects(prepareWebAuthorization({ root, payload: demo, input: pilot, policy: policy() }), /demonstração não pede autorização/);
});

test('com tudo retirado, o aviso sai sem política nem autorização', async t => {
  const out = folder(t), withdrawn = { 'piloto-a': '2027-01-01', 'piloto-b': '2027-01-10' };
  assert.equal((await publishSite({ root, out, payload: real, input: { ...science(), active: null, withdrawn } })).notice, true);
  assert.deepEqual(readdirSync(out).sort(), ['data', 'index.html']);
  assert.doesNotMatch(readFileSync(path.join(out, 'index.html'), 'utf8'), /fictícios/);
});

test('a política lida do repositório é válida, e a do piloto não está nela', async () => {
  const rules = await readWebPolicy(root), { files, shell } = await prepared();
  assert.equal(rules.target, 'web');
  assert.ok(rules.authorizations.every(a => a.target === 'web'));
  const found = checkWebOutput({ shell, files, policy: rules, requireAuthorization: false }).map(e => e.rule);
  assert.ok(!found.includes('POLICY') && found.includes('RIGHTS'), found.join());
});

test('autorização de outro destino não entra na política da web', async t => {
  const base = path.dirname(folder(t)), dir = path.join(base, 'docs/licensing');
  mkdirSync(dir, { recursive: true });
  const put = (name, value) => writeFileSync(path.join(dir, name + '.json'), JSON.stringify(value));
  put('component-rights', [{ id: 'a' }]);
  put('source-editions', [{ source_id: 'x' }]);
  put('shared-editions', [{ source_id: 'y' }]);
  put('release-authorizations', [{ release_id: 'e', target: 'html' }, { release_id: 'e', target: 'web' }]);
  assert.deepEqual(await readWebPolicy(base), { decisions: [{ id: 'a' }], editions: [{ source_id: 'x' }, { source_id: 'y' }], authorizations: [{ release_id: 'e', target: 'web' }], target: 'web' });
  // Registro malformado segue até a barreira, que o recusa com código.
  for (const bad of [null, {}, [null], [{ release_id: 'e' }]]) {
    put('release-authorizations', bad);
    const { authorizations } = await readWebPolicy(base);
    await assert.rejects(publishSite({ root, out: path.join(base, 'web'), payload: real, input: science(), policy: policy({ authorizations }) }), /POLICY/, JSON.stringify(bad));
  }
});
async function prepared() {
  const { buildShell, offeredStages } = await import('../src/web-shell.mjs'), files = buildArtifacts({ ...science(), scientific: true });
  return { files, shell: buildShell(real, offeredStages(files)) };
}

// Falha na troca da página: índice e dados novos, coerentes entre si, ao lado da página anterior.
test('página de um estado nunca lê dados do outro, em gravação interrompida ou aba antiga', async t => {
  const good = await authorized(), sides = [{ payload: demo, input: structuredClone(pilot), policy: null, state: 'synthetic' }, { payload: real, input: science(), policy: good, state: 'scientific' }];
  for (const [before, after] of [sides, [...sides].reverse()]) {
    const out = folder(t), fetchText = async url => new Response(readFileSync(path.join(out, url.split('?')[0]), 'utf8'));
    const reader = createWebReader({ fetch: fetchText, state: before.state });
    const publish = ({ payload, input, policy: rules }, move) => publishSite({ root, out, payload, input, policy: rules, ...(move ? { move } : {}) });
    await publish(before);
    const { data: { selections } } = await reader.catalog('piloto-b'), layer = selections.find(s => s.as === 'layer');
    await reader.read('piloto-b', [layer]);
    const page = readFileSync(path.join(out, 'index.html'), 'utf8');
    await assert.rejects(publish(after, (from, to) => (to.endsWith('index.html') ? Promise.reject(new Error('disco')) : rename(from, to))), /disco/);
    assert.equal(readFileSync(path.join(out, 'index.html'), 'utf8'), page);
    // A mesma aba, com a edição já aberta, e uma nova.
    for (const opened of [reader, createWebReader({ fetch: fetchText, state: before.state })]) {
      for (const attempt of [() => opened.catalog('piloto-b'), () => opened.read('piloto-b', [layer]), () => opened.metadata('piloto-b', layer.series_id, layer.source_id, layer.edition_id)]) {
        await assert.rejects(attempt(), e => e.code === 'INTEGRITY');
      }
    }
    await publish(after);
    assert.equal((await createWebReader({ fetch: fetchText, state: after.state }).catalog('piloto-b')).data.state, after.state);
  }
});

test('a página informa ao leitor o estado que declara', () => {
  const main = readFileSync(root + 'src/ui/main.mjs', 'utf8');
  assert.match(main, /createWebReader\(\{ state: atlas\.catalog\?\.demo_only === false \? 'scientific' : 'synthetic' \}\)/);
});
