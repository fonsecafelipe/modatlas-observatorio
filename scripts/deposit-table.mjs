// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Monta a tabela só com os valores de uma edição, para o registro de dados do Zenodo (#10). Grava em local/ e não envia nada.
// Ficam de fora os nomes de países, as definições e as notas. A tabela inteira sai sob CC BY 4.0, e por isso toda fonte precisa estar sob ela.
// Vale o registro de direitos e de retiradas de agora, e não só o do dia da edição.
// Rode antes npm run validate:packages. Uso: node scripts/deposit-table.mjs <edição> [pasta dentro de local/]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rowValue, hasValue } from '../src/slice.mjs';
import { blockedComponents, openWithdrawal } from '../src/package-release.mjs';
import { readRelease } from './read-release.mjs';

const HEADER = 'indicador,codigo,inicio,fim,valor,unidade,valor_na_fonte,unidade_na_fonte,calculo,origem,situacao,fonte,edicao_da_fonte';
// O título da obra não está em sources.json. Fonte ou edição sem crédito aqui impede a tabela.
export const CREDITS = {
  'ember-yearly-electricity ed-2026-12-01': { title: 'Ember, Yearly Electricity Data', edition: 'edição de 01/12/2026',
    note: 'A Ember pode estimar parte dos valores do último ano a partir de séries mensais.' },
  'usda-fas-cotton-wmt ed-2026-12': { title: 'USDA/FAS–PSD, Cotton: World Markets and Trade', edition: 'edição de dezembro de 2026, Tabelas 06A, 02 e 01',
    note: 'Os valores são estimativas do USDA, e edições posteriores podem trazer revisões.' },
};
// O que cada indicador mede. Indicador sem linha aqui impede a tabela.
const INDICATORS = {
  electricity_generation: 'Geração de eletricidade no ano.',
  electricity_carbon_intensity: 'Intensidade de carbono da eletricidade gerada, estimada pela Ember com fatores de emissão de ciclo de vida.',
  renewable_share_electricity: 'Participação das fontes renováveis na geração de eletricidade.',
  cotton_lint_production: 'Produção agrícola de algodão em pluma.',
  cotton_domestic_use: 'Consumo industrial de algodão.',
};
const cell = value => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function depositTable({ index, packages, rights }, { rights: current, withdrawals }, known = CREDITS, described = INDICATORS) {
  if (openWithdrawal(withdrawals, index.release_id)) throw new Error(`Edição retirada: ${index.release_id}.`);
  const lines = [], conversions = new Map(), indicators = new Map(), credits = [];
  for (const pkg of packages) {
    const series = new Map(pkg.series.map(s => [s.series_id, s]));
    if (blockedComponents(pkg.sources, current).length) throw new Error(`Há componente sem permissão atual em ${pkg.package_id}.`);
    for (const s of pkg.sources) {
      const credit = known[`${s.source_id} ${s.edition_id}`];
      if (!credit) throw new Error(`Fonte sem crédito no script: ${s.source_id} ${s.edition_id}.`);
      credits.push([`- ${credit.title} (${s.url}), ${credit.edition}, acesso em ${s.accessed_at}, CC BY 4.0.`, credit.note].filter(Boolean).join(' '));
    }
    for (const row of pkg.observations) {
      const open = [rights, current].every(list => list.some(r => r.source_id === row.source_id && r.edition_id === row.edition_id && r.component === 'values' && r.license_id === 'CC-BY-4.0'));
      if (!open) throw new Error(`Fonte sem CC BY 4.0 registrada: ${row.source_id} ${row.edition_id}.`);
      const { indicator_id, unit } = series.get(row.series_id);
      if (!described[indicator_id]) throw new Error(`Indicador sem descrição no script: ${indicator_id}.`);
      indicators.set(indicator_id, `- \`${indicator_id}\` (${unit}): ${described[indicator_id]}`);
      let calculation = '';
      if (row.transformation) {
        const method = pkg.methods.find(m => m.method_id === row.transformation.method_id && m.version === row.transformation.version);
        calculation = method.operation === 'ratio' ? 'razao' : 'conversao';
        const how = method.operation === 'ratio' ? 'razão entre duas grandezas publicadas pela fonte, calculada pelo ModAtlas'
          : `convertido pelo ModAtlas de ${method.input_unit} para ${method.output_unit}, com o fator ${method.factor}`;
        const key = `\`${indicator_id}\`: ${how}`;
        conversions.set(key, (conversions.get(key) ?? 0) + 1);
      }
      const original = row.original_value === null ? '' : String(row.original_value);
      lines.push([indicator_id, row.entity.id, row.start, row.end, hasValue(row) ? String(rowValue(row)) : '', unit,
        original, row.original_unit, calculation, row.origin, row.status, row.source_id, row.edition_id].map(cell).join(','));
    }
  }
  lines.sort();
  const readme = [
    `# ModAtlas: valores da edição \`${index.release_id}\``,
    'Arquivo `valores.csv`, sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com o crédito de cada fonte.',
    'O ModAtlas fez um recorte das fontes e os cálculos listados abaixo.',
    '## Fontes', [...new Set(credits)].join('\n'),
    '## Indicadores', [...indicators.values()].sort().join('\n'),
    '## Colunas',
    '`codigo` é o ISO 3166-1 de três letras, `mundo` para o total publicado ou `outros` para o agregado da fonte. '
    + '`origem` diz se o valor foi informado (`reported`), estimado (`estimated_by_source`) ou modelado (`modeled_by_source`) pela fonte. '
    + '`valor_na_fonte` e `unidade_na_fonte` trazem o número como a fonte o publicou. Em `calculo`, `conversao` quer dizer que `valor` foi obtido de `valor_na_fonte`. '
    + '`razao` quer dizer que o ModAtlas recalculou `valor` a partir de duas outras grandezas da fonte, e `valor_na_fonte` é o percentual que ela publicou. '
    + '`situacao` diz se há valor: quando não há, `valor` fica vazio.',
    ...(conversions.size ? ['## Cálculos', [...conversions].sort().map(([c, n]) => `- ${c}, em ${n} linha(s).`).join('\n')] : []),
  ].join('\n\n') + '\n';
  return { csv: [HEADER, ...lines, ''].join('\n'), readme, rows: lines.length };
}

async function main([releaseId, out]) {
  if (!releaseId) throw new Error('Uso: node scripts/deposit-table.mjs <edição> [pasta dentro de local/]');
  const root = fileURLToPath(new URL('..', import.meta.url)), local = path.join(root, 'local');
  const target = path.resolve(root, out ?? path.join('local', 'deposito', releaseId));
  if (path.relative(local, target).startsWith('..') || path.isAbsolute(path.relative(local, target))) throw new Error('A saída precisa ficar dentro de local/.');
  const folder = path.join(root, 'packages'), release = await readRelease(folder, releaseId);
  const read = async name => JSON.parse(await readFile(path.join(folder, name), 'utf8').catch(error => { if (error.code === 'ENOENT' && name === 'withdrawals.json') return '[]'; throw error; }));
  const { csv, readme, rows } = depositTable(release, { rights: await read('rights.json'), withdrawals: await read('withdrawals.json') });
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, 'valores.csv'), csv);
  await writeFile(path.join(target, 'LEIAME.md'), readme);
  console.log(`Tabela gravada em ${path.relative(root, target)}: ${rows} linhas. Nada foi enviado. O depósito pede autorização própria.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
