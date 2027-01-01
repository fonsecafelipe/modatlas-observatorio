// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: comando que monta a prévia local da edição privada. O CSV e os valores são inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emberPage } from '../scripts/ember-page.mjs';
import { placeOf } from '../scripts/local-folder.mjs';
import { previewWeb, publishSite, readWebPolicy } from '../scripts/publish-web.mjs';
import { editionTemplate } from '../src/edition-notices.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const HEADER = ['Area', 'ISO 3 code', 'Year', 'Area type', 'Electricity source', 'Generation (TWh)', 'Share of generation (%)', 'Emissions intensity (gCO2e/kWh)'];
const lines = code => [['Área ' + code, code, 2025, 'Country or economy', 'Total generation', 40, 100, 300],
  ['Área ' + code, code, 2025, 'Country or economy', 'Renewables', 10, 25, '']];
const csv = Buffer.from([HEADER, ...lines('BRA'), ...lines('URY')].map(row => row.join(',')).join('\n') + '\n');
const sha256 = createHash('sha256').update(csv).digest('hex');

// Pasta de teste dentro de local/, que o Git ignora.
function inLocal(t) {
  mkdirSync(path.join(root, 'local'), { recursive: true });
  const dir = mkdtempSync(path.join(root, 'local', 'teste-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('a prévia leva os textos aprovados, esconde Aprender e o rascunho não autoriza', async t => {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-pagina-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const out = path.join(inLocal(t), 'ember'), made = await emberPage({ root, csv, sha256, out, date: '2026-12-24' });
  const page = readFileSync(path.join(made.page, 'index.html'), 'utf8');
  const approved = readFileSync(path.join(root, 'docs/D07.md'), 'utf8');
  const data = JSON.parse(/window\.__ATLAS_DATA__=(.*);<\/script>/.exec(page)[1].replaceAll('\\u003c', '<'));
  const { catalog, resources: [resource] } = data;
  for (const text of [catalog.title, catalog.subtitle, catalog.notice, catalog.sources_note, catalog.families[0].description, resource.description]) {
    assert.ok(approved.includes(text), text);
  }
  assert.match(page, /<div class="demo-notice" role="status">Edição privada para conferência, ainda não publicada\.<\/div>/);
  assert.match(page, /<p>Os números desta edição vêm do Yearly Electricity Data/);
  assert.doesNotMatch(page, /href="#aprender"/);
  assert.doesNotMatch(page, /Demonstração: dados fictícios/);
  assert.deepEqual(resource.stages.map(s => s.id), ['geracao', 'intensidade-carbono', 'renovaveis']);
  assert.ok(readdirSync(path.join(made.page, 'data')).includes('releases.json'));

  const draft = JSON.parse(readFileSync(made.authorization, 'utf8'));
  assert.equal(draft.length, 1);
  assert.equal(draft[0].release_id, 'eletricidade-2025');
  assert.equal(draft[0].target, 'web');
  assert.ok(draft[0].rights_ids.includes('ember-yearly-electricity--ed-2026-12-01--values'));
  assert.ok(!('decided_by' in draft[0]) && !('decided_at' in draft[0]));
  // O rascunho, como está, não passa na barreira.
  const policy = await readWebPolicy(root);
  await assert.rejects(publishSite({ root, out: path.join(base, 'saida'), payload: made.payload, input: made.input,
    policy: { ...policy, authorizations: draft } }), /AUTHORIZATION|POLICY/);
  // Com responsável e data, numa política só em memória, ele publica a mesma página: os resumos conferem.
  const signed = draft.map(a => ({ ...a, decided_by: 'teste', decided_at: '2026-12-24' }));
  await publishSite({ root, out: path.join(base, 'saida'), payload: made.payload, input: made.input, policy: { ...policy, authorizations: signed } });
  assert.equal(readFileSync(path.join(base, 'saida', 'index.html'), 'utf8'), page);

  const preview = (dir, payload = made.payload, rules = policy) => previewWeb({ root, out: dir, payload, input: made.input, policy: rules });
  const fresh = path.join(out, 'outra'), change = catalog => ({ ...made.payload, catalog: { ...made.payload.catalog, ...catalog } });
  await assert.rejects(preview(path.join(base, 'fora')), /só é gravada dentro de local/);
  await assert.rejects(preview(made.page), /já tem arquivos/);
  await assert.rejects(preview(fresh, change({ notice: '' })), /aviso no topo/);
  await assert.rejects(preview(fresh, change({ sources_note: 'Dados fictícios' })), /demonstração/);
  const closed = { ...policy, decisions: policy.decisions.map(d => (d.source_id === 'ember-yearly-electricity' ? { ...d, estado: 'blocked' } : d)) };
  await assert.rejects(preview(fresh, made.payload, closed), /RIGHTS|POLICY/);
  assert.throws(() => readdirSync(fresh), /ENOENT/);
});

test('a prévia só é gravada em local/, e um atalho de pasta não contorna a regra', async t => {
  const refuse = out => assert.rejects(emberPage({ root, csv, sha256, out, date: '2026-12-24' }), /só é gravada dentro de local/, out);
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-atalho-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  for (const out of [path.join(root, 'dist/ember'), path.join(root, 'local'), path.join(base, 'ember')]) await refuse(out);
  const link = path.join(inLocal(t), 'atalho');
  symlinkSync(base, link, 'junction');
  await refuse(path.join(link, 'ember'));
  assert.deepEqual(readdirSync(base), []);
  // Num repositório de teste, local/ é um atalho para uma pasta versionada ou para a raiz.
  for (const aim of ['docs', '.']) {
    const fake = mkdtempSync(path.join(base, 'repo-'));
    mkdirSync(path.join(fake, 'docs'));
    symlinkSync(path.join(fake, aim), path.join(fake, 'local'), 'junction');
    assert.equal((await placeOf(fake, path.join(fake, 'local', 'x'))).inLocal, false, aim);
  }
});

test('o aviso e a nota entram como texto, e a demonstração não muda', () => {
  const template = readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
  const extras = { notice: '<b>a</b>', sources_note: '<i>n</i>', learn: false };
  const page = editionTemplate(template, { demo_only: false, ...extras });
  assert.ok(page.includes('&lt;b&gt;a&lt;/b&gt;') && page.includes('&lt;i&gt;n&lt;/i&gt;'));
  assert.doesNotMatch(page, /<b>a<\/b>|<i>n<\/i>|href="#aprender"/);
  assert.equal(editionTemplate(template, { demo_only: true, ...extras }), template);
  assert.match(editionTemplate(template, { demo_only: false }), /href="#aprender"/);
});
