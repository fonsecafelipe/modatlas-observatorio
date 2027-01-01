# Guia de contribuição de dados

**Versão de planejamento · Issue #41 do repositório anterior**

Hoje, quem já tem acesso ao repositório pode propor uma fonte por meio de uma issue e revisar documentação. A integração científica, a abertura a terceiros e a delegação de aprovações continuam pendentes. Para testar o processo, use exclusivamente exemplos inventados. Não anexe planilhas, capturas de tabelas, originais de terceiros, credenciais ou valores reais. Não force arquivos ignorados pelo Git.

## Escolha como contribuir

- **Conheço uma fonte.** Pesquise pelo tema e pelo publicador nas issues e em [lacunas de dados](DATA-GAPS.md). Se já houver investigação, acrescente a referência ao registro existente. Caso contrário, use o modelo de proposta abaixo. Esta etapa não exige programação.
- **Quero atualizar uma série.** Identifique o pacote e a última versão aprovada. Acrescentar o próximo período previsto no mesmo calendário é rotina quando fonte, método, cobertura prevista e direitos continuam válidos. Se o calendário mudar, houver revisão retroativa ou mudarem método, universo, fonte ou termos, sinalize revisão ampliada.
- **Encontrei um erro.** Registre a versão, o identificador da medida, o comportamento observado e o esperado. Mostre como reproduzir com um exemplo inventado. Em caso de conteúdo indevido, não o repita na issue.
- **Quero revisar.** Reproduza a proposta em ambiente limpo, confira a fonte e aplique a lista de revisão. Registre o resultado no PR. Não aprove conteúdo do qual seja autor.

## Modelo de issue

Abra uma issue com o modelo [Fonte ou série de dados](../.github/ISSUE_TEMPLATE/2-dados.md). Título e label seguem o [padrão das issues](../CONTRIBUTING.md#título-e-label-das-issues).

Use “a verificar” quando faltar evidência. Uma proposta incompleta pode permanecer em pesquisa, sem alimentar o mapa.

## Como deverá funcionar o pacote

O [plano de engenharia](DATA-ENGINEERING.md) define os arquivos e critérios de aceitação. O [contrato piloto D01](DATA-PACKAGE-CONTRACT.md) inclui esquemas e testes offline (`node --test tests/packages.test.mjs`). O [validador D02](DATA-VALIDATION.md) roda localmente e no CI com `npm run validate:packages`; o gerador e a restauração estão em [manutenção de pacotes](DATA-MAINTENANCE.md). Este exemplo descreve um exercício de documentação e não constitui um pacote importável.

| Campo | Exemplo integralmente fictício |
|---|---|
| Pacote e edição | `demo-fibra-alfa`, versão `1.1.0`, anterior `1.0.0` |
| Série | `demo-fibra-alfa-producao`, produção física anual de empresas registradas |
| Fonte | Instituto Imaginário, edição B, quadro fictício 2 |
| Mudança | Preservar o período A e acrescentar o período B, ambos anos civis fictícios |
| Territórios | Local A com produção informada. Local B sem polígono e com zero explicitamente reportado. Local C sem informação. |
| Resultado | Tabela com três linhas, zero distinto de ausência, sem concentração mundial. A vista da edição anterior permanece recuperável. |
| Contraexemplo | Se a edição B passar a abranger só empresas associadas, criar série distinta. Registrar a ruptura e bloquear a comparação temporal direta. |

### Fluxo de trabalho

1. Vincule a issue e combine quem pode fazer a revisão independente. Registre dúvidas metodológicas na própria discussão.
2. Parta da versão atual da branch principal. Abra uma branch para uma mudança delimitada. Evite editar simultaneamente as regras de validação e os registros que elas avaliam.
3. Para documentação e exemplos permitidos, siga [CONTRIBUTING.md](../CONTRIBUTING.md). Com Node.js 22 ou superior, execute na raiz do repositório:

   ```sh
   npm run validate
   npm test
   npm run build
   ```

   Esses comandos verificam a demonstração e a suíte atual. Ainda não aprovam pacotes científicos. Não inclua `dist/` no commit.
4. Abra um PR em rascunho. O CI só roda quando ele for marcado como pronto para revisão. Cole o modelo abaixo. Faça a revisão no GitHub, preserve as decisões e atualize os documentos se a solução mudar.
5. Após a revisão, respeite a [governança vigente](GOVERNANCE.md). O merge do código ou da documentação não autoriza publicação. Quando o fluxo futuro estiver ativo, registrar a edição aceita, o substituto, a próxima revisão e a forma de reversão.

## Modelo de PR e revisão

```markdown
Issue vinculada e tipo de contribuição
Versão de base, versão proposta e motivo
Evidência e localização na fonte
Alterações de método, escopo, unidade, cobertura e direitos
Resumo das adições, revisões e retiradas, sem material restrito
Como reproduzir, resultado dos testes e limitações
Como reverter, impacto em citações e vistas
Créditos, assistência de IA, manutenção e próxima verificação

Revisão independente
- [ ] A fonte, a edição e a autorização de uso são verificáveis.
- [ ] As chaves são únicas e as referências resolvem.
- [ ] Zero, ausência, estimativa, conversão e revisão continuam distinguíveis.
- [ ] A comparação proposta respeita período, definição e universo.
- [ ] Uma edição anterior continua reproduzível ou tem retirada documentada.
- [ ] A diferença foi reproduzida e as saídas foram conferidas.
- [ ] A responsabilidade pode passar ao substituto pelo que ficou registrado.
- [ ] O parecer registra aprovação, correções necessárias ou bloqueio e motivo.
```

Para propostas somente documentais, identifique os itens não aplicáveis e justifique. Não use essa opção para liberar evidência sem direitos demonstrados.

## Quando a manutenção muda de mãos

A pessoa que assume precisa localizar a última edição aceita, a próxima data de revisão, os termos verificados, as exceções, o último relatório e o procedimento de reversão. Registre a passagem na issue do pacote e atualize por PR o registro operacional em `maintenance/<pacote>.json`. Para revisão sem novidade, atualize somente esse registro com evidência e próxima data. Para reverter após delegação, obtenha aprovação de outro mantenedor habilitado, confirme os direitos e os testes da versão anterior e registre o resultado na issue. Se a fonte mudar de endereço, preserve a identificação da edição. Se desaparecer ou mudar os termos, suspenda novas incorporações e acione a revisão de direitos. Nunca reconstrua valores suprimidos.

Este guia descreve uma proposta elaborada com assistência de IA. O ensaio com contribuidores independentes faz parte da entrega D06.
