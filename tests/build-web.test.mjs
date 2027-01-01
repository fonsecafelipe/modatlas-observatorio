// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: build da saída web com o piloto fictício. Valores e nomes marcados são inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific, simulate } from '../fixtures/scientific-copy.mjs';
import { LAYERS, openRights } from '../fixtures/pilot-ember.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { assembleAtlas, buildPayload } from '../scripts/render.mjs';
import { publishSite, publishWeb } from '../scripts/publish-web.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { checkWebOutput, sha256, SHARED_COMPONENTS, webDigests } from '../src/publication-gate.mjs';
import { createViewRead } from '../src/ui/view-read.mjs';
import { createWebReader } from '../src/web-entry.mjs';
import { buildShell, fontCredits, offeredStages, projectCredits } from '../src/web-shell.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const demo = buildPayload(await loadDemoData(root));
const pilot = await loadWebPilot();
const json = file => JSON.parse(readFileSync(root + file, 'utf8'));

function output(change = () => {}, options = {}) {
  const input = structuredClone(pilot);
  change(input);
  const files = buildArtifacts({ ...input, ...options });
  return { files, shell: buildShell(demo, offeredStages(files)) };
}
function folder(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-web-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  return path.join(base, 'web');
}
const tree = dir => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort() : []);
const snapshot = dir => Object.fromEntries(tree(dir).map(f => [f, readFileSync(path.join(dir, f), 'utf8')]));

test('os valores do piloto saem nos arquivos e nunca no HTML', async t => {
  const out = folder(t), marks = ['98765.4321', 'MARCA-TERRITORIO', 'MARCA-TABELA', 'MARCA-CREDITO'];
  await publishWeb({ root, out, ...output(({ releases }) => {
    const { packages: [pkg], selection } = releases.find(r => r.index.release_id === 'piloto-b');
    pkg.observations.find(r => r.series_id === LAYERS.geracao.series_id).original_value = 98765.4321;
    pkg.entities[0].name = 'MARCA-TERRITORIO';
    pkg.sources[0].locator = 'MARCA-TABELA';
    selection.credits[0].text = 'MARCA-CREDITO';
  }) });
  const { 'index.html': html, ...rest } = snapshot(out), data = Object.values(rest).join('');
  for (const mark of marks) {
    assert.ok(data.includes(mark), mark);
    assert.ok(!html.includes(mark), mark);
  }
  const page = JSON.parse(html.split('window.__ATLAS_DATA__=')[1].split(';</script>')[0]);
  assert.doesNotMatch(JSON.stringify(page), /"values?"|coverage|world_total|original_value|reference_period/);
  assert.deepEqual(page.resources.map(r => [r.id, r.stages.map(s => s.id).sort()]), [['eletricidade', Object.keys(LAYERS).sort()]]);
});

test('a pasta recebe exatamente os arquivos conferidos, a página e o mapa detalhado', async t => {
  const out = folder(t), { files, shell } = output();
  await publishWeb({ root, out, files, shell });
  const found = snapshot(out);
  assert.deepEqual(tree(out).filter(f => !f.startsWith('data/')).map(f => f.replace(/[0-9a-f]{64}/, 'resumo')), ['index.html', 'map-detail-resumo.json']);
  assert.deepEqual(new Map(Object.entries(found).filter(([f]) => f.startsWith('data/')).map(([f, text]) => [f.slice(5), text])), new Map([...files].sort()));
  assert.deepEqual(readdirSync(path.dirname(out)), ['web'], 'sem trava nem pasta temporária');
});

test('saída recusada não grava nada e preserva a anterior', async t => {
  const out = folder(t), good = output(), bad = { ...good, shell: { ...good.shell, extra: 1 } };
  await assert.rejects(publishWeb({ root, out, ...bad }), /UNDECLARED/);
  assert.equal(existsSync(path.join(out, 'index.html')), false);
  await publishWeb({ root, out, ...good });
  const before = snapshot(out);
  await assert.rejects(publishWeb({ root, out, ...bad }), /UNDECLARED/);
  const scientific = structuredClone(good.shell);
  scientific.catalog.demo_only = false;
  await assert.rejects(publishWeb({ root, out, files: good.files, shell: scientific }), /POLICY/);
  assert.deepEqual(snapshot(out), before);
});

test('edição científica só é gravada com a autorização da página e dos dados exatos', async t => {
  const out = folder(t), { files, shell } = output(simulate, { scientific: true });
  asScientific(shell);
  shell.catalog.opening = true;
  const shared = SHARED_COMPONENTS.map(c => ({ ...openRights()[0], id: `${c.source_id}--${c.component}`, ...c, attribution_required: false }));
  const decisions = [...openRights(), ...shared];
  const editions = [...new Map(decisions.map(d => [`${d.source_id}|${d.edition_id}`, { source_id: d.source_id, edition_id: d.edition_id, edition_identified: true }])).values()];
  const policy = { decisions, editions, authorizations: [], target: 'web' };
  await assert.rejects(publishWeb({ root, out, files, shell, policy }), /AUTHORIZATION/);
  assert.deepEqual(tree(out), []);
  const { hashes: { assets_sha256, html_sha256 } } = await assembleAtlas(root, shell, true);
  policy.authorizations = webDigests(shell, files).map(d => ({ ...d, target: 'web', assets_sha256, html_sha256, rights_ids: decisions.map(x => x.id),
    decided_by: 'Pessoa fictícia', decided_at: '2026-01-20' }));
  await publishWeb({ root, out, files, shell, policy });
  // #47: o mapa detalhado fica ao lado da página, com o conteúdo do repositório, e não dentro dela.
  const detail = readFileSync(path.join(root, 'src/map-detail.json'), 'utf8'), name = `map-detail-${sha256(detail)}.json`, found = snapshot(out);
  // Na versão da abertura, a imagem do link também fica ao lado, inteira.
  const image = readFileSync(path.join(root, 'src/imagem-de-link.jpg')), picture = `imagem-de-link-${sha256(image)}.jpg`;
  assert.deepEqual(Object.keys(found).filter(f => !f.startsWith('data/')), [picture, 'index.html', name]);
  assert.ok(readFileSync(path.join(out, picture)).equals(image));
  assert.equal(found[name], detail);
  assert.ok(found['index.html'].includes(`<template id="mapDetail" data-sha256="${sha256(detail)}"></template>`));
  // A versão portátil da mesma edição continua completa em um arquivo só.
  const portable = await assembleAtlas(root, shell);
  assert.equal(portable.sidecar, null);
  assert.equal(portable.html.match(/<template id="mapDetail"[^>]*>([^<]+)<\/template>/)[1], detail);
  // Os ícones dos recursos entram no ponto marcado do modelo.
  assert.match(readFileSync(path.join(out, 'index.html'), 'utf8'), /<symbol id="icon-algodao"[\s\S]*<symbol id="icon-badge-proxy"/);
});

test('os dados entram antes do índice, e a página por último', async t => {
  const out = folder(t), order = [];
  await publishWeb({ root, out, ...output(), move: (from, to) => { order.push(path.relative(out, to).replaceAll('\\', '/')); return rename(from, to); } });
  assert.deepEqual(order.slice(-2), ['data/releases.json', 'index.html']);
});

test('gravação interrompida nos dados nunca entrega valor trocado', async t => {
  const out = folder(t), change = ({ releases }) => { releases[1].packages[0].observations.forEach(r => { if (r.original_value !== null) r.original_value += 1; }); };
  await publishWeb({ root, out, ...output() });
  let moves = 0;
  const move = (from, to) => (to.endsWith('catalog.json') && ++moves === 2 ? Promise.reject(new Error('disco')) : rename(from, to));
  await assert.rejects(publishWeb({ root, out, ...output(change), move }), /disco/);
  const fetchText = async file => readFileSync(path.join(out, 'data', file), 'utf8');
  const { data: { selections } } = await createReader({ fetchText }).catalog('piloto-b');
  await assert.rejects(createReader({ fetchText }).read('piloto-b', selections.slice(0, 1)), e => e.code === 'INTEGRITY');
  await publishWeb({ root, out, ...output(change) });
  await createReader({ fetchText }).read('piloto-b', selections.slice(0, 1));
});

test('duas gravações ao mesmo tempo não se misturam', async t => {
  const out = folder(t), done = await Promise.allSettled([publishWeb({ root, out, ...output() }), publishWeb({ root, out, ...output() })]);
  assert.deepEqual(done.map(d => d.status).sort(), ['fulfilled', 'rejected']);
  assert.match(done.find(d => d.reason).reason.message, /Outra publicação em curso/);
});

test('pasta de dados que é link é recusada sem tocar o destino', async t => {
  const out = folder(t), other = path.join(path.dirname(out), 'outra');
  mkdirSync(path.join(other, 'fora'), { recursive: true });
  mkdirSync(out);
  writeFileSync(path.join(other, 'fora/catalog.json'), 'não apagar');
  symlinkSync(other, path.join(out, 'data'), 'junction');
  await assert.rejects(publishWeb({ root, out, ...output() }), /é um link/);
  assert.deepEqual(tree(other), ['fora/catalog.json']);
});

test('o mapa detalhado e a imagem do link de uma página anterior são removidos', async t => {
  const out = folder(t), old = [`map-detail-${'0'.repeat(64)}.json`, `imagem-de-link-${'0'.repeat(64)}.jpg`].map(name => path.join(out, name));
  mkdirSync(out);
  for (const file of old) writeFileSync(file, '{}');
  await publishWeb({ root, out, ...output() });
  assert.deepEqual(old.map(file => existsSync(file)), [false, false]);
});

test('falha no meio da gravação mantém a página anterior e limpa a pasta temporária', async t => {
  const out = folder(t);
  await publishWeb({ root, out, ...output() });
  const page = readFileSync(path.join(out, 'index.html'), 'utf8');
  const move = (from, to) => (to.endsWith('index.html') ? Promise.reject(new Error('disco')) : rename(from, to));
  await assert.rejects(publishWeb({ root, out, ...output(undefined, { active: 'piloto-a' }), move }), /disco/);
  assert.equal(readFileSync(path.join(out, 'index.html'), 'utf8'), page);
  assert.deepEqual(readdirSync(path.dirname(out)), ['web']);
});

test('edição que saiu perde os arquivos, e arquivo estranho impede a gravação', async t => {
  const out = folder(t);
  await publishWeb({ root, out, ...output() });
  await publishWeb({ root, out, ...output(undefined, { withdrawn: { 'piloto-a': '2027-01-10' } }) });
  assert.deepEqual(tree(path.join(out, 'data')).filter(f => f.startsWith('piloto-a')), []);
  assert.equal(existsSync(path.join(out, 'data', 'piloto-a')), false);
  const before = snapshot(out), strange = path.join(out, 'data', 'notas.txt');
  writeFileSync(strange, 'não apagar');
  await assert.rejects(publishWeb({ root, out, ...output() }), /notas\.txt/);
  assert.deepEqual(snapshot(out), { ...before, 'data/notas.txt': 'não apagar' });
});

test('edição retirada sem pasta continua no índice com a data', async () => {
  const { files } = output(({ releases }) => { releases.shift(); }, { withdrawn: { 'piloto-a': '2027-01-10' } });
  const reader = createReader({ fetchText: async file => files.get(file) });
  await assert.rejects(reader.catalog('piloto-a'), e => e.code === 'WITHDRAWN' && e.date === '2027-01-10');
  assert.equal((await reader.releases()).data.active, 'piloto-b');
});

test('os arquivos não levam as anotações internas dos direitos', () => {
  assert.ok(pilot.rights.every(r => r.notes));
  const metadata = [...output().files].filter(([name]) => name.includes('/metadata/'));
  assert.ok(metadata.length);
  for (const [name, text] of metadata) assert.ok(JSON.parse(text).rights.every(r => !('notes' in r)), name);
});

test('sem conexão segura, o leitor avisa com código próprio', async t => {
  const { files } = output(), known = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  t.after(() => Object.defineProperty(globalThis, 'crypto', known));
  Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
  const reader = createReader({ fetchText: async file => files.get(file) });
  await assert.rejects(reader.catalog('piloto-b'), e => e.code === 'INSECURE');
  const shown = [];
  await createViewRead(reader, view => shown.push(view)).load('piloto-b');
  assert.match(shown.at(-1).message, /conexão segura/);
});

test('a página científica leva o crédito dos componentes compartilhados liberados', () => {
  const rights = json('docs/licensing/component-rights.json'), credits = fontCredits(json('src/fonts/fonts.json'), rights);
  assert.equal(credits.length, 5);
  assert.deepEqual(projectCredits(rights).map(c => [c.id, c.license_id]), [['mapa-base', 'public-domain'], ['unicode-cldr', 'Unicode-3.0'], ['icones-recursos', 'AGPL-3.0-only'],
    ['modatlas', 'CC-BY-NC-SA-4.0'], ['modatlas', 'AGPL-3.0-only']]);
  assert.deepEqual(projectCredits(rights).map(c => c.title.split(/ do |,/)[0]), ['Admin 0 – Countries 5.1.2', 'Unicode CLDR 48', 'Ícones', 'Textos', 'Código']);
  assert.throws(() => projectCredits([]), /mapa-base/);
  const notice = readFileSync(root + 'src/fonts/NOTICE.txt', 'utf8'), { fonts } = json('src/fonts/fonts.json');
  for (const { id, publisher, title, url } of credits) {
    for (const holder of publisher.split(' e ')) assert.ok(notice.includes(holder), holder);
    assert.ok(notice.includes(`recorte de ${title}`), title);
    assert.ok(fonts.some(f => f.rights_source === id && url.endsWith(path.posix.dirname(f.source))), url);
  }
  const { files } = output(), shell = buildShell(demo, offeredStages(files), [...projectCredits(rights), ...credits]);
  shell.catalog.demo_only = false;
  const policy = { decisions: rights, editions: json('docs/licensing/shared-editions.json').map(({ notes, ...e }) => e), authorizations: [], target: 'web' };
  const found = checkWebOutput({ shell, files, policy, requireAuthorization: false }), about = at => found.filter(e => e.at.startsWith(at)).map(e => e.rule);
  assert.deepEqual(about('sourceRegistry'), []);
  for (const { source_id, component } of SHARED_COMPONENTS) assert.deepEqual(about(`${source_id}.${component}`), [], source_id);
  assert.ok(about('piloto-').length + about('arquivo').length, 'os dados continuam sem liberação');
  // Sem o crédito dos nomes do CLDR, a página é recusada só por ele.
  const bare = { ...shell, sourceRegistry: shell.sourceRegistry.filter(s => s.id !== 'unicode-cldr') };
  const missing = checkWebOutput({ shell: bare, files, policy, requireAuthorization: false }).filter(e => !found.some(f => f.at === e.at && f.rule === e.rule));
  assert.deepEqual(missing, [{ at: 'unicode-cldr.names', rule: 'ATTRIBUTION' }]);
});

test('a montagem da página científica já inclui o crédito dos componentes compartilhados, e nada sai sem liberação', async t => {
  const out = folder(t), decisions = json('docs/licensing/component-rights.json');
  const policy = { decisions, editions: json('docs/licensing/shared-editions.json').map(({ notes, ...e }) => e), authorizations: [], target: 'web' };
  const refused = async change => {
    let message = '';
    await publishSite({ root, out, payload: asScientific(structuredClone(demo)), input: simulate(structuredClone(pilot)), policy: { ...policy, ...change } }).catch(error => { message = error.message; });
    assert.match(message, /Edição recusada/);
    return message.split('\n').filter(line => /^\[/.test(line) && !/arquivo\[/.test(line));
  };
  assert.deepEqual(await refused({}), []);
  // A licença do crédito é a da decisão: se a de uma fonte deixar de valer, só ela é recusada.
  assert.deepEqual(await refused({ decisions: decisions.map(d => (d.source_id === 'fonte-saira' ? { ...d, estado: 'pending_review', redistribution_allowed: null } : d)) }), ['[RIGHTS] fonte-saira.font']);
  for (const bad of [{}, 'texto', [], { ...policy, decisions: null }, { ...policy, decisions: [null] }]) {
    await assert.rejects(publishSite({ root, out, payload: asScientific(structuredClone(demo)), input: simulate(structuredClone(pilot)), policy: bad }), /\[POLICY\]/);
  }
  assert.equal(existsSync(out), false);
  // A demonstração não leva crédito, mesmo que receba uma política.
  await publishSite({ root, out, payload: demo, input: structuredClone(pilot), policy });
  assert.match(readFileSync(path.join(out, 'index.html'), 'utf8'), /"sourceRegistry":\[\]/);
});

test('as duas edições são lidas por HTTP, sem caminho fora da saída', { timeout: 20000 }, async t => {
  const out = folder(t);
  await publishWeb({ root, out, ...output() });
  writeFileSync(path.join(out, 'data/notas.txt'), 'fora da saída');
  const child = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), '--web', out], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => child.kill());
  const [line] = await once(child.stdout, 'data'), base = String(line).match(/http:\/\/\S+/)[0];
  const reader = createWebReader({ base: base + '/data/' });
  assert.equal((await reader.releases()).data.active, 'piloto-b');
  for (const [id, stages] of [['piloto-a', 2], ['piloto-b', 3]]) {
    const { data: { selections } } = await reader.catalog(id);
    assert.equal(selections.length, stages);
    assert.equal((await reader.read(id, selections.slice(0, 2))).data.stages.length, 2);
  }
  const status = async p => { const r = await fetch(base + p); await r.text(); return r.status; };
  assert.deepEqual(await Promise.all(['/', '/?layers=x', '/data/releases.json', '/data/', '/data/notas.txt', '/data/piloto-z/catalog.json', '/data/..%2f..%2fpackage.json'].map(status)),
    [200, 200, 200, 404, 404, 404, 404]);
});
