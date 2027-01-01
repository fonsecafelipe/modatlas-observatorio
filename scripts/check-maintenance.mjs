// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Agenda de manutenção. Sem --apply, só mostra o que faria. Com --apply, abre, atualiza ou encerra issues.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readJson, readLast } from '../src/package-store.mjs';
import { applyActions, planMaintenance, readAlerts, recordErrors } from '../src/maintenance.mjs';
import { packageFolder } from './package-folders.mjs';

// scientific: a agenda de packages/. Enquanto não houver pacote nem agenda, `empty` é verdadeiro e nada é cobrado.
export async function readMaintenance(repository, { scientific = false } = {}) {
  const { root, dir, activeFile, schedule } = packageFolder(repository, { scientific });
  if (scientific && !existsSync(root) && !existsSync(dir)) return { schedule, empty: true, active: null, withdrawal: null, records: new Map(), errors: [], packages: [] };
  const errors = [], records = new Map();
  let active = null, withdrawal = null;
  // Ativa retirada (#119) não é erro: fica sem edição até uma escolha expressa.
  try { active = readLast(root, activeFile); if (!active) throw 0; ({ withdrawal } = active); if (withdrawal) active = null; }
  catch { errors.push({ file: `${schedule}/active-release.json`, row: null, rule: 'ACTIVE' }); }
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (!name.endsWith('.json') || name === 'active-release.json') continue;
    const id = name.slice(0, -5);
    let record = null;
    try { record = readJson(path.join(dir, name)); } catch { /* fica null e vira FIELDS */ }
    records.set(id, record);
    if (!existsSync(path.join(root, id))) errors.push({ file: `${schedule}/${name}`, row: null, rule: 'MAINTENANCE_PACKAGE' });
    for (const code of recordErrors(record, id)) errors.push({ file: `${schedule}/${name}`, row: null, rule: `MAINTENANCE_${code}` });
  }
  return { schedule, empty: false, active, withdrawal, records, errors, packages: active?.index.packages.map(p => p.package_id) ?? [] };
}

// Os dois conjuntos. Os alertas são identificados pelo nome do pacote, que não pode se repetir entre as agendas.
export async function maintenanceErrors(repository) {
  const ids = m => [...new Set([...m.packages, ...m.records.keys()])];
  const demo = await readMaintenance(repository), real = await readMaintenance(repository, { scientific: true });
  return [...demo.errors, ...real.errors, ...ids(real).filter(id => ids(demo).includes(id))
    .map(id => ({ file: `${real.schedule}/${id}.json`, row: null, rule: 'MAINTENANCE_DUPLICATE' }))];
}

export const maintenanceMessage = ({ withdrawal }) => `Nenhuma edição ativa: ${withdrawal.release_id} foi retirada em ${withdrawal.withdrawn_on}.`;

async function main() {
  const repository = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2);
  const option = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const today = option('today') ?? new Date().toISOString().slice(0, 10);
  const repo = process.env.GITHUB_REPOSITORY, token = process.env.GITHUB_TOKEN, apply = args.includes('--apply');
  if (apply && !(repo && token)) throw new Error('--apply exige GITHUB_REPOSITORY e GITHUB_TOKEN.');
  const request = async (method, url, body) => {
    const response = await fetch('https://api.github.com' + url, { method, body: body && JSON.stringify(body),
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'x-github-api-version': '2022-11-28', 'user-agent': 'modatlas-maintenance' } });
    if (!response.ok) throw new Error(`GitHub respondeu ${response.status} em ${method}.`);
    return response.json();
  };
  const issues = repo && token ? await readAlerts(request, repo) : [], actions = [];
  // Um defeito numa agenda não esconde a outra.
  for (const scientific of [false, true]) {
    const maintenance = await readMaintenance(repository, { scientific }), { schedule, active, packages } = maintenance;
    if (maintenance.empty) continue;
    if (maintenance.withdrawal) { console.log(maintenanceMessage(maintenance)); continue; }
    if (!active) { console.error(`Edição ativa ausente ou inválida em ${schedule}/.`); process.exitCode = 1; continue; }
    const found = planMaintenance({ ...maintenance, today, issues });
    if (!found.length) console.log(`Agenda em dia em ${today}: ${packages.join(', ')}.`);
    actions.push(...found);
  }
  for (const a of actions) console.log(`${a.type} ${a.package_id}${a.title ? `: ${a.title}` : ''}`);
  if (apply) await applyActions(request, repo, actions);
  else if (actions.length) console.log('Simulação. Nenhuma issue foi alterada.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
