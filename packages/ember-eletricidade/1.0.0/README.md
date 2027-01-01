# Eletricidade · Ember, edição de 01/12/2026

Ember, Yearly Electricity Data (https://ember-energy.org/data/yearly-electricity-data/), edição de 01/12/2026, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Recorte de 2025 e associação à geometria pelo ModAtlas. Na participação renovável, Etiópia e Islândia, publicadas pouco acima de 100%, aparecem como 100% no mapa, e a tabela mantém o valor original.

- **Arquivo de origem:** CSV anual global, SHA-256 `130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81`.
- **Recorte:** 92 países e economias, ano de 2025, três medidas. Kosovo, Malta e Singapura ficam fora desta edição e aparecem sem dado no mapa.
- **Intensidade de carbono:** é estimativa da Ember, com fatores de ciclo de vida, e aparece como modelada pela fonte.
- **Kosovo:** a fonte usa o código XKX, e o mapa, KOS (decisão 34).
- **Saara Ocidental:** a fonte o trata à parte, e o recorte só traz o Marrocos. No mapa, a parte oeste fica no contorno do Marrocos e recebe a cor dele.
- **Reprodução:** `node scripts/ember-draft.mjs <arquivo.csv>`.
- **Reversão:** a edição gerada sai de uso com `npm run packages -- restore` ou `withdraw`, com `--scientific` (docs/DATA-MAINTENANCE.md). Nenhum arquivo é apagado.
- **Responsáveis:** curadoria, com apoio de outra pessoa quando houver.
