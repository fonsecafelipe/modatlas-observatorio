// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { applyProvenance } from '../src/provenance.mjs';
import { unreadableAudits } from '../src/comparability.mjs';

async function readJson(file, fallback) {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) { if (error?.code === 'ENOENT') return fallback; throw error; }
}

function formatGlobalValue(entry) {
  if (!Number.isFinite(entry?.value)) return '—';
  const maximumFractionDigits = Math.abs(entry.value) < 1 ? 2 : 1;
  const formatted = entry.value.toLocaleString('pt-BR', { maximumFractionDigits });
  return `${formatted}${entry.unit ? ` ${entry.unit}` : ''}`;
}

function projectGlobalContext(resources, globalContext, sourceRegistry) {
  const entries = globalContext?.entries || [];
  if (!entries.length) return resources;
  const sourceById = Object.fromEntries((sourceRegistry || []).map(source => [source.id, source]));
  return resources.map(resource => {
    const relevant = entries.filter(entry => entry.resource_ids?.includes(resource.id));
    if (!relevant.length) return resource;
    const context = relevant.map(entry => {
      const source = sourceById[entry.source_id];
      return {
        source_id: entry.source_id,
        ...(entry.edition_id ? { edition_id: entry.edition_id } : {}),
        label: `Contexto global · ${entry.label}`,
        value: formatGlobalValue(entry),
        reference_period: entry.reference_period,
        source: [
          source ? `${source.publisher} — ${source.title}` : entry.source_id,
          entry.notes
        ].filter(Boolean).join('. ')
      };
    });
    // O contexto do próprio recurso permanece. Só sai com substituição declarada pelo item global.
    const replaced = relevant.some(entry => entry.replaces_local_context === true);
    return { ...resource, context: replaced ? context : [...(resource.context || []), ...context] };
  });
}

export async function loadAtlasData(root) {
  const catalog = await readJson(path.join(root, 'data', 'catalog.json'), {});
  const countries = await readJson(path.join(root, 'data', 'countries.json'), {});
  const rawResources = (await Promise.all(
    (catalog.data_files || []).map(rel => readJson(path.join(root, rel), []))
  )).flat();
  const provenance = await readJson(path.join(root, 'data', 'provenance.json'), { layers: {} });
  const sourceRegistry = await readJson(path.join(root, 'data', 'source-registry.json'), []);
  const nationalDetails = await readJson(path.join(root, 'data', 'national-details.json'), {});
  const auditFindings = await readJson(path.join(root, 'data', 'audit-findings.json'), []);
  const globalContext = await readJson(path.join(root, 'data', 'global-context.json'), { version: '1.0', entries: [] });
  const industrialEvidence = await readJson(path.join(root, catalog.metadata_files?.industrial_evidence || 'data/industrial-evidence.json'), { version: '1.0', entries: [] });
  const comparabilityAudits = await Promise.all((catalog.comparability_audit_files || []).map(rel => readJson(path.join(root, rel), {})));
  const unread = unreadableAudits(comparabilityAudits);
  if (unread.length) throw new Error(`Auditoria em formato não lido: ${unread.join(', ')}. Use matrix com metrics ou metric_ids.`);
  const resources = projectGlobalContext(applyProvenance(rawResources, provenance), globalContext, sourceRegistry);
  return { catalog, countries, resources, provenance, sourceRegistry, nationalDetails, auditFindings, globalContext, industrialEvidence, comparabilityAudits };
}
