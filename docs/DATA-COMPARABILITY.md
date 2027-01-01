# Recortes e comparabilidade · D04

22/12/2026 · Issue #52 do repositório anterior · [Plano](DATA-ENGINEERING.md) · [Contrato 0.1.0](DATA-PACKAGE-CONTRACT.md) · [Validação](DATA-VALIDATION.md) · [Direitos](licensing/CURATION.md)

Regras para ler, ordenar, somar e comparar séries, e para levá-las à interface. Só exemplos inventados. Nada aqui libera dados reais, e o contrato 0.1.0 não mudou.

## Do pacote à leitura

1. `npm run validate:packages` confere a estrutura (D02).
2. [read-release.mjs](../scripts/read-release.mjs) lê uma edição e confere os resumos SHA-256.
3. [slice.mjs](../src/slice.mjs) monta o recorte e diz quais operações ele admite.
4. [package-converter.mjs](../src/package-converter.mjs) gera tabela, camada, detalhe nacional, contexto ou pontos.
5. A [barreira de publicação](licensing/CURATION.md) confere fonte, direitos e autorização.

O build atual continua só com a demonstração. Ligar o conversor a uma edição científica é trabalho da D07.

## Recorte

Um recorte fixa série, fonte, edição, um valor para cada dimensão e o período. Se algo faltar, o pedido é recusado. O sistema não escolhe entre fontes concorrentes.

| Assunto | Regra |
|---|---|
| Território | O identificador e o nome vêm do pacote, não do desenho do mapa. Sem polígono, o território fica na tabela e a camada recebe um aviso. |
| Período comum | Mesmas datas de início e fim para todos. |
| Último disponível | O valor publicado mais recente de cada território, com o período ao lado. Uma ausência mais nova não apaga o valor anterior. |
| Calendário | Ano civil vai de janeiro a dezembro. Exercício fiscal e safra têm 12 meses. Os três nunca são tratados como o mesmo ano. |
| Instalação | O ID é estável. Operador, local e coordenada valem para o período medido. Se mudarem no meio dele, a conversão é recusada. |

## Matriz de operações

A série precisa declarar a operação, e isso não basta. As condições abaixo também valem.

| Operação | Recusada quando | Aviso quando |
|---|---|---|
| Tabela | Não declarada | Há períodos diferentes |
| Mapa | Há evidência contra, nenhum território com polígono, ou calendário incoerente | Há períodos diferentes ou território fora do mapa |
| Pontos | Não há instalação com coordenada no período | Há períodos diferentes |
| Ordenação | A entidade não é território, ou a série é só contexto | Sempre: reúne apenas os publicados |
| Soma | Há períodos diferentes, unidade de razão ou unidade desconhecida | Sempre: reúne apenas os publicados |
| Participação | Valem as recusas da soma, falta o total da mesma fonte e edição, ou as partes superam o total | Não há |
| Comparação | Tema, definição, produto, etapa, unidade, base, universo, calendário, periodicidade, dimensões ou período diferem | As fontes são diferentes |

O resultado traz códigos estáveis. Os textos em português ficam em `REASONS`, o que permite traduzi-los na I18N-01.

**Três maiores do mundo.** O terceiro lugar só está garantido quando a parte não individualizada do total é menor ou igual ao terceiro valor. Sem isso, a participação dos três não é calculada no recorte. Na interface atual, o rótulo passa a "3 maiores com valor próprio".

**Decisão 20 · aprovada por Felipe Fonseca da Silva em 22/12/2026.** Para calcular participações, admitir que a soma dos territórios supere o total mundial em até 0,5%, inclusive. Toda exceção por série exige justificativa com base na precisão e no arredondamento documentados pela fonte. O PR #76 corrigiu a comparação no limite. O código aplica a referência geral. Antes de usar outra margem, registrar a justificativa e implementar e testar a exceção no recorte e na interface.

**Textos diferentes contam como diferença.** "Setor composto" e "entidades registradas" não se comparam. Quando duas redações descrevem o mesmo universo, a curadoria deve unificar o texto na série.

## Unidades

[units.mjs](../src/units.mjs) registra grandeza, fator e se a unidade pode ser somada entre territórios. O conversor recusa o método cujo fator não corresponde às unidades declaradas. Uma unidade fora do registro pode ser exibida e ordenada, mas não somada.

- CO₂ direto e CO₂ equivalente são grandezas distintas, sem conversão.
- Moeda é nominal. Não há câmbio nem correção de preços.
- Unidade e base de medida ficam separadas. No acervo, textos como "t (conteúdo de lítio) / ano" juntam as duas e precisam virar unidade `t` e base "conteúdo de lítio". Isso ocorre em seis unidades de camadas minerais. "t / ano", em grafite, também precisa virar `t`.

## Detalhes nacionais

O título "Detalhes nacionais oficiais" era incorreto e passou a "Detalhes nacionais". Cada linha mostra quem publicou e, quando houver, o universo coberto. [source-publishers.json](curation/source-publishers.json) classifica as 75 fontes.

| Publicador dos 91 detalhes do acervo | Registros |
|---|---:|
| Órgão estatal | 48 |
| Entidade setorial | 34 |
| Órgão intergovernamental (Eurostat) | 9 |

Nove dos 34 registros setoriais trazem volumes da Coreia do Sul e de Taiwan publicados por uma associação japonesa. Só conta como oficial o órgão estatal do próprio território. Em 22/12/2026, Felipe Fonseca da Silva aprovou a classificação dos publicadores, inclusive o MATEXIL como entidade setorial da Índia, após a [revisão técnica da #52](REVISAO-DADOS.md).

## Cenários testados

| Cenário | Resultado |
|---|---|
| Poliéster, mesmo território e exercício, duas fontes | Duas linhas com publicador e universo. Comparação recusada por universo diferente. |
| Poliéster, exercício fiscal e ano civil | Comparação recusada por calendário e período. |
| Silício, ferrossilício somado a silício metálico | Só tabela. |
| Silício, grau eletrônico | Série própria, não comparável ao agregado. |
| Silício, capacidade de lâminas | Ponto da instalação, com o operador do período. Sem mapa, ordenação ou soma nacional. |
| Celulose, pacote `demo-b` | Tabela com estimativa, zero e ausência. Mapa recusado pela declaração da série. |
| Celulose, território sem polígono | Zero preservado na tabela e fora da camada, com aviso. |

O silício usa registros em memória, porque o tema não está em `resource-schema.json`. Um pacote próprio depende de incluir o tema na taxonomia.

## O que mudou na leitura atual

- **Concentração.** Deixa de ser exibida quando as partes superam o total ou quando os países têm períodos diferentes.
- **Ordenação.** Com períodos diferentes, o rótulo informa que é o último dado de cada país.
- **Auditorias.** As que trazem só o escopo (`metric_ids`) passam a gerar linhas. As que não têm `matrix` são recusadas com mensagem no carregamento, em vez de sumirem.
- **Contexto.** O contexto global não apaga mais o do próprio recurso. A substituição exige `replaces_local_context: true`.
- **Instalações.** Com `site_id`, a troca de operador ou uma coordenada refinada não divide a planta em duas.

Efeito medido no acervo, sem alterá-lo. O terceiro lugar não está garantido em consumo e exportação de algodão e no refino de cobalto. Geração elétrica e intensidade de carbono têm períodos mistos. A auditoria da origem dos dados coreanos precisa ser convertida para `matrix` antes de o acervo ser carregado por este código.

## Limites e pendências

- As tabelas saem prontas do conversor, mas a interface ainda não as mostra. Isso cabe à UX-02 (#12) e à A11Y-01 (#14).
- O contrato não registra a fonte das coordenadas. A seleção a informa em `coordinate_source`. Avaliar um campo próprio na próxima versão.
- A tabela de comparações entre séries substitui as auditorias antigas na saída publicável. A migração das quatro auditorias do acervo fica para a D07.
- Fluxos entram na tabela, mas não têm mapa nem comparação própria (D08).
- As regras não julgam se a declaração da série está cientificamente correta. Isso cabe à revisão.

Para repetir os testes, use `node --test tests/slice.test.mjs tests/national-details.test.mjs`.

Preparado com assistência de IA para revisão humana.
