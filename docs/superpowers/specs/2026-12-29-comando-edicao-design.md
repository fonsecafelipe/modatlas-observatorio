# Comando da edição autorizada: desenho

**Data:** 29/12/2026
**Situação:** aprovado pelo responsável em 29/12/2026. Implementado no mesmo PR. Não autoriza edição, destino nem mudança em servidor.
**Issue:** #74 do repositório anterior, passo 5 da #84.

## Objetivo

Montar, a partir de `packages/`, a página que irá ao endereço com senha. Até aqui só existia a prévia de `local/`, feita do CSV, e copiá-la para o servidor contornaria a barreira.

## Decisões do responsável, 29/12/2026

- O aviso "Edição privada para conferência, ainda não publicada" e as citações com o endereço privado ficam como estão.
- A página aprovada e a barreira não mudam.

## Desenho

| Parte | Papel |
|---|---|
| `scripts/edition.mjs draft` | Confere os pacotes, monta a página de conferência e o rascunho da autorização em `local/` e informa se o registro já tem estes arquivos exatos |
| `scripts/edition.mjs build` | Grava em `dist/edicao/`, só com autorização registrada que corresponda exatamente. Com a edição retirada, grava a página de aviso que já existe |
| `scripts/edition-texts.mjs` | Textos aprovados, usados pela prévia e pelo comando |

- **Nada se autoriza sozinho.** A autorização entra em `docs/licensing/release-authorizations.json` por PR próprio, depois do sim expresso do responsável.
- **Nada é enviado.** O envio segue [HOSPEDAGEM.md](../../HOSPEDAGEM.md), que não traz usuário, senha nem endereço.
- **Quem decide é a barreira.** O aviso de "já autorizada" do `draft` só informa.
- **Diferença em relação ao desenho aprovado.** O `draft` grava também a página de conferência. É ela que o responsável confere e que a frente C testa, e assim não é preciso usar a prévia feita do CSV.
- **A retirada pode ser urgente.** A página de aviso não depende da validação dos pacotes nem de autorização.

## Ajustes que o desenho pede

- `tests/publication-gate.test.mjs` exigia o registro de autorizações vazio e falharia quando a primeira entrasse. Passa a conferir a forma de cada linha.
- `.gitattributes` fixa LF em `src/` e no `CITATION.cff`, que entram na página. Sem isso, um clone com `core.autocrlf=true` produz outros resumos, e a barreira recusa a edição autorizada.

## Testes

Com CSV, valores e autorizações inventados:

- Sem autorização, ou com a de outro conteúdo, nada é gravado.
- Com autorização de ensaio, a saída é igual, byte a byte, à página conferida.
- Com a edição retirada, a saída vira a página de aviso, sem os dados.
- Falha no meio da gravação já é coberta pelos testes de `publishWeb`, que o comando usa sem alterar.

Fora do CI, a página feita de `packages/` é comparada com a prévia aprovada, e os resumos são recalculados em clones limpos.
