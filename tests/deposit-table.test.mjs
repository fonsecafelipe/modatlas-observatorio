// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Tudo aqui é fictício: países, fonte e números.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { depositTable, CREDITS } from '../scripts/deposit-table.mjs';
import { EDITION_TEXTS, COTTON_RELEASE } from '../scripts/edition-texts.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const observation = (entity, extra) => ({ series_id: 's', source_id: 'fonte', edition_id: 'ed-1', entity, start: '2025-01-01', end: '2025-12-31',
  original_value: 7, original_unit: 't', status: 'reported', origin: 'reported', transformation: null, ...extra });
const open = { id: 'fonte--ed-1--values', source_id: 'fonte', edition_id: 'ed-1', component: 'values', license_id: 'CC-BY-4.0', estado: 'verified_open',
  redistribution_allowed: true, commercial_use_allowed: true, derivatives_allowed: true };
const now = (rights = [open], withdrawals = []) => ({ rights, withdrawals });
const described = { indicador_ficticio: 'Medida fictícia.' };
const credits = { 'fonte ed-1': { title: 'Editora Fictícia, Obra Fictícia', edition: 'edição 1', note: 'Ressalva fictícia.' } };
const release = (extra = {}) => ({
  index: { release_id: 'ensaio' },
  rights: [open],
  packages: [{ package_id: 'pacote', version: '1.0.0',
    sources: [{ source_id: 'fonte', edition_id: 'ed-1', publisher: 'Editora Fictícia', url: 'https://example.invalid/', accessed_at: '2026-01-02',
      locator: 'Texto Do Projeto', rights: [{ component: 'values', rights_id: open.id }] }],
    series: [{ series_id: 's', indicator_id: 'indicador_ficticio', unit: 'mil t' }],
    entities: [{ id: 'AAA', name: 'Nome Que Não Sai' }],
    methods: [{ method_id: 'troca', version: '1.0.0', operation: 'multiply', factor: 2, input_unit: 't', output_unit: 'mil t' }],
    observations: [
      observation({ kind: 'territory', id: 'BBB' }, { origin: 'estimated_by_source', original_unit: 'mil t' }),
      observation({ kind: 'territory', id: 'AAA' }, { transformation: { method_id: 'troca', version: '1.0.0', value: 14 } }),
      observation({ kind: 'global', id: 'mundo' }, { original_value: null, status: 'not_available', original_unit: 'mil t' }),
    ] }], ...extra });
test('a tabela leva só códigos, valores e a origem deles, em ordem estável', () => {
  const { csv, readme, rows } = depositTable(release(), now(), credits, described);
  assert.equal(rows, 3);
  assert.match(readme, /- `indicador_ficticio` \(mil t\): Medida fictícia\./);
  assert.deepEqual(csv.split('\n'), [
    'indicador,codigo,inicio,fim,valor,unidade,valor_na_fonte,unidade_na_fonte,calculo,origem,situacao,fonte,edicao_da_fonte',
    'indicador_ficticio,AAA,2025-01-01,2025-12-31,14,mil t,7,t,conversao,reported,reported,fonte,ed-1',
    'indicador_ficticio,BBB,2025-01-01,2025-12-31,7,mil t,7,mil t,,estimated_by_source,reported,fonte,ed-1',
    'indicador_ficticio,mundo,2025-01-01,2025-12-31,,mil t,,mil t,,reported,not_available,fonte,ed-1',
    '',
  ]);
  assert.doesNotMatch(csv + readme, /Nome Que Não Sai|Texto Do Projeto/);
  assert.match(readme, /`ensaio`/);
  assert.match(readme, /Obra Fictícia \(https:\/\/example\.invalid\/\), edição 1, acesso em 2026-01-02, CC BY 4\.0\. Ressalva fictícia\./);
  assert.match(readme, /t para mil t, com o fator 2, em 1 linha/);
});

test('retirada, revogação ou licença diferente hoje impedem a tabela, sem mostrar valor', () => {
  const blocked = [
    now([]),
    now([{ ...open, license_id: 'CC-BY-NC-4.0' }]),
    now([{ ...open, redistribution_allowed: false }]),
    now([{ ...open, estado: 'blocked' }]),
    now([open], [{ release_id: 'ensaio', reinstated: null }]),
  ];
  for (const current of blocked) assert.throws(() => depositTable(release(), current, credits, described), error => !/\b(7|14)\b/.test(error.message));
  assert.throws(() => depositTable(release({ rights: [] }), now(), credits, described), /fonte ed-1/);
  assert.throws(() => depositTable(release(), now(), credits, {}), /sem descrição/);
  assert.throws(() => depositTable(release(), now(), {}), /sem crédito/);
});

test('a ressalva da Ember é a mesma frase da página, e só no crédito dela', () => {
  const note = CREDITS['ember-yearly-electricity ed-2026-12-01'].note;
  assert.ok(EDITION_TEXTS[COTTON_RELEASE].catalog.sources_note.includes(note));
  assert.equal(Object.values(CREDITS).filter(c => c.note === note).length, 1);
});

test('pelo comando, a saída fica em local/ e a mensagem só conta as linhas', () => {
  const outside = spawnSync(process.execPath, ['scripts/deposit-table.mjs', 'eletricidade-2025', '../fora'], { cwd: root, encoding: 'utf8' });
  assert.equal(outside.status, 1);
  assert.match(outside.stderr, /local\//);
  assert.ok(!existsSync(new URL('../../fora', import.meta.url)));
});
