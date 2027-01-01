// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #117: a barreira diante da saída web. Fontes, valores, licenças e autorizações são fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openRights, selectionFile, writeDraft, LAYERS } from '../fixtures/pilot-ember.mjs';
import { writeWebDraft } from '../fixtures/web-pilot.mjs';
import { pkg, polyester, POLYESTER_PERIOD, publishers, row, series, silicon, source, WORLD, year } from '../fixtures/slice-cases.mjs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { generateRelease } from '../src/package-store.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { CONVERTER_VERSION } from '../src/package-converter.mjs';
import { buildShell } from '../src/web-shell.mjs';
import { assertWebPublishable, checkPayload, checkWebOutput, payloadDigest, sha256, SHARED_COMPONENTS, webDigests } from '../src/publication-gate.mjs';
import { pilotPackage } from './support/pilot-releases.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const legacy = JSON.parse(readFileSync(root + 'fixtures/packages/legacy.json', 'utf8'));
const demo = buildPayload(await loadDemoData(root));
const MARK = 'MARCADOR-PROIBIDO-7Q';
const encode = value => JSON.stringify(value) + '\n';
const ARTIFACT = { assets_sha256: 'a'.repeat(64), html_sha256: 'b'.repeat(64) };
const STAGES = { 'piloto-a': ['intensidade-carbono', 'renovaveis'], 'piloto-b': Object.keys(LAYERS) };
const RENEWABLE = 'demo-renovaveis--demo-rede--ed-2026';

// Edição no contrato 0.4.0, no formato que readRelease devolve. `older` monta a fictícia anterior, sem seleção registrada.
const release = (release_id, packages, selection) => ({ packages, selection, doi: null, index: { release_id, contract_version: '0.4.0', date: '2026-12-23',
  converter_version: CONVERTER_VERSION, packages: packages.map(p => ({ package_id: p.package_id, version: '1.0.0', manifest_sha256: 'c'.repeat(64) })) } });
const owned = (package_id, p) => ({ ...p, package_id, state: 'synthetic' });

function pilot(t, ids = ['piloto-a', 'piloto-b'], extra = {}) {
  const releases = ids.map(id => release(id, [owned('demo-eletricidade', pilotPackage(t, id, writeWebDraft))], selectionFile(STAGES[id])));
  return buildArtifacts({ releases, rights: openRights(), ...extra });
}
const shellFor = (stages = ['intensidade-carbono', 'renovaveis'], scientific = false) => {
  const shell = buildShell(demo, stages.map(stage_id => ({ resource_id: 'eletricidade', stage_id })));
  if (scientific) shell.catalog.demo_only = false;
  return shell;
};

const shared = SHARED_COMPONENTS.map(c => ({ ...openRights()[0], id: `${c.source_id}--${c.component}`, ...c, attribution_required: false }));
// Os mesmos artefatos, declarados como de edição científica e com endereço comum nas fontes.
const real = files => {
  const out = new Map(files), url = s => { s.url = s.url.replace('.invalid', '.example.org'); };
  for (const [name, text] of files) {
    if (name.endsWith('/catalog.json') || name === 'releases.json') continue;
    const v = JSON.parse(text);
    [v.source, ...(v.sources ?? [])].filter(Boolean).forEach(url);
    out.set(name, encode(v));
  }
  return [...files.keys()].filter(name => name.endsWith('/catalog.json')).reduce((all, name) => tamper(all, name, v => {
    v.data.state = 'scientific';
    for (const part of Object.keys(v.artifacts)) v.artifacts[part] = sha256(all.get(name.replace('catalog.json', part)));
  }), out);
};
const editionsOf = decisions => [...new Map(decisions.map(d => [d.source_id + '|' + d.edition_id,
  { source_id: d.source_id, edition_id: d.edition_id, edition_identified: true }])).values()];
function policyFor(shell, files, own = openRights(), change = {}) {
  const decisions = structuredClone([...own, ...shared]);
  const authorizations = webDigests(shell, files).map(d => ({ ...d, target: 'web', ...ARTIFACT, rights_ids: decisions.map(x => x.id),
    decided_by: 'Pessoa fictícia', decided_at: '2026-01-20' }));
  return { decisions, editions: editionsOf(decisions), authorizations, target: 'web', ...change };
}
const check = (shell, files, policy = null, options = { artifact: ARTIFACT }) => checkWebOutput({ shell, files, policy, ...options });
const rules = (...args) => [...new Set(check(...args).map(e => e.rule))];

// Altera um artefato e refaz os resumos, como faria um gerador defeituoso: só a regra de conteúdo pode recusar.
function tamper(files, file, change) {
  const out = new Map(files), [id] = file.split('/'), name = file.slice(id.length + 1);
  const value = JSON.parse(out.get(file));
  out.set(file, encode(change(value) ?? value));
  if (name !== 'catalog.json') {
    const catalog = JSON.parse(out.get(`${id}/catalog.json`));
    catalog.artifacts[name] = sha256(out.get(file));
    out.set(`${id}/catalog.json`, encode(catalog));
  }
  const list = JSON.parse(out.get('releases.json'));
  list.releases[id] = { catalog_sha256: sha256(out.get(`${id}/catalog.json`)) };
  return out.set('releases.json', encode(list));
}

test('a estrutura sem observações passa com as fontes conferidas nos artefatos', t => {
  const shell = shellFor(), files = pilot(t);
  assert.deepEqual(check(shell, files), []);
  assert.doesNotThrow(() => assertWebPublishable({ shell, files }));
  // A regra do portátil não mudou: a mesma estrutura continua recusada lá.
  assert.ok(checkPayload(shell).some(e => e.rule === 'SOURCE_MISSING'));
});

test('etapa da página que nenhuma edição ativa oferece é recusada', t => {
  assert.deepEqual(rules(shellFor(['geracao']), pilot(t, ['piloto-a'])), ['SOURCE_MISSING']);
  assert.deepEqual(rules(shellFor(['geracao']), pilot(t)), []);
});

test('observação, fonte ou campo novo na estrutura é recusado, também na demonstração', t => {
  const files = pilot(t);
  const places = {
    valores: s => { s.resources[0].stages[0].values = { BRA: { value: 1 } }; },
    fonte: s => { s.resources[0].stages[0].source = { source_id: 'demo-synthetic', title: MARK }; },
    cobertura: s => { s.resources[0].stages[0].coverage = { world_total: 1 }; },
    contexto: s => { s.resources[0].context.push({ label: MARK }); },
    tabelas: s => { s.tables = []; },
    detalhe: s => { s.nationalDetails.BRA = [{ notes: MARK }]; },
    global: s => { s.globalContext.entries.push({ notes: MARK }); },
    industrial: s => { s.industrialEvidence.entries.push({ notes: MARK }); },
    foto: s => { s.photos.push(MARK); },
    raiz: s => { s[MARK] = 1; }
  };
  for (const [name, place] of Object.entries(places)) {
    const shell = shellFor();
    place(shell);
    const found = check(shell, files);
    assert.ok(found.some(e => e.rule === 'UNDECLARED'), name);
    assert.ok(!JSON.stringify(found).includes(MARK), name);
  }
});

test('campo não previsto em qualquer arquivo impede a saída, sem repetir o conteúdo', t => {
  const files = pilot(t), shell = shellFor();
  const places = {
    'piloto-a/catalog.json': [v => { v.extra = MARK; }, v => { v.data.selections[0].observations = [MARK]; }, v => { v.data.selections[0].dimensions = { [MARK]: 'x' }; }],
    [`piloto-a/metadata/${RENEWABLE}.json`]: [v => { v.observations = [MARK]; }, v => { v.series.nota = MARK; }, v => { v.source.nota = MARK; }, v => { v.rights[0].nota = MARK; }],
    [`piloto-a/observations/${RENEWABLE}.json`]: [v => { v.nota = MARK; }, v => { v.observations[0].nota = MARK; }, v => { v.entities[0].nota = MARK; },
      v => { v.observations[1].transformation.operands.numerator.nota = MARK; }, v => { v.evidence[0].nota = MARK; }, v => { v.methods[0].nota = MARK; }]
  };
  for (const [file, changes] of Object.entries(places)) for (const change of changes) {
    const bad = tamper(files, file, change);
    assert.ok(check(shell, bad).some(e => e.rule === 'UNDECLARED'), `${file} ${change}`);
    assert.throws(() => assertWebPublishable({ shell, files: bad }), e => !String(e.stack).includes(MARK));
  }
  const list = JSON.parse(files.get('releases.json'));
  list.releases['piloto-a'].nota = MARK;
  assert.deepEqual(rules(shell, new Map(files).set('releases.json', encode(list))), ['UNDECLARED']);
});

test('arquivo desconhecido, ausente, alterado ou fora do índice é recusado', t => {
  const files = pilot(t), shell = shellFor(), target = `piloto-a/observations/${RENEWABLE}.json`;
  const change = fn => { const out = new Map(files); fn(out); return rules(shell, out); };
  for (const name of ['notas.txt', 'piloto-a/extra.json', 'piloto-a/observations/x/y.json', '../fora.json', 'piloto-a/observations/' + MARK + '.json']) {
    assert.deepEqual(change(m => m.set(name, '{}\n')), ['UNDECLARED'], name);
  }
  assert.deepEqual(change(m => m.set('piloto-a/observations/sobra.json', files.get(target))), ['ARTIFACTS']);
  assert.deepEqual(change(m => m.set('piloto-z/catalog.json', files.get('piloto-a/catalog.json'))), ['ARTIFACTS']);
  assert.deepEqual(change(m => m.delete(target)), ['ARTIFACTS']);
  assert.deepEqual(change(m => m.delete('piloto-a/catalog.json')), ['ARTIFACTS']);
  assert.deepEqual(change(m => m.delete('releases.json')), ['ARTIFACTS']);
  assert.deepEqual(change(m => m.set(target, files.get(target).replace('38.5', '39.5'))), ['ARTIFACTS']);
  assert.deepEqual(change(m => m.set('piloto-a/catalog.json', files.get('piloto-a/catalog.json').replace('fictícia', 'inventada'))), ['ARTIFACTS']);
  assert.deepEqual(rules(shell, Object.fromEntries(files)), ['UNDECLARED']);
});

test('texto que o leitor não veria no JSON é recusado', t => {
  const files = pilot(t), shell = shellFor(), list = files.get('releases.json');
  for (const text of [`{"active":"${MARK}",${list.slice(1)}`, list + ' ', '{', 7]) {
    assert.deepEqual(rules(shell, new Map(files).set('releases.json', text)), ['ARTIFACTS']);
  }
});

test('conteúdo de outra série, fonte ou pacote não entra no arquivo de uma seleção', t => {
  const files = pilot(t), shell = shellFor();
  const meta = `piloto-a/metadata/${RENEWABLE}.json`, obs = `piloto-a/observations/${RENEWABLE}.json`;
  const cases = [
    [obs, v => { v.observations[0].source_id = 'outra'; }], [obs, v => { v.observations[0].edition_id = 'ed-z'; }],
    [obs, v => { v.observations[0].series_id = 'demo-geracao'; }], [obs, v => { v.evidence[0].source_id = 'outra'; }],
    [obs, v => { v.evidence[0].series_id = 'demo-geracao'; }], [obs, v => { v.package_id = 'outro'; }],
    [obs, v => { v.sources.push({ ...v.sources[0], source_id: 'outra' }); }], [obs, v => { v.sources[0].locator = 'Outra tabela'; }],
    [obs, v => { v.series[0].unit = 'outra'; }], [obs, v => { v.sources = []; }],
    [meta, v => { v.series.series_id = 'demo-geracao'; }], [meta, v => { v.rights = []; }],
    [meta, v => { v.rights.push({ ...v.rights[0], id: 'sobra' }); }], [meta, v => { v.evidence[0].source_id = 'outra'; }],
    ['piloto-a/catalog.json', v => { v.data.selections[0].package_id = 'outro'; }],
    ['piloto-a/catalog.json', v => { v.data.selections[1].id = v.data.selections[0].id; }],
    ['piloto-a/catalog.json', v => { v.data.selections.pop(); }],
    ['piloto-a/catalog.json', v => { delete v.data.selections[0].id; }]
  ];
  // Nos dois arquivos, para que a recusa venha da regra e não da diferença entre eles.
  for (const change of [e => { e.source_id = 'outra'; }, e => { e.series_id = 'demo-geracao'; }, e => { e.series_id = null; e.theme_id = 'outro'; }, e => { e.evidence_id = 'nao-citada'; }]) {
    assert.deepEqual(rules(shell, both(files, 'piloto-a', RENEWABLE, v => { change(v.evidence[0]); })), ['ARTIFACTS'], String(change));
  }
  for (const [file, change] of cases) assert.ok(rules(shell, tamper(files, file, change)).includes('ARTIFACTS'), String(change));
  for (const [file, change] of [[obs, v => { delete v.observations; }], [meta, v => { delete v.source; }], ['piloto-a/catalog.json', v => { delete v.data; }]]) {
    assert.deepEqual(rules(shell, tamper(files, file, change)), ['UNDECLARED'], String(change));
  }
});

test('demonstração só admite fontes de endereço fictício e direitos declarados como abertos', t => {
  const files = pilot(t), shell = shellFor();
  const both = change => ['metadata', 'observations'].reduce((out, kind) => tamper(out, `piloto-a/${kind}/${RENEWABLE}.json`, change), files);
  for (const url of ['https://fonte.example/dados', 'https://rede.invalid.example/', 'https://fonte.example/.invalid']) {
    assert.ok(rules(shell, both(v => { (v.source ?? v.sources[0]).url = url; })).includes('DEMO_SOURCE'), url);
  }
  const meta = `piloto-a/metadata/${RENEWABLE}.json`;
  for (const change of [{ estado: 'restricted' }, { derivatives_allowed: false }, { redistribution_allowed: null }]) {
    assert.ok(rules(shell, tamper(files, meta, v => { Object.assign(v.rights[0], change); })).includes('RIGHTS'), JSON.stringify(change));
  }
  const credited = shellFor();
  credited.sourceRegistry.push({ id: 'aberta', edition_id: 'ed-a' });
  assert.ok(rules(credited, files).includes('DEMO_SOURCE'));
});

test('edição científica inteiramente liberada e autorizada passa', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t));
  assert.deepEqual(check(shell, files, policyFor(shell, files)), []);
  assert.doesNotThrow(() => assertWebPublishable({ shell, files, policy: policyFor(shell, files), artifact: ARTIFACT }));
  assert.deepEqual(rules(shell, files), ['POLICY']);
});

test('nota do indicador só vale no crédito dos valores, preenchida e a partir do 0.4.0', t => {
  const files = pilot(t), at = name => `piloto-a/metadata/${name}.json`, plain = 'demo-intensidade--demo-rede--ed-2026';
  const older = list => tamper(list, 'piloto-a/catalog.json', v => { v.contract_version = '0.3.0'; });
  const without = list => tamper(list, at(RENEWABLE), v => { delete v.credits[0].note; });
  assert.ok(JSON.parse(files.get(at(RENEWABLE))).credits[0].note);
  assert.deepEqual(rules(shellFor(), files), []);
  assert.deepEqual(rules(shellFor(), tamper(files, at(plain), v => { v.credits[0].note = 'Nota opcional fictícia.'; })), []);
  // Valor calculado pelo ModAtlas sem a indicação da mudança.
  assert.deepEqual(rules(shellFor(), without(files)), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(files, at(RENEWABLE), v => { v.credits[0].note = ' '; })), ['ARTIFACTS']);
  for (const note of [3, ['x'], { text: 'x' }]) assert.deepEqual(rules(shellFor(), tamper(files, at(RENEWABLE), v => { v.credits[0].note = note; })), ['UNDECLARED'], JSON.stringify(note));
  // A lista de notas é da edição e não sai nos metadados.
  assert.deepEqual(rules(shellFor(), tamper(files, at(RENEWABLE), v => { v.credits[0].notes = []; })), ['UNDECLARED']);
  assert.deepEqual(rules(shellFor(), older(files)), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), older(without(files))), []);
});

test('componente bloqueado, sem evidência ou compartilhado sem decisão impede a saída', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t));
  for (const change of [{ estado: 'restricted', redistribution_allowed: false }, { estado: 'verified_conditional' }, { commercial_use_allowed: false },
    { derivatives_allowed: false }, { license_url: null }, { evidence_url: null }, { verified_at: null }]) {
    assert.ok(rules(shell, files, policyFor(shell, files, openRights(change))).includes('RIGHTS'), JSON.stringify(change));
  }
  assert.ok(rules(shell, files, policyFor(shell, files, [])).includes('RIGHTS'));
  // A decisão gravada no arquivo precisa ser a vigente, e não uma cópia antiga.
  assert.ok(rules(shell, files, policyFor(shell, files, openRights({ verified_at: '2026-12-02' }))).includes('RIGHTS'));
  const base = policyFor(shell, files);
  for (const id of ['mapa-base--geometry', 'fonte-saira--font', 'modatlas--code']) {
    assert.ok(rules(shell, files, { ...base, decisions: base.decisions.filter(d => d.id !== id) }).includes('RIGHTS'), id);
  }
  assert.ok(rules(shell, files, { ...base, editions: base.editions.filter(e => e.source_id !== 'demo-rede') }).includes('EDITION'));
});

test('decisão desatualizada em uma só edição também impede a saída', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t));
  const base = policyFor(shell, files), bad = tamper(files, `piloto-b/metadata/${RENEWABLE}.json`, v => { v.rights[0].verified_at = '2026-11-01'; });
  const found = check(shell, bad, { ...base, authorizations: policyFor(shell, bad).authorizations });
  assert.deepEqual([...new Set(found.map(e => e.rule))], ['RIGHTS']);
});

test('crédito obrigatório precisa estar nos metadados ou no registro da página', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t));
  let blank = files;
  for (const kind of ['metadata', 'observations']) blank = tamper(blank, `piloto-a/${kind}/${RENEWABLE}.json`, v => { (v.source ?? v.sources[0]).publisher = ' '; });
  // As outras séries da mesma fonte têm o crédito, mas esta não.
  assert.ok(rules(shell, blank, policyFor(shell, blank)).includes('ATTRIBUTION'));
  for (const change of [v => { v.credits = []; }, v => { v.credits[0].text = ' '; }, v => { v.credits.push({ ...v.credits[0], source_id: 'outra' }); },
    v => { v.credits.push(v.credits[0]); }, v => { v.credits[0].component = 'coordinates'; }]) {
    assert.deepEqual(rules(shellFor(), tamper(files, `piloto-a/metadata/${RENEWABLE}.json`, change)), ['ARTIFACTS'], String(change));
  }
  const nowhere = both(files, 'piloto-a', RENEWABLE, v => { (v.source ?? v.sources[0]).locator = ' '; });
  assert.deepEqual(rules(shell, nowhere, policyFor(shell, nowhere)), ['ATTRIBUTION']);
  // Componente compartilhado com atribuição obrigatória usa o registro da página.
  const strict = policyFor(shell, files);
  strict.decisions.find(d => d.id === 'mapa-base--geometry').attribution_required = true;
  assert.deepEqual(rules(shell, files, strict), ['ATTRIBUTION']);
  const credited = shellFor(undefined, true);
  credited.sourceRegistry.push({ id: 'mapa-base', edition_id: 'ed-atual', publisher: 'Instituto fictício', title: 'Mapa inventado',
    url: 'https://mapa.invalid/', license_id: 'demo', license_url: 'https://rede.invalid/licenca' });
  assert.deepEqual(rules(credited, files, { ...strict, authorizations: policyFor(credited, files).authorizations }), []);
});

test('a autorização vale para uma edição, um conteúdo, uma página e um destino', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t)), base = policyFor(shell, files);
  const [first, second] = base.authorizations;
  const refused = (authorizations, rule = 'AUTHORIZATION') => assert.deepEqual(rules(shell, files, { ...base, authorizations }), [rule]);
  refused([]);
  refused([first]);
  refused([second]);
  refused([first, { ...second, release_id: 'piloto-c' }]);
  refused([first, { ...second, data_sha256: first.data_sha256 }]);
  for (const field of ['payload_sha256', 'assets_sha256', 'html_sha256']) refused([first, { ...second, [field]: '0'.repeat(64) }]);
  refused([first, { ...second, rights_ids: second.rights_ids.filter(id => id !== 'demo-rede') }]);
  refused([first, { ...second, rights_ids: second.rights_ids.filter(id => id !== 'modatlas--code') }]);
  const without = { ...second };
  delete without.data_sha256;
  refused([first, without], 'POLICY');
  refused([first, { ...second, decided_by: ' ' }], 'POLICY');
  const changed = shellFor(undefined, true);
  changed.catalog.subtitle += '.';
  assert.deepEqual(rules(changed, files, base), ['AUTHORIZATION']);
});

test('sem os resumos da página, a autorização não se confirma; a prévia dispensa a autorização, não os direitos', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t)), base = policyFor(shell, files);
  assert.deepEqual(rules(shell, files, base, {}), ['AUTHORIZATION']);
  const preview = { requireAuthorization: false };
  assert.deepEqual(rules(shell, files, { ...base, authorizations: [] }, preview), []);
  assert.deepEqual(rules(shell, files, { ...policyFor(shell, files, openRights({ derivatives_allowed: false })), authorizations: [] }, preview), ['RIGHTS']);
});

test('a autorização de um destino não vale para o outro', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t)), base = policyFor(shell, files);
  const asHtml = base.authorizations.map(a => ({ ...a, target: 'html' }));
  assert.deepEqual(rules(shell, files, { ...base, authorizations: asHtml }), ['POLICY']);
  assert.deepEqual(rules(shell, files, { ...base, target: 'html' }), ['POLICY']);
  assert.deepEqual(rules(shell, files, { ...base, target: 'html', authorizations: asHtml }), ['POLICY']);
  // Uma autorização web com todos os resumos certos não libera o portátil.
  const payload = structuredClone(demo);
  payload.catalog.demo_only = false;
  const web = { ...base.authorizations[0], release_id: payload.catalog.version, payload_sha256: payloadDigest(payload) };
  for (const policy of [{ ...base, authorizations: [web] }, { ...base, target: 'html', authorizations: [web] }]) {
    assert.deepEqual(checkPayload(payload, policy).map(e => e.rule), ['POLICY']);
  }
});

test('retirar uma edição não invalida a outra se a página não mudar', t => {
  const shell = shellFor(undefined, true), base = policyFor(shell, real(pilot(t)));
  const files = real(pilot(t, undefined, { withdrawn: { 'piloto-a': '2027-01-10' } }));
  assert.ok(![...files.keys()].some(f => f.startsWith('piloto-a/')));
  assert.deepEqual(rules(shell, files, base), []);
  const kept = new Map(real(pilot(t))).set('releases.json', files.get('releases.json'));
  assert.deepEqual(rules(shell, kept, base), ['ARTIFACTS']);
  const day = new Map(files).set('releases.json', files.get('releases.json').replace('2027-01-10', '2027-02-31'));
  assert.deepEqual(rules(shell, day, base), ['ARTIFACTS']);
  const mixed = JSON.parse(files.get('releases.json'));
  mixed.releases['piloto-a'].catalog_sha256 = '0'.repeat(64);
  assert.deepEqual(rules(shell, new Map(files).set('releases.json', encode(mixed)), base), ['ARTIFACTS']);
  const none = pilot(t, undefined, { withdrawn: { 'piloto-a': '2027-01-10', 'piloto-b': '2027-01-10' } });
  assert.ok(rules(shell, none, base).includes('SOURCE_MISSING'));
});

const GEO = { source_id: 'geologia', edition_id: 'ed-a' };
const SITES = { id: 'laminas', label: 'Lâminas', as: 'sites', series_id: 'demo-si-laminas', source_id: 'fabricantes', edition_id: 'ed-a',
  dimensions: {}, period: { mode: 'common', ...year(2024) }, measure_type: 'nominal_site_capacity', coordinate_source: GEO };
const grant = (source_id, component = 'values', change = {}) => ({ ...openRights()[0], id: `demo-${source_id}${component === 'values' ? '' : '-' + component}`,
  source_id, edition_id: 'ed-a', component, ...change });

// Duas edições com fontes distintas: a eletricidade da página e as instalações, com coordenadas de uma terceira fonte.
const ownRights = (change = {}) => [...openRights(), ...['fabricantes', 'geologia'].map(id => grant(id)),
  grant('geologia', 'coordinates', { attribution_required: false, ...change })];
const credit = (source_id, component = 'values') => ({ source_id, edition_id: 'ed-a', component, text: `Crédito fictício de ${source_id}.` });
const choose = (selections, credits, publishers = []) => ({ selections, credits, publishers });
const POINTS = choose([SITES], [credit('fabricantes'), credit('geologia', 'coordinates')]);
const twoSources = (t, { chosen = POINTS, silicio = silicon(), rights = ownRights() } = {}) => buildArtifacts({ rights, releases: [
  release('piloto-a', [owned('demo-eletricidade', pilotPackage(t, 'piloto-a', writeWebDraft))], selectionFile(STAGES['piloto-a'])),
  release('silicio-a', [owned('demo-silicio', silicio)], chosen)] });
const LAMINAS = 'demo-si-laminas--fabricantes--ed-a';
const both = (files, id, key, change) => ['metadata', 'observations'].reduce((out, kind) => tamper(out, `${id}/${kind}/${key}.json`, change), files);

test('coordenadas exigem fonte declarada, direito próprio e crédito', t => {
  const shell = shellFor(undefined, true), demoFiles = twoSources(t), files = real(demoFiles), meta = `silicio-a/metadata/${LAMINAS}.json`;
  assert.deepEqual(rules(shellFor(), demoFiles), []);
  // A nota trata de valores e não acompanha o crédito das coordenadas.
  assert.deepEqual(rules(shellFor(), tamper(demoFiles, meta, v => { v.credits.find(c => c.component === 'coordinates').note = 'Nota fictícia.'; })), ['ARTIFACTS']);
  assert.deepEqual(rules(shell, files, policyFor(shell, files, ownRights())), []);
  for (const change of [{ estado: 'restricted', redistribution_allowed: false }, { derivatives_allowed: false }]) {
    assert.ok(rules(shell, files, policyFor(shell, files, ownRights(change))).includes('RIGHTS'));
    // A demonstração também confere a decisão das coordenadas, que vem nos metadados.
    assert.deepEqual(rules(shellFor(), tamper(demoFiles, meta, v => { Object.assign(v.rights.find(r => r.component === 'coordinates'), change); })), ['RIGHTS']);
  }
  assert.ok(rules(shell, files, policyFor(shell, files, ownRights().slice(0, -1))).includes('RIGHTS'));
  const changes = [[meta, v => { v.rights = v.rights.filter(r => r.component !== 'coordinates'); }], [meta, v => { v.credits.pop(); }],
    ['silicio-a/catalog.json', v => { delete v.data.selections[0].coordinate_source; }], ['silicio-a/catalog.json', v => { v.data.selections[0].as = 'table'; }],
    ['silicio-a/catalog.json', v => { v.data.selections[0].coordinate_source.source_id = 'fabricantes'; }]];
  for (const [file, change] of changes) assert.deepEqual(rules(shellFor(), tamper(demoFiles, file, change)), ['ARTIFACTS'], String(change));
});

test('crédito das coordenadas de atribuição obrigatória é o dos metadados', t => {
  const rights = ownRights({ attribution_required: true }), files = real(twoSources(t, { rights })), shell = shellFor(undefined, true);
  assert.deepEqual(rules(shell, files, policyFor(shell, files, rights)), []);
  const blank = tamper(files, `silicio-a/metadata/${LAMINAS}.json`, v => { v.credits[1].text = ' '; });
  assert.deepEqual(rules(shell, blank, policyFor(shell, blank, rights)), ['ARTIFACTS']);
});

test('duas séries com o mesmo nome de arquivo não confundem a conferência', () => {
  const p = owned('demo-clash', pkg({ series: [series('a--b', 'eletricidade')], sources: [source('c')], observations: [row('a--b', 'c', 'XAA', 1)] }));
  const item = { id: 'um', label: 'Um', as: 'table', series_id: 'a--b', source_id: 'c', edition_id: 'ed-a', dimensions: {}, period: { mode: 'common', ...year(2024) } };
  const files = buildArtifacts({ releases: [release('demo-x', [p], choose([item], [credit('c')]))], rights: [grant('c')] });
  const bad = tamper(files, 'demo-x/catalog.json', v => { v.data.selections.push({ ...v.data.selections[0], id: 'dois', series_id: 'a', source_id: 'b--c' }); });
  // A segunda seleção aponta para o arquivo da primeira: a recusa vem dela.
  assert.ok(check(shellFor(), bad).some(e => e.rule === 'ARTIFACTS' && e.at.endsWith('data.selections[2]')));
});

test('selection_id: a camada lida aponta para uma seleção do catálogo conferido', async t => {
  const files = pilot(t), reader = createReader({ fetchText: async p => files.get(p) });
  const { data } = await reader.read('piloto-b', Object.values(LAYERS));
  const ids = (await reader.catalog('piloto-b')).data.selections.map(s => s.id);
  assert.deepEqual(data.stages.map(s => s.stage.selection_id), ids);
  for (const id of ['com espaço', '', 7, null, { x: MARK }]) {
    const bad = tamper(files, 'piloto-a/catalog.json', v => { v.data.selections[0].id = id; });
    assert.ok(rules(shellFor(), bad).includes('UNDECLARED'), JSON.stringify(id));
  }
});

test('selection_id no portátil: só texto, e não substitui a fonte da camada', () => {
  const place = change => { const p = structuredClone(demo); change(p.resources[0].stages[0]); return checkPayload(p).map(e => e.rule); };
  assert.deepEqual(place(s => { s.selection_id = 'renovaveis'; }), []);
  for (const bad of [7, {}, ['x'], true]) assert.deepEqual(place(s => { s.selection_id = bad; }), ['UNDECLARED']);
  assert.deepEqual(place(s => { s.selection_id = 'renovaveis'; delete s.source; }), ['SOURCE_MISSING']);
  assert.deepEqual(place(s => { s.selection_id = 'renovaveis'; s.source.source_id = 'outra'; }), ['DEMO_SOURCE']);
});

test('edição fictícia anterior ao 0.3.0 passa na demonstração e não na edição científica', t => {
  const packages = [owned('demo-eletricidade', pilotPackage(t, 'piloto-b', writeDraft))], { index } = release('piloto-b', packages);
  const older = { index: { ...index, contract_version: '0.2.0', date: undefined }, packages, offered: Object.values(LAYERS) };
  const files = buildArtifacts({ releases: [older], rights: openRights(), legacy }), shell = shellFor(undefined, true);
  assert.deepEqual(check(shellFor(), files), []);
  assert.ok(rules(shell, files, policyFor(shell, files)).includes('ARTIFACTS'));
});

test('um componente bloqueado em uma das edições impede a saída inteira', t => {
  const shell = shellFor(undefined, true), files = real(twoSources(t)), base = policyFor(shell, files, ownRights());
  assert.deepEqual(check(shell, files, base), []);
  const decisions = base.decisions.map(d => (d.id === 'demo-fabricantes' ? { ...d, estado: 'restricted', redistribution_allowed: false } : d));
  const found = check(shell, files, { ...base, decisions });
  // Só a edição das instalações usa essa fonte, e ainda assim nada sai.
  const order = [...files.keys()].indexOf(`silicio-a/metadata/${LAMINAS}.json`) + 1;
  assert.ok(found.length && found.every(e => e.rule === 'RIGHTS' ? e.at === `arquivo[${order}]` : e.rule === 'AUTHORIZATION'), JSON.stringify(found));
  assert.ok(found.some(e => e.rule === 'RIGHTS'));
  assert.throws(() => assertWebPublishable({ shell, files, policy: { ...base, decisions }, artifact: ARTIFACT }), /RIGHTS/);
});

test('instalação que é ponto em uma série e tabela em outra só leva coordenadas na primeira', t => {
  const p = silicon();
  p.observations.push(row('demo-si-prod', 'fabricantes', { kind: 'site', id: 'demo-fabrica' }, 5));
  p.series.push(series('demo-si-prod', 'silicio'));
  const table = { id: 'producao', label: 'Produção', as: 'table', series_id: 'demo-si-prod', source_id: 'fabricantes', edition_id: 'ed-a', dimensions: {}, period: SITES.period };
  const demoFiles = twoSources(t, { silicio: p, chosen: choose([SITES, table], POINTS.credits) }), files = real(demoFiles), shell = shellFor(undefined, true);
  assert.deepEqual(rules(shellFor(), demoFiles), []);
  assert.deepEqual(rules(shell, files, policyFor(shell, files, ownRights())), []);
  const leaked = tamper(demoFiles, 'silicio-a/observations/demo-si-prod--fabricantes--ed-a.json', v => { Object.assign(v.entities[0].history[0], { latitude: 1, longitude: 1, precision: 'facility' }); });
  assert.deepEqual(rules(shellFor(), leaked), ['SOURCE_MISSING']);
});

test('entidade ou método que nenhuma observação do arquivo usa é recusado', t => {
  const files = twoSources(t), history = [{ from: '2020-01-01', to: null, operator: MARK, territory: 'BRA', latitude: null, longitude: null, precision: null }];
  const obs = `piloto-a/observations/${RENEWABLE}.json`;
  for (const extra of [{ kind: 'site', id: 'secreta', name: MARK, history }, { kind: 'territory', id: 'ZZZ', name: MARK, mappable: true }]) {
    assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.entities.push(extra); })), ['ARTIFACTS']);
  }
  const unused = { method_id: 'sobra', version: '1.0.0', operation: MARK, factor: 1, input_unit: 'a', output_unit: 'b', precision: 0, tolerance: 0, missing: MARK };
  assert.deepEqual(rules(shellFor(), both(files, 'piloto-a', RENEWABLE, v => { v.methods.push(unused); })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.methods = []; })), ['ARTIFACTS']);
});

test('qualquer parte da coordenada exige a fonte dela', t => {
  const p = silicon(), table = { ...SITES, as: 'table' };
  delete table.coordinate_source;
  const files = twoSources(t, { silicio: p, chosen: choose([table], [credit('fabricantes')]) }), obs = `silicio-a/observations/${LAMINAS}.json`;
  assert.deepEqual(rules(shellFor(), files), []);
  for (const part of [{ latitude: 1 }, { longitude: 1 }, { precision: 'facility' }]) {
    assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { Object.assign(v.entities[0].history[0], part); })), ['SOURCE_MISSING'], JSON.stringify(part));
  }
});

test('o catálogo não contradiz a série nem as observações', t => {
  const files = pilot(t), refused = change => assert.ok(rules(shellFor(), tamper(files, 'piloto-a/catalog.json', v => { change(v.data.selections[0], v); })).includes('ARTIFACTS'), String(change));
  refused(s => { s.unit = 'outra'; });
  refused(s => { s.theme_id = 'outro'; });
  refused(s => { s.indicator_id = 'outro'; });
  refused(s => { s.dimensions = { a: 'x' }; });
  refused(s => { s.periods = [{ start: '1900-01-01', end: '1900-12-31' }]; });
  refused(s => { s.as = 'qualquer'; });
  refused(s => { delete s.resource_id; });
  refused(s => { delete s.stage_id; });
  refused(s => { s.resource_id = 'outro'; });
  refused(s => { delete s.stage_type; });
  refused(s => { s.period = { mode: 'qualquer' }; });
  refused(s => { s.period = { mode: 'common', start: '1900-01-01', end: '1900-12-31' }; });
  refused(s => { s.periods = []; });
  refused(s => { s.periods.push({ start: '2024-01-01', end: '2024-12-31' }); });
  refused(s => { s.coordinate_source = { source_id: 'bloqueada', edition_id: 'ed-a' }; });
  refused(s => { s.measure_type = 'nominal_site_capacity'; });
  refused((s, v) => { v.contract_version = '0.2.0'; });
  refused((s, v) => { v.converter_version = '9.9.9'; });
  refused((s, v) => { v.data.date = '2026-02-31'; });
  refused((s, v) => { v.data.date = null; });
  refused((s, v) => { v.data.date = null; v.data.doi = '10.1234/exemplo'; });
  refused((s, v) => { v.publishers.push({ source_id: 'demo-rede', publisher_type: 'state', publisher_territory: null }); });
  refused((s, v) => { v.packages = []; });
  refused((s, v) => { v.packages.push({ ...v.packages[0], version: '9.0.0' }); });
  refused((s, v) => { v.data.selections = []; });
});

test('a etapa da página precisa ser a do indicador e vir de uma camada', t => {
  const shell = shellFor(['geracao']), files = pilot(t);
  // Rótulo trocado: a seleção de outro indicador se apresenta como a etapa de geração.
  const relabel = tamper(pilot(t, ['piloto-a']), 'piloto-a/catalog.json', v => { v.data.selections[0].stage_id = 'geracao'; });
  assert.deepEqual(rules(shell, relabel), ['SOURCE_MISSING']);
  const table = tamper(files, 'piloto-b/catalog.json', v => { v.data.selections.find(s => s.id === 'geracao').as = 'table'; });
  assert.deepEqual(rules(shell, table), ['SOURCE_MISSING']);
});

test('página sem temas ou, na edição científica, sem versão é recusada', t => {
  const files = pilot(t), empty = shellFor();
  empty.resources = [];
  assert.deepEqual(rules(empty, files), ['UNDECLARED']);
  assert.deepEqual(rules({ catalog: { demo_only: true } }, files), ['UNDECLARED']);
  for (const change of [s => { s.resources[0].stages = []; }, s => { s.resources[0].stages.push(undefined); }, s => { s.sourceRegistry = [undefined]; }, s => { s.resources.push(s); }]) {
    const bad = shellFor();
    change(bad);
    assert.deepEqual(rules(bad, files), ['UNDECLARED'], String(change));
  }
  assert.equal(checkWebOutput()[0].rule, 'UNDECLARED');
  const shell = shellFor(undefined, true);
  delete shell.catalog.version;
  const own = real(files);
  assert.deepEqual(rules(shell, own, policyFor(shell, own)), ['POLICY']);
});

test('na demonstração, a fonte tem endereço http e decisão para os valores', t => {
  const files = pilot(t);
  for (const url of ['javascript://x.invalid/%0a', 'ftp://x.invalid/']) {
    assert.ok(rules(shellFor(), both(files, 'piloto-a', RENEWABLE, v => { (v.source ?? v.sources[0]).url = url; })).includes('DEMO_SOURCE'), url);
  }
  const bare = both(files, 'piloto-a', RENEWABLE, v => { (v.source ?? v.sources[0]).rights = []; if (v.rights) v.rights = []; });
  assert.deepEqual(rules(shellFor(), bare), ['ARTIFACTS']);
  const other = both(files, 'piloto-a', RENEWABLE, v => { (v.source ?? v.sources[0]).rights[0].component = 'metadata'; if (v.rights) v.rights[0].component = 'metadata'; });
  assert.deepEqual(rules(shellFor(), other), ['RIGHTS']);
});

test('a posição do erro não repete nomes recebidos, mesmo em formato válido', t => {
  const files = pilot(t), hidden = 'segredo_42';
  const list = JSON.parse(files.get('releases.json'));
  list.releases[hidden] = { nota: 1 };
  const cases = [new Map(files).set('releases.json', encode(list)),
    tamper(files, 'piloto-a/catalog.json', v => { v.artifacts[`observations/${hidden}.json`] = 'x'; }),
    tamper(files, 'piloto-a/catalog.json', v => { v.data.selections[0].dimensions = { [hidden]: 7 }; }),
    tamper(files, `piloto-a/observations/${RENEWABLE}.json`, v => { v.observations[0].dimensions = { [hidden]: 7 }; })];
  for (const bad of cases) {
    const found = check(shellFor(), bad);
    assert.ok(found.length);
    assert.ok(!JSON.stringify(found).includes(hidden), JSON.stringify(found));
  }
});

test('componente adicional da fonte exige decisão própria e entra na autorização', t => {
  const extra = { ...openRights()[0], id: 'demo-rede-metadata', component: 'metadata' }, own = [...openRights(), extra];
  const files = both(real(pilot(t, ['piloto-a'])), 'piloto-a', RENEWABLE, v => {
    (v.source ?? v.sources[0]).rights.push({ component: 'metadata', rights_id: extra.id });
    if (v.rights) v.rights.push({ ...extra, notes: undefined });
  });
  const shell = shellFor(undefined, true), base = policyFor(shell, files, own);
  assert.deepEqual(rules(shell, files, base), []);
  const authorizations = base.authorizations.map(a => ({ ...a, rights_ids: a.rights_ids.filter(id => id !== extra.id) }));
  assert.deepEqual(rules(shell, files, { ...base, authorizations }), ['AUTHORIZATION']);
  assert.ok(rules(shell, files, policyFor(shell, files, openRights())).includes('RIGHTS'));
});

test('decisão 40 na web: só os textos da página, e nunca um pacote de dados que se declare ModAtlas', t => {
  const files = real(pilot(t)), shell = shellFor(undefined, true), base = policyFor(shell, files);
  const nc = { license_id: 'CC-BY-NC-SA-4.0', license_url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/', commercial_use_allowed: false };
  const withNc = id => rules(shell, files, { ...base, decisions: base.decisions.map(d => (d.id === id ? { ...d, ...nc } : d)) });
  assert.deepEqual(withNc('modatlas--editorial'), []);
  for (const id of ['modatlas--code', 'icones-recursos--icons', 'demo-rede']) assert.ok(withNc(id).includes('RIGHTS'), id);
  // Edição coerente cuja fonte de dados se declara `modatlas`, com valores abertos e o componente de textos.
  const posing = value => JSON.parse(JSON.stringify(value).replaceAll('demo-rede', 'modatlas').replaceAll('ed-2026', 'ed-atual'));
  const values = posing(openRights()[0]), editorial = shared.find(d => d.id === 'modatlas--editorial');
  const edition = posing(release('piloto-a', [owned('demo-eletricidade', pilotPackage(t, 'piloto-a', writeWebDraft))], selectionFile(STAGES['piloto-a'])));
  edition.packages[0].sources[0].rights.push({ component: 'editorial', rights_id: editorial.id });
  const open = real(buildArtifacts({ releases: [edition], rights: [values, editorial] })), allowed = policyFor(shell, open, [values]);
  assert.deepEqual(rules(shell, open, allowed), []);
  const names = [...open.keys()].filter(name => name.includes('/metadata/'));
  const closed = names.reduce((out, name) => tamper(out, name, v => { Object.assign(v.rights.find(r => r.component === 'editorial'), nc); }), open);
  const denied = policyFor(shell, closed, [values]);
  denied.decisions = denied.decisions.map(d => (d.id === editorial.id ? { ...d, ...nc } : d));
  const found = check(shell, closed, denied);
  assert.deepEqual([...new Set(found.map(e => e.rule))], ['RIGHTS']);
  assert.ok(found.every(e => !e.at.startsWith('modatlas.')), JSON.stringify(found));
  const credit = { id: 'modatlas', edition_id: 'ed-atual', publisher: 'Autoria', title: 'Textos', url: 'https://rede.invalid/' };
  shell.sourceRegistry.push({ ...credit, license_id: 'CC0-1.0', license_url: 'https://rede.invalid/' });
  assert.deepEqual(rules(shell, files, policyFor(shell, files)), ['ATTRIBUTION']);
});

test('registro de fontes da página segue as regras do portátil', t => {
  const files = real(pilot(t)), entry = { id: 'demo-rede', edition_id: 'ed-2026', publisher: 'Observatório fictício', title: 'Tabela', url: 'https://rede.invalid/' };
  const withEntry = change => { const shell = shellFor(undefined, true); shell.sourceRegistry.push({ ...entry, ...change }); return rules(shell, files, policyFor(shell, files)); };
  assert.deepEqual(withEntry({}), []);
  assert.deepEqual(withEntry({ id: 'desconhecida' }), ['EDITION']);
  assert.deepEqual(withEntry({ url: 'sem endereço' }), ['POLICY']);
  assert.deepEqual(withEntry({ readiness: MARK }), ['RIGHTS']);
});

test('índice: a edição ativa precisa existir e não estar retirada', t => {
  const files = pilot(t), shell = shellFor(), index = change => {
    const list = JSON.parse(files.get('releases.json'));
    change(list);
    return rules(shell, new Map(files).set('releases.json', encode(list)));
  };
  assert.deepEqual(index(v => { v.active = 'piloto-a'; }), []);
  assert.deepEqual(index(v => { v.active = 'piloto-z'; }), ['ARTIFACTS']);
  assert.deepEqual(index(v => { delete v.active; }), ['UNDECLARED']);
  const gone = pilot(t, undefined, { withdrawn: { 'piloto-a': '2027-01-10' } }), list = JSON.parse(gone.get('releases.json'));
  assert.deepEqual(rules(shell, new Map(gone).set('releases.json', encode({ ...list, active: 'piloto-a' }))), ['ARTIFACTS']);
});

test('registro fora de todos os recortes oferecidos é recusado', t => {
  const files = pilot(t), obs = `piloto-a/observations/${RENEWABLE}.json`;
  const old = tamper(files, obs, v => { v.observations.push({ ...v.observations[0], start: '2019-01-01', end: '2019-12-31' }); });
  assert.deepEqual(rules(shellFor(), old), ['ARTIFACTS']);
});

test('registro, entidade ou método repetido com outro conteúdo é recusado', t => {
  const files = pilot(t), obs = `piloto-a/observations/${RENEWABLE}.json`;
  assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.entities.push({ ...v.entities[0], name: MARK }); })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.observations.push({ ...v.observations[0], original_value: 999 }); })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.observations.push({ ...v.observations[0], original_value: 999, dimensions: { zz: MARK } }); })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), both(files, 'piloto-a', RENEWABLE, v => { v.evidence.push({ ...v.evidence[0], reason: MARK }); })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.entities[0].history = [{ from: '2020-01-01', to: null, operator: MARK, territory: 'BRA' }]; })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(files, obs, v => { v.observations[0].entity.product_code = MARK; })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), both(files, 'piloto-a', RENEWABLE, v => { v.methods.push({ ...v.methods[0], factor: 7 }); })), ['ARTIFACTS']);
});

const at = (y, latitude) => ({ from: `${y}-01-01`, to: `${y}-12-31`, operator: 'Operadora fictícia ' + y, territory: 'XAA',
  latitude, longitude: latitude, precision: latitude === null ? null : 'facility' });
const plant = (history, rows, dimensions = []) => {
  const p = silicon();
  p.series.find(s => s.series_id === 'demo-si-laminas').dimensions = dimensions;
  p.entities.find(e => e.kind === 'site').history = history;
  p.observations = [...p.observations.filter(r => r.series_id !== 'demo-si-laminas'), ...rows.map(([y, value, extra]) =>
    row('demo-si-laminas', 'fabricantes', { kind: 'site', id: 'demo-fabrica' }, value, { ...year(y), original_unit: 'lâminas/mês', ...extra }))];
  return p;
};

test('operador e coordenadas saem só do trecho do histórico que a edição oferece', t => {
  const obs = `silicio-a/observations/${LAMINAS}.json`, old = { ...SITES, id: 'antes', as: 'table', period: { mode: 'common', ...year(2022) } };
  delete old.coordinate_source; delete old.measure_type;
  const where = { latitude: 55, longitude: 44, precision: 'facility' }, history = [at(2021, 1), at(2022, 2), at(2024, 4)];
  const unused = twoSources(t);
  assert.deepEqual(rules(shellFor(), tamper(unused, obs, v => { v.entities[0].history.unshift({ ...at(1990, 55), operator: MARK }); })), ['ARTIFACTS']);
  assert.deepEqual(rules(shellFor(), tamper(unused, obs, v => { v.entities[0].history.unshift({ ...at(1990, null), operator: MARK }); })), ['ARTIFACTS']);
  // Trecho de um registro oferecido só como tabela, e trecho de um registro sem valor.
  const table = twoSources(t, { silicio: plant(history, [[2022, 5], [2024, 6]]), chosen: choose([SITES, old], POINTS.credits) });
  const empty = twoSources(t, { silicio: plant(history, [[2021, null], [2024, 6]]), chosen: choose([SITES, { ...SITES, id: 'sem-valor', period: { mode: 'common', ...year(2021) } }], POINTS.credits) });
  for (const files of [table, empty]) {
    assert.deepEqual(rules(shellFor(), files), []);
    const leaked = tamper(files, obs, v => { const h = v.entities[0].history; assert.deepEqual(h.map(x => x.latitude), [null, 4]); Object.assign(h[0], where); });
    assert.deepEqual(rules(shellFor(), leaked), ['SOURCE_MISSING']);
  }
});

test('série que não admite pontos não leva coordenadas', t => {
  const files = twoSources(t), closed = both(files, 'silicio-a', LAMINAS, v => { (v.series[0] ?? v.series).operations.find(x => x.operation === 'points').allowed = false; });
  assert.deepEqual(rules(shellFor(), closed), ['ARTIFACTS']);
});

test('tabela e pontos no mesmo trecho usam a fonte das coordenadas dos pontos', t => {
  const table = { ...SITES, id: 'tabela', as: 'table' };
  delete table.coordinate_source; delete table.measure_type;
  assert.deepEqual(rules(shellFor(), twoSources(t, { chosen: choose([SITES, table], POINTS.credits) })), []);
});

test('DOI em edição sem data é recusado', t => {
  const packages = [owned('demo-eletricidade', pilotPackage(t, 'piloto-b', writeWebDraft))], { index } = release('piloto-b', packages);
  const files = buildArtifacts({ releases: [{ index: { ...index, contract_version: '0.2.0', date: undefined }, packages, offered: Object.values(LAYERS) }], rights: openRights(), legacy });
  assert.deepEqual(rules(shellFor(), files), []);
  assert.deepEqual(rules(shellFor(), tamper(files, 'piloto-b/catalog.json', v => { v.data.doi = '10.1234/exemplo'; })), ['ARTIFACTS']);
});

test('anotação interna da decisão de direitos não sai na web', t => {
  const files = pilot(t), bad = tamper(files, `piloto-a/metadata/${RENEWABLE}.json`, v => { v.rights[0].notes = MARK; });
  assert.deepEqual(rules(shellFor(), bad), ['UNDECLARED']);
});

test('registro de fluxo com id de entidade é recusado', () => {
  const flow = { kind: 'flow', origin: 'XAA', destination: 'XAC', direction: 'export', classification: 'HS', revision: '2022', product_code: '1' };
  const table = { id: 'fluxo', label: 'Fluxo', as: 'table', series_id: 'flx', source_id: 'comercio', edition_id: 'ed-a', dimensions: {}, period: { mode: 'common', ...year(2024) } };
  const files = extra => buildArtifacts({ rights: [grant('comercio')], releases: [release('fluxos', [owned('demo-comercio',
    pkg({ series: [series('flx', 'eletricidade')], sources: [source('comercio')], observations: [row('flx', 'comercio', { ...flow, ...extra }, 3)] }))], choose([table], [credit('comercio')]))] });
  const found = (extra, change = v => v) => check(shellFor(), tamper(files(extra), 'fluxos/observations/flx--comercio--ed-a.json', change)).filter(e => e.rule === 'ARTIFACTS').length;
  assert.equal(found({}), 0);
  assert.equal(found({}, v => { v.observations[0].entity.id = 'XAA'; }), 1);
});

test('o estado da edição precisa ser declarado e concordar com a página, nos dois sentidos', t => {
  const files = pilot(t), own = real(files), shell = shellFor(undefined, true), change = (from, value, id = 'piloto-a') => tamper(from, `${id}/catalog.json`, v => { if (value === undefined) delete v.data.state; else v.data.state = value; });
  const found = (page, given) => check(page, given, policyFor(page, given));
  assert.deepEqual([found(shellFor(), files), found(shell, own)], [[], []]);
  // Uma só edição divergente basta, e o aviso de dados fictícios nunca acompanha a edição errada.
  assert.deepEqual(check(shellFor(), change(files, 'scientific')), [{ at: 'edição[1]', rule: 'STATE' }]);
  assert.deepEqual(found(shell, change(own, 'synthetic')), [{ at: 'edição[1]', rule: 'STATE' }]);
  assert.deepEqual(check(shellFor(), change(files, 'scientific', 'piloto-b')), [{ at: 'edição[2]', rule: 'STATE' }]);
  assert.deepEqual(found(shell, change(own, 'synthetic', 'piloto-b')), [{ at: 'edição[2]', rule: 'STATE' }]);
  for (const value of ['approved', 'Scientific', '']) for (const [page, given] of [[shellFor(), files], [shell, own]]) assert.ok(rules(page, change(given, value), policyFor(page, given)).includes('STATE'), value);
  // Edição gravada antes do campo: recusada, e não aceita em silêncio.
  for (const value of [undefined, null, true, ['scientific']]) for (const [page, given] of [[shellFor(), files], [shell, own]]) assert.ok(rules(page, change(given, value), policyFor(page, given)).some(rule => ['UNDECLARED', 'STATE'].includes(rule)), String(value));
  const loose = shellFor();
  delete loose.catalog.demo_only;
  for (const given of [files, own]) assert.ok(found(loose, given).some(e => e.rule === 'STATE'), 'página sem a marca');
});

test('o estado não libera nada, e a fonte precisa combinar com ele', t => {
  const files = pilot(t), own = real(files), shell = shellFor(undefined, true);
  assert.deepEqual(rules(shell, own), ['POLICY']);
  assert.deepEqual(rules(shell, own, policyFor(shell, own, openRights(), { authorizations: [] })), ['AUTHORIZATION']);
  assert.ok(rules(shell, own, policyFor(shell, own, [])).includes('RIGHTS'));
  // Científica com endereço reservado a exemplos.
  const fake = [...files.keys()].filter(name => name.endsWith('/catalog.json')).reduce((all, name) => tamper(all, name, v => { v.data.state = 'scientific'; }), files);
  assert.deepEqual(rules(shell, fake, policyFor(shell, fake)), ['DEMO_SOURCE']);
  // Ponto final no domínio não disfarça o endereço de exemplo.
  const dotted = both(own, 'piloto-a', RENEWABLE, v => { (v.source ?? v.sources[0]).url = 'https://rede.invalid./tabela'; });
  assert.deepEqual(rules(shell, dotted, policyFor(shell, dotted)), ['DEMO_SOURCE']);
  // Fictícia declarada, com endereço comum: a demonstração não a deixa pular a conferência.
  const posing = [...own.keys()].filter(name => name.endsWith('/catalog.json')).reduce((all, name) => tamper(all, name, v => { v.data.state = 'synthetic'; }), own);
  assert.deepEqual(rules(shellFor(), posing), ['DEMO_SOURCE']);
});

// Protege contra a divergência entre os dois módulos: pastas gravadas pelo gerador, lidas e emitidas sem ajuste algum.
test('formato real: a barreira aceita tudo o que buildArtifacts gera no 0.4.0', async t => {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-117-')), dir = path.join(base, 'packages');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(dir);
  writeFileSync(path.join(dir, 'rights.json'), JSON.stringify(openRights(), null, 2) + '\n');
  const releases = [];
  for (const release_id of Object.keys(STAGES)) {
    generateRelease({ root: dir, activeFile: path.join(base, 'active-release.json'), release_id, reason: 'Ensaio fictício', date: '2026-12-23',
      drafts: [writeWebDraft(path.join(base, release_id), release_id)], selection: selectionFile(STAGES[release_id]), validation: { checkSchemas: () => [] } });
    releases.push(await readRelease(dir, release_id));
  }
  // Detalhe nacional, contexto global, fluxo, instalações, dimensões e último período, na mesma saída.
  const flow = { kind: 'flow', origin: 'XAA', destination: 'XAC', direction: 'export', classification: 'HS', revision: '2022', product_code: '1' };
  const mixed = pkg({ series: [series('ctx', 'eletricidade'), series('flx', 'eletricidade'), series('dim', 'eletricidade', { dimensions: ['g'] })],
    sources: [source('mundo', 'context'), source('comercio')], observations: [row('ctx', 'mundo', WORLD, 9), row('flx', 'comercio', flow, 3),
      row('dim', 'comercio', 'XAA', 1, { dimensions: { g: 'x' } }), row('dim', 'comercio', 'XAA', 2, { ...year(2023), dimensions: { g: 'y' } }),
      row('dim', 'comercio', 'XAC', null, { dimensions: { g: 'y' } })] });
  const item = (id, as, series_id, source_id, extra = {}) => ({ id, label: id, as, series_id, source_id, edition_id: 'ed-a', dimensions: {}, period: SITES.period, ...extra });
  const chosen = choose([SITES, item('pet', 'detail', 'demo-pet-setor', 'associacao', { period: POLYESTER_PERIOD }), item('mundo', 'context', 'ctx', 'mundo'),
    item('fluxo', 'table', 'flx', 'comercio'), item('x', 'table', 'dim', 'comercio', { dimensions: { g: 'x' } }),
    item('y', 'table', 'dim', 'comercio', { dimensions: { g: 'y' }, period: { mode: 'latest' } })],
  [...POINTS.credits, credit('associacao'), credit('mundo'), credit('comercio')], [publishers[0]]);
  releases.push({ ...release('varias', [owned('demo-silicio', silicon()), owned('demo-pet', polyester()), owned('demo-misto', mixed)], chosen), doi: '10.1234/exemplo' });
  // Oferta fora do calendário da série não mostra ponto, e a fonte dela não entra nos metadados.
  const half = { start: '2024-07-01', end: '2024-12-31' }, elsewhere = { source_id: 'mapa', edition_id: 'ed-a' };
  for (const [id, coordinate_source] of [['semestre-sem-fonte', undefined], ['semestre-outra-fonte', elsewhere]]) {
    const second = { ...SITES, id: 'semestre', dimensions: { g: 'y' }, period: { mode: 'common', ...half }, coordinate_source };
    if (!coordinate_source) delete second.coordinate_source;
    releases.push(release(id, [owned('demo-silicio', plant([at(2024, 4)], [[2024, 6, { dimensions: { g: 'x' } }], [2024, 5, { ...half, dimensions: { g: 'y' } }]], ['g']))],
      choose([{ ...SITES, dimensions: { g: 'x' } }, second], POINTS.credits)));
  }
  // Instalação com um trecho sem coordenadas, oferecida como ponto em duas dimensões: sem fonte ou com outra fonte na segunda.
  const other = { source_id: 'mapa', edition_id: 'ed-a' }, uneven = () => plant([at(2021, null), at(2024, 4)], [[2024, 6, { dimensions: { g: 'x' } }], [2021, 5, { dimensions: { g: 'y' } }]], ['g']);
  for (const [id, coordinate_source] of [['trecho-sem-fonte', undefined], ['trecho-outra-fonte', other]]) {
    const second = { ...SITES, id: 'antes', dimensions: { g: 'y' }, period: { mode: 'common', ...year(2021) }, coordinate_source };
    if (!coordinate_source) delete second.coordinate_source;
    releases.push(release(id, [owned('demo-silicio', uneven())], choose([{ ...SITES, dimensions: { g: 'x' } }, second],
      [...POINTS.credits, ...(coordinate_source ? [credit('mapa', 'coordinates')] : [])])));
  }
  const rights = [...ownRights(), grant('associacao'), grant('mundo'), grant('comercio'), grant('mapa', 'coordinates')];
  for (const extra of [{ active: 'piloto-b' }, { active: 'varias', withdrawn: { 'piloto-a': '2027-01-10' } }]) {
    const stages = ['intensidade-carbono', 'renovaveis', 'geracao'], scientific = shellFor(stages, true);
    const files = buildArtifacts({ releases, rights, ...extra });
    assert.deepEqual(check(shellFor(stages), files), []);
    const own = real(files);
    assert.deepEqual(check(scientific, own, policyFor(scientific, own, rights)), []);
  }
});

const restricted = () => openRights({ estado: 'verified_noncommercial', commercial_use_allowed: false });
const asNoncommercial = files => [...files.keys()].filter(n => n.endsWith('/catalog.json')).reduce((all, name) => {
  let out = all;
  for (const part of Object.keys(JSON.parse(all.get(name)).artifacts).filter(p => p.startsWith('metadata/')))
    out = tamper(out, name.replace('catalog.json', part), v => { v.rights = restricted().map(({ notes, ...r }) => r); });
  return tamper(out, name, v => { v.data.use = 'noncommercial'; v.data.selections.forEach(s => { s.use = 'noncommercial'; }); });
}, files);

test('#8: uso trocado ou ausente é recusado nos dois sentidos', t => {
  const open = real(pilot(t, ['piloto-a'])), nc = asNoncommercial(open), shell = shellFor(undefined, true), name = 'piloto-a/catalog.json';
  assert.deepEqual(rules(shell, open, policyFor(shell, open)), []);
  assert.deepEqual(rules(shell, nc, policyFor(shell, nc, restricted())), []);
  for (const [files, own, use] of [[open, openRights(), 'noncommercial'], [nc, restricted(), 'open']]) {
    const swapped = tamper(files, name, v => { v.data.use = use; });
    assert.ok(rules(shell, swapped, policyFor(shell, swapped, own)).includes('USE'));
    const item = tamper(files, name, v => { v.data.selections[0].use = use; });
    assert.ok(rules(shell, item, policyFor(shell, item, own)).includes('USE'));
  }
  const missing = tamper(open, name, v => { delete v.data.use; });
  assert.deepEqual(rules(shell, missing, policyFor(shell, open)), ['UNDECLARED']);
});

test('#8: a autorização diz o uso, e a de uma edição aberta não serve para a não comercial', t => {
  const shell = shellFor(undefined, true), open = real(pilot(t, ['piloto-a'])), nc = asNoncommercial(open);
  const without = policyFor(shell, nc, restricted());
  assert.equal(without.authorizations[0].use, 'noncommercial');
  delete without.authorizations[0].use;
  assert.deepEqual(rules(shell, nc, without), ['AUTHORIZATION']);
  const extra = policyFor(shell, open);
  extra.authorizations[0].use = 'noncommercial';
  assert.deepEqual(rules(shell, open, extra), ['AUTHORIZATION']);
  extra.authorizations[0].use = 'qualquer';
  assert.deepEqual(rules(shell, open, extra), ['POLICY']);
});

test('#8: componente comum da página não aceita a categoria', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t, ['piloto-a'])), policy = policyFor(shell, files);
  Object.assign(policy.decisions.find(d => d.component === 'geometry'), { estado: 'verified_noncommercial', commercial_use_allowed: false });
  assert.deepEqual(rules(shell, files, policy), ['RIGHTS']);
});

test('#8: coordenadas não comerciais dão o uso à edição, e a montagem e a barreira concordam em cada oferta', t => {
  const shell = shellFor(undefined, true), rights = ownRights({ estado: 'verified_noncommercial', commercial_use_allowed: false });
  // A segunda oferta usa a mesma fonte de coordenadas e não mostra ponto. A terceira é só tabela.
  const table = { ...SITES, id: 'tabela', as: 'table' };
  delete table.coordinate_source; delete table.measure_type;
  const chosen = choose([SITES, { ...SITES, id: 'sem-valor', period: { mode: 'common', ...year(2021) } }, table], POINTS.credits);
  const scientific = (id, p, selection) => release(id, [{ ...owned('demo-' + id, p), state: 'scientific' }], selection);
  const releases = [scientific('piloto-a', pilotPackage(t, 'piloto-a', writeWebDraft), selectionFile(STAGES['piloto-a'])),
    scientific('silicio-a', plant([at(2021, 1), at(2024, 4)], [[2021, null], [2024, 6]]), chosen)];
  assert.throws(() => buildArtifacts({ releases, rights, scientific: true }), { code: 'BLOCKED' });
  // Na demonstração, o pedido não vale.
  const synthetic = releases.map(r => ({ ...r, packages: r.packages.map(p => ({ ...p, state: 'synthetic' })) }));
  assert.throws(() => buildArtifacts({ releases: synthetic, rights, noncommercial: true }), { code: 'BLOCKED' });
  const files = real(buildArtifacts({ releases, rights, scientific: true, noncommercial: true }));
  const uses = id => { const { data } = JSON.parse(files.get(`${id}/catalog.json`)); return [data.use, ...data.selections.map(s => s.use)]; };
  assert.deepEqual(uses('piloto-a'), ['open', 'open', 'open']);
  assert.deepEqual(uses('silicio-a'), ['noncommercial', 'noncommercial', 'noncommercial', 'noncommercial'], 'a tabela divide o arquivo com as coordenadas restritas');
  const policy = policyFor(shell, files, rights);
  assert.deepEqual(policy.authorizations.map(a => a.use), [undefined, 'noncommercial']);
  assert.deepEqual(check(shell, files, policy), []);
  // O site abre a edição aberta. A não comercial é aberta por escolha ou por link.
  const opening = active => new Map(files).set('releases.json', encode({ ...JSON.parse(files.get('releases.json')), active }));
  assert.deepEqual(check(shell, opening('piloto-a'), policy), []);
  assert.deepEqual(check(shell, opening('silicio-a'), policy), [{ at: 'releases.json', rule: 'USE' }]);
});
