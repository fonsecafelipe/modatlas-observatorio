# Build web com os dados fora da página (#87)

**Situação:** desenho aprovado pelo responsável em 23/12/2026. Implementado e incorporado no PR 133 do repositório anterior.

## Objetivo

Gerar uma página que leva só temas e etapas, com os valores em arquivos ao lado, passando pela barreira da #117. Só com o piloto fictício.

## Decisões

- `npm run build:web` grava `dist/web/index.html` e `dist/web/data/`. `npm run serve:web` gera e abre no computador. A demonstração completa (`npm run build`) e o portátil não mudam.
- As duas edições do piloto passam pelo gerador e pela leitura de disco de uma edição real, em pasta temporária. Nenhum dado novo entra no repositório.
- A barreira confere página e arquivos antes e depois da montagem. Uma recusa não grava nada.
- Os dados são gravados antes da página, e o índice depois dos arquivos que ele cita. Uma falha no meio pode deixar arquivos de duas gerações. O leitor recusa a mistura com `INTEGRITY`, e repetir o build corrige.
- Os arquivos de uma edição que saiu são removidos. Um arquivo desconhecido em `data/` impede a gravação e não é apagado.
- `rights[].notes` não sai nos metadados.
- O navegador só calcula resumos em HTTPS e em localhost. Fora disso, o leitor responde `INSECURE`.
- A página científica recebe em `sourceRegistry` o crédito das fontes tipográficas, com a licença da decisão vigente. Na demonstração, o registro fica vazio.

## Fora desta entrega

- A ligação da página aos valores e a V6 têm [desenho próprio](2026-12-23-ligacao-web-design.md).
- A página fixa de aviso tem [desenho próprio](2026-12-23-pagina-aviso-design.md).
- Cache fica na #88.
