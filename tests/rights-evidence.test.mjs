// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { usable } from '../src/package-release.mjs';

const read = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const files = {
  source_rights: '../docs/licensing/source-rights.json',
  component_rights: '../docs/licensing/component-rights.json',
};
const extra = await read('../docs/licensing/evidence-links.json');

function isHttpUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value) || /[\s|]/.test(value)) return false;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !!url.hostname;
  } catch { return false; }
}

test('D03: evidências individuais e complementares com IDs válidos e sem duplicação', async () => {
  assert.deepEqual(Object.keys(extra).sort(), Object.keys(files).sort());
  for (const [key, file] of Object.entries(files)) {
    const records = await read(file);
    const map = new Map(records.map(record => [record.id, record]));
    assert.equal(map.size, records.length, key);
    for (const record of records) {
      assert.ok(record.evidence_url === null || isHttpUrl(record.evidence_url), record.id);
    }
    for (const [id, links] of Object.entries(extra[key])) {
      assert.ok(map.has(id), id);
      const primary = map.get(id).evidence_url;
      assert.ok(isHttpUrl(primary), id);
      assert.ok(Array.isArray(links) && links.length > 0, id);
      assert.ok(links.every(isHttpUrl), id);
      assert.equal(new Set([primary, ...links]).size, links.length + 1, id);
    }
  }
});

test('D03: os campos de component-rights continuam no contrato D01/D02 0.1.0', async () => {
  const schema = await read('../schemas/packages/0.1.0/rights.schema.json');
  const records = await read(files.component_rights);
  assert.equal(schema.items.additionalProperties, false);
  for (const r of records) {
    // Complementos não introduzem campos em rights.json, cujo esquema é fechado.
    assert.deepEqual(Object.keys(r).sort(), [...schema.items.required].sort(), r.id);
  }
});

test('LIC-01: toda edição em uso está identificada ou tem o motivo registrado', async () => {
  const editions = await read('../docs/licensing/source-editions.json');
  const bases = ['named_edition', 'version_in_force', 'value_match', 'unresolved'];
  for (const e of editions) {
    const at = `${e.source_id}/${e.edition_id}`;
    if (e.uses.length && !e.edition_identified) assert.equal(e.identification?.basis, 'unresolved', at);
    if (!e.identification) continue;
    assert.ok(bases.includes(e.identification.basis), at);
    assert.equal(e.identification.basis === 'unresolved', !e.edition_identified, at);
    assert.ok(e.identification.note.trim() && e.identification.evidence_urls.every(isHttpUrl), at);
    assert.match(e.identification.checked_at, /^\d{4}-\d{2}-\d{2}$/);
    const check = e.identification.value_check;
    if (check) {
      const records = e.uses.filter(u => u.component === 'values').reduce((n, u) => n + u.records, 0);
      assert.ok(check.compared <= records && check.matched <= check.compared, at);
      assert.ok(check.matched === check.compared || check.note.trim(), at);
    }
  }
  const pending = editions.filter(e => e.uses.length && !e.edition_identified).map(e => e.source_id).sort();
  assert.deepEqual(pending, ['taiwan-moea-industrial-production-mmf']);
});

test('LIC-01: todo componente em uso tem decisão, nunca mais permissiva que a da fonte', async () => {
  const editions = await read('../docs/licensing/source-editions.json');
  const components = new Map((await read(files.component_rights)).map(r => [r.id, r]));
  const sources = new Map((await read(files.source_rights)).map(r => [r.id, r]));
  const rank = { restricted: 0, pending_review: 1, verified_conditional: 2, verified_open: 3 };
  for (const e of editions) for (const u of e.uses) {
    const id = `${e.source_id}--${e.edition_id}--${u.component}`;
    assert.ok(components.has(id), id);
    assert.ok(rank[components.get(id).estado] <= rank[sources.get(e.inventory_id).estado], id);
  }
});

test('LIC-01: conciliação após #83 e cobertura exata das decisões em uso', async () => {
  const sources = await read(files.source_rights);
  const components = await read(files.component_rights);
  const editions = await read('../docs/licensing/source-editions.json');
  const shared = await read('../docs/licensing/shared-editions.json');
  const counts = rows => rows.reduce((totals, { estado }) => {
    totals[estado] = (totals[estado] ?? 0) + 1;
    return totals;
  }, {});
  assert.deepEqual(counts(sources), {
    verified_open: 6, verified_conditional: 32, pending_review: 23, restricted: 14,
  });
  assert.deepEqual(counts(components), {
    verified_open: 15, verified_conditional: 29, pending_review: 14, restricted: 11,
  });
  assert.equal(sources.find(s => s.id === 'iea-gcmo-2025')?.estado, 'verified_conditional');
  const cotton = components.find(c => c.id === 'usda-fas-cotton-wmt--ed-2026-08--values');
  assert.ok(usable(cotton) && cotton.attribution_required);
  assert.equal(cotton.license_id, 'CC-BY-4.0');
  const cottonSource = sources.find(s => s.id === 'usda-fas-cotton-wmt');
  for (const field of ['estado', 'license_id', 'redistribution_allowed', 'commercial_use_allowed', 'derivatives_allowed']) {
    assert.equal(cottonSource[field], cotton[field], field);
  }
  // A decisão cobre três tabelas, e a barreira não as distingue: o limite precisa estar escrito na fonte e no componente.
  for (const text of [cotton.notes, cottonSource.notas_e_inferencia]) {
    assert.match(text, /Cobre só os valores .*06A .*02 .*01 .*O resto da circular fica fora/);
  }
  const cottonEdition = editions.find(e => e.source_id === cotton.source_id && e.edition_id === cotton.edition_id);
  assert.deepEqual(cottonEdition.uses.map(use => [use.where, use.records]), [
    ['algodao/producao', 64], ['algodao/mill-use', 10], ['algodao/exportacao', 7],
  ]);
  assert.deepEqual(new Set(editions.map(e => e.inventory_id)), new Set(sources.map(s => s.id)));
  const used = editions.filter(e => e.uses.length);
  const active = new Set(used.map(e => e.inventory_id));
  assert.equal(sources.filter(s => s.estado === 'pending_review' && active.has(s.id)).length, 9);
  assert.ok(!active.has('owid-electricity-mix') && !active.has('cobalt-institute-market-report'));

  const expected = new Set(used.flatMap(e =>
    e.uses.map(u => [e.source_id, e.edition_id, u.component].join('--'))));
  assert.equal(expected.size, 58);
  const assets = new Map([
    ['mapa-base', ['geometry']], ['icones-recursos', ['icons']], ['modatlas', ['editorial', 'code']], ['unicode-cldr', ['names']],
    ...['wdxl-lubrifont', 'saira', 'saira-condensed', 'saira-extra-condensed', 'ubuntu-mono']
      .map(family => [`fonte-${family}`, ['font']]),
  ]);
  assert.deepEqual(shared.map(e => e.source_id).sort(), [...assets.keys()].sort());
  for (const e of shared) for (const component of assets.get(e.source_id)) {
    expected.add([e.source_id, e.edition_id, component].join('--'));
  }
  // Decisões 25 e 32: em uso no acervo, sem liberar a fonte. O risco aceito na 25 não abre o componente,
  // e a 32 cobre só o petróleo bruto.
  const decided = { 'usgs-myb-cobalt-2023--ed-2023--values': 'pending_review',
    'eia-international-crude-oil--ed-2026-12-18--values': 'verified_conditional' };
  for (const [id, estado] of Object.entries(decided)) {
    assert.equal(components.find(c => c.id === id)?.estado, estado, id);
    assert.ok(!usable(components.find(c => c.id === id)), id);
    assert.ok(expected.has(id), id);
  }
  const records = id => editions.find(e => e.source_id === id).uses.map(u => [u.where, u.records]);
  assert.deepEqual(records('usgs-myb-cobalt-2023'), [['cobalto/refino', 15]]);
  assert.deepEqual(records('eia-international-crude-oil'), [['petroleo/producao', 97]]);
  // Permissão não verificada no cobalto, e condicional no petróleo: na fonte e no componente.
  for (const [prefix, value] of [['usgs-myb-cobalt-2023', null], ['eia-international-crude-oil', 'conditional']]) {
    for (const record of [sources.find(s => s.id === prefix), components.find(c => c.source_id === prefix)]) {
      for (const flag of ['redistribution_allowed', 'commercial_use_allowed', 'derivatives_allowed']) {
        assert.equal(record[flag], value, `${record.id} ${flag}`);
      }
    }
  }
  // Mineração do USGS, 31/12/2026: aberta, com os 68 valores. O refino de cobalto, de outra fonte, não muda.
  for (const record of [sources.find(s => s.id === 'usgs-mcs-2026'), components.find(c => c.source_id === 'usgs-mcs-2026')]) {
    assert.ok(usable(record), record.id);
    assert.equal(record.license_id, 'CC0-1.0');
  }
  assert.equal(editions.find(e => e.source_id === 'usgs-mcs-2026').uses.reduce((sum, u) => sum + u.records, 0), 68);
  // Dezembro tem decisão própria e ainda não consta em uma edição em uso.
  const decemberId = 'usda-fas-cotton-wmt--ed-2026-12--values';
  const december = components.find(c => c.id === decemberId);
  assert.ok(usable(december) && december.attribution_required);
  assert.equal(december.license_id, 'CC-BY-4.0');
  assert.match(december.notes, /Cobre só os valores .*06A .*02 .*01 .*PDF integral, textos e gráficos ficam fora/);
  const decemberEdition = editions.find(e => e.source_id === december.source_id && e.edition_id === december.edition_id);
  assert.deepEqual(decemberEdition.uses, []);
  expected.add(decemberId);
  assert.deepEqual(components.map(c => c.id).sort(), [...expected].sort());
});

test('LIC-01: cada fonte em revisão tem o motivo do bloqueio na auditoria, e só elas', async () => {
  const audit = await readFile(new URL('../docs/AUDITORIA-FONTES.md', import.meta.url), 'utf8');
  const section = audit.split('## Bloqueio de cada fonte em revisão')[1].split('\n## ')[0];
  const rows = [...section.matchAll(/^\| `([^`]+)` \|([^|]+)\|([^|]+)\|([^|]+)\|$/gm)];
  assert.equal(rows.length, section.split('\n').filter(line => /^\| (?!Fonte )/.test(line)).length, 'linha fora do formato');
  const pending = (await read(files.source_rights)).filter(s => s.estado === 'pending_review').map(s => s.id);
  assert.deepEqual(rows.map(r => r[1]).sort(), pending.sort());
  const editions = await read('../docs/licensing/source-editions.json');
  for (const [, id, use, reason, exit] of rows) {
    const uses = editions.filter(e => e.inventory_id === id).flatMap(e => e.uses);
    assert.equal(use.trim(), !uses.length ? 'não' : uses.every(u => u.component === 'audit') ? 'só auditoria' : 'sim', id);
    assert.ok(reason.trim() && exit.trim(), id);
  }
});
