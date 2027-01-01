# Gerador e edição ativa em `packages/` (#74)

24/12/2026. Desenho aprovado pelo responsável. Escrito com assistência do Claude.

## Objetivo

Os comandos de `npm run packages` passam a trabalhar também em `packages/`, a pasta dos dados reais da [decisão 15](../../DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15), que só tinha o validador.

## Desenho

- **Escolha expressa.** `--scientific` leva o comando a `packages/`. Sem a opção, tudo continua em `fixtures/packages/`.
- **Uma edição ativa por pasta.** A científica fica em `maintenance/scientific/active-release.json`, com a agenda dos pacotes reais ao lado. Uma só edição ativa foi descartada, porque gerar a primeira edição real tiraria a da demonstração.
- **Direitos do inventário oficial.** Ao gerar, `packages/rights.json` recebe de `docs/licensing/component-rights.json` só os registros das fontes usadas nos pacotes e nas coordenadas. O corte de cada edição só leva as fontes dela. `restore` e `reinstate` comparam o corte da edição com o inventário atual, e não com essa cópia.
- **Mesma regra do CI.** A geração passa por `checkScientificPackages` antes de gravar.
- **Primeira geração.** O comando cria `packages/`. Se algo falhar, a pasta não fica. Depois de uma queda do computador, repetir o comando conclui o trabalho.
- **Agenda e validação.** `maintenance:check` e `validate:packages` conferem as duas pastas. Sem dados reais, nada muda. O mesmo pacote não pode aparecer nas duas agendas nem nas duas edições ativas, porque os alertas são identificados pelo nome dele.
- **Fim de linha.** `.gitattributes` fixa LF em `packages/`, porque os resumos são calculados sobre os bytes.

## Limites

- Nenhum dado real entra com esta mudança, e `packages/` não é criada no repositório.
- Os comandos só gravam no computador. Cada pacote real exige PR com aprovação expressa do responsável, e publicar é outra decisão.
- A saída web continua a aceitar só pacotes fictícios.
