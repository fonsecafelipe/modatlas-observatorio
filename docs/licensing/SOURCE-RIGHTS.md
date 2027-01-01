# LIC-01: direitos das fontes

O inventário começou com 57 fontes, em 21/12/2026, e tem hoje 75 registros ([histórico](#histórico-do-inventário)).

## Conferência documental de 22/12/2026 · DATA-03

Os [19 pareceres brasileiros](../BRAZIL-SOURCES.md) mantêm os estados dos 72 registros. As referências de contexto abaixo não fornecem registros para o build. A conferência não autoriza redistribuição.

| Referência consultada na origem | Resultado e limite |
|---|---|
| [IBGE e ANP, Decreto 8.777, art. 4º](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8777.htm) e [Anuário da ANP](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/anuario/anuario-estatistico-2026-dados-abertos) | O decreto trata do uso dos dados federais. O rodapé da ANP indica CC BY-ND 3.0 para o site. Distinguir tabelas nacionais, conteúdos editoriais e fontes de terceiros. |
| [ABRAFAS](https://www.abrafas.org.br/estatisticas-anuais) | Não localizei licença de redistribuição na página da edição. Manter em revisão. |
| [Anvisa, cultivo e pesquisa](https://www.gov.br/anvisa/pt-br/assuntos/medicamentos/controlados/rdcs-no-1-012-2026-e-no-1-013-2026) e [Embrapa, Agricultura Tropical, p. 663](https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/124265/4/AGRICULTURATROPICALVOL1ed012008.pdf#page=663) | Apenas referências. A página da Anvisa indica CC BY-ND 3.0. O livro da Embrapa contém aviso contra reprodução sem autorização. |
| [EPE, BEN 2026](https://www.epe.gov.br/pt/publicacoes-dados-abertos/publicacoes/Balanco-Energetico-Nacional-2026) | O rodapé indica CC BY 4.0. A restrição comercial identificada no relatório final (p. 3) impede estender automaticamente o rodapé a todos os arquivos. Em 23/12/2026, o responsável a classificou como fonte não comercial ([decisão 24](CURATION.md#19-restrição-de-uso-comercial)). A implementação segue pendente na #8. |

## Histórico do inventário

> **Mineração do USGS aberta, 31/12/2026.** O responsável decidiu (#8 do repositório anterior, comentário 8244722724) que os valores de mineração do MCS 2026 passam a `verified_open`, sob CC0: o acervo já cita o conjunto publicado. A decisão se baseia na comparação dos 68 valores com esse conjunto, feita com assistência de IA, e não houve revisão independente dos valores (#8, comentário 8244779754). O petróleo da EIA continua condicional, até haver resposta para a ressalva sobre fontes comerciais, e o refino de cobalto do USGS continua em revisão. O inventário segue com 75 registros. Estados atuais: 6 `verified_open`, 32 `verified_conditional`, 23 `pending_review` e 14 `restricted`. Nenhuma edição foi autorizada.

> **Cobalto e petróleo em uso, 30/12/2026.** O acervo aplicou as decisões 25 e 32. O cobalto do USGS e o petróleo bruto da EIA passam a constar como usados, e o Cobalt Institute fica sem uso. Nenhum estado de fonte mudou. A decisão de componente do Cobalt Institute saiu, porque ele não alimenta mais o acervo. Nenhuma fonte foi liberada.

> **Algodão do USDA, 30/12/2026.** O responsável aprovou (#7, comentário 8233653668) o reúso dos valores de 2025/26 de três tabelas da circular de agosto de 2026, sob CC BY 4.0. A fonte passa a `verified_open`, com o alcance limitado a essas tabelas. O inventário segue com 75 registros. Estados naquele momento: 5 `verified_open`, 33 `verified_conditional`, 23 `pending_review` e 14 `restricted`. Nenhuma edição foi autorizada.

> **Algodão de dezembro, 30/12/2026.** A decisão do responsável (#7, comentário 8240363420) registra separadamente os valores de 2025/26 das Tabelas 06A, 02 e 01, sob CC BY 4.0 e com crédito ao USDA/FAS–PSD. São estimativas sujeitas a revisão. O registro não abrange o PDF integral, os textos e os gráficos, nem autoriza edição ou destino.

> **Decisões 25 e 32 registradas, 24/12/2026.** Entram dois registros, sem valores no acervo: o cobalto do USGS, em `pending_review` porque a tabela traz valores da Darton, e o petróleo bruto da EIA, em `verified_conditional`. O inventário passa a 75 registros. Estados naquele momento: 4 `verified_open`, 34 `verified_conditional`, 23 `pending_review` e 14 `restricted`. Nenhuma fonte foi liberada.

> **Decisões do responsável, 24/12/2026.** As [decisões 35 a 39](../AUDITORIA-FONTES.md#decisões-do-responsável--24122026) mudam três fontes: IWTO passa a `restricted`, a coordenada de Purwakarta passa a `verified_conditional`, e o balanço elétrico suíço entra como registro novo, também condicional. O inventário passa a 73 registros. Estados naquele momento: 4 `verified_open`, 33 `verified_conditional`, 22 `pending_review` e 14 `restricted`. Nenhuma fonte foi liberada.

> **Atualização da frente A, 24/12/2026.** Releitura na origem de 14 fontes em revisão e registro da decisão 26: a FAO Forestry passa a `verified_conditional`, em CC BY 4.0. Estados antes das decisões 35 a 39: 4 `verified_open`, 31 `verified_conditional`, 24 `pending_review` e 13 `restricted`. O [motivo de cada bloqueio](../AUDITORIA-FONTES.md#bloqueio-de-cada-fonte-em-revisão--24122026) está na auditoria. Nenhuma fonte foi liberada.

> **Atualização da frente A, 23/12/2026.** Leitura de documentos baixados pelo responsável no navegador ([resultado](../CONFERENCIA-FONTES.md#leitura-pelo-navegador--23122026)). A IEA (GCMO 2025) passa a `verified_conditional`. USGS, Energy Institute, METI e Textile Exchange mantêm o estado, com evidência e condições revistas. Estados naquela data: 4 `verified_open`, 30 `verified_conditional`, 25 `pending_review` e 13 `restricted`. Nenhuma fonte foi liberada.

> **Atualização LIC-01, 22/12/2026.** Releitura na origem, com achados da conferência da frente A. A UBA passa a `verified_conditional`, porque a página permite reuso de dados, inclusive comercial, com crédito e indicação de mudanças. A IEA (GCMO 2025) volta a `pending_review`, porque a licença só foi vista em índice de busca. Na Lenzing, o uso comercial passa a vedado. Os totais por estado não mudam. A [curadoria](CURATION.md) traz as contagens revistas, com a geração elétrica trocada da OWID para a Ember. A proibição de uso comercial da EPE está no BEN 2026 completo (p. 3), e não no Relatório Síntese, o que corrige as passagens abaixo que não separam os dois.

> **Atualização DATA-03, 22/12/2026.** O inventário passou a 72 registros, com Conab, três pesquisas do IBGE (PAM, PEVS e PPM) e o Sumário Mineral da ANM, já usados no acervo. Estados naquela data: 4 `verified_open`, 29 `verified_conditional`, 26 `pending_review` e 13 `restricted`.

> **Atualização DATA-02, 22/12/2026.** O inventário passou a 67 registros, com ABRAFAS, IBGE (PIA-Produto) e ABIPET. Foram relidos na origem os termos do Comex Stat, do e-Stat (Japão), do Eurostat e da licença de dados abertos de Taiwan. Estados naquela rodada: 4 `verified_open`, 24 `verified_conditional`, 26 `pending_review` e 13 `restricted`. Veja as [fontes de poliéster](../POLYESTER-SOURCES.md).

> **Atualização D03, 22/12/2026.** O inventário passou a 64 registros, com sete produtos acrescentados e releitura da IRENA e da FAO Forestry. Estados naquela data: 4 `verified_open`, 23 `verified_conditional`, 24 `pending_review` e 13 `restricted`. Veja a [curadoria por componente](CURATION.md). O texto abaixo registra a rodada de 21/12/2026 e não foi reescrito.

Consulta em 21/12/2026. Análise documental, sem valor de parecer jurídico. Nenhuma fonte está liberada para publicação por este relatório.

## Quantos registros faltavam

A rodada 1 contou 23 registros sem consulta concluída. O número está desatualizado. A rodada 2 tentou os 23 e achou termos para quatro: JCFA, Textile Commissioner, The Fiber Year e NBS. Restavam 19 sem termo achado: 15 com licença em aberto e quatro com acesso inconclusivo.

Esta rodada tratou 24 registros: os 23 da lista original e o BACI do CEPII, que havia dado erro 403. As quatro fontes já localizadas foram relidas para preencher os campos. Os outros 33 mantêm a síntese anterior e não foram relidos.

## Resultado

| Situação | Registros |
|---|---:|
| Fechados nesta rodada | 9 |
| Tentados e ainda pendentes | 15 |
| Com evidência de rodada anterior | 33 |

"Fechado" quer dizer que os termos aplicáveis foram lidos e registrados. Não quer dizer autorizado.

| Estado | Esta rodada | Rodada anterior | Total |
|---|---:|---:|---:|
| verified_open | 1 | 2 | 3 |
| verified_conditional | 3 | 13 | 16 |
| restricted | 5 | 8 | 13 |
| pending_review | 15 | 10 | 25 |
| Total | 24 | 33 | 57 |

Os estados das 33 fontes anteriores foram atribuídos agora, a partir das sínteses das rodadas passadas. Dez ficaram em pending_review porque a evidência não cobre o produto usado ou é divergente.

## O que foi fechado

| Fonte | O que a página diz |
|---|---|
| EPE, BEN 2026 | O rodapé do site declara CC BY 4.0 para todo o conteúdo |
| CEPII, BACI | Etalab 2.0, qualquer uso com citação da fonte |
| World Mining Data 2026 | Só extratos com citação da fonte, demais direitos reservados |
| NBS, China | Reprodução de boa-fé, com crédito, para notícia ou informação pública gratuita |
| JCFA | Só uso privado sem fins lucrativos, cópia depende de permissão |
| Textile Commissioner, Índia | Reprodução gratuita só após permissão do órgão |
| The Fiber Year 2026 | Distribuição depende de permissão escrita |
| Alliance for European Flax-Linen and Hemp | Reprodução depende de autorização, uso comercial vedado, bases incluídas |
| OEC | Veda distribuição e derivados do site, salvo o que a assinatura permitir |

Inferências a confirmar:

- **EPE:** a licença do site alcança a planilha e os PDFs. O Relatório Síntese credita terceiros em algumas figuras.
- **NBS:** o item II.5(d) veda deixar que outros reproduzam o conteúdo sem autorização. Isso parece incompatível com uma licença aberta sobre o recorte.
- **JCFA:** a política do site vale para o PDF, que não traz termo próprio no texto extraído.
- **OEC:** as vedações falam no site. A extensão a dados isolados não está expressa.

## O que segue pendente

| Motivo | Fontes |
|---|---|
| Só há aviso de copyright, sem regra de reuso | CNTAC/CCFA, ASFI, APR, MATEXIL, ACFIF, IRSG |
| Republicação por terceiros, sem termo da origem | CCFA filamento (Sohu), CCFA fibra curta (Sina) |
| Página lida não trata de reuso | KCFA, Canopy, Cochilco, OAE da Tailândia |
| Política existe, mas não foi lida | Rubber Board da Índia |
| Página bloqueada ou parcial | BGR, MIIT |

## O que mais bloqueia a publicação

As contagens de entradas vêm das rodadas 2 e 3.

| Fonte | Onde aparece | Estado |
|---|---|---|
| IRENASTAT | 417 entradas: capacidade solar, eólica e hídrica | pending_review |
| FAO Forestry | 21 entradas: produção de celulose dissolvente | pending_review |
| Cobalt Institute / Benchmark | 8 entradas: refino de cobalto | restricted |
| Textile Exchange (dois registros) | 12 indicadores globais | restricted |
| Lenzing | 4 medidas e 3 coordenadas na camada industrial | restricted |
| APR | 1 medida na camada industrial | pending_review |
| JCFA | 14 detalhes de Japão, Coreia do Sul e Taiwan | restricted |
| Textile Commissioner | 5 detalhes da Índia | restricted |
| CNTAC e CCFA (três registros) | 6 detalhes da China | pending_review |
| ASFI e MATEXIL | 4 detalhes da Índia | pending_review |

JCFA, Textile Commissioner, CNTAC, CCFA, ASFI e MATEXIL alimentam detalhes nacionais de fibras manufaturadas. Não alimentam as 27 camadas do mapa.

Outras 21 camadas, com 390 entradas, dependem de sete produtos que não estão entre os 57 registros: USDA FAS, FAOSTAT QCL, USGS, IEA 2025, Energy Institute, OWID e Ember. A rodada 3 trata deles. Fechar os 57 não basta para liberar o mapa.

O histórico do Git exige decisão própria. Ele guarda valores do Cobalt Institute, da IRENA, da IndexBox e da OEC. Os termos lidos agora agravam o caso da OEC.

## Contradições com as rodadas anteriores

- **EPE:** as rodadas 2 e 3 não acharam autorização. Ela está no rodapé da mesma página.
- **CEPII:** a rodada 1 recebeu erro 403. A página abriu agora e confirma a Etalab 2.0.
- **OEC e Rubber Board:** estavam inacessíveis e abriram agora.
- **World Mining Data:** a licença estava em aberto. O aviso está na página 3 do PDF.
- **Alliance:** constava sem licença localizada. As condições de uso tratam das bases de dados e são restritivas.
- **Registro de fontes:** o texto do Textile Commissioner e o da Canopy pede só atribuição. O primeiro exige permissão prévia. A segunda não trata de reuso.

## Componentes que não são fontes de dados

As linhas de ícones, código e textos registram a consulta de 21/12/2026. A situação deles está na [decisão 40](LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa).

| Componente | Evidência | Falta verificar |
|---|---|---|
| Mapa (`src/map.svg` e `src/map-detail.json`) | Os [termos do Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) declaram domínio público e dispensam crédito. [Origem e transformações](LICENSING.md#mapa) da base 5.1.2, escala 1:50 milhões | Nada. Direitos na [decisão 40](LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa) |
| Inter (WOFF2) | Texto OFL 1.1 no repositório | Origem do subconjunto. O cabeçalho da licença difere do aviso no binário (rodada 2). Incluir aviso e licença no HTML |
| Source Serif 4 (WOFF2) | Texto OFL 1.1 no repositório | Os mesmos pontos, mais o nome reservado "Source" se o arquivo foi modificado |
| 16 fotos e 16 originais | O idealizador declarou geração por IA (rodada 2) | Ferramenta, data e termos vigentes de cada imagem. Imagens de referência usadas. Aviso de transparência |
| Ícones (`src/resource-icons.svg` e `resource-icons-v2.svg` no histórico) | Nenhuma origem registrada no início do arquivo atual | Autoria, ferramenta ou biblioteca de origem. O arquivo v2 só foi visto pelo inventário da rodada 2 |
| Código, textos e mockups | Fora do escopo desta consulta | Titularidade, dependências e licença a aplicar |

## Limites

- Os termos da IRENA deram erro 403. A leitura da rodada 3 foi por índice de busca.
- O relatório da APR não foi lido. Um endereço passou do limite de tamanho e o outro deu 404.
- O Relatório Final e a planilha do BEN 2026 não foram abertos.
- BGR não respondeu ou exigiu verificação por cookie. A ficha do OAE em data.go.th deu 403.
- Doze fontes em estado verificado seguem sem `license_url`. O estado delas se apoia na página do produto ou em síntese anterior e precisa do link da licença antes de qualquer uso.
- O caso da SwissImpex é discutível, porque o uso comercial exige permissão. Ela ficou em `verified_conditional`.
- A busca nos PDFs usou o texto extraído. Avisos em imagem podem ter escapado.
- Os PDFs lidos foram guardados pela ferramenta de leitura na pasta interna da sessão. Nenhuma base de dados foi baixada.

## Como ler a matriz

[`source-rights.json`](source-rights.json) tem um objeto por registro e não contém valores das séries. Nos campos de permissão, `true` é permitido, `conditional` depende de condição descrita, `false` é vedado sem autorização e `null` é desconhecido. A coluna `o_que_a_pagina_diz` traz a paráfrase dos termos. A coluna `notas_e_inferencia` traz inferências e lacunas. `evidence_url` contém um único endereço HTTP(S) primário; quando a decisão se baseia também em outras páginas, o [registro complementar](evidence-links.json) lista os endereços adicionais por ID em `source_rights`. Nenhum link da rodada anterior foi descartado. Em `verified_at`, as linhas de rodada anterior usam a data registrada naquela rodada, também 21/12/2026.
