// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D05: gera versões e edições, troca a edição ativa e restaura uma anterior. #119: retira uma edição e registra a volta.
// Nada é sobrescrito. A edição ativa só muda no último passo, depois da validação integral.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmdirSync, rmSync,
  writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { copyTree } from './copy-tree.mjs';
import { RELEASE_CONTRACT, validatePackages } from './package-validation.mjs';
import { offerErrors } from './package-selection.mjs';
import { CONVERTER_VERSION } from './package-converter.mjs';
import { isDecisionText, openWithdrawal, REFERENCE, USE_FLAGS, withdrawalErrors, noncommercial, usable } from './package-release.mjs';

export const DATA_FILES = ['series.json', 'sources.json', 'observations.json', 'entities.json', 'methods.json', 'evidence.json'];
const DRAFT_FILES = [...DATA_FILES, 'README.md', 'CHANGELOG.md'];
const CONTROL_FILES = ['draft.json', 'revisions.json'];
const DRAFT_FIELDS = ['package_id', 'version', 'history', 'maintainers', 'cadence', 'first_review'];
// Sem estes campos, o rascunho segue o contrato 0.1.0 com dados fictícios.
const DRAFT_DEFAULTS = { contract_version: '0.1.0', state: 'synthetic' };
const ID = /^[a-z][a-z0-9_-]*$/, VERSION = /^\d+\.\d+\.\d+$/, DATE = /^\d{4}-\d{2}-\d{2}$/;

export class StoreError extends Error {
  constructor(code, detail, errors = []) { super(`[${code}] ${detail}`); this.code = code; this.errors = errors; }
}
const refuse = (code, detail, errors) => { throw new StoreError(code, detail, errors); };

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
export const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
// O resumo não pode depender do fim de linha do sistema de quem gera.
const withLf = bytes => Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n'));
export const isDate = s => typeof s === 'string' && DATE.test(s) && !Number.isNaN(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;

export function compareVersions(a, b) {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
export function versionsOf(root, packageId) {
  const dir = path.join(root, packageId);
  return existsSync(dir) ? readdirSync(dir).filter(v => VERSION.test(v)).sort(compareVersions) : [];
}

// ---- edição ativa ----

const withdrawalsFile = root => path.join(root, 'withdrawals.json');

// Registro ilegível é erro, e nunca ausência de retirada.
function readWithdrawals(root) {
  const file = withdrawalsFile(root);
  if (!existsSync(file)) return [];
  let list = null;
  try { list = readJson(file); } catch { /* recusado abaixo */ }
  if (withdrawalErrors(list).length) refuse('WITHDRAWALS', 'withdrawals.json ilegível ou inválido. Recupere-o pelo Git.');
  return list;
}

// { release_id: data } das edições retiradas, como buildArtifacts recebe em `withdrawn`.
export const withdrawnDates = root => Object.fromEntries(readWithdrawals(root).filter(x => x.reinstated === null).map(x => [x.release_id, x.withdrawn_on]));

// A edição ativa, ou null quando não há nenhuma ou ela foi retirada.
export function readActive(root, activeFile) {
  const last = readLast(root, activeFile);
  return last && !last.withdrawal ? last : null;
}

// A última edição escolhida, com a retirada aberta em `withdrawal`. A retirada vale sobre o arquivo da ativa.
export function readLast(root, activeFile) {
  const withdrawals = readWithdrawals(root);
  if (!existsSync(activeFile)) return null;
  const active = readJson(activeFile);
  if (!ID.test(active.release_id ?? '')) refuse('ACTIVE', 'Registro da edição ativa inválido.');
  const file = path.join(root, 'releases', active.release_id, 'index.json'), withdrawal = openWithdrawal(withdrawals, active.release_id);
  // A pasta de uma edição retirada pode ter sido removida à parte.
  if (withdrawal && (!existsSync(file) || digest(readFileSync(file)) !== active.index_sha256)) return { ...active, withdrawal, index: null };
  if (!existsSync(file) || digest(readFileSync(file)) !== active.index_sha256) refuse('ACTIVE', 'A edição ativa não corresponde ao índice registrado.');
  return { ...active, withdrawal, index: readJson(file) };
}

function writeActive(root, activeFile, releaseId, { previous, reason, reference, date }) {
  if (!reason?.trim()) refuse('REASON', 'Informe o motivo da troca.');
  if (!isDate(date)) refuse('DATE', 'Informe uma data válida.');
  const bytes = encode({ release_id: releaseId,
    index_sha256: digest(readFileSync(path.join(root, 'releases', releaseId, 'index.json'))),
    previous_release_id: previous ?? null, decided_on: date, reason: reason.trim(), reference: reference ?? null });
  const dir = path.dirname(activeFile), fresh = !existsSync(dir);
  mkdirSync(dir, { recursive: true });
  try { replaceFile(activeFile, bytes, activeFile); } catch (error) { if (fresh) rmdirSync(dir); throw error; }
}

// Grava ao lado e renomeia: quem lê vê o arquivo antigo ou o novo, nunca um pedaço.
function replaceFile(file, bytes, beside) {
  const temp = `${beside}.${process.pid}.tmp`;
  try { writeFileSync(temp, bytes); renameSync(temp, file); } finally { rmSync(temp, { force: true }); }
}

// ---- rascunho ----

// Copia a versão mais recente para uma pasta de trabalho, com o manifesto reduzido ao que a pessoa edita.
export function createDraft(root, { package_id, version, target }) {
  if (!ID.test(package_id ?? '') || !VERSION.test(version ?? '')) refuse('DRAFT', 'Informe pacote e versão, como demo-fibra e 1.2.0.');
  if (existsSync(target)) refuse('DRAFT', 'A pasta de destino já existe.');
  const previous = versionsOf(root, package_id).at(-1);
  if (!previous) refuse('DRAFT', 'O pacote ainda não existe. Monte o primeiro rascunho à mão.');
  if (compareVersions(version, previous) <= 0) refuse('VERSION', `A versão precisa ser maior que ${previous}.`);
  const from = path.join(root, package_id, previous), { maintainers, cadence, first_review, contract_version, state } = readJson(path.join(from, 'manifest.json'));
  mkdirSync(target, { recursive: true });
  for (const name of DRAFT_FILES) if (existsSync(path.join(from, name))) copyTree(path.join(from, name), path.join(target, name));
  writeFileSync(path.join(target, 'draft.json'), encode({ package_id, version, history: { previous }, maintainers, cadence, first_review,
    ...(contract_version === DRAFT_DEFAULTS.contract_version ? {} : { contract_version, state }) }));
  return { previous };
}

function readDraft(dir) {
  const files = new Map();
  for (const entry of readdirSync(dir)) {
    const file = path.join(dir, entry);
    if (!lstatSync(file).isFile() || ![...CONTROL_FILES, ...DRAFT_FILES].includes(entry)) refuse('DRAFT', `Arquivo inesperado no rascunho: ${entry}.`);
    files.set(entry, withLf(readFileSync(file)));
  }
  let draft;
  try {
    draft = JSON.parse(files.get('draft.json'));
    files.delete('draft.json');
    draft = { ...DRAFT_DEFAULTS, ...draft };
    if (typeof draft.state !== 'string' || !VERSION.test(draft.contract_version)) throw 0;
    if (JSON.stringify(Object.keys(draft).sort()) !== JSON.stringify([...DRAFT_FIELDS, ...Object.keys(DRAFT_DEFAULTS)].sort())) throw 0;
    if (!ID.test(draft.package_id) || draft.package_id === 'releases' || !VERSION.test(draft.version)) throw 0;
  } catch { refuse('DRAFT', `draft.json precisa ter somente ${DRAFT_FIELDS.join(', ')} e, se preciso, ${Object.keys(DRAFT_DEFAULTS).join(' e ')}.`); }
  // Retiradas e correções de nome desta versão. Pacote e versão vêm do draft.json.
  let revisions = [];
  if (files.has('revisions.json')) {
    try { revisions = JSON.parse(files.get('revisions.json')); if (!Array.isArray(revisions) || revisions.some(r => !r || typeof r !== 'object')) throw 0; }
    catch { refuse('DRAFT', 'revisions.json precisa ser uma lista JSON.'); }
    files.delete('revisions.json');
    revisions = revisions.map(r => ({ package_id: draft.package_id, version: draft.version, ...r }));
    if (revisions.some(r => r.package_id !== draft.package_id || r.version !== draft.version)) refuse('DRAFT', 'revisions.json só trata do próprio rascunho.');
  }
  const inventory = [...files].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, bytes]) => {
    let records = null;
    if (name.endsWith('.json')) {
      try { const rows = JSON.parse(bytes); if (!Array.isArray(rows)) throw 0; records = rows.length; }
      catch { refuse('DRAFT', `${name} precisa ser uma lista JSON.`); }
    }
    return { path: name, bytes: bytes.length, records, sha256: digest(bytes) };
  });
  files.set('manifest.json', encode({ contract_version: draft.contract_version, package_id: draft.package_id, version: draft.version,
    history: draft.history, state: draft.state, maintainers: draft.maintainers, cadence: draft.cadence,
    first_review: draft.first_review, files: inventory }));
  return { ...draft, files, revisions };
}

// ---- geração ----

function filesIn(dir) {
  return new Map(readdirSync(dir).sort().map(name => [name, readFileSync(path.join(dir, name))]));
}
const sameFiles = (a, b) => a.size === b.size && [...a].every(([name, bytes]) => b.get(name)?.equals(bytes));

// Repetir o mesmo conteúdo é inofensivo. Conteúdo diferente sob o mesmo nome é recusado.
function place(stage, relative, files) {
  const dir = path.join(stage, relative);
  if (existsSync(dir)) {
    if (!sameFiles(filesIn(dir), files)) refuse('CONFLICT', `${relative} já existe com outro conteúdo, nos arquivos ou nos direitos do corte. Use outra versão ou edição.`);
    return false;
  }
  mkdirSync(dir, { recursive: true });
  for (const [name, bytes] of files) writeFileSync(path.join(dir, name), bytes);
  return true;
}

// Além da estrutura, a seleção da edição escolhida precisa passar pelo conversor.
function checkTree(root, release_id, options, check = validatePackages) {
  const result = check(root, options);
  if (!result.errors.length) result.errors.push(...offerErrors(root, [release_id]));
  if (result.errors.length) refuse('INVALID', 'Validação recusada. A edição ativa não mudou.', result.errors);
  return result;
}

// Registros do inventário oficial para as fontes dos pacotes, em pares [pacote, versão], e das coordenadas que as seleções declaram.
export function usedRights(root, inventory, packages, selections) {
  const used = [...packages.flatMap(([id, version]) => readList(path.join(root, id, version, 'sources.json'))),
    ...selections.flatMap(x => (Array.isArray(x?.selections) ? x.selections : []).map(s => s?.coordinate_source))];
  // #8: o esquema de packages/ não conhece o estado não comercial. Um registro assim só entra quando é usado, e então é recusado lá.
  const linked = r => used.some(s => s?.rights?.some(x => x.rights_id === r.id)) ||
    r.component === 'coordinates' && used.some(s => s && !s.rights && s.source_id === r.source_id && s.edition_id === r.edition_id);
  return inventory.filter(r => used.some(s => s?.source_id === r.source_id && s.edition_id === r.edition_id) && (r.estado !== 'verified_noncommercial' || linked(r)));
}
// O defeito do arquivo aparece na validação.
function readList(file) { try { return readJson(file); } catch { return []; } }
const allPackages = root => readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory() && e.name !== 'releases')
  .flatMap(e => versionsOf(root, e.name).map(version => [e.name, version]));

function fingerprint(root) {
  if (!existsSync(root)) return null;
  const names = readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
    .map(e => path.join(e.parentPath, e.name)).sort();
  return digest(names.map(file => path.relative(root, file) + digest(readFileSync(file))).join('\n'));
}

// Monta e valida tudo numa cópia ao lado da pasta original e só então move as pastas novas.
// `selection` é o conteúdo de selection.json (contrato 0.4.0; edição já gravada em 0.3.0 continua nele). Com ela, a edição pode sair sem rascunho,
// com os pacotes da ativa. `onStep` existe para os testes de interrupção.
// rights: função que lê o inventário oficial, só para dados reais. Com ela, rights.json é refeito a cada geração, e a pasta
// pode não existir ou estar incompleta, depois de uma primeira geração interrompida.
// check: validação da pasta, no lugar de validatePackages. Ver scripts/package-folders.mjs.
export function generateRelease({ root, activeFile, release_id, drafts = [], selection = null, reason, reference, date, rights = null, check, validation = {}, onStep = () => {} }) {
  root = path.resolve(root);
  if (!ID.test(release_id ?? '')) refuse('RELEASE', 'Informe um ID de edição, como demo-c.');
  if (!drafts.length && !selection) refuse('DRAFT', 'Informe ao menos um rascunho ou uma seleção.');
  if (selection !== null && (typeof selection !== 'object' || Array.isArray(selection))) refuse('SELECTION', 'A seleção precisa ser um objeto JSON.');
  if (!reason?.trim()) refuse('REASON', 'Informe o motivo da edição.');
  if (!isDate(date)) refuse('DATE', 'Informe uma data válida.');
  const built = drafts.map(readDraft);
  if (new Set(built.map(d => d.package_id)).size !== built.length) refuse('DRAFT', 'Um rascunho por pacote em cada edição.');
  const before = fingerprint(root), withdrawals = readWithdrawals(root), last = readLast(root, activeFile);
  if (openWithdrawal(withdrawals, release_id)) refuse('WITHDRAWN', 'Esta edição foi retirada, e o nome não é reutilizado. Use outro nome ou registre a volta com reinstate.');
  // Sem a pasta da última edição, não se sabe de quais pacotes partir.
  if (last && !last.index && releasesOf(root).some(id => !openWithdrawal(withdrawals, id))) refuse('ACTIVE', 'A pasta da última edição foi removida ou alterada. Escolha antes a base com restore.');
  const absent = d => d.history?.previous && !versionsOf(root, d.package_id).includes(d.version) && !versionsOf(root, d.package_id).includes(d.history.previous) &&
    withdrawals.some(x => x.packages.some(p => p.package_id === d.package_id && p.version === d.history.previous));
  if (built.some(absent)) refuse('VERSION', 'A versão anterior citada foi removida. Parta da mais recente que existe ou, se não houver, estreie com número novo.');
  // Depois de uma retirada, a edição nova parte dos pacotes da última escolhida, por ação expressa de quem gera.
  const active = last?.index ? last : null;
  if (!drafts.length && !active) refuse('DRAFT', 'Sem edição ativa, informe ao menos um rascunho.');
  if (!selection && active?.index.selection_sha256) refuse('SELECTION', 'A edição ativa registra uma seleção de camadas. Informe a da nova edição.');
  const stage = mkdtempSync(path.join(path.dirname(root), '.packages-staging-'));
  const undo = [];
  try {
    const inventory = rights?.(), grown = [];
    if (before !== null || !rights) copyTree(root, stage);
    if (rights) for (const name of ['registry.json', 'rights.json']) {
      if (existsSync(path.join(stage, name))) continue;
      writeFileSync(path.join(stage, name), encode([]));
      grown.push(name);
    }
    const created = built.map(d => [`${d.package_id}/${d.version}`, d.files]).filter(([dir, files]) => place(stage, dir, files)).map(([dir]) => dir);

    const chosen = new Map((active?.index.packages ?? []).map(p => [p.package_id, p]));
    for (const d of built) chosen.set(d.package_id, { package_id: d.package_id, version: d.version, manifest_sha256: digest(d.files.get('manifest.json')) });
    const packages = [...chosen.values()].sort((a, b) => (a.package_id < b.package_id ? -1 : 1));
    const entries = packages.flatMap(p => readJson(path.join(stage, p.package_id, p.version, 'series.json'))
      .map(s => ({ series_id: s.series_id, package_id: p.package_id, indicator_id: s.indicator_id, definition_version: s.definition_version })));

    // O registro global e o de revisões só crescem.
    const append = (name, pick) => {
      const file = path.join(stage, name), current = existsSync(file) ? readJson(file) : [], added = pick(current);
      if (added.length) { writeFileSync(file, encode([...current, ...added])); if (!grown.includes(name)) grown.push(name); }
    };
    append('registry.json', now => entries.filter(e => !now.some(r => r.series_id === e.series_id)));
    append('revisions.json', now => built.flatMap(d => {
      const old = now.filter(r => r.package_id === d.package_id && r.version === d.version);
      if (old.length && JSON.stringify(old) !== JSON.stringify(d.revisions)) refuse('CONFLICT', `As revisões de ${d.package_id}/${d.version} já foram registradas com outro conteúdo.`);
      return old.length ? [] : d.revisions;
    }));

    const releaseDir = `releases/${release_id}`, stored = path.join(stage, releaseDir, 'index.json'), saved = existsSync(stored) ? readJson(stored) : null;
    // A edição usa o contrato mais novo entre os seus pacotes ou, com seleção, o último das edições. Repetir a geração não muda o contrato da gravada.
    const contract_version = selection ? (saved?.selection_sha256 ? saved.contract_version : RELEASE_CONTRACT) : packages.map(p => readJson(path.join(stage, p.package_id, p.version, 'manifest.json')).contract_version).sort(compareVersions).at(-1);
    if (rights) {
      const file = path.join(stage, 'rights.json'), old = readFileSync(file);
      const selections = [selection, ...releasesOf(stage).map(id => readList(path.join(stage, 'releases', id, 'selection.json')))];
      writeFileSync(file, encode(usedRights(stage, inventory, allPackages(stage), selections)));
      if (!old.equals(readFileSync(file)) && !grown.includes('rights.json')) grown.push('rights.json');
    }
    // O corte de uma edição real só leva as fontes dela: a mudança em outra não impede a sua volta.
    const registryCopy = encode(entries), rightsCopy = rights ? encode(usedRights(stage, inventory, packages.map(p => [p.package_id, p.version]), [selection]))
      : withLf(readFileSync(path.join(stage, 'rights.json')));
    // Repetir a geração em outro dia não muda a data da edição.
    const dated = saved?.date || date;
    const selectionCopy = selection && encode(selection);
    if (place(stage, releaseDir, new Map([
      ['index.json', encode({ release_id, contract_version, converter_version: CONVERTER_VERSION, ...(selection ? { date: dated } : {}),
        registry_sha256: digest(registryCopy), rights_sha256: digest(rightsCopy),
        ...(selection ? { selection_sha256: digest(selectionCopy) } : {}), packages })],
      ['registry.json', registryCopy], ['rights.json', rightsCopy], ...(selection ? [['selection.json', selectionCopy]] : [])]))) created.push(releaseDir);

    // O mesmo conteúdo com outro nome contornaria a retirada.
    const made = readJson(stored);
    for (const x of withdrawals.filter(x => x.reinstated === null)) {
      if (x.selection_sha256 === (made.selection_sha256 ?? null) && JSON.stringify(x.packages) === JSON.stringify(made.packages)) {
        refuse('WITHDRAWN', `O conteúdo é o mesmo da edição retirada ${x.release_id}. Corrija-o ou registre a volta com reinstate.`);
      }
    }

    const { blocked } = checkTree(stage, release_id, validation, check);
    if (fingerprint(root) !== before) refuse('CONCURRENT', 'A pasta de pacotes mudou durante a geração. Repita sobre a base atual.');

    if (before === null) {
      mkdirSync(root);
      undo.push(() => rmdirSync(root)); // só apaga a pasta vazia
    }
    for (const dir of created) {
      onStep(dir);
      const target = path.join(root, dir), parent = path.dirname(target), fresh = !existsSync(parent);
      mkdirSync(parent, { recursive: true });
      renameSync(path.join(stage, dir), target);
      undo.push(() => rmSync(fresh ? parent : target, { recursive: true }));
    }
    for (const name of grown) {
      onStep(name);
      const file = path.join(root, name), old = existsSync(file) ? readFileSync(file) : null;
      renameSync(path.join(stage, name), file);
      undo.push(() => (old ? writeFileSync(file, old) : rmSync(file)));
    }
    const switched = last?.release_id !== release_id;
    if (switched) {
      onStep('active');
      writeActive(root, activeFile, release_id, { previous: last?.release_id, reason, reference, date });
    }
    return { created, switched, previous: last?.release_id ?? null, from_withdrawn: !!active?.withdrawal, blocked: blocked.filter(b => b.release === release_id) };
  } catch (error) {
    for (const step of undo.reverse()) step();
    throw error;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

// ---- restauração ----


// Direitos que valiam no corte da edição e não valem mais, permissão por permissão. Uma permissão parcial
// inalterada não conta. O registro atual só vale para o mesmo componente da mesma fonte e edição.
const RELEASED = ['verified_open', 'verified_noncommercial'];
export function revokedSince(snapshot, current) {
  return snapshot.filter(old => {
    if (!RELEASED.includes(old.estado)) return false;
    const now = current.find(r => r.id === old.id);
    const kept = RELEASED.includes(now?.estado) && ['source_id', 'edition_id', 'component'].every(k => now[k] === old[k]);
    // Com as mesmas permissões, a fonte ainda sai da categoria se passar a exigir a mesma licença ou perder a evidência.
    if (noncommercial(old) && !usable(now) && !noncommercial(now)) return true;
    return USE_FLAGS.some(k => old[k] === true && !(kept && now[k] === true));
  }).map(r => `${r.source_id}/${r.edition_id}/${r.component}`);
}

// Restaurar troca a seleção para uma edição já existente. Nenhum pacote é apagado ou reescrito.
export function restoreRelease({ root, activeFile, release_id, reason, reference, date, rights = null, check, validation = {} }) {
  const active = readLast(root, activeFile);
  if (!active) refuse('ACTIVE', 'Nenhuma edição foi escolhida ainda.');
  if (openWithdrawal(readWithdrawals(root), release_id)) refuse('WITHDRAWN', 'Esta edição foi retirada. Resolvida a causa, registre a volta com reinstate.');
  if (!hasRelease(root, release_id)) refuse('RELEASE', 'Edição inexistente.');
  if (active.release_id === release_id) refuse('RELEASE', 'Esta já é a edição ativa.');
  const blocked = checkUsable(root, release_id, { rights, check, validation });
  writeActive(root, activeFile, release_id, { previous: active.release_id, reason, reference, date });
  return { previous: active.release_id, blocked };
}

const releasesOf = root => (existsSync(path.join(root, 'releases')) ? readdirSync(path.join(root, 'releases')) : []);
const hasRelease = (root, id) => ID.test(id ?? '') && existsSync(path.join(root, 'releases', id, 'index.json'));

// Pasta válida, conversor atual e direitos que não foram retirados depois do corte.
function checkUsable(root, release_id, { rights, check, validation }) {
  const { blocked } = checkTree(root, release_id, validation, check);
  const dir = path.join(root, 'releases', release_id), index = readJson(path.join(dir, 'index.json'));
  if (index.converter_version !== CONVERTER_VERSION) refuse('CONVERTER', `A edição pede o conversor ${index.converter_version}.`);
  const revoked = revokedSince(readJson(path.join(dir, 'rights.json')), rights?.() ?? readJson(path.join(root, 'rights.json')));
  if (revoked.length) refuse('REVOKED', `Permissão retirada depois do corte: ${revoked.join(', ')}. Encaminhe à revisão de direitos.`);
  return blocked.filter(b => b.release === release_id);
}

// ---- retirada (#119) ----

function checkDecision({ reason, decided_by, reference, date }) {
  if (!isDecisionText(reason)) refuse('REASON', 'Informe o motivo, sem marcação HTML.');
  if (!isDecisionText(decided_by)) refuse('DECIDED_BY', 'Informe quem decidiu, sem marcação HTML.');
  if (!isDate(date)) refuse('DATE', 'Informe uma data válida.');
  if (reference != null && !REFERENCE.test(reference)) refuse('REFERENCE', 'A referência é o link de uma issue ou de um PR do GitHub.');
  return { reason: reason.trim(), decided_by: decided_by.trim(), reference: reference ?? null };
}

function writeWithdrawals(root, list) {
  if (withdrawalErrors(list).length) refuse('DATE', 'A data não pode ser anterior à da decisão registrada antes.');
  replaceFile(withdrawalsFile(root), encode(list), path.join(path.dirname(path.resolve(root)), 'withdrawals.json'));
}

// Retira a edição numa única gravação. Não valida a pasta inteira: a retirada precisa funcionar também quando há defeito.
// Nada é apagado, e nenhuma outra edição passa a ser a ativa.
export function withdrawRelease({ root, activeFile, release_id, reason, decided_by, reference, date, onStep = () => {} }) {
  const decision = checkDecision({ reason, decided_by, reference, date }), list = readWithdrawals(root);
  if (openWithdrawal(list, release_id)) refuse('WITHDRAWN', 'Esta edição já está retirada.');
  if (!hasRelease(root, release_id)) refuse('RELEASE', 'Edição inexistente.');
  // Um arquivo da ativa ilegível não impede a retirada.
  let current = null;
  try { current = readJson(activeFile); } catch { /* sem edição ativa legível */ }
  const was_active = current?.release_id === release_id;
  const file = path.join(root, 'dois.json');
  let dois = [];
  if (existsSync(file)) { try { dois = readJson(file); } catch { dois = null; } }
  if (!Array.isArray(dois)) refuse('DOI', 'dois.json ilegível. Recupere-o pelo Git, para a retirada guardar o DOI.');
  const bytes = readFileSync(path.join(root, 'releases', release_id, 'index.json'));
  if (was_active && digest(bytes) !== current.index_sha256) refuse('ACTIVE', 'O índice da edição foi alterado. Recupere-o pelo Git antes de retirar.');
  let packages, selection_sha256, series;
  try {
    const index = JSON.parse(bytes), registry = readFileSync(path.join(root, 'releases', release_id, 'registry.json'));
    if (digest(registry) !== index.registry_sha256) throw 0;
    packages = index.packages.map(({ package_id, version, manifest_sha256 }) => ({ package_id, version, manifest_sha256 }));
    selection_sha256 = index.selection_sha256 ?? null;
    series = JSON.parse(registry).map(x => x.series_id);
  } catch { refuse('RELEASE', 'O índice ou o registro de séries da edição está ilegível ou alterado. Recupere-o pelo Git.'); }
  const record = { release_id, index_sha256: digest(bytes), packages, selection_sha256, series,
    doi: dois.find(x => x?.release_id === release_id)?.doi ?? null, withdrawn_on: date, ...decision, reinstated: null };
  if (withdrawalErrors([record]).length) refuse('RELEASE', 'O índice ou o DOI da edição está fora do contrato. Recupere-o pelo Git.');
  onStep('withdrawals.json');
  writeWithdrawals(root, [...list, record]);
  // Outras edições em uso com alguma versão de pacote em comum. A causa pode valer para elas.
  const names = new Set(packages.map(p => `${p.package_id}/${p.version}`));
  const shared = releasesOf(root).filter(id => id !== release_id && !openWithdrawal(list, id)).filter(id => {
    try { return readJson(path.join(root, 'releases', id, 'index.json')).packages.some(p => names.has(`${p.package_id}/${p.version}`)); } catch { return false; }
  });
  return { was_active, shared };
}

// Registra que a causa acabou e torna a edição ativa de novo, depois de conferir pasta, conversor e direitos.
export function reinstateRelease({ root, activeFile, release_id, reason, decided_by, reference, date, rights = null, check, validation = {}, onStep = () => {} }) {
  const decision = checkDecision({ reason, decided_by, reference, date }), list = readWithdrawals(root), last = readLast(root, activeFile);
  const open = openWithdrawal(list, release_id);
  if (!open) refuse('RELEASE', 'Esta edição não está retirada.');
  if (!hasRelease(root, release_id)) refuse('RELEASE', 'A pasta desta edição foi removida.');
  const blocked = checkUsable(root, release_id, { rights, check, validation }), old = readFileSync(withdrawalsFile(root));
  writeWithdrawals(root, list.map(x => (x === open ? { ...x, reinstated: { decided_on: date, ...decision } } : x)));
  // Se a troca falhar, a retirada volta a valer. Numa interrupção, a ativa anterior continua, e restore conclui.
  if (last?.release_id !== release_id) {
    try { onStep('active'); writeActive(root, activeFile, release_id, { previous: last?.release_id, reason, reference, date }); }
    catch (error) { replaceFile(withdrawalsFile(root), old, path.join(path.dirname(path.resolve(root)), 'withdrawals.json')); throw error; }
  }
  return { previous: last?.release_id === release_id ? null : last?.release_id ?? null, blocked };
}
