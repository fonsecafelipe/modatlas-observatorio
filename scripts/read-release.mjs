// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Lê uma edição pelos resumos do índice. Rode antes npm run validate:packages: aqui só se confere a integridade.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { RELEASE_CONTRACTS, validDois } from '../src/package-validation.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function readRelease(root, releaseId) {
  if (!/^[a-z][a-z0-9_-]*$/.test(releaseId)) throw new Error('Edição inválida.');
  const index = JSON.parse(await readFile(path.join(root, 'releases', releaseId, 'index.json'), 'utf8'));
  const rightsBytes = await readFile(path.join(root, 'releases', releaseId, 'rights.json'));
  if (digest(rightsBytes) !== index.rights_sha256) throw new Error('Cópia dos direitos divergente.');
  const packages = [];
  for (const item of index.packages) {
    const dir = path.join(root, item.package_id, item.version);
    const bytes = await readFile(path.join(dir, 'manifest.json'));
    if (digest(bytes) !== item.manifest_sha256) throw new Error(`Manifesto divergente em ${item.package_id}.`);
    const pkg = { package_id: item.package_id, version: item.version, series: [], sources: [], observations: [], entities: [], methods: [], evidence: [] };
    const manifest = JSON.parse(bytes);
    pkg.state = manifest.state;
    for (const file of manifest.files) {
      const content = await readFile(path.join(dir, file.path));
      if (digest(content) !== file.sha256) throw new Error(`Arquivo divergente em ${item.package_id}: ${file.path}.`);
      const name = path.basename(file.path, '.json');
      if (file.path.endsWith('.json')) pkg[name] = JSON.parse(content);
    }
    packages.push(pkg);
  }
  // Desde o contrato 0.3.0, a seleção de camadas faz parte da edição e é obrigatória quando há dado científico.
  let selection = null;
  if (index.selection_sha256) {
    const text = await readFile(path.join(root, 'releases', releaseId, 'selection.json'));
    if (digest(text) !== index.selection_sha256) throw new Error('Seleção de camadas divergente.');
    selection = JSON.parse(text);
  } else if (RELEASE_CONTRACTS.includes(index.contract_version) || packages.some(p => p.state === 'scientific')) {
    throw new Error('A edição não registra a seleção de camadas.');
  }
  // O DOI fica fora da pasta, porque pode ser registrado depois da edição.
  const doisFile = path.join(root, 'dois.json');
  let dois = [];
  if (existsSync(doisFile)) {
    const bytes = await readFile(doisFile);
    // Decodifica como a validação.
    try { dois = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch { dois = null; }
    if (!validDois(dois)) throw new Error('dois.json ilegível ou fora do formato. Recupere-o pelo Git.');
  }
  // Direitos do corte. A permissão de uso vem sempre do registro atual.
  return { index, packages, rights: JSON.parse(rightsBytes), selection, doi: dois.find(x => x.release_id === releaseId)?.doi ?? null };
}
