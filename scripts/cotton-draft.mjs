// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #7: monta o rascunho do pacote do algodão 2025/26 e a parte dele na seleção, a partir da circular de dezembro de 2026.
// Uso: node scripts/cotton-draft.mjs <cotton.pdf> [pasta]. Sem pasta, local/algodao, que o Git ignora.
// Lê o PDF com o pdftotext do Xpdf (opção -table), que vem no Git para Windows.
// Só grava no computador. Não gera a edição, não autoriza e não publica. Nenhuma mensagem traz valores.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { placeOf } from './local-folder.mjs';

// cotton.pdf da edição de dezembro de 2026, conferido na #7.
export const PDF = '0cf3bfa4a5c6c66a150facc723557bf641d759faefcb8ad74a4160c9f33b7249';
const SOURCE = { source_id: 'usda-fas-cotton-wmt', edition_id: 'ed-2026-12' };
export const RIGHT = 'usda-fas-cotton-wmt--ed-2026-12--values';
const PAGE = 'https://fas-prod.azureedge.us/sites/default/files/2026-12/cotton.pdf';
// O ano comercial do algodão no USDA vai de 1º de agosto a 31 de julho (p. 5 da circular).
const PERIOD = { start: '2025-08-01', end: '2026-07-31' };
const BALES = 'mil fardos de 480 lb';
// 480 lb de 0,45359237 kg por fardo.
export const FACTOR = 0.2177243376;
const METHOD = { method_id: 'fardos-para-mil-t', version: '1.0.0' };
const CONVERSION = 'conversao-de-fardos';
const REASON = 'Valores lidos em mil fardos de 480 lb na Tabela 02 e convertidos para mil toneladas, com uma casa decimal';
const COMMON = `USDA/FAS–PSD, Cotton: World Markets and Trade (${PAGE}), edição de dezembro de 2026, Tabelas 06A, 02 e 01, `
  + 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Recorte de 2025/26 e associação à geometria pelo ModAtlas. '
  + 'Os valores são estimativas do USDA, e edições posteriores podem trazer revisões.';
const NOTE = 'No consumo industrial, os valores por país e o agregado “Outros” foram convertidos pelo ModAtlas de fardos de 480 libras para mil toneladas.';

// Nomes em inglês como a circular escreve, para os países das duas tabelas.
export const CODES = Object.fromEntries(('AFG Afghanistan;AGO Angola;ARG Argentina;AUS Australia;AZE Azerbaijan;BGD Bangladesh;BEN Benin;BOL Bolivia;BRA Brazil;BGR Bulgaria;'
  + 'BFA Burkina Faso;MMR Burma;CMR Cameroon;CAF Central African Republic;TCD Chad;CHN China;COL Colombia;COD Congo (Kinshasa);CIV Cote d\'Ivoire;CUB Cuba;EGY Egypt;'
  + 'ETH Ethiopia;GHA Ghana;GRC Greece;GIN Guinea;HTI Haiti;IND India;IDN Indonesia;IRN Iran;IRQ Iraq;ISR Israel;KAZ Kazakhstan;KEN Kenya;PRK Korea, North;KGZ Kyrgyzstan;'
  + 'MDG Madagascar;MWI Malawi;MLI Mali;MEX Mexico;MOZ Mozambique;NER Niger;NGA Nigeria;PAK Pakistan;PRY Paraguay;PER Peru;SEN Senegal;SOM Somalia;ZAF South Africa;'
  + 'ESP Spain;LKA Sri Lanka;SDN Sudan;SYR Syria;TJK Tajikistan;TZA Tanzania;TGO Togo;TUR Turkey;TKM Turkmenistan;UGA Uganda;USA United States;UZB Uzbekistan;'
  + 'VEN Venezuela;VNM Vietnam;YEM Yemen;ZMB Zambia;ZWE Zimbabwe').split(';').map(x => [x.slice(4), x.slice(0, 3)]));

// table: a única origem aceita para cada camada (decisão do responsável de 30/12/2026, na #7).
const MEASURES = [
  { stage: 'producao', type: 'origin', metric: 'cotton_lint_production', label: 'Produção agrícola', table: 'Tabela 06A', countries: 64,
    product: 'Algodão em pluma', process: 'produção agrícola', basis: 'Fibra já separada da semente, em mil toneladas',
    universe: 'Países com produção positiva publicada na Tabela 06A' },
  { stage: 'mill-use', type: 'manufacturing', metric: 'cotton_domestic_use', label: 'Consumo industrial', table: 'Tabela 02', countries: 10, bales: true,
    product: 'Algodão em pluma', process: 'consumo industrial', basis: 'Pluma processada pela indústria, sobretudo na fiação, e também em outros usos, como não tecidos',
    universe: 'Países que a Tabela 02 publica em separado. A fonte reúne os demais em um agregado, que não está no mapa' }
];
const OTHERS = { kind: 'global', id: 'outros' };
const seriesId = m => 'algodao-' + m.stage;
const encode = value => JSON.stringify(value, null, 2) + '\n';
const convert = bales => Number((bales * FACTOR).toFixed(1));
const number = text => Number(text.replaceAll(',', ''));

const run = promisify(execFile);
// Texto das páginas das três tabelas. 'resumo' é a Tabela 01, 'fardos' a 02 e 'paises' a 06A.
export async function readPages(file) {
  const page = async (first, last) => (await run('pdftotext', ['-table', '-enc', 'UTF-8', '-f', String(first), '-l', String(last), file, '-'], { maxBuffer: 1 << 24 })).stdout;
  return { resumo: await page(9, 9), fardos: await page(10, 10), paises: await page(24, 27) };
}

// Tabelas 01 e 02: um bloco, com nome e seis colunas. A quarta é 2025/26.
function useBlock(text, unit, table, label = 'Domestic Use') {
  if (!text.includes(unit) || !/2022\/23\s+2023\/24\s+2024\/25\s+2025\/26/.test(text)) throw new Error(`Cabeçalho diferente do esperado na ${table}.`);
  const block = new RegExp(`^\\s*${label}\\b[^\\n]*\\n([\\s\\S]*?)^\\s*Total\\s+([^\\n]+)$`, 'm').exec(text);
  if (!block) throw new Error(`Bloco ${label} não encontrado na ${table}.`);
  const rows = new Map();
  for (const line of [...block[1].split('\n'), 'Total ' + block[2]]) {
    const found = /^\s*(\D+?)\s+((?:[\d,]+\s+){5}[\d,]+)\s*$/.exec(line);
    if (found && rows.has(found[1])) throw new Error(`Linha repetida no bloco ${label} da ${table}: ${found[1]}.`);
    if (found) rows.set(found[1], number(found[2].split(/\s+/)[3]));
    else if (line.trim()) throw new Error(`Linha não lida no bloco ${label} da ${table}.`);
  }
  return rows;
}

// Tabela 06A: país, área, produção, importação, consumo, perda, exportação e estoque.
function countryTable(text) {
  if (!text.includes('2025/26') || !text.includes('1,000 Metric Tons')) throw new Error('Cabeçalho diferente do esperado na Tabela 06A.');
  const rows = new Map();
  for (const line of text.split('\n')) {
    const found = /^\s*(\D+?)\s+((?:-?[\d,]+\s+){6}-?[\d,]+)\s*$/.exec(line);
    if (!found) continue;
    if (rows.has(found[1])) throw new Error(`País repetido na Tabela 06A: ${found[1]}.`);
    const [, production, , use] = found[2].split(/\s+/).map(number);
    rows.set(found[1], { production, use });
  }
  if (!rows.has('World')) throw new Error('A Tabela 06A está sem a linha mundial.');
  return rows;
}

const codeOf = name => {
  if (!CODES[name]) throw new Error(`País sem código: ${name}.`);
  return CODES[name];
};

// Devolve { producao, 'mill-use' }, cada um com values (ISO3 → valor na unidade da fonte) e total em mil t. 'mill-use' traz também outros.
export function parseCotton({ resumo, fardos, paises }) {
  const countries = countryTable(paises), bales = useBlock(fardos, '(1000 Bales)', 'Tabela 02'), summary = useBlock(resumo, '(1000 MT)', 'Tabela 01');
  const world = countries.get('World'), total = summary.get('Total');
  const produced = [...countries].filter(([name, r]) => name !== 'World' && r.production > 0);
  const used = [...bales].filter(([name]) => name !== 'Other' && name !== 'Total');
  // Países e "Other" têm de fechar com o total da própria tabela. Cada linha pode arredondar um milhar de fardos.
  const parts = used.reduce((sum, [, n]) => sum + n, bales.get('Other') ?? 0);
  if (Math.abs(parts - bales.get('Total')) > used.length + 1) throw new Error('Países e Other não fecham com o total da Tabela 02.');
  // As três tabelas têm de contar a mesma coisa: cada país, e o mundo, dentro do arredondamento.
  if (world.use !== total) throw new Error('O consumo mundial da Tabela 06A difere do total da Tabela 01.');
  for (const [name, n] of useBlock(resumo, '(1000 MT)', 'Tabela 01', 'Production')) {
    if (name !== 'Other' && countries.get(name === 'Total' ? 'World' : name)?.production !== n) throw new Error(`Produção diferente entre as Tabelas 01 e 06A: ${name}.`);
  }
  for (const [name, n] of used) {
    if (!countries.has(name) || Math.abs(convert(n) - countries.get(name).use) > 1) throw new Error(`Consumo diferente entre as Tabelas 02 e 06A: ${name}.`);
  }
  return {
    producao: { values: new Map(produced.map(([name, r]) => [codeOf(name), r.production])), total: world.production },
    'mill-use': { values: new Map(used.map(([name, n]) => [codeOf(name), n])), total, outros: bales.get('Other') }
  };
}

// sha256 e read só são informados nos testes, com um arquivo inventado. Devolve { files, selection, counts }.
export async function cottonDraft({ root, file, sha256 = PDF, read: pages = readPages }) {
  if (createHash('sha256').update(await readFile(file)).digest('hex') !== sha256) throw new Error('O arquivo não é a circular de dezembro de 2026 conferida.');
  const tables = parseCotton(await pages(file));
  const map = await readFile(path.join(root, 'src/map.svg'), 'utf8');
  const geometry = new Set([...map.matchAll(/<path\s+id=["']([A-Z]{3})["'][^>]*class=["'][^"']*country/g)].map(m => m[1]));
  const names = JSON.parse(await readFile(path.join(root, 'fixtures/countries.json'), 'utf8'));
  const read = MEASURES.map(m => ({ m, ...tables[m.stage] }));
  for (const { m, values, total } of read) {
    if (values.size !== m.countries) throw new Error(`Número de países diferente do conferido: ${m.stage}.`);
    const { outros } = tables[m.stage];
    if (m.bales && outros === undefined) throw new Error(`Falta o agregado Other: ${m.stage}.`);
    if ([...values.values(), total, ...(m.bales ? [outros] : [])].some(v => !Number.isFinite(v) || v <= 0)) throw new Error(`Valor inválido em ${m.stage}.`);
  }
  const ids = [...new Set(read.flatMap(r => [...r.values.keys()]))].sort();
  const lost = ids.filter(id => !geometry.has(id) || !names[id]);
  if (lost.length) throw new Error(`Há território sem contorno ou sem nome: ${lost.join(', ')}.`);

  // A circular revisa os valores de 2025/26: entram como estimativa da fonte (#7).
  const row = (m, entity, value, extra = {}) => ({ series_id: seriesId(m), ...SOURCE, entity, ...PERIOD, dimensions: {}, original_value: value, original_unit: 'mil t',
    status: 'reported', flag: null, reason: null, origin: 'estimated_by_source', revision_state: 'unspecified', transformation: null, correction: null, evidence_id: null, ...extra });
  const conversion = value => ({ original_unit: BALES, transformation: { ...METHOD, value: convert(value) }, evidence_id: CONVERSION });
  const observations = read.flatMap(({ m, values, total }) => [
    ...[...values].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, value]) => row(m, { kind: 'territory', id }, value,
      m.bales ? conversion(value) : {})),
    // "Other" só existe na Tabela 02: entra como o agregado reservado, com a mesma conversão dos países.
    ...(tables[m.stage].outros === undefined ? [] : [row(m, OTHERS, tables[m.stage].outros, conversion(tables[m.stage].outros))]),
    // O total é o publicado em mil t, sem conversão nem soma das linhas.
    row(m, { kind: 'global', id: 'mundo' }, total)]);

  const operations = [['table', true, 'Valores publicados pela fonte'], ['map', true, 'Um valor por território na mesma safra'],
    ['rank', true, 'Mesma definição e safra para os territórios'], ['sum', true, 'Quantidades na mesma unidade'],
    ['share', true, 'O total mundial é o publicado pela fonte'], ['compare', false, 'Produção e consumo medem etapas diferentes e não se subtraem']]
    .map(([operation, allowed, reason]) => ({ operation, allowed, reason }));
  const series = MEASURES.map(m => ({ series_id: seriesId(m), theme_id: 'algodao', indicator_id: m.metric, definition_version: '1.0.0',
    product: m.product, process: m.process, unit: 'mil t', basis: m.basis, universe: m.universe, frequency: 'annual', calendar: 'crop', dimensions: [], operations }));
  const converted = MEASURES.filter(m => m.bales);
  const readme = `# Algodão · USDA/FAS, edição de dezembro de 2026\n\n${COMMON} ${NOTE}\n\n`
    + `- **Origem:** \`cotton.pdf\` de dezembro de 2026, SHA-256 \`${sha256}\`. Os valores são lidos do PDF pelo gerador.\n`
    + '- **Período:** ano comercial do USDA, de 1º de agosto de 2025 a 31 de julho de 2026.\n'
    + `- **Recorte:** ${MEASURES.map(m => `${m.label.toLowerCase()}, ${m.countries} países (${m.table})`).join('; ')}. A exportação fica fora desta versão.\n`
    + `- **Fardos:** ${REASON[0].toLowerCase()}${REASON.slice(1)}. O fator é ${String(FACTOR).replace('.', ',')} mil t por mil fardos.\n`
    + '- **Total mundial:** o publicado, em mil toneladas, sem soma das linhas. O do consumo vem da Tabela 01.\n'
    + '- **Estimativa:** os valores de 2025/26 aparecem como estimativa da fonte, sujeita a revisão (#7).\n'
    + '- **Agregado:** no consumo, a fonte reúne em "Outros" os países que não publica em separado. O valor entra como o agregado `outros`, fora do mapa, e não é atribuído a país.\n'
    + '- **Reprodução:** `node scripts/cotton-draft.mjs <cotton.pdf>`.\n'
    + '- **Reversão:** a edição gerada sai de uso com `npm run packages -- restore` ou `withdraw`, com `--scientific` (docs/DATA-MAINTENANCE.md). Nenhum arquivo é apagado.\n- **Responsáveis:** curadoria, com apoio de outra pessoa quando houver.\n';
  const files = Object.fromEntries(Object.entries({
    'draft.json': { package_id: 'usda-algodao', version: '1.0.0', history: { debut_reason: 'Algodão de 2025/26, para o card de Aprender (#7)' },
      maintainers: { primary: 'curadoria', backup: 'apoio' }, cadence: 'annual', first_review: '2027-08-31', contract_version: '0.2.0', state: 'scientific' },
    'series.json': series,
    'sources.json': [{ ...SOURCE, product_id: 'usda-fas-cotton-wmt', publisher: 'USDA Foreign Agricultural Service', role: 'canonical', url: PAGE, accessed_at: '2026-12-30',
      locator: 'Cotton: World Markets and Trade, dezembro de 2026, Tabelas 06A (pp. 24 a 27), 02 (p. 10) e 01 (p. 9)',
      coverage: MEASURES.map(m => `${m.label}: ${m.countries} países`).join('. '), rights: [{ component: 'values', rights_id: RIGHT }] }],
    'observations.json': observations,
    'entities.json': [...ids.map(id => ({ kind: 'territory', id, name: names[id], mappable: true })), { kind: 'global', id: 'mundo', name: 'Mundo' }, { ...OTHERS, name: 'Outros' }],
    'methods.json': [{ ...METHOD, operation: 'multiply', factor: FACTOR, input_unit: BALES, output_unit: 'mil t', precision: 1, tolerance: 0, missing: 'propagate_null' }],
    'evidence.json': converted.map(m => ({ evidence_id: CONVERSION, ...SOURCE, theme_id: 'algodao', series_id: seriesId(m), decision: 'supports_value', reason: REASON }))
  }).map(([name, value]) => [name, encode(value)]));
  files['README.md'] = readme;
  files['CHANGELOG.md'] = '# Alterações\n\n## 1.0.0\n\nPrimeira versão: produção e consumo industrial de 2025/26.\n';
  const selection = { selections: MEASURES.map(m => ({ id: seriesId(m), label: m.label, as: 'layer', series_id: seriesId(m), ...SOURCE, dimensions: {},
    period: { mode: 'common', ...PERIOD }, layer: { resource_id: 'algodao', stage_id: m.stage, stage_type: m.type } })),
    publishers: [], credits: [{ ...SOURCE, component: 'values', text: COMMON, notes: converted.map(m => ({ series_id: seriesId(m), text: NOTE })) }] };
  return { files, selection, counts: Object.fromEntries(read.map(({ m, values }) => [seriesId(m), values.size])) };
}

// Pasta nova: rascunho/ e selecao.json.
export async function writeCottonDraft(out, { files, selection, counts }) {
  // Dentro do repositório, os valores só podem ir para local/, que o Git ignora.
  const { inLocal, inRepository } = await placeOf(fileURLToPath(new URL('../', import.meta.url)), out);
  if (inRepository && !inLocal) throw new Error('No repositório, grave só dentro de local/.');
  if (existsSync(out)) throw new Error(`A pasta ${out} já existe. Escolha outra ou mova a anterior.`);
  const draft = path.join(out, 'rascunho'), chosen = path.join(out, 'selecao.json');
  await mkdir(draft, { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(path.join(draft, name), text);
  await writeFile(chosen, encode(selection));
  return { draft, selection: chosen, counts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [file, out = path.join(root, 'local/algodao')] = process.argv.slice(2);
  if (!file) { console.error('Uso: node scripts/cotton-draft.mjs <cotton.pdf> [pasta]'); process.exit(2); }
  const { draft, selection, counts } = await writeCottonDraft(path.resolve(out), await cottonDraft({ root, file }));
  console.log(`Rascunho em ${draft} e seleção em ${selection}.`);
  for (const [series, n] of Object.entries(counts)) console.log(`${series}: ${n} países`);
}
