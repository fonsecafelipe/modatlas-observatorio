// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ALERT_AUTHOR, applyActions, planMaintenance, readAlerts, recordErrors } from '../src/maintenance.mjs';
import { readMaintenance } from '../scripts/check-maintenance.mjs';

const record = extra => ({ package_id: 'demo', primary: 'curadoria', backup: 'apoio', state: 'active', last_check: null, result: null, evidence: null, next_review: '2027-01-15', ...extra });
const checked = { last_check: '2027-01-20', result: 'no_change', evidence: 'https://github.com/exemplo/exemplo/issues/9', next_review: '2028-01-15' };
const plan = (r, today, issues = []) => planMaintenance({ packages: ['demo'], records: new Map(r === undefined ? [] : [['demo', r]]), issues, today });

// API falsa com o mínimo que a rotina usa.
function fakeGitHub() {
  const issues = [], state = { now: '2027-01-15' };
  const request = async (method, url, body) => {
    const [, number, sub] = url.match(/issues\/(\d+)(\/comments)?/) ?? [], issue = issues.find(i => i.number === Number(number));
    if (method === 'GET' && sub) return issue.replies;
    if (method === 'GET') return issues.filter(i => i.state === 'open').map(i => ({ ...i, comments: i.replies.length }));
    if (method === 'POST' && sub) issue.replies.push({ user: { type: 'Bot' }, created_at: state.now + 'T09:00:00Z', body: body.body });
    else if (method === 'POST') issues.push({ number: issues.length + 1, state: 'open', user: { login: ALERT_AUTHOR }, created_at: state.now + 'T09:00:00Z', replies: [], ...body });
    else Object.assign(issue, body);
  };
  const run = async (r, today) => { state.now = today; const a = plan(r, today, await readAlerts(request, 'x/y')); await applyActions(request, 'x/y', a); return a.map(x => x.type); };
  return { issues, run, reply: (date, author_association = 'OWNER', type = 'User') => issues.at(-1).replies.push({ user: { type }, author_association, created_at: date + 'T12:00:00Z', body: 'Em análise' }) };
}

test('registro aceita estreia e verificação com evidência e recusa o resto', () => {
  assert.deepEqual(recordErrors(record(), 'demo'), []);
  assert.deepEqual(recordErrors(record(checked), 'demo'), []);
  const bad = (extra, id = 'demo') => recordErrors(record(extra), id);
  assert.deepEqual(bad({}, 'outro'), ['IDENTITY']);
  assert.deepEqual(bad({ backup: 'curadoria' }), ['TEAM']);
  assert.deepEqual(bad({ state: 'x' }), ['STATE']);
  assert.deepEqual(bad({ next_review: '2027-02-30' }), ['DATE']);
  assert.deepEqual(bad({ ...checked, evidence: null }), ['CHECK']);
  assert.deepEqual(bad({ ...checked, next_review: '2027-01-20' }), ['DATE'], 'a próxima data precisa avançar');
  assert.deepEqual(bad({ extra: 1 }), ['FIELDS']);
  assert.deepEqual(recordErrors(null, 'demo'), ['FIELDS']);
});

test('pacote vencido gera uma única issue, e a nova data a encerra sem duplicar', async () => {
  const g = fakeGitHub();
  assert.deepEqual(await g.run(record(), '2027-01-14'), []);
  assert.deepEqual(await g.run(record(), '2027-01-15'), ['create']);
  assert.deepEqual(await g.run(record(), '2027-01-16'), []);
  assert.equal(g.issues.length, 1);
  assert.match(g.issues[0].title, /^\[DATA-01\/D05\] Revisar /);
  assert.deepEqual(g.issues[0].labels, ['documentation']);
  assert.deepEqual(await g.run(record(checked), '2027-01-20'), ['close']);
  assert.equal(g.issues[0].state, 'closed');
  assert.deepEqual(await g.run(record(checked), '2027-06-01'), []);
  assert.deepEqual(await g.run(record(checked), '2028-01-15'), ['create'], 'novo ciclo abre outra');
});

test('sem resposta, vai ao substituto e depois à curadoria, sem retroceder', async () => {
  const g = fakeGitHub(), team = () => g.issues[0].body.match(/Com a equipe: (.*)\./)[1];
  await g.run(record(), '2027-01-15'); assert.equal(team(), 'curadoria');
  await g.run(record(), '2027-01-21'); assert.equal(team(), 'curadoria');
  await g.run(record(), '2027-01-22'); assert.equal(team(), 'apoio');
  assert.deepEqual(await g.run(record(), '2027-01-23'), []);
  await g.run(record(), '2027-01-29'); assert.equal(team(), 'curadoria transversal');
  assert.equal(g.issues[0].replies.length, 2);
  g.reply('2027-01-30');
  assert.deepEqual(await g.run(record(), '2027-02-01'), []);
});

test('resposta de quem mantém o projeto reinicia o prazo', async () => {
  const g = fakeGitHub();
  await g.run(record(), '2027-01-15');
  g.reply('2027-01-20');
  assert.deepEqual(await g.run(record(), '2027-01-26'), []);
  assert.deepEqual(await g.run(record(), '2027-01-27'), ['update']);
});

test('comentário de quem não mantém o projeto não adia o alerta', async () => {
  const waits = async (...who) => {
    const g = fakeGitHub();
    await g.run(record(), '2027-01-15');
    g.reply('2027-01-20', ...who);
    return !(await g.run(record(), '2027-01-22')).length;
  };
  for (const who of ['OWNER', 'MEMBER', 'COLLABORATOR']) assert.equal(await waits(who), true, who);
  for (const who of ['CONTRIBUTOR', 'FIRST_TIME_CONTRIBUTOR', 'FIRST_TIMER', 'MANNEQUIN', 'NONE', null]) assert.equal(await waits(who), false, String(who));
  assert.equal(await waits('COLLABORATOR', 'Bot'), false, 'robô com acesso');
});

test('registro ausente ou inválido gera alerta, e pacote encerrado não', () => {
  assert.match(plan(undefined, '2026-12-22')[0].title, /Criar o registro/);
  assert.match(plan(null, '2026-12-22')[0].title, /Corrigir o registro/);
  assert.deepEqual(plan(record({ state: 'retired' }), '2030-01-01'), []);
});

test('marcador copiado por outra pessoa não silencia o alerta', () => {
  const issues = [{ number: 7, author: 'alguem', body: plan(record(), '2027-01-15')[0].body, created_at: '2027-01-15T00:00:00Z' }];
  assert.equal(plan(record(), '2027-01-16', issues)[0].type, 'create');
});

test('o repositório tem edição ativa íntegra e registro para cada pacote', async () => {
  const m = await readMaintenance(fileURLToPath(new URL('../', import.meta.url)));
  assert.deepEqual(m.errors, []);
  for (const id of m.packages) assert.ok(m.records.has(id), id);
});
