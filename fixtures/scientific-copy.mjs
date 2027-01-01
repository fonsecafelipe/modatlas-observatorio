// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Transforma a demonstração em edição científica simulada, só para testes: marca a edição e troca os textos que falam em demonstração.
// Os dados continuam inventados.
export function asScientific(payload) {
  const { catalog, resources } = payload;
  Object.assign(catalog, { title: 'ModAtlas', subtitle: 'Atlas', demo_only: false });
  for (const text of [...catalog.families, ...resources]) text.description = 'Descrição de teste';
  for (const [i, stage] of resources.flatMap(r => r.stages).entries()) stage.label = `Etapa ${i + 1}`;
  return payload;
}

// O mesmo para a entrada de buildArtifacts: pacotes declarados científicos e fontes com endereço comum, no lugar do reservado a exemplos.
export function simulate(input) {
  for (const { packages } of input.releases) for (const pkg of packages) {
    pkg.state = 'scientific';
    for (const source of pkg.sources) source.url = source.url.replace('.invalid', '.example.org');
  }
  return input;
}
