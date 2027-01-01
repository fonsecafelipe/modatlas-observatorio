// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdtemp, rm, writeFile, mkdir, cp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific } from '../fixtures/scientific-copy.mjs';
import { checkPayload, payloadDigest, assertOutput, SHARED_COMPONENTS, sha256 } from '../src/publication-gate.mjs';
import { buildPayload, publishAtlas, renderAtlas, prepareAtlasAuthorization } from '../scripts/render.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = f => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const demo = buildPayload(await loadDemoData(root));
const clone = value => structuredClone(value);
const MARK = 'MARCADOR-PROIBIDO-7Q';

// Acervo inventado: a fonte "aberta" está liberada e a "fechada" não.
const decision = (source_id, component, extra = {}) => ({ id: `${source_id}--ed-a--${component}`, source_id, edition_id: 'ed-a',
  component, estado: 'verified_open', license_id: 'LICENCA-FICTICIA', license_url: 'https://licenca.invalid/', verified_at: '2026-01-15',
  redistribution_allowed: true, commercial_use_allowed: true, derivatives_allowed: true, attribution_required: true,
  evidence_url: 'https://licenca.invalid/', notes: 'Exercício fictício', ...extra });
const edition = (source_id, edition_identified = true) => ({ source_id, edition_id: 'ed-a', edition_identified });
const reference = id => ({ id, edition_id: 'ed-a', publisher: 'Instituto fictício', title: 'Tabela inventada', url: `https://${id}.invalid/`,
  license_id: 'LICENCA-FICTICIA', license_url: 'https://licenca.invalid/' });

function scientific() {
  const payload = clone(demo);
  asScientific(payload);
  payload.catalog.version = 'teste-a';
  payload.sourceRegistry = [reference('aberta')];
  for (const layer of payload.resources.flatMap(r => r.stages)) {
    layer.source = { source_id: 'aberta', edition_id: 'ed-a' };
  }
  const own = { source_id: 'aberta', edition_id: 'ed-a' };
  Object.assign(payload.globalContext.entries[0], own);
  Object.assign(payload.nationalDetails.BRA[0], own);
  Object.assign(payload.industrialEvidence.entries[0], own, { coordinate_source_id: 'aberta', coordinate_edition_id: 'ed-a' });
  return payload;
}
function policy(payload, change = {}) {
  const decisions = [...['values', 'coordinates', 'audit'].map(c => decision('aberta', c)),
    decision('fechada', 'values', { estado: 'restricted', redistribution_allowed: false }),
    ...SHARED_COMPONENTS.map(c => decision(c.source_id, c.component, { edition_id: c.edition_id, id: `${c.source_id}--${c.component}`, attribution_required: false }))];
  const editions = [edition('aberta'), edition('fechada'), ...SHARED_COMPONENTS.filter((c,i,a)=>a.findIndex(x=>x.source_id===c.source_id&&x.edition_id===c.edition_id)===i).map(c=>({...c,edition_identified:true}))];
  const authorizations = [{ release_id: 'teste-a', target: 'html', payload_sha256: payloadDigest(payload),
    assets_sha256: '0'.repeat(64), html_sha256: '0'.repeat(64), rights_ids: decisions.filter(d => d.source_id !== 'fechada').map(d => d.id), decided_by: 'Pessoa fictícia', decided_at: '2026-01-20' }];
  return { decisions, editions, authorizations, target: 'html', ...change };
}
const rules = (payload, p) => checkPayload(payload, p).map(e => e.rule);
async function signedPolicy(payload, base = policy(payload), dir = root) {
  const hashes = await prepareAtlasAuthorization({root:dir,payload,policy:{...base,authorizations:[]}});
  return {...base,authorizations:[{...base.authorizations[0],...hashes}]};
}

test('demonstração passa e qualquer conteúdo de outra fonte é recusado', () => {
  assert.deepEqual(checkPayload(demo), []);
  const layer = clone(demo); layer.resources[0].stages[0].source.source_id = 'aberta';
  assert.ok(rules(layer).includes('DEMO_SOURCE'));
  const registry = clone(demo); registry.sourceRegistry.push(reference('aberta'));
  assert.ok(rules(registry).includes('DEMO_SOURCE'));
  const orphan = clone(demo); delete orphan.nationalDetails.BRA[0].source_id;
  assert.ok(rules(orphan).includes('SOURCE_MISSING'));
});

test('edição inteiramente liberada passa e chega ao HTML com seu marcador', async () => {
  const payload = scientific();
  payload.nationalDetails.BRA[0].notes = 'MARCADOR-LIBERADO';
  assert.deepEqual(checkPayload(payload, policy(payload)), []);
  assert.match(await renderAtlas({ root, payload, policy: await signedPolicy(payload) }), /MARCADOR-LIBERADO/);
});

const closed = { source_id: 'fechada', edition_id: 'ed-a' };
const placements = {
  'valor de camada': p => { const s = p.resources[0].stages[0]; s.source = { ...closed }; Object.values(s.values)[0].source_flag_original = MARK; },
  'nota metodológica': p => { const s = p.resources[1].stages[0]; s.source = { ...closed }; s.methodology.notes = MARK; },
  'contexto global': p => { Object.assign(p.globalContext.entries[0], closed, { notes: MARK }); },
  'contexto projetado no recurso': p => { p.resources[0].context.push({ ...closed, label: MARK, value: '1', reference_period: 'x', source: 'x' }); },
  'contexto sem fonte': p => { p.resources[0].context.push({ label: MARK, value: '1', reference_period: 'x', source: 'x' }); },
  'detalhe nacional': p => { Object.assign(p.nationalDetails.BRA[0], closed, { notes: MARK }); },
  'medida industrial': p => { Object.assign(p.industrialEvidence.entries[0], closed, { notes: MARK }); },
  'coordenada': p => { Object.assign(p.industrialEvidence.entries[0], { coordinate_source_id: 'fechada', coordinate_basis: MARK }); },
  'fonte de validação': p => { p.resources[0].stages[0].audit_sources = [{ ...closed, title: MARK }]; },
  'fonte de auditoria industrial': p => { p.industrialEvidence.entries[0].audit_source_ids = ['fechada']; p.industrialEvidence.entries[0].notes = MARK; },
  'auditoria de comparabilidade': p => { p.comparabilityAudits.push({ notes: MARK }); },
  'achado de auditoria': p => { p.auditFindings.push({ id: 'x', notes: MARK }); },
  'nota no registro de fontes': p => { p.sourceRegistry[0].notes = MARK; },
  'foto': p => { p.photos = [MARK]; },
  'campo não previsto na raiz': p => { p.extra = MARK; },
  'campo não previsto na camada': p => { p.resources[0].stages[0].raw = MARK; },
  'campo não previsto no valor': p => { Object.values(p.resources[0].stages[0].values)[0].original = MARK; },
  'campo não previsto dentro de cobertura': p => { p.resources[0].stages[0].coverage.raw = { x: MARK }; },
  'objeto em campo de texto': p => { p.resources[0].description = { x: MARK }; }
};
for (const [name, place] of Object.entries(placements)) {
  test(`marcador proibido não chega a nenhuma saída: ${name}`, async t => {
    const out = await mkdtemp(path.join(tmpdir(), 'modatlas-saida-'));
    t.after(() => rm(out, { recursive: true, force: true }));
    const payload = scientific();
    place(payload);
    assert.ok(JSON.stringify(payload).includes(MARK));
    // A autorização cobre o conteúdo exato: só a barreira de fonte e estrutura pode recusar.
    const p = policy(payload);
    assert.ok(!rules(payload, p).includes('AUTHORIZATION'));
    await assert.rejects(publishAtlas({ root, out, payload, policy: p }), error => {
      assert.ok(!String(error.stack).includes(MARK), 'a mensagem não repete o conteúdo');
      return true;
    });
    assert.deepEqual(readdirSync(out), []);
  });
}

test('direito ausente, condicional, revogado, ambíguo ou sem evidência bloqueia', () => {
  const payload = scientific(), base = policy(payload);
  const withValues = change => ({ ...base, decisions: base.decisions.flatMap(d => d.id === 'aberta--ed-a--values' ? change(d) : [d]) });
  assert.deepEqual(rules(payload, base), []);
  for (const change of [() => [], d => [{ ...d, estado: 'verified_conditional' }], d => [{ ...d, estado: 'restricted', redistribution_allowed: false }],
    d => [{ ...d, redistribution_allowed: 'conditional' }], d => [{ ...d, redistribution_allowed: null }], d => [{ ...d, commercial_use_allowed: false }],
    d => [{ ...d, commercial_use_allowed: 'conditional' }], d => [{ ...d, derivatives_allowed: false }], d => [d, { ...d, id: 'outra' }],
    d => [{ ...d, license_id: null }], d => [{ ...d, license_url: null }], d => [{ ...d, evidence_url: null }], d => [{ ...d, verified_at: null }],
    // Sem saber se a fonte exige crédito, a edição não sai.
    d => [{ ...d, attribution_required: null }], d => [{ ...d, attribution_required: 'conditional' }]]) {
    assert.ok(rules(payload, withValues(change)).some(r=>['RIGHTS','POLICY'].includes(r)));
  }
  assert.ok(rules(payload, { ...base, editions: base.editions.map(e => ({ ...e, edition_identified: false })) }).includes('EDITION'));
  const shared = SHARED_COMPONENTS[0];
  assert.ok(rules(payload,{...base,editions:base.editions.filter(e=>e.source_id!==shared.source_id)}).includes('EDITION'));
  assert.ok(rules(payload, { ...base, decisions: base.decisions.filter(d => d.source_id !== shared.source_id) }).includes('RIGHTS'));
});

test('o percentual publicado ao lado do valor calculado só entra como número', () => {
  const payload = scientific(), [cell] = Object.values(payload.resources.flatMap(r => r.stages)[0].values);
  cell.published_value = 100.004;
  assert.deepEqual(rules(payload, policy(payload)), []);
  for (const value of ['100,004', MARK, true, { value: 1 }]) {
    cell.published_value = value;
    assert.deepEqual(rules(payload, policy(payload)), ['UNDECLARED'], typeof value);
  }
});

test('direito verificado não basta: a autorização vale para um conteúdo e um destino', () => {
  const payload = scientific(), base = policy(payload);
  assert.ok(rules(payload, { ...base, authorizations: [] }).includes('AUTHORIZATION'));
  assert.ok(rules(payload, { ...base, target: 'zenodo' }).includes('POLICY'));
  assert.ok(rules(payload, { ...base, authorizations: [{ ...base.authorizations[0], decided_by: ' ' }] }).includes('POLICY'));
  assert.ok(rules(payload, { ...base, authorizations: [{ ...base.authorizations[0], rights_ids: [] }] }).includes('AUTHORIZATION'));
  assert.ok(rules(payload, { ...base, authorizations: [{ ...base.authorizations[0], release_id: 'outra' }] }).includes('AUTHORIZATION'));
  const changed = clone(payload); changed.nationalDetails.BRA[0].value += 1;
  assert.ok(rules(changed, base).includes('AUTHORIZATION'));
  assert.ok(rules(payload).includes('POLICY'));
});

test('atribuição exigida precisa estar na edição', () => {
  const payload = scientific();
  // Cada parte do crédito é exigida sozinha.
  for (const part of [{ publisher: null }, { title: ' ' }, { url: null }, { license_id: 'OUTRA' }]) {
    const partial = clone(payload); Object.assign(partial.sourceRegistry[0], part);
    assert.deepEqual([...new Set(rules(partial, policy(partial)))], ['ATTRIBUTION'], JSON.stringify(part));
  }
  payload.sourceRegistry[0].license_url = 'https://outra.invalid/';
  assert.ok(rules(payload, policy(payload)).includes('ATTRIBUTION'));
  payload.sourceRegistry = [];
  assert.ok(rules(payload, policy(payload)).includes('ATTRIBUTION'));
});

test('HTML com conteúdo diferente do aprovado é recusado', async () => {
  const html = await renderAtlas({ root, payload: demo });
  assert.doesNotThrow(() => assertOutput(html, demo));
  const other = clone(demo); other.nationalDetails.BRA[0].value = 1;
  assert.throws(() => assertOutput(html, other));
  assert.throws(() => assertOutput(html + '<script>window.__ATLAS_DATA__={};</script>', demo));
  assert.throws(() => assertOutput('', demo));
});

// Registros reais: só metadados, sem valores.
const inventory = json('docs/licensing/source-rights.json');
const editions = json('docs/licensing/source-editions.json');
const rights = json('docs/licensing/component-rights.json');
const authorizations = json('docs/licensing/release-authorizations.json');
const sharedEditions = json('docs/licensing/shared-editions.json');
const keyOf = x => JSON.stringify([x.source_id, x.edition_id]);

test('as 57 fontes, os sete produtos, as fontes da DATA-02 e da DATA-03 e a troca da decisão 36 e os registros das decisões 25 e 32 estão conciliados por edição', () => {
  assert.equal(inventory.length, 75);
  assert.equal(new Set(inventory.map(x => x.id)).size, 75);
  assert.deepEqual(new Set(editions.map(e => e.inventory_id)), new Set(inventory.map(x => x.id)));
  assert.equal(new Set(editions.map(keyOf)).size, editions.length);
  assert.ok(editions.every(e => e.source_id === e.inventory_id.toLowerCase()));
  const layers = editions.flatMap(e => e.uses).filter(u => u.where.includes('/'));
  const national = json('fixtures/resource-schema.json').flatMap(r => r.stages.filter(s => s.stage_type !== 'industrial_points').map(s => `${r.id}/${s.id}`));
  assert.deepEqual(layers.map(l => l.where).sort(), national.sort());
  assert.equal(layers.reduce((n, l) => n + l.records, 0), 1111); // Registros com valor no acervo b5b7952.
});

test('cada componente em uso tem uma única decisão, conforme ao esquema de direitos', () => {
  const schema = json('schemas/packages/0.1.0/rights.schema.json').items;
  for (const r of rights) {
    assert.deepEqual(Object.keys(r).sort(), [...schema.required].sort(), r.id);
    for (const f of ['id', 'source_id', 'edition_id', 'component']) assert.match(r[f], new RegExp(schema.properties[f].pattern));
    assert.ok(schema.properties.estado.enum.includes(r.estado));
  }
  assert.equal(new Set(rights.map(r => r.id)).size, rights.length);
  const triple = r => JSON.stringify([r.source_id, r.edition_id, r.component]);
  assert.equal(new Set(rights.map(triple)).size, rights.length);
  const used = editions.flatMap(e => [...new Set(e.uses.map(u => u.component))].map(component => triple({ ...e, component })));
  const shared = SHARED_COMPONENTS.map(triple);
  // Os direitos de dezembro foram aprovados antes da primeira utilização da edição.
  const prepared = triple({ source_id: 'usda-fas-cotton-wmt', edition_id: 'ed-2026-12', component: 'values' });
  // A exceção sai quando a edição entrar em uso.
  assert.ok(!used.includes(prepared));
  assert.deepEqual(rights.map(triple).sort(), [...used, ...shared, prepared].sort());
});

test('a decisão do componente nunca é mais permissiva que o inventário', () => {
  const rank = ['verified_open', 'verified_conditional', 'pending_review', 'reference_only', 'restricted', 'incompatible'];
  const bySource = new Map(inventory.map(x => [x.id.toLowerCase(), x]));
  for (const r of rights) {
    const source = bySource.get(r.source_id);
    if (!source) continue;
    assert.ok(rank.indexOf(r.estado) >= rank.indexOf(source.estado), r.id);
    if (r.redistribution_allowed === true) assert.equal(source.redistribution_allowed, true, r.id);
  }
});

// O registro só cresce com a decisão do responsável, por PR. O teste confere a forma de cada linha, e a barreira, o conteúdo.
const released = id => existsSync(new URL(`../packages/releases/${id}/index.json`, import.meta.url)) ||
  existsSync(new URL('../packages/withdrawals.json', import.meta.url)) && json('packages/withdrawals.json').some(w => w.release_id === id);
// `data_sha256` é obrigatório na web e só aparece em `html` na linha do arquivo único com os dados de uma edição (#92).
function lineErrors(line, known = released) {
  const digests = ['payload_sha256', 'assets_sha256', 'html_sha256', ...(line.target === 'web' || Object.hasOwn(line, 'data_sha256') ? ['data_sha256'] : [])];
  // `use` só aparece na autorização web de edição não comercial (#8).
  const fields = ['release_id', 'target', 'rights_ids', 'decided_by', 'decided_at', ...digests, ...(line.target === 'web' && line.use === 'noncommercial' ? ['use'] : [])], day = new Date(line.decided_at);
  return [
    JSON.stringify(Object.keys(line).sort()) !== JSON.stringify(fields.sort()) && 'campos',
    !['web', 'html'].includes(line.target) && 'destino',
    !digests.every(k => /^[a-f0-9]{64}$/.test(line[k])) && 'resumos',
    !line.decided_by?.trim?.() && 'responsável',
    !(Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === line.decided_at) && 'data',
    !(line.rights_ids?.length && new Set(line.rights_ids).size === line.rights_ids.length && line.rights_ids.every(id => rights.some(r => r.id === id))) && 'direitos',
    !(/^[a-z][a-z0-9_-]*$/.test(line.release_id) && known(line.release_id)) && 'edição'
  ].filter(Boolean);
}

test('cada autorização registrada tem responsável, data, resumos, direitos e edição conhecidos', () => {
  authorizations.forEach((line, i) => assert.deepEqual(lineErrors(line), [], `linha ${i + 1}`));
  assert.equal(new Set(authorizations.map(line => JSON.stringify(line))).size, authorizations.length, 'linha repetida');
  const h = 'a'.repeat(64), good = { release_id: 'inventada', target: 'web', data_sha256: h, payload_sha256: h, assets_sha256: h, html_sha256: h,
    rights_ids: [rights[0].id], decided_by: 'Pessoa fictícia', decided_at: '2027-01-05' }, known = id => id === 'inventada';
  assert.deepEqual(lineErrors(good, known), []);
  assert.deepEqual(lineErrors({ ...good, use: 'noncommercial' }, known), []);
  const { data_sha256, ...portable } = { ...good, target: 'html' };
  assert.deepEqual(lineErrors(portable, known), []);
  assert.deepEqual(lineErrors({ ...good, target: 'html' }, known), []);
  assert.deepEqual(lineErrors({ ...good, target: 'html', data_sha256: 'x' }, known), ['resumos']);
  assert.deepEqual(lineErrors({ ...portable, target: 'web' }, known), ['campos', 'resumos']);
  for (const line of [{ ...good, use: 'open' }, { ...good, use: null }, { ...portable, use: 'noncommercial' }]) assert.deepEqual(lineErrors(line, known), ['campos']);
  const { decided_by, ...draft } = good;
  assert.ok(lineErrors(draft, known).includes('responsável'));
  for (const [change, error] of [[{ nota: 'x' }, 'campos'], [{ target: 'outro' }, 'destino'], [{ html_sha256: 'x' }, 'resumos'], [{ decided_by: ' ' }, 'responsável'],
    [{ decided_at: '2027-02-30' }, 'data'], [{ rights_ids: [] }, 'direitos'], [{ rights_ids: ['desconhecido'] }, 'direitos'], [{ release_id: 'outra' }, 'edição']]) {
    assert.ok(lineErrors({ ...good, ...change }, known).includes(error), error);
  }
  assert.ok(lineErrors({ ...good, release_id: '../releases/inventada' }, () => true).includes('edição'), 'caminho');
});

test('os registros reais são legíveis pela barreira e não liberam outro conteúdo', () => {
  // Cada destino só lê as próprias linhas.
  const own = authorizations.filter(a => a.target === 'html');
  // Os registros reais devem ser legíveis pela própria barreira, sem liberação implícita.
  const payload=scientific();
  assert.deepEqual(new Set(sharedEditions.map(keyOf)),new Set(SHARED_COMPONENTS.map(keyOf)));
  // Os componentes compartilhados têm edição e decisão (decisão 40). Isso não libera os dados nem autoriza edição alguma.
  assert.deepEqual(sharedEditions.filter(e=>e.edition_identified).map(e=>e.source_id),['mapa-base','icones-recursos','modatlas',
    'fonte-wdxl-lubrifont','fonte-saira','fonte-saira-condensed','fonte-saira-extra-condensed','fonte-ubuntu-mono','unicode-cldr']);
  const found=rules(payload,{decisions:rights,editions:[...editions,...sharedEditions],authorizations:own,target:'html'});
  assert.ok(!found.includes('POLICY'),JSON.stringify(found));
  assert.ok(found.includes('RIGHTS')&&found.includes('AUTHORIZATION'));
  const blocked=checkPayload(payload,{decisions:rights,editions:[...editions,...sharedEditions],authorizations:own,target:'html'});
  const about=at=>blocked.filter(e=>e.at.startsWith(at)).map(e=>e.rule);
  // Sem crédito na página, só o mapa passa: em domínio público, ele o dispensa.
  for(const {source_id,component} of SHARED_COMPONENTS)assert.deepEqual(about(`${source_id}.${component}`),component==='geometry'?[]:['ATTRIBUTION'],source_id);
});

test('decisão 40: sem uso comercial, só os textos do ModAtlas passam, e só em CC BY-NC-SA 4.0', () => {
  const payload = scientific(), base = policy(payload);
  const nc = { license_id: 'CC-BY-NC-SA-4.0', license_url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/', commercial_use_allowed: false };
  const blocked = (id, change) => checkPayload(payload, { ...base, decisions: base.decisions.map(d => d.id === id ? { ...d, ...change } : d) }).map(e => e.rule);
  assert.deepEqual(blocked('modatlas--editorial', nc), []);
  for (const change of [{ license_id: 'CC-BY-NC-4.0' }, { license_url: 'https://outra.invalid/' }, { license_id: null }, { commercial_use_allowed: null }, { commercial_use_allowed: 'conditional' }, { derivatives_allowed: false },
    { redistribution_allowed: false }, { estado: 'verified_conditional' }, { evidence_url: null }, { verified_at: null }]) {
    assert.ok(blocked('modatlas--editorial', { ...nc, ...change }).includes('RIGHTS'), JSON.stringify(change));
  }
  for (const d of base.decisions.filter(d => d.id !== 'modatlas--editorial' && d.source_id !== 'fechada' && d.component !== 'audit')) assert.ok(blocked(d.id, nc).includes('RIGHTS'), d.id);
  const twice = { ...base, decisions: base.decisions.flatMap(d => d.id === 'modatlas--editorial' ? [{ ...d, ...nc }, { ...d, ...nc, id: 'outra' }] : [d]) };
  assert.ok(rules(payload, twice).includes('POLICY'));
});

test('textos e código do ModAtlas têm um crédito para cada licença, e outra fonte só pode ter um', () => {
  const payload = scientific(), base = policy(payload), own = license_id => ({ ...reference('modatlas'), edition_id: 'ed-atual', license_id });
  const decisions = base.decisions.map(d => (d.source_id === 'modatlas' ? { ...d, license_id: 'LICENCA-' + d.component.toUpperCase(), attribution_required: true } : d));
  const found = (...credits) => {
    const page = clone(payload); page.sourceRegistry.push(...credits);
    return checkPayload(page, { ...policy(page), decisions }).map(e => `${e.rule} ${e.at}`);
  };
  assert.deepEqual(found(own('LICENCA-EDITORIAL'), own('LICENCA-CODE')), []);
  assert.deepEqual(found(own('LICENCA-EDITORIAL')), ['ATTRIBUTION modatlas.code']);
  assert.deepEqual(found(own('LICENCA-EDITORIAL'), own('LICENCA-CODE'), own('LICENCA-CODE')), ['ATTRIBUTION sourceRegistry']);
  const both = [own('LICENCA-EDITORIAL'), own('LICENCA-CODE')];
  for (const extra of [own('CC0-1.0'), own(null), { id: 'modatlas', edition_id: 'ed-atual' }, { ...own('LICENCA-CODE'), license_url: 'https://outra.invalid/' }]) {
    assert.ok(found(...both, extra).some(e => /^ATTRIBUTION sourceRegistry/.test(e)), JSON.stringify(extra));
  }
  // O do mapa é voluntário, mas também precisa ser o da decisão.
  const map = { ...reference('mapa-base'), edition_id: 'ed-atual' };
  assert.deepEqual(found(...both, map), []);
  for (const change of [{ license_id: 'CC-BY-NC-4.0' }, { license_url: 'https://outra.invalid/' }]) assert.deepEqual(found(...both, { ...map, ...change }), ['ATTRIBUTION sourceRegistry[4]']);
  assert.ok(found(own('LICENCA-EDITORIAL'), own('LICENCA-CODE'), { ...reference('aberta'), license_id: 'OUTRA' }).includes('ATTRIBUTION sourceRegistry'));
});

test('edição científica sem decisão sobre uma fonte tipográfica é recusada', () => {
  const payload = scientific(), base = policy(payload);
  const fontComponents = SHARED_COMPONENTS.filter(c => c.component === 'font');
  assert.equal(fontComponents.length, 5);
  for (const { source_id } of fontComponents) {
    const without = base.decisions.filter(d => d.source_id !== source_id);
    const pending = base.decisions.map(d => d.source_id === source_id ? { ...d, estado: 'pending_review', redistribution_allowed: null } : d);
    for (const decisions of [without, pending]) {
      const found = checkPayload(payload, { ...base, decisions }).filter(e => e.rule === 'RIGHTS');
      assert.deepEqual(found.map(e => e.at), [`${source_id}.font`]);
    }
  }
  assert.deepEqual(checkPayload(demo), []);
});

test('edição ausente, datas impossíveis, política duplicada e destino diferente são recusados',()=>{
  const payload=scientific(), base=policy(payload);
  const missing=clone(payload);delete missing.resources[0].stages[0].source.edition_id;
  assert.ok(rules(missing,policy(missing)).includes('EDITION'));
  const shared=clone(payload);shared.resources[0].stages[0].source={source_id:'modatlas',edition_id:'ed-atual'};
  const extra=policy(shared);extra.decisions.push(decision('modatlas','values',{edition_id:'ed-atual',id:'modatlas-values'}));
  extra.authorizations[0].rights_ids.push('modatlas-values');
  extra.editions=extra.editions.filter(e=>e.source_id!=='modatlas');
  assert.ok(rules(shared,extra).includes('EDITION'));
  for(const date of ['sem data','2026-02-31']){
    const bad=clone(base);bad.decisions[0].verified_at=date;
    assert.ok(rules(payload,bad).includes('POLICY'));
  }
  const bad=clone(base);bad.authorizations[0].decided_at='2026-02-31';
  assert.ok(rules(payload,bad).includes('POLICY'));
  assert.ok(rules(payload,{...base,editions:[...base.editions,base.editions[0]]}).includes('POLICY'));
  assert.ok(rules(payload,{...base,target:'zenodo',authorizations:base.authorizations.map(a=>({...a,target:'zenodo'}))}).includes('POLICY'));
  const coordinate=clone(payload),entry=coordinate.industrialEvidence.entries[0];
  for(const k of ['latitude','longitude','coordinate_basis','coordinate_precision','coordinate_source_id'])delete entry[k];
  assert.ok(rules(coordinate,policy(coordinate)).includes('SOURCE_MISSING'));
});

test('referências bibliográficas podem ser citadas, demais metadados exigem direito próprio',()=>{
  const payload=scientific();payload.sourceRegistry.push(reference('fechada'));
  assert.deepEqual(rules(payload,policy(payload)),[]);
  const unidentified=policy(payload);unidentified.editions=unidentified.editions.filter(e=>e.source_id!=='fechada');
  assert.ok(rules(payload,unidentified).includes('EDITION'));
  payload.sourceRegistry[1].readiness=MARK;
  assert.ok(rules(payload,policy(payload)).includes('RIGHTS'));
  const base=policy(payload);
  base.decisions.push(decision('fechada','metadata'));
  base.authorizations[0].rights_ids.push('fechada--ed-a--metadata');
  assert.deepEqual(rules(payload,base),[]);
});

test('autorização vincula o snapshot aos ativos e a todo o HTML',async t=>{
  const payload=scientific(), p=await signedPolicy(payload);
  const before=clone(payload);
  const pending=renderAtlas({root,payload,policy:p});
  payload.globalContext.entries[0].source_id='fechada';
  p.authorizations[0].html_sha256='0'.repeat(64);
  const html=await pending;
  assert.doesNotThrow(()=>assertOutput(html,before,sha256(html)));
  assert.throws(()=>assertOutput(html+'<p>MARCADOR-EXTERNO</p>',before,sha256(html)));
  assert.ok(!html.includes('MARCADOR-EXTERNO'));
  const correct=await signedPolicy(before);
  for(const field of ['assets_sha256','html_sha256']){
    const invalid=clone(correct);invalid.authorizations[0][field]='0'.repeat(64);
    await assert.rejects(renderAtlas({root,payload:before,policy:invalid}),/AUTHORIZATION/);
  }
  const dir=await mkdtemp(path.join(tmpdir(),'modatlas-assets-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await cp(path.join(root,'src'),path.join(dir,'src'),{recursive:true});
  await cp(path.join(root,'CITATION.cff'),path.join(dir,'CITATION.cff'));
  await cp(path.join(root,'LICENSES'),path.join(dir,'LICENSES'),{recursive:true});
  await writeFile(path.join(dir,'src','app.css'),'/* marcador de ativo alterado */');
  await assert.rejects(renderAtlas({root:dir,payload:before,policy:correct}),/AUTHORIZATION/);
  // O CITATION.cff alimenta a citação na página e também está preso à autorização.
  await cp(path.join(root,'src','app.css'),path.join(dir,'src','app.css'));
  const hashesOf=async()=>prepareAtlasAuthorization({root:dir,payload:before,policy:{...correct,authorizations:[]}}), same=await hashesOf();
  await writeFile(path.join(dir,'CITATION.cff'),(await readFile(path.join(root,'CITATION.cff'),'utf8'))+'\n# marcador\n');
  const other=await hashesOf();
  assert.notEqual(other.assets_sha256,same.assets_sha256);
  assert.equal(other.html_sha256,same.html_sha256);
  const preview=await prepareAtlasAuthorization({root,payload:before,policy:{...correct,authorizations:[]}});
  assert.deepEqual(Object.keys(preview).sort(),['assets_sha256','html_sha256','payload_sha256']);
});

test('falha não promove a candidata nem substitui edição ativa; sucesso promove integralmente',async t=>{
  const out=await mkdtemp(path.join(tmpdir(),'modatlas-atomic-'));
  t.after(()=>rm(out,{recursive:true,force:true}));
  const payload=scientific(), p=await signedPolicy(payload);
  await publishAtlas({root,out,payload,policy:p});
  const original=await readFile(path.join(out,'index.html'));
  const changed=clone(payload);changed.nationalDetails.BRA[0].notes=MARK;
  await assert.rejects(publishAtlas({root,out,payload:changed,policy:p}),/AUTHORIZATION/);
  assert.deepEqual(await readFile(path.join(out,'index.html')),original);
  assert.deepEqual(readdirSync(out),['index.html']);
  await assert.rejects(publishAtlas({root:path.join(out,'sem-ativos'),out,payload,policy:p}));
  assert.deepEqual(await readFile(path.join(out,'index.html')),original);
  assert.deepEqual(readdirSync(out),['index.html']);
  changed.nationalDetails.BRA[0].notes='Segunda edição autorizada';
  const next=await signedPolicy(changed);
  await publishAtlas({root,out,payload:changed,policy:next});
  assert.equal(sha256(await readFile(path.join(out,'index.html'))),next.authorizations[0].html_sha256);
  assert.deepEqual(readdirSync(out),['index.html']);
});

test('falha na promoção remove somente a área temporária da candidata',async t=>{
  const parent=await mkdtemp(path.join(tmpdir(),'modatlas-stage-fail-'));
  const out=path.join(parent,'active');
  t.after(()=>rm(parent,{recursive:true,force:true}));
  await mkdir(path.join(out,'index.html'),{recursive:true}); // destino incompatível, força falha de rename
  const payload=scientific(), p=await signedPolicy(payload);
  await assert.rejects(publishAtlas({root,out,payload,policy:p}));
  assert.deepEqual(readdirSync(out),['index.html']);
  assert.deepEqual(readdirSync(parent),['active']);
});

test('#8: o portátil recusa a categoria não comercial, também com autorização', () => {
  const payload = scientific(), base = policy(payload);
  for (const component of ['values', 'coordinates']) {
    const decisions = base.decisions.map(d => (d.id === `aberta--ed-a--${component}` ? { ...d, estado: 'verified_noncommercial', commercial_use_allowed: false } : d));
    assert.deepEqual([...new Set(rules(payload, { ...base, decisions }))], ['RIGHTS'], component);
    assert.deepEqual(rules(payload, { ...base, decisions, authorizations: base.authorizations.map(a => ({ ...a, use: 'noncommercial' })) }), ['POLICY']);
  }
});
