// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #74: monta o rascunho do pacote e a seleção da primeira edição a partir do CSV anual da Ember (docs/D07.md).
// Uso: node scripts/ember-draft.mjs <arquivo.csv> [pasta]. Sem pasta, local/ember, que o Git ignora.
// Só grava no computador. Não gera a edição, não autoriza e não publica. Nenhuma mensagem traz valores.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EDITION, emberCoverage } from '../src/ember-coverage.mjs';
import { placeOf } from './local-folder.mjs';

const YEAR = 2025;
const PERIOD = { start: `${YEAR}-01-01`, end: `${YEAR}-12-31` };
const SOURCE = { source_id: 'ember-yearly-electricity', edition_id: 'ed-2026-12-01' };
const PAGE = 'https://ember-energy.org/data/yearly-electricity-data/';
// Kosovo, Malta e Singapura ficam fora da primeira edição (D07, decisão de 24/12/2026).
const HELD = new Set(['XKX', 'KOS', 'MLT', 'SGP']);
// Crédito aprovado pelo responsável em 23/12/2026 (D07), com os links por extenso. Dividido em 30/12/2026 em texto comum e nota
// da participação renovável (#16), sem mudar palavra: juntos, dão o texto do README.
const COMMON = `Ember, Yearly Electricity Data (${PAGE}), edição de 01/12/2026, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). `
  + 'Recorte de 2025 e associação à geometria pelo ModAtlas.';
const SHARE_NOTE = 'Na participação renovável, Etiópia e Islândia, publicadas pouco acima de 100%, aparecem como 100% no mapa, e a tabela mantém o valor original.';
const METHOD = { method_id: 'razao-renovavel', version: '1.0.0' };
const PROOF = 'razao-renovavel-2025';
// A Ember calcula a intensidade com fatores de emissão de ciclo de vida (metodologia da fonte, "Emissions from Electricity Generation").
const MODEL = 'modelo-intensidade';
const REASONS = { [PROOF]: 'Geração renovável e total iguais em TWh no CSV da edição',
  [MODEL]: 'A metodologia da Ember calcula a intensidade com fatores de emissão de ciclo de vida' };

// stage: camada da página. key: medida em emberCoverage. row e column: linha e coluna do CSV.
// A ficha mostra product, process e basis em uma frase. O texto é o aprovado pelo responsável (D07).
const MEASURES = [
  { stage: 'geracao', key: 'generation_twh', row: 'Total generation', column: 'Generation (TWh)', metric: 'electricity_generation',
    label: 'Geração de eletricidade', unit: 'TWh', sum: true,
    product: 'Eletricidade', process: 'geração bruta no ano', basis: 'Soma de todas as fontes no país, sem a eletricidade importada' },
  { stage: 'intensidade-carbono', key: 'emissions_intensity_gco2e_per_kwh', row: 'Total generation', column: 'Emissions intensity (gCO2e/kWh)',
    metric: 'electricity_carbon_intensity', label: 'Intensidade de carbono da eletricidade', unit: 'gCO₂e/kWh',
    sum: false, modeled: true, product: 'Gases de efeito estufa', process: 'geração de eletricidade',
    basis: 'Estimativa da Ember em gramas de CO₂ equivalente por quilowatt-hora, com fatores de ciclo de vida que incluem o fornecimento de combustíveis e a fabricação dos equipamentos' },
  { stage: 'renovaveis', key: 'renewable_share_pct', row: 'Renewables', column: 'Share of generation (%)', metric: 'renewable_share_electricity',
    label: 'Participação renovável na geração', unit: '%', sum: false, product: 'Fontes renováveis', process: 'geração de eletricidade',
    basis: 'Parcela de hidrelétrica, eólica, solar, bioenergia e outras renováveis na geração total. A Ember conta a bioenergia como renovável e registra ressalvas sobre essa classificação' }
];
const seriesId = m => 'eletricidade-' + m.stage;
// Crédito da Ember no formato 0.4.0, para esta e para as próximas edições.
export const EMBER_CREDIT = { ...SOURCE, component: 'values', text: COMMON,
  notes: [{ series_id: seriesId(MEASURES.find(m => m.stage === 'renovaveis')), text: SHARE_NOTE }] };

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (source[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { rows.push([...row, field.replace(/\r$/, '')]); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  const [header, ...body] = rows;
  return body.filter(r => r.length === header.length).map(r => Object.fromEntries(header.map((name, i) => [name, r[i]])));
}

const number = text => (text === '' || text === undefined ? null : Number(text));

// Linhas de 2025 por território: { [iso]: { name, total, renewable } }.
function territories(rows) {
  const found = new Map();
  for (const row of rows) {
    if (row.Year !== String(YEAR) || row['Area type'] !== 'Country or economy') continue;
    const part = row['Electricity source'] === 'Total generation' ? 'total' : row['Electricity source'] === 'Renewables' ? 'renewable' : null;
    if (!part) continue;
    const iso = row['ISO 3 code'], area = found.get(iso) ?? { name: row.Area };
    if (area[part]) throw new Error(`Linha repetida para ${iso}.`);
    found.set(iso, { ...area, [part]: row });
  }
  return found;
}

const encode = value => JSON.stringify(value, null, 2) + '\n';

// sha256 só é informado nos testes, com um CSV inventado. Devolve { files, selection, counts, held }.
export async function emberDraft({ root, csv, sha256 = EDITION }) {
  if (createHash('sha256').update(csv).digest('hex') !== sha256) throw new Error('O arquivo não é a edição de 01/12/2026 conferida no D07.');
  const map = await readFile(path.join(root, 'src/map.svg'), 'utf8');
  const geometry = [...map.matchAll(/<path\s+id=["']([A-Z]{3})["'][^>]*class=["'][^"']*country/g)].map(m => m[1]);
  const names = JSON.parse(await readFile(path.join(root, 'fixtures/countries.json'), 'utf8'));
  const found = territories(parseCsv(csv.toString('utf8')));
  const values = {}, generation = {};
  for (const [iso, area] of found) {
    const measured = Object.fromEntries(MEASURES.map(m => [m.key, number(area[m.row === 'Renewables' ? 'renewable' : 'total']?.[m.column])]));
    if (Object.values(measured).every(v => v === null)) continue;
    if (Object.values(measured).some(v => v !== null && (!Number.isFinite(v) || v < 0))) throw new Error(`Valor inválido para ${iso}.`);
    values[iso] = measured;
    generation[iso] = { renewableShare: measured.renewable_share_pct, totalShare: number(area.total?.['Share of generation (%)']),
      renewableTWh: number(area.renewable?.['Generation (TWh)']), totalTWh: measured.generation_twh };
  }
  const held = Object.keys(values).filter(iso => HELD.has(iso)).sort();
  for (const iso of held) delete values[iso];
  const ids = Object.keys(values).sort();
  // A evidência da razão só vale para a edição conferida, cuja assinatura já foi verificada acima.
  const coverage = emberCoverage(values, geometry, { sha256: EDITION, year: YEAR, generation });
  const outside = [...new Set(Object.values(coverage).flatMap(c => [...c.review, ...c.withoutGeometry]))];
  if (outside.length) throw new Error(`Há território sem contorno ou com valor fora do esperado: ${outside.join(', ')}.`);

  const counts = {}, observations = [];
  for (const m of MEASURES) {
    const { table, map: drawn } = coverage[m.key], ratios = new Map(drawn.filter(x => x.note).map(x => [x.id, x.value]));
    const published = new Map(table.map(x => [x.id, x.value]));
    counts[seriesId(m)] = published.size;
    for (const id of ids) {
      const value = published.get(id) ?? null, ratio = ratios.get(id);
      const modeled = m.modeled === true && value !== null;
      const operand = (indicator, v) => ({ indicator, value: v, unit: 'TWh' });
      observations.push({ series_id: seriesId(m), ...SOURCE, entity: { kind: 'territory', id }, ...PERIOD, dimensions: {},
        original_value: value, original_unit: m.unit,
        status: value === null ? 'not_available' : value === 0 ? 'reported_zero' : 'reported', flag: null,
        reason: value === null ? 'Sem valor de 2025 na fonte' : null, origin: modeled ? 'modeled_by_source' : 'reported', revision_state: 'unspecified',
        transformation: ratio === undefined ? null : { ...METHOD, value: Math.round(ratio * 1000) / 1000, operands: {
          numerator: operand('Geração renovável', generation[id].renewableTWh), denominator: operand('Geração total', generation[id].totalTWh) } },
        correction: null, evidence_id: modeled ? MODEL : ratio !== undefined ? PROOF : value === 0 ? 'zero-' + m.stage : null });
    }
  }
  const evidence = [...new Map(observations.filter(r => r.evidence_id).map(r => [r.evidence_id,
    { evidence_id: r.evidence_id, ...SOURCE, theme_id: 'eletricidade', series_id: r.series_id, decision: 'supports_value',
      reason: REASONS[r.evidence_id] ?? 'Zero explícito no CSV da edição' }])).values()];

  const operations = sum => [['table', true, 'Valores publicados pela fonte'], ['map', true, 'Um valor por território no mesmo ano'],
    ['rank', true, 'Mesma definição e ano para os territórios'], ['sum', sum, sum ? 'Quantidades na mesma unidade' : 'Razões não se somam'],
    ['share', false, 'O recorte não traz total mundial'], ['compare', false, 'A comparação com outra série ou fonte não foi avaliada']]
    .map(([operation, allowed, reason]) => ({ operation, allowed, reason }));
  const series = MEASURES.map(m => ({ series_id: seriesId(m), theme_id: 'eletricidade', indicator_id: m.metric, definition_version: '1.0.0',
    product: m.product, process: m.process, unit: m.unit, basis: m.basis,
    universe: 'Países e economias com valor de 2025 na fonte e contorno no mapa do ModAtlas, sem Kosovo, Malta e Singapura',
    frequency: 'annual', calendar: 'civil', dimensions: [], operations: operations(m.sum) }));
  const entities = ids.map(id => ({ kind: 'territory', id, name: names[id] ?? found.get(id).name, mappable: true }));
  const sources = [{ ...SOURCE, product_id: 'ember-yearly-electricity', publisher: 'Ember', role: 'canonical', url: PAGE, accessed_at: '2026-12-22',
    locator: 'Yearly Electricity Data, arquivo global anual, linhas Total generation e Renewables de 2025',
    coverage: `${ids.length} países e economias do recorte`, rights: [{ component: 'values', rights_id: 'ember-yearly-electricity--ed-2026-12-01--values' }] }];
  const readme = `# Eletricidade · Ember, edição de 01/12/2026\n\n${COMMON} ${SHARE_NOTE}\n\n- **Arquivo de origem:** CSV anual global, SHA-256 \`${sha256}\`.\n`
    + `- **Recorte:** ${ids.length} países e economias, ano de ${YEAR}, três medidas. Kosovo, Malta e Singapura ficam fora desta edição e aparecem sem dado no mapa.\n`
    + '- **Intensidade de carbono:** é estimativa da Ember, com fatores de ciclo de vida, e aparece como modelada pela fonte.\n'
    + '- **Kosovo:** a fonte usa o código XKX, e o mapa, KOS (decisão 34).\n'
    + '- **Saara Ocidental:** a fonte o trata à parte, e o recorte só traz o Marrocos. No mapa, a parte oeste fica no contorno do Marrocos e recebe a cor dele.\n'
    + '- **Reprodução:** `node scripts/ember-draft.mjs <arquivo.csv>`.\n'
    + '- **Reversão:** a edição gerada sai de uso com `npm run packages -- restore` ou `withdraw`, com `--scientific` (docs/DATA-MAINTENANCE.md). Nenhum arquivo é apagado.\n- **Responsáveis:** curadoria, com apoio de outra pessoa quando houver.\n';
  const files = Object.fromEntries(Object.entries({
    'draft.json': { package_id: 'ember-eletricidade', version: '1.0.0', history: { debut_reason: 'Primeira edição científica do ModAtlas (#74)' },
      maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-06-30', contract_version: '0.2.0', state: 'scientific' },
    'series.json': series, 'sources.json': sources, 'observations.json': observations, 'entities.json': entities,
    'methods.json': [{ ...METHOD, operation: 'ratio', factor: 100, input_unit: 'TWh', output_unit: '%', precision: 3, tolerance: 0, missing: 'propagate_null' }],
    'evidence.json': evidence
  }).map(([name, value]) => [name, encode(value)]));
  files['README.md'] = readme;
  files['CHANGELOG.md'] = '# Alterações\n\n## 1.0.0\n\nPrimeira edição: três medidas de 2025.\n';
  const selection = { selections: MEASURES.map(m => ({ id: m.stage, label: m.label, as: 'layer', series_id: seriesId(m), ...SOURCE,
    dimensions: {}, period: { mode: 'common', ...PERIOD }, layer: { resource_id: 'eletricidade', stage_id: m.stage, stage_type: 'energy_context' } })),
    publishers: [], credits: [EMBER_CREDIT] };
  return { files, selection, counts, held };
}

// Pasta nova: rascunho/ e selecao.json, prontos para `npm run packages -- generate`.
export async function writeEmberDraft(out, { files, selection, counts, held }) {
  // Dentro do repositório, os valores só podem ir para local/, que o Git ignora.
  const { inLocal, inRepository } = await placeOf(fileURLToPath(new URL('../', import.meta.url)), out);
  if (inRepository && !inLocal) throw new Error('No repositório, grave só dentro de local/.');
  if (existsSync(out)) throw new Error(`A pasta ${out} já existe. Escolha outra ou mova a anterior.`);
  const draft = path.join(out, 'rascunho'), chosen = path.join(out, 'selecao.json');
  await mkdir(draft, { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(path.join(draft, name), text);
  await writeFile(chosen, encode(selection));
  return { draft, selection: chosen, counts, held };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [file, out = path.join(root, 'local/ember')] = process.argv.slice(2);
  if (!file) { console.error('Uso: node scripts/ember-draft.mjs <arquivo.csv> [pasta]'); process.exit(2); }
  const { draft, selection, counts, held } = await writeEmberDraft(path.resolve(out), await emberDraft({ root, csv: await readFile(file) }));
  console.log(`Rascunho em ${draft} e seleção em ${selection}.`);
  for (const [series, n] of Object.entries(counts)) console.log(`${series}: ${n} valores`);
  console.log(`Fora desta edição: ${held.join(', ') || 'nenhum'}.`);
}
