// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D05: agenda de revisão dos pacotes, separada das versões imutáveis.
import { isDate } from './package-store.mjs';

const FIELDS = ['package_id', 'primary', 'backup', 'state', 'last_check', 'result', 'evidence', 'next_review'];
const RESULTS = ['new_release', 'no_change', 'blocked'];
export const ESCALATION_DAYS = 7;
const DAY = 864e5;
const marker = id => `<!-- modatlas-maintenance:${id} -->`;
const stageMark = (stage, due) => `<!-- modatlas-stage:${stage}:${due} -->`;
export const ALERT_AUTHOR = 'github-actions[bot]';
// Em repositório público, qualquer pessoa comenta. Só quem mantém o projeto reinicia o prazo.
const MAINTAINERS = ['OWNER', 'MEMBER', 'COLLABORATOR'];

export function recordErrors(record, packageId) {
  const errors = [], bad = (when, code) => { if (when) errors.push(code); };
  if (!record || typeof record !== 'object' || JSON.stringify(Object.keys(record).sort()) !== JSON.stringify([...FIELDS].sort())) return ['FIELDS'];
  bad(record.package_id !== packageId, 'IDENTITY');
  bad([record.primary, record.backup].some(t => !/^[a-z][a-z0-9_-]*$/.test(t ?? '')) || record.primary === record.backup, 'TEAM');
  bad(!['active', 'retired'].includes(record.state), 'STATE');
  bad(!isDate(record.next_review), 'DATE');
  if (record.last_check === null) bad(record.result !== null || record.evidence !== null, 'CHECK');
  else {
    // Verificação sem evidência ou sem nova data não encerra o ciclo.
    bad(!isDate(record.last_check) || !(record.next_review > record.last_check), 'DATE');
    bad(!RESULTS.includes(record.result) || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(issues|pull)\/\d+$/.test(record.evidence ?? ''), 'CHECK');
  }
  return [...new Set(errors)];
}

const daysBetween = (from, to) => Math.floor((Date.parse(to) - Date.parse(from)) / DAY);

// packages: IDs da edição ativa. records: Map de ID para registro, ausente quando não há arquivo.
// schedule: pasta da agenda, para o texto do alerta. issues: alertas abertos, com { number, body, author, created_at, last_reply }.
export function planMaintenance({ packages, records, issues, today, schedule = 'maintenance' }) {
  const actions = [];
  for (const id of packages) {
    const record = records.get(id), errors = record === undefined ? [] : recordErrors(record, id);
    // Só alertas da própria automação contam: um texto copiado em outra issue não a silencia.
    const open = issues.filter(i => i.author === ALERT_AUTHOR && i.body?.includes(marker(id))).sort((a, b) => a.number - b.number)[0];
    const problem = record === undefined ? 'missing' : errors.length ? 'invalid' : record.state === 'active' && record.next_review <= today ? 'overdue' : null;
    if (!problem) {
      if (open) actions.push({ type: 'close', package_id: id, number: open.number, body: `A agenda de ${id} está em dia. Próxima revisão: ${record.next_review}.` });
      continue;
    }
    const waited = open ? daysBetween((open.last_reply ?? open.created_at).slice(0, 10), today) : 0;
    const seen = open?.body.match(/<!-- modatlas-stage:(\d):/)?.[1] ?? 0;
    // O encaminhamento não retrocede enquanto o alerta estiver aberto.
    const stage = Math.max(Number(seen), Math.min(2, Math.floor(waited / ESCALATION_DAYS)));
    const team = problem === 'overdue' ? [record.primary, record.backup, 'curadoria transversal'][stage] : 'curadoria transversal';
    const due = problem === 'overdue' ? record.next_review : problem;
    const title = { overdue: `[DATA-01/D05] Revisar o pacote vencido ${id}`, missing: `[DATA-01/D05] Criar o registro operacional de ${id}`,
      invalid: `[DATA-01/D05] Corrigir o registro operacional de ${id}` }[problem];
    const body = [marker(id), stageMark(stage, due), '',
      { overdue: `A revisão do pacote \`${id}\` estava prevista para ${due}.`, missing: `O pacote \`${id}\` está na edição ativa e não tem \`${schedule}/${id}.json\`.`,
        invalid: `\`${schedule}/${id}.json\` precisa de correção: ${errors.join(', ')}.` }[problem], '',
      `Com a equipe: ${team}.`, '',
      'Registre aqui uma nova edição, a ausência de novidade ou o impedimento. Depois, atualize o registro por PR com a evidência e a próxima data. A última edição válida continua ativa. Instruções em `docs/DATA-MAINTENANCE.md`.'].join('\n');
    if (!open) actions.push({ type: 'create', package_id: id, title, body });
    else if (!open.body.includes(stageMark(stage, due))) actions.push({ type: 'update', package_id: id, number: open.number, title, body,
      comment: stage > Number(seen) ? `Sem resposta há ${waited} dias. Encaminhado para: ${team}.` : null });
  }
  return actions;
}

// `request(method, path, body)` fala com a API do GitHub. Injetado para testar sem rede.
export async function readAlerts(request, repo) {
  const found = [];
  for (let page = 1; ; page++) {
    const rows = await request('GET', `/repos/${repo}/issues?state=open&creator=${encodeURIComponent(ALERT_AUTHOR)}&per_page=100&page=${page}`);
    for (const i of rows.filter(r => !r.pull_request && r.body?.includes('<!-- modatlas-maintenance:'))) {
      const replies = [];
      for (let p = 1; i.comments > (p - 1) * 100; p++) replies.push(...await request('GET', `/repos/${repo}/issues/${i.number}/comments?per_page=100&page=${p}`));
      found.push({ number: i.number, body: i.body, author: i.user.login, created_at: i.created_at,
        last_reply: replies.filter(c => c.user?.type !== 'Bot' && MAINTAINERS.includes(c.author_association)).map(c => c.created_at).sort().at(-1) ?? null });
    }
    if (rows.length < 100) return found;
  }
}

export async function applyActions(request, repo, actions) {
  for (const a of actions) {
    const issue = `/repos/${repo}/issues/${a.number}`;
    if (a.type === 'create') await request('POST', `/repos/${repo}/issues`, { title: a.title, body: a.body, labels: ['documentation'] });
    if (a.type === 'update') {
      if (a.comment) await request('POST', `${issue}/comments`, { body: a.comment });
      await request('PATCH', issue, { title: a.title, body: a.body });
    }
    if (a.type === 'close') {
      await request('POST', `${issue}/comments`, { body: a.body });
      await request('PATCH', issue, { state: 'closed', state_reason: 'completed' });
    }
  }
}
