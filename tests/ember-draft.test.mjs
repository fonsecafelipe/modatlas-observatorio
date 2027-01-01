// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: conversor do CSV da Ember para rascunho de pacote. O CSV e os valores são inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emberDraft, writeEmberDraft } from '../scripts/ember-draft.mjs';
import { publishedText } from '../src/ui/format.mjs';
import { packageFolder } from '../scripts/package-folders.mjs';
import { readRelease } from '../scripts/read-release.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { generateRelease } from '../src/package-store.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const HEADER = ['Area', 'ISO 3 code', 'Year', 'Area type', 'Electricity source', 'Generation (TWh)', 'Share of generation (%)', 'Emissions intensity (gCO2e/kWh)'];
// Cada área: geração total, intensidade, participação renovável e TWh renovável.
function lines(code, { total = 40, intensity = 300, share = 25, renewable = 10, year = 2025, type = 'Country or economy', name = 'Área ' + code } = {}) {
  return [[name, code, year, type, 'Total generation', total, renewable === total ? share : 100, intensity], [name, code, year, type, 'Renewables', renewable, share, '']];
}
const csv = (...areas) => Buffer.from([HEADER, ...areas.flat()].map(row => row.map(x => `"${x}"`).join(',')).join('\r\n') + '\r\n');
const FILE = csv(lines('BRA'), lines('ETH', { total: 42, renewable: 42, share: 100.004 }), lines('URY', { intensity: '' }), lines('CHL', { renewable: 0, share: 0 }), lines('PRY', { intensity: 0 }), lines('ISL', { total: 50, renewable: 50, share: 100.002 }),
  lines('MLT'), lines('SGP'), lines('XKX'), lines('ARG', { year: 2024 }), lines('', { type: 'Region', name: 'Mundo' }));
const signature = bytes => createHash('sha256').update(bytes).digest('hex');
const build = (bytes = FILE) => emberDraft({ root, csv: bytes, sha256: signature(bytes) });
const data = (draft, name) => JSON.parse(draft.files[name]);

test('só a edição conferida é aceita', async () => {
  await assert.rejects(emberDraft({ root, csv: FILE }), /não é a edição de 01\/12\/2026/);
});

test('o recorte traz 2025, sem agregados e sem os territórios à espera de autorização', async () => {
  const draft = await build();
  assert.deepEqual(data(draft, 'entities.json').map(e => e.id), ['BRA', 'CHL', 'ETH', 'ISL', 'PRY', 'URY']);
  assert.equal(data(draft, 'entities.json')[0].name, 'Brasil');
  assert.deepEqual(draft.counts, { 'eletricidade-geracao': 6, 'eletricidade-intensidade-carbono': 5, 'eletricidade-renovaveis': 6 });
  assert.deepEqual(draft.held, ['MLT', 'SGP', 'XKX']);
  const missing = data(draft, 'observations.json').filter(r => r.status === 'not_available');
  assert.deepEqual(missing.map(r => [r.entity.id, r.original_value]), [['URY', null]]);
  assert.equal(data(draft, 'draft.json').state, 'scientific');
});

test('cada medida leva o número, a unidade e as operações dela', async () => {
  const draft = await build(), rows = data(draft, 'observations.json');
  const bra = id => rows.find(r => r.entity.id === 'BRA' && r.series_id === 'eletricidade-' + id);
  assert.deepEqual(['geracao', 'intensidade-carbono', 'renovaveis'].map(id => [bra(id).original_value, bra(id).original_unit, bra(id).status]),
    [[40, 'TWh', 'reported'], [300, 'gCO₂e/kWh', 'reported'], [25, '%', 'reported']]);
  const zero = rows.find(r => r.entity.id === 'CHL' && r.series_id === 'eletricidade-renovaveis');
  assert.deepEqual([zero.status, zero.original_value, zero.evidence_id], ['reported_zero', 0, 'zero-renovaveis']);
  assert.ok(data(draft, 'evidence.json').some(e => e.evidence_id === zero.evidence_id && e.series_id === zero.series_id));
  const allowed = data(draft, 'series.json').map(s => s.operations.filter(o => o.allowed).map(o => o.operation).join(' '));
  assert.deepEqual(allowed, ['table map rank sum', 'table map rank', 'table map rank']);
});

test('a intensidade é estimativa da fonte, com evidência, e as outras medidas são reportadas', async () => {
  const draft = await build(), rows = data(draft, 'observations.json'), proofs = data(draft, 'evidence.json');
  for (const row of rows) {
    const modeled = row.series_id === 'eletricidade-intensidade-carbono' && row.original_value !== null;
    assert.equal(row.origin, modeled ? 'modeled_by_source' : 'reported', `${row.series_id} ${row.entity.id}`);
    if (modeled) assert.ok(proofs.some(p => p.evidence_id === row.evidence_id && p.series_id === row.series_id && /ciclo de vida/.test(p.reason)));
  }
  // A frase da ficha é a registrada no D07.
  const approved = readFileSync(path.join(root, 'docs/D07.md'), 'utf8');
  for (const s of data(draft, 'series.json')) assert.ok(approved.includes(`${s.product}, ${s.process}. ${s.basis}.`), s.series_id);
});

test('participação acima de 100 guarda o número publicado e leva a razão ao mapa', async () => {
  const row = data(await build(), 'observations.json').find(r => r.entity.id === 'ETH' && r.series_id === 'eletricidade-renovaveis');
  assert.equal(row.original_value, 100.004);
  assert.equal(row.transformation.value, 100);
  assert.deepEqual([row.transformation.operands.numerator.value, row.transformation.operands.denominator.value], [42, 42]);
});

test('valor fora do esperado interrompe, sem citar o número', async () => {
  for (const bad of [lines('BRA', { share: 101.5, renewable: 41 }), lines('BRA', { total: -7 }), lines('ZZZ'), [...lines('BRA'), ...lines('BRA')]]) {
    await assert.rejects(build(csv(bad)), e => !/101\.5|-7/.test(e.message));
  }
});

test('o rascunho gera edição científica válida, que o leitor abre', async t => {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-ember-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const out = path.join(base, 'ember'), draft = await writeEmberDraft(out, await build());
  const folder = packageFolder(root, { scientific: true }), packages = path.join(base, 'packages');
  mkdirSync(packages);
  const activeFile = path.join(base, 'active-release.json');
  generateRelease({ root: packages, activeFile, release_id: 'ensaio', drafts: [draft.draft], rights: folder.rights, check: folder.check,
    selection: JSON.parse(readFileSync(draft.selection, 'utf8')), reason: 'Ensaio fictício', date: '2026-12-24' });
  const files = buildArtifacts({ releases: [await readRelease(packages, 'ensaio')], rights: folder.rights(), active: 'ensaio', scientific: true });
  const reader = createReader({ state: 'scientific', fetchText: async file => files.get(file) });
  const { data: { selections } } = await reader.catalog('ensaio');
  assert.deepEqual(selections.map(s => s.stage_id), ['geracao', 'intensidade-carbono', 'renovaveis']);
  const share = selections[2], { data: { stages } } = await reader.read('ensaio', [share]);
  assert.equal(stages[0].stage.values.ETH.value, 100);
  // A razão é cálculo do atlas, sem conversão de unidade, e o percentual publicado segue para a tabela.
  const { values: { ETH, BRA }, methodology } = stages[0].stage;
  assert.deepEqual([ETH.value_origin, ETH.upstream_value_origin, ETH.published_value], ['atlas_derived', 'reported', 100.004]);
  assert.equal(BRA.published_value, undefined);
  assert.equal(methodology.derivation, 'Para Etiópia e Islândia, o valor do mapa é a razão entre duas medidas em TWh, geração renovável e geração total, calculada pelo ModAtlas. A tabela traz também o valor publicado pela fonte.');
  assert.deepEqual([methodology.conversion, methodology.original_unit], [undefined, undefined]);
  assert.equal(publishedText(ETH, stages[0].stage), '100,004 % publicado pela fonte');
  assert.equal(publishedText(BRA, stages[0].stage), '');
  const { data: { stages: [intensity] } } = await reader.read('ensaio', [selections[1]]);
  assert.equal(intensity.stage.values.BRA.value_origin, 'modeled_by_source');
  const { data: { credits } } = await reader.metadata('ensaio', share.series_id, share.source_id, share.edition_id);
  // As duas partes, juntas, são o crédito aprovado, que o README do pacote e a edição eletricidade-2025 trazem inteiro.
  const approved = JSON.parse(readFileSync(new URL('../packages/releases/eletricidade-2025/selection.json', import.meta.url), 'utf8')).credits[0].text;
  const whole = `${credits[0].text} ${credits[0].note}`;
  assert.equal(whole, approved);
  assert.ok(readFileSync(path.join(draft.draft, 'README.md'), 'utf8').includes(whole));
  for (const other of selections.slice(0, 2)) {
    assert.deepEqual((await reader.metadata('ensaio', other.series_id, other.source_id, other.edition_id)).data.credits.map(c => [c.text, c.note]), [[credits[0].text, undefined]]);
  }
});

test('o rascunho não grava por cima de outro', async t => {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-ember-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  writeFileSync(path.join(base, 'anterior.txt'), 'x');
  await assert.rejects(writeEmberDraft(base, await build()), /já existe/);
  for (const inside of ['packages/x', 'docs/x', 'local']) {
    await assert.rejects(writeEmberDraft(path.join(root, inside), await build()), /só dentro de local/, inside);
  }
});
