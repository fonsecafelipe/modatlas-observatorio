# Algodão · USDA/FAS, edição de dezembro de 2026

USDA/FAS–PSD, Cotton: World Markets and Trade (https://fas-prod.azureedge.us/sites/default/files/2026-12/cotton.pdf), edição de dezembro de 2026, Tabelas 06A, 02 e 01, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Recorte de 2025/26 e associação à geometria pelo ModAtlas. Os valores são estimativas do USDA, e edições posteriores podem trazer revisões. No consumo industrial, os valores por país e o agregado “Outros” foram convertidos pelo ModAtlas de fardos de 480 libras para mil toneladas.

- **Origem:** `cotton.pdf` de dezembro de 2026, SHA-256 `0cf3bfa4a5c6c66a150facc723557bf641d759faefcb8ad74a4160c9f33b7249`. Os valores são lidos do PDF pelo gerador.
- **Período:** ano comercial do USDA, de 1º de agosto de 2025 a 31 de julho de 2026.
- **Recorte:** produção agrícola, 64 países (Tabela 06A); consumo industrial, 10 países (Tabela 02). A exportação fica fora desta versão.
- **Fardos:** valores lidos em mil fardos de 480 lb na Tabela 02 e convertidos para mil toneladas, com uma casa decimal. O fator é 0,2177243376 mil t por mil fardos.
- **Total mundial:** o publicado, em mil toneladas, sem soma das linhas. O do consumo vem da Tabela 01.
- **Estimativa:** os valores de 2025/26 aparecem como estimativa da fonte, sujeita a revisão (#7).
- **Agregado:** no consumo, a fonte reúne em "Outros" os países que não publica em separado. O valor entra como o agregado `outros`, fora do mapa, e não é atribuído a país.
- **Reprodução:** `node scripts/cotton-draft.mjs <cotton.pdf>`.
- **Reversão:** a edição gerada sai de uso com `npm run packages -- restore` ou `withdraw`, com `--scientific` (docs/DATA-MAINTENANCE.md). Nenhum arquivo é apagado.
- **Responsáveis:** curadoria, com apoio de outra pessoa quando houver.
