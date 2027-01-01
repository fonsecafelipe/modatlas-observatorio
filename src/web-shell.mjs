// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: conteúdo inicial da saída web. Só identidade de temas e etapas; observações, fontes e números
// vêm do leitor. Cada campo entra por lista, para que um campo novo da demonstração não vaze para a página.
const pick = (from, keys) => Object.fromEntries(keys.map(key => [key, from[key]]));

// Etapas que as edições montadas oferecem como camada, sem repetição.
export function offeredStages(files) {
  const layers = [...files].filter(([name]) => name.endsWith('/catalog.json'))
    .flatMap(([, text]) => JSON.parse(text).data.selections.filter(s => s.as === 'layer'));
  return [...new Map(layers.map(({ resource_id, stage_id }) => [`${resource_id}/${stage_id}`, { resource_id, stage_id }])).values()];
}

const FONTS = {
  'fonte-wdxl-lubrifont': ['The WDXL Lubrifont Project Authors e The ZCOOL QingKe HuangYou Project Authors', 'WDXL Lubrifont SC'],
  'fonte-saira': ['The Saira Project Authors', 'Saira'],
  'fonte-saira-condensed': ['The Saira Project Authors', 'Saira Condensed'],
  'fonte-saira-extra-condensed': ['The Saira Project Authors', 'Saira Extra Condensed'],
  'fonte-ubuntu-mono': ['Canonical Ltd', 'Ubuntu Mono']
};
// Crédito das fontes embutidas, para o registro da página científica. A licença é a da decisão vigente,
// e o endereço, o da pasta de origem no commit usado. A barreira confere se a decisão está aberta.
export function fontCredits({ repository, commit, fonts }, decisions) {
  return [...new Map(fonts.map(f => [f.rights_source, f])).values()].map(({ rights_source: id, source }) => {
    const right = decisions.find(d => d.source_id === id && d.component === 'font');
    if (!right || !FONTS[id]) throw new Error(`Fonte sem crédito ou decisão: ${id}`);
    const [publisher, title] = FONTS[id];
    return { id, edition_id: right.edition_id, publisher, title, url: `${repository}/tree/${commit}/${source.slice(0, source.lastIndexOf('/'))}`,
      license_id: right.license_id, license_url: right.license_url };
  });
}

const REPOSITORY = 'https://github.com/fonsecafelipe/modatlas-observatorio';
const PROJECT = [
  ['mapa-base', 'geometry', 'Natural Earth', 'Admin 0 – Countries 5.1.2, escala 1:50 milhões', 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/'],
  ['unicode-cldr', 'names', 'Unicode, Inc.', 'Unicode CLDR 48, 55 nomes de países e territórios em português', 'https://cldr.unicode.org/'],
  ['icones-recursos', 'icons', 'Felipe Fonseca', 'Ícones do ModAtlas, desenhados com assistência de IA', REPOSITORY],
  ['modatlas', 'editorial', 'Felipe Fonseca', 'Textos do ModAtlas', REPOSITORY],
  ['modatlas', 'code', 'Felipe Fonseca', 'Código do ModAtlas', REPOSITORY]
];
// Crédito do mapa, dos nomes do CLDR, dos ícones, dos textos e do código, com a licença da decisão vigente. O do mapa é voluntário.
export function projectCredits(decisions) {
  return PROJECT.map(([id, component, publisher, title, url]) => {
    const right = decisions.find(d => d.source_id === id && d.component === component);
    if (!right) throw new Error(`Componente sem decisão: ${id}/${component}`);
    return { id, edition_id: right.edition_id, publisher, title, url, license_id: right.license_id, license_url: right.license_url };
  });
}

// credits: registro da página científica. Na demonstração, vazio.
export function buildShell({ catalog, countries, resources }, offered, credits = []) {
  if (!offered.length) throw new Error('A saída web precisa de ao menos uma etapa.');
  const wanted = new Set(offered.map(o => `${o.resource_id}/${o.stage_id}`));
  const kept = resources.flatMap(resource => {
    const stages = resource.stages.filter(s => wanted.delete(`${resource.id}/${s.id}`));
    return stages.length ? [{ ...pick(resource, ['id', 'label', 'family', 'hue', 'description']), context: [],
      stages: stages.map(s => pick(s, ['id', 'label', 'stage_type', 'metric'])) }] : [];
  });
  if (wanted.size) throw new Error(`Etapa fora do catálogo: ${[...wanted].join(', ')}`);
  const families = catalog.families.filter(f => kept.some(r => r.family === f.id)).map(f => pick(f, ['id', 'label', 'description']));
  return {
    // Aviso, nota das fontes, Aprender e a marca da abertura só existem nas edições que os declaram.
    catalog: { ...pick(catalog, ['version', 'title', 'subtitle', 'provenance_schema_version', 'demo_only',
      ...['notice', 'sources_note', 'learn', 'opening'].filter(key => catalog[key] !== undefined)]), default_resource: kept[0].id, families },
    countries: { ...countries }, resources: kept, sourceRegistry: credits, nationalDetails: {}, auditFindings: [],
    globalContext: { version: catalog.version, entries: [] }, industrialEvidence: { version: catalog.version, entries: [] },
    comparabilityAudits: [], photos: []
  };
}
