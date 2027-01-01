// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0
// #74: textos e página da edição privada, em um só lugar para a prévia (ember-page.mjs) e para a saída autorizada (edition.mjs).
// Mudar um texto muda a página e pede nova conferência e nova autorização.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { buildPayload } from './render.mjs';

export const RELEASE = 'eletricidade-2025';
// Textos aprovados pelo responsável em 24/12/2026 (D07).
const CATALOG = { version: RELEASE, title: 'ModAtlas', subtitle: 'Observatório para ensino e pesquisa em Moda', demo_only: false,
  provenance_schema_version: 3, learn: false, notice: 'Edição privada para conferência, ainda não publicada.',
  sources_note: 'Os números desta edição vêm do Yearly Electricity Data, da Ember, na edição de 1º de dezembro de 2026, sob licença CC BY 4.0. '
    + 'A edição traz apenas indicadores de eletricidade de 2025. A Ember pode estimar parte dos valores do último ano a partir de séries mensais.',
  families: [{ id: 'energia', label: 'Energia', description: 'Eletricidade dos países e das economias onde fábricas e redes digitais funcionam.' }] };
const RESOURCE = { id: 'eletricidade', label: 'Eletricidade', family: 'energia', hue: 52,
  description: 'Indicadores nacionais da geração de eletricidade em 2025. Eles descrevem a rede do país onde a Moda produz e circula, e não medem o consumo de uma fábrica, de uma marca ou de uma peça.' };

export const COTTON_RELEASE = 'eletricidade-2025-algodao-2025-26';
// Aceitos pelo responsável em 31/12/2026, com a edição de agosto do algodão. A troca para a de dezembro (#7) mudou só o mês da edição.
// Aprender aparece nesta edição, por decisão do responsável de 30/12/2026. eletricidade-2025 continua sem ela.
// O aviso da abertura, aprovado em 30/12/2026, vale só para esta edição. eletricidade-2025 guarda o dela.
const COTTON_CATALOG = { ...CATALOG, version: COTTON_RELEASE, learn: true, opening: true, notice: 'Primeira edição aberta do ModAtlas. Novos temas entram aos poucos.',
  sources_note: 'Os números de eletricidade vêm do Yearly Electricity Data, da Ember, na edição de 1º de dezembro de 2026. '
    + 'Os de algodão vêm do Cotton: World Markets and Trade, do USDA, na edição de dezembro de 2026. Os valores usados das duas fontes estão sob licença CC BY 4.0. '
    + 'A eletricidade é de 2025, e o algodão, da safra de agosto de 2025 a julho de 2026. A Ember pode estimar parte dos valores do último ano a partir de séries mensais. '
    + 'Os valores do algodão são estimativas do USDA na edição de dezembro de 2026, e edições posteriores podem trazer revisões.',
  families: [...CATALOG.families, { id: 'materiais', label: 'Materiais', description: 'Fibras e matérias que viram fio, tecido e roupa.' }] };
const COTTON = { id: 'algodao', label: 'Algodão', family: 'materiais', hue: 42,
  description: 'Produção e consumo industrial de algodão em pluma na safra 2025/26. Os números são por país, e o consumo traz o agregado “Outros”. Eles não descrevem as condições de trabalho nem uma marca ou peça.' };

// Só as edições com textos aprovados pelo responsável. Uma edição nova entra aqui depois do aceite dele.
// resources: os temas da edição, sem as etapas, que vêm da seleção.
export const EDITION_TEXTS = { [RELEASE]: { catalog: CATALOG, resources: [RESOURCE] }, [COTTON_RELEASE]: { catalog: COTTON_CATALOG, resources: [RESOURCE, COTTON] } };
export const hasTexts = release_id => Object.hasOwn(EDITION_TEXTS, release_id);

// A página da edição, com os textos aprovados. release: o que readRelease devolve.
// texts só é informado na prévia e nos testes, para textos ainda em proposta.
export async function editionPayload(root, release, texts) {
  const { release_id } = release.index;
  if (!texts && !hasTexts(release_id)) throw new Error(`Os textos aprovados são da edição ${Object.keys(EDITION_TEXTS).join(', ')}, e não de ${release_id}.`);
  const { catalog, resources } = texts ?? EDITION_TEXTS[release_id];
  if (catalog.version !== release_id) throw new Error(`Os textos são de ${catalog.version}, e não de ${release_id}.`);
  const metrics = new Map(release.packages.flatMap(p => p.series).map(s => [s.series_id, s.indicator_id]));
  const layers = release.selection.selections.filter(s => s.layer), known = new Set(resources.map(r => r.id));
  const lost = layers.find(s => !known.has(s.layer.resource_id));
  if (lost) throw new Error(`Falta o texto do tema ${lost.layer.resource_id}.`);
  const themes = resources.map(resource => ({ ...resource, stages: layers.filter(s => s.layer.resource_id === resource.id)
    .map(s => ({ id: s.layer.stage_id, label: s.label, stage_type: s.layer.stage_type, metric: metrics.get(s.series_id) })) }));
  const empty = themes.find(r => !r.stages.length);
  if (empty) throw new Error(`O tema ${empty.id} não tem camada na edição.`);
  const countries = JSON.parse(await readFile(path.join(root, 'fixtures/countries.json'), 'utf8'));
  return buildPayload({ catalog, countries, resources: themes });
}
