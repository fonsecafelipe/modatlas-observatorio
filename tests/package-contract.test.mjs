// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Contrato 0.2.0 (decisão 14): estado científico, endereço real e razão entre duas medidas. Só exemplos inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDraft, generateRelease } from '../src/package-store.mjs';
import { validatePackages } from '../src/package-validation.mjs';
import { methodFactorMatches } from '../src/units.mjs';
import { checkScientificPackages, MAX_PACKAGE_BYTES } from '../src/scientific-packages.mjs';
import { checkImmutability } from '../src/package-immutability.mjs';

const semanticOnly = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit']).status !== 0 && !process.env.CI;
const schemas = semanticOnly ? { checkSchemas: () => [] } : {};
const needsSchema = { skip: semanticOnly && 'requer PowerShell 7.4+ (pwsh)' };
const refused = rule => e => e.code === 'INVALID' && e.errors.some(x => x.rule === rule);

const SOURCE = 'fonte-inventada', EDITION = 'ed-1';
const row = (id, original_value, extra = {}) => ({ series_id: 'demo-parcela', source_id: SOURCE, edition_id: EDITION,
  entity: { kind: 'territory', id }, start: '2025-01-01', end: '2025-12-31', dimensions: {}, original_value, original_unit: '%',
  status: 'reported', flag: null, reason: null, origin: 'reported', revision_state: 'unspecified', transformation: null,
  correction: null, evidence_id: null, ...extra });
const operands = (numerator, denominator, unit = 'TWh') => ({
  numerator: { indicator: 'Geração renovável', value: numerator, unit }, denominator: { indicator: 'Geração total', value: denominator, unit } });
const ratio = (value, ops) => ({ evidence_id: 'razao-conferida', transformation: { method_id: 'razao', version: '1.0.0', value, operands: ops } });

// Edição científica exige a seleção de camadas (desde o contrato 0.3.0). A fictícia continua dispensada.
const SELECTION = { selections: [{ id: 'parcela', label: 'Parcela', as: 'table', series_id: 'demo-parcela', source_id: SOURCE, edition_id: EDITION,
  dimensions: {}, period: { mode: 'common', start: '2025-01-01', end: '2025-12-31' } }], publishers: [],
credits: [{ source_id: SOURCE, edition_id: EDITION, component: 'values', text: 'Crédito inventado.',
  notes: [{ series_id: 'demo-parcela', text: 'Na parcela inventada, um valor é calculado pelo ModAtlas.' }] }] };

function draft(t, { state = 'scientific', url = 'https://dados.example.org/serie', edit = () => {}, control = {}, id = 'demo-energia' } = {}) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-contrato-')), dir = path.join(base, 'draft'), root = path.join(base, 'packages');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(dir); mkdirSync(root);
  const files = {
    series: [{ series_id: 'demo-parcela', theme_id: 'eletricidade', indicator_id: 'demo_renewable_share', definition_version: '1.0.0',
      product: 'Eletricidade', process: 'Geração', unit: '%', basis: 'Parcela da geração', universe: 'Territórios inventados',
      frequency: 'annual', calendar: 'civil', dimensions: [], operations: [{ operation: 'table', allowed: true, reason: 'Ensaio' }] }],
    sources: [{ source_id: SOURCE, edition_id: EDITION, product_id: 'produto', publisher: 'Instituto inventado', role: 'canonical', url,
      accessed_at: '2026-12-22', locator: 'Tabela inventada', coverage: 'Dois territórios', rights: [{ component: 'values', rights_id: 'direito' }] }],
    observations: [row('XAA', 40), row('XAB', 100.004, ratio(100, operands(42, 42)))],
    entities: ['XAA', 'XAB'].map(e => ({ kind: 'territory', id: e, name: 'Território ' + e, mappable: true })),
    methods: [{ method_id: 'razao', version: '1.0.0', operation: 'ratio', factor: 100, input_unit: 'TWh', output_unit: '%', precision: 3, tolerance: 0, missing: 'propagate_null' }],
    evidence: [{ evidence_id: 'razao-conferida', source_id: SOURCE, edition_id: EDITION, theme_id: 'eletricidade', series_id: 'demo-parcela',
      decision: 'supports_value', reason: 'As duas medidas são iguais na fonte inventada.' }]
  };
  edit(files);
  for (const [name, rows] of Object.entries(files)) writeFileSync(path.join(dir, name + '.json'), JSON.stringify(rows, null, 2) + '\n');
  for (const name of ['README.md', 'CHANGELOG.md']) writeFileSync(path.join(dir, name), 'Exemplo inventado.\n');
  writeFileSync(path.join(dir, 'draft.json'), JSON.stringify({ package_id: id, version: '1.0.0', contract_version: '0.2.0', state,
    history: { debut_reason: 'Ensaio' }, maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-12-01', ...control }));
  writeFileSync(path.join(root, 'rights.json'), JSON.stringify([{ id: 'direito', source_id: SOURCE, edition_id: EDITION, component: 'values',
    estado: 'pending_review', license_id: null, license_url: null, verified_at: null, redistribution_allowed: null, commercial_use_allowed: null,
    derivatives_allowed: null, attribution_required: null, evidence_url: null, notes: 'Ensaio' }]));
  const generate = (options = { allowScientific: true }) => generateRelease({ root, activeFile: path.join(base, 'maintenance/active.json'),
    release_id: 'ensaio', drafts: [dir], reason: 'Ensaio', date: '2026-12-22',
    selection: state === 'scientific' ? SELECTION : null, validation: { ...schemas, ...options } });
  return { base, root, generate };
}

test('0.2.0 aceita pacote científico com endereço real e mantém o uso bloqueado sem direito aberto', t => {
  const d = draft(t), result = d.generate();
  assert.deepEqual(result.blocked.map(b => b.components), [1]);
  const read = f => JSON.parse(readFileSync(path.join(d.root, f)));
  assert.equal(read('demo-energia/1.0.0/manifest.json').state, 'scientific');
  assert.equal(read('releases/ensaio/index.json').contract_version, '0.4.0');
});

test('0.2.0 recusa pacote científico onde ele não foi liberado, como neste repositório', t => {
  const d = draft(t);
  assert.throws(() => d.generate({}), refused('STATE'));
});

test('0.2.0 separa endereço fictício de endereço real', t => {
  // Só a regra semântica: com o motor completo, o esquema já recusa o ftp antes dela.
  for (const options of [{ url: 'https://fonte.invalid/x' }, { url: 'https://fonte.invalid./x' }, { url: 'ftp://dados.example.org/x' }, { state: 'synthetic' }]) {
    assert.throws(() => draft(t, options).generate({ allowScientific: true, checkSchemas: () => [] }), refused('SOURCE_URL'), JSON.stringify(options));
  }
  draft(t, { state: 'synthetic', url: 'https://fonte.invalid/x' }).generate({});
});

test('0.2.0 recalcula a razão e preserva o valor original', t => {
  const d = draft(t);
  d.generate();
  const saved = JSON.parse(readFileSync(path.join(d.root, 'demo-energia/1.0.0/observations.json')))[1];
  assert.equal(saved.original_value, 100.004);
  assert.equal(saved.transformation.value, 100);
  // 1 ÷ 3 × 100, com três casas.
  draft(t, { edit: f => { f.observations[1] = row('XAB', 33.3, ratio(33.333, operands(1, 3))); } }).generate();
});

test('0.2.0 recusa razão errada, incompleta, sem evidência ou com unidades diferentes', t => {
  const cases = [
    ['CONVERSION', r => { r.transformation.value = 99; }],
    ['CONVERSION', r => { r.transformation.operands.denominator.value = 0; }],
    ['CONVERSION', r => { r.transformation.operands.numerator.value = -1; }],
    ['CONVERSION', r => { delete r.transformation.operands; }],
    ['UNIT', r => { r.transformation.operands.numerator.unit = 'GWh'; }],
    ['UNIT', r => { r.original_unit = 'TWh'; }],
    ['EVIDENCE', r => { r.evidence_id = null; }]
  ];
  for (const [rule, change] of cases) {
    const d = draft(t, { edit: f => change(f.observations[1]) });
    assert.throws(() => d.generate({ allowScientific: true, checkSchemas: () => [] }), refused(rule), rule + ' ' + change);
  }
});

test('0.2.0 não aceita as duas medidas numa conversão simples', t => {
  const d = draft(t, { edit: f => { f.methods[0].operation = 'multiply'; } });
  assert.throws(() => d.generate({ allowScientific: true, checkSchemas: () => [] }), refused('CONVERSION'));
});

test('0.2.0 mantém estado e contrato na próxima versão e não mistura dados fictícios e científicos', t => {
  const d = draft(t);
  d.generate();
  const next = path.join(d.base, 'next');
  createDraft(d.root, { package_id: 'demo-energia', version: '1.1.0', target: next });
  const control = JSON.parse(readFileSync(path.join(next, 'draft.json')));
  assert.deepEqual([control.contract_version, control.state], ['0.2.0', 'scientific']);
  control.state = 'synthetic';
  writeFileSync(path.join(next, 'draft.json'), JSON.stringify(control));
  assert.throws(() => generateRelease({ root: d.root, activeFile: path.join(d.base, 'maintenance/active.json'), release_id: 'ensaio-2',
    drafts: [next], selection: SELECTION, reason: 'Ensaio', date: '2026-12-22', validation: { ...schemas, allowScientific: true } }), refused('STATE'));
});

test('0.1.0 continua recusando estado científico e razão', needsSchema, t => {
  const old = { contract_version: '0.1.0' };
  assert.throws(() => draft(t, { control: old }).generate(), refused('SCHEMA'));
  assert.throws(() => draft(t, { control: old, state: 'synthetic', url: 'https://fonte.invalid/x' }).generate(), refused('SCHEMA'));
});

test('esquema 0.2.0 recusa endereço que não seja http ou https', needsSchema, t => {
  assert.throws(() => draft(t, { url: 'ftp://dados.example.org/x' }).generate(), refused('SCHEMA'));
});

test('contrato desconhecido é recusado', t => {
  assert.throws(() => draft(t, { control: { contract_version: '9.9.9' } }).generate(), refused('CONTRACT'));
});

test('razão percentual exige fator 100', () => {
  const method = { operation: 'ratio', input_unit: 'TWh', output_unit: '%', factor: 100 };
  assert.equal(methodFactorMatches(method), true);
  assert.equal(methodFactorMatches({ ...method, factor: 1 }), false);
  assert.equal(methodFactorMatches({ ...method, output_unit: 'kg/kWh' }), null);
});

test('os exemplos fictícios deste repositório seguem válidos no 0.1.0', () => {
  const result = validatePackages(path.resolve(import.meta.dirname, '../fixtures/packages'), schemas);
  assert.deepEqual(result.errors, []);
});

const OPEN = { id: 'direito', source_id: SOURCE, edition_id: EDITION, component: 'values', estado: 'verified_open',
  redistribution_allowed: true, commercial_use_allowed: true, derivatives_allowed: true };
const KNOWN = [{ source_id: SOURCE, edition_id: EDITION, edition_identified: true }];
const rules = (d, rights = [OPEN], editions = KNOWN) =>
  checkScientificPackages(d.root, { ...schemas, rights, editions }).errors.map(e => e.rule);

test('decisão 15: dados reais só entram com direito aberto e edição identificada no inventário oficial', t => {
  const d = draft(t);
  d.generate();
  assert.deepEqual(rules(d), []);
  assert.deepEqual(rules(d, []), ['RIGHTS_CLOSED']);
  for (const change of [{ estado: 'verified_conditional' }, { commercial_use_allowed: false }, { derivatives_allowed: 'conditional' }]) {
    assert.deepEqual(rules(d, [{ ...OPEN, ...change }]), ['RIGHTS_CLOSED'], JSON.stringify(change));
  }
  assert.deepEqual(rules(d, [OPEN], [{ ...KNOWN[0], edition_identified: false }]), ['EDITION']);
});

test('decisão 15: recusa pacote fictício e pacote acima do limite, e aceita a pasta ausente', t => {
  const fake = draft(t, { state: 'synthetic', url: 'https://fonte.invalid/x' });
  fake.generate({});
  assert.deepEqual(rules(fake), ['STATE']);
  const big = draft(t, { edit: f => { f.evidence[0].reason = 'a'.repeat(MAX_PACKAGE_BYTES); } });
  big.generate();
  assert.deepEqual(rules(big), ['SIZE']);
  assert.deepEqual(rules({ root: path.join(big.base, 'ausente') }), []);
});

for (const folder of ['packages', 'packages-nao-comercial']) test(`decisão 15 e #8: versão em ${folder}/ não muda, mas pode ser retirada por inteiro`, t => {
  const repo = mkdtempSync(path.join(tmpdir(), 'modatlas-imutavel-')), dir = path.join(repo, folder, 'demo/1.0.0');
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.org', ...args], { cwd: repo, encoding: 'utf8' });
  mkdirSync(dir, { recursive: true });
  for (const name of ['a.json', 'b.json']) writeFileSync(path.join(dir, name), '[]');
  git('init', '-q'); git('add', '.'); git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD').stdout.trim();
  assert.deepEqual(checkImmutability(repo, base), []);
  writeFileSync(path.join(dir, 'a.json'), '[1]');
  assert.deepEqual(checkImmutability(repo, base).map(e => e.rule), ['IMMUTABLE']);
  rmSync(path.join(dir, 'a.json'));
  assert.deepEqual(checkImmutability(repo, base).map(e => e.rule), ['IMMUTABLE']);
  rmSync(dir, { recursive: true });
  assert.deepEqual(checkImmutability(repo, base), []);
});

test('o CI extrai da base todos os módulos que as regras importam', () => {
  const at = file => new URL('../' + file, import.meta.url), workflow = readFileSync(at('.github/workflows/ci.yml'), 'utf8');
  const start = workflow.indexOf('for file in src/'), step = workflow.slice(start, workflow.indexOf('| tar -x', start));
  assert.ok(start > 0 && step.includes('git archive'));
  const extracted = new Set(step.match(/src\/[\w-]+\.mjs/g)), needed = ['src/package-validation.mjs', 'src/package-immutability.mjs', 'src/scientific-packages.mjs'];
  for (const file of needed) {
    for (const [, name] of readFileSync(at(file), 'utf8').matchAll(/from '\.\/([\w-]+\.mjs)'/g)) if (!needed.includes('src/' + name)) needed.push('src/' + name);
  }
  assert.deepEqual(needed.filter(file => !extracted.has(file)), []);
});
