// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Manutenção de pacotes. Uso em docs/DATA-MAINTENANCE.md.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createDraft, generateRelease, readActive, readJson, readLast, reinstateRelease, restoreRelease, versionsOf, withdrawnDates, withdrawRelease } from '../src/package-store.mjs';
import { diffMarkdown, diffReleases } from '../src/package-diff.mjs';
import { readRelease } from './read-release.mjs';
import { readMaintenance } from './check-maintenance.mjs';
import { packageFolder } from './package-folders.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const USAGE = `npm run packages -- <comando> [--scientific]
  --scientific trabalha em packages/, com dados reais. Sem ela, vale fixtures/packages/, com os exemplos.
  status
  draft <pacote> <versão> <pasta>
  generate <edição> [pasta...] [--selection arquivo.json] --reason "motivo" [--reference URL] [--date AAAA-MM-DD]
  diff <edição anterior> <edição nova>
  restore <edição> --reason "motivo" [--reference URL] [--date AAAA-MM-DD]
  withdraw <edição> --reason "motivo" --by "responsável" [--reference URL] [--date AAAA-MM-DD]
  reinstate <edição> --reason "fim da causa" --by "responsável" [--reference URL] [--date AAAA-MM-DD]`;

const blockedNote = list => list.forEach(b => console.log(`[USE_BLOCKED] ${b.package}: ${b.components} componentes sem permissão atual.`));

async function run() {
  const { values, positionals: [command, ...args] } = parseArgs({ allowPositionals: true,
    options: { scientific: { type: 'boolean', default: false }, reason: { type: 'string' }, by: { type: 'string' }, reference: { type: 'string' }, selection: { type: 'string' }, date: { type: 'string' } } });
  const { scientific } = values, { root, activeFile, rights, check } = packageFolder(repository, { scientific });
  const decision = { root, activeFile, rights, check, reason: values.reason, reference: values.reference, date: values.date ?? new Date().toISOString().slice(0, 10) };
  if (command === 'status' && !args.length) {
    const active = readActive(root, activeFile), { records } = await readMaintenance(repository, { scientific });
    const last = readLast(root, activeFile);
    console.log(active ? `Edição ativa: ${active.release_id}. Anterior: ${active.previous_release_id ?? 'nenhuma'}.` : `Edição ativa: nenhuma. Última: ${last?.release_id ?? 'nenhuma'}.`);
    for (const [id, date] of Object.entries(withdrawnDates(root))) console.log(`Retirada: ${id}, em ${date}.`);
    for (const p of active?.index.packages ?? []) console.log(`${p.package_id} ${p.version}. Versões: ${versionsOf(root, p.package_id).join(', ')}. Próxima revisão: ${records.get(p.package_id)?.next_review ?? 'sem registro'}.`);
  } else if (command === 'draft' && args.length === 3) {
    const { previous } = createDraft(root, { package_id: args[0], version: args[1], target: path.resolve(args[2]) });
    console.log(`Rascunho criado em ${args[2]} a partir de ${args[0]} ${previous}. Edite os arquivos e gere a edição.`);
  } else if (command === 'generate' && args.length >= (values.selection ? 1 : 2)) {
    const [release_id, ...drafts] = args;
    const r = generateRelease({ ...decision, release_id, drafts: drafts.map(d => path.resolve(d)),
      selection: values.selection ? readJson(path.resolve(values.selection)) : null });
    console.log(r.created.length || r.switched ? `Edição ativa: ${release_id}. Criados: ${r.created.join(', ') || 'nenhum'}.` : 'Nada a fazer: esta edição já existe com o mesmo conteúdo.');
    if (r.from_withdrawn) console.log(`Os pacotes sem rascunho vieram da edição retirada ${r.previous}. Confira se a causa da retirada não passou para a nova.`);
    blockedNote(r.blocked);
  } else if (command === 'diff' && args.length === 2) {
    const [a, b] = [await readRelease(root, args[0]), await readRelease(root, args[1])];
    process.stdout.write(diffMarkdown(diffReleases(a, b)));
  } else if (command === 'restore' && args.length === 1) {
    const r = restoreRelease({ ...decision, release_id: args[0] });
    console.log(`Edição ativa: ${args[0]}. Anterior: ${r.previous}. Nenhum pacote foi apagado.`);
    blockedNote(r.blocked);
  } else if (command === 'withdraw' && args.length === 1) {
    const r = withdrawRelease({ ...decision, release_id: args[0], decided_by: values.by });
    console.log(`Edição retirada: ${args[0]}. ${r.was_active ? 'Nenhuma edição está ativa.' : 'A edição ativa não mudou.'} Nenhum arquivo foi apagado.`);
    if (r.shared.length) console.log(`Outras edições usam os mesmos pacotes: ${r.shared.join(', ')}. Confira se a causa vale para elas.`);
    console.log('Se a causa for direito revogado, a remoção dos arquivos é obrigatória, à parte e logo depois.');
    console.log('A página publicada não muda sozinha. Siga docs/DATA-MAINTENANCE.md.');
  } else if (command === 'reinstate' && args.length === 1) {
    const r = reinstateRelease({ ...decision, release_id: args[0], decided_by: values.by });
    console.log(`Edição ativa: ${args[0]}.${r.previous ? ` Anterior: ${r.previous}.` : ''} A volta foi registrada.`);
    blockedNote(r.blocked);
  } else { console.error(USAGE); process.exitCode = 2; return; }
  if (scientific && !['status', 'draft', 'diff'].includes(command)) console.log('Gravado só neste computador. A entrada no repositório exige PR com aprovação expressa do responsável, e publicar é outra decisão.');
}

run().catch(error => {
  for (const e of error.errors ?? []) console.error(`[${e.rule}] ${JSON.stringify(e.file)}${e.row ? ' · registro ' + e.row : ''}`);
  if (error.errors?.some(e => e.rule === 'SCHEMA_ENGINE')) console.error('A checagem de esquemas requer PowerShell 7.4 ou superior (pwsh no PATH).');
  console.error(error.message);
  process.exitCode = 1;
});
