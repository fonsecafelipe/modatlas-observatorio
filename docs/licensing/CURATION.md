# Curadoria e direitos por componente · D03

22/12/2026 · Issue #50 do repositório anterior · [Plano](../DATA-ENGINEERING.md) · [Inventário de direitos](SOURCE-RIGHTS.md) · [Contrato de pacotes](../DATA-PACKAGE-CONTRACT.md)

Análise documental, sem valor de parecer jurídico. **Duas edições têm autorização do responsável, só para a saída web: `eletricidade-2025`, de 29/12/2026, e `eletricidade-2025-algodao-2025-26`, de 31/12/2026, com a versão da abertura autorizada em 01/01/2027, e os componentes listados em [release-authorizations.json](release-authorizations.json). Nenhum outro componente real está autorizado.** Os registros trazem metadados e contagens, sem valores das séries.

## O que cada arquivo registra

| Arquivo | Pergunta que responde | Unidade |
|---|---|---|
| [source-rights.json](source-rights.json) | O que a página da fonte diz sobre reuso? | Fonte ou produto. São 57 registros anteriores, sete acrescentados pela D03, três pela DATA-02, cinco pela DATA-03, um pela decisão 36 e dois pelas decisões 25 e 32. |
| [source-editions.json](source-editions.json) | Que edição foi usada, e onde? | Fonte e edição. `uses` traz componente, lugar e número de registros. |
| [component-rights.json](component-rights.json) | Este componente desta edição pode ser redistribuído? | Fonte, edição e componente, no esquema de `rights` do contrato 0.1.0. |
| [evidence-links.json](evidence-links.json) | Quais evidências complementam o endereço principal? | Listas de endereços por ID do inventário (`source_rights`) ou da decisão (`component_rights`), sem alteração no esquema `rights` 0.1.0. |
| [release-authorizations.json](release-authorizations.json) | Quem autorizou publicar este conteúdo, e para qual destino? | Uma edição do atlas. Tem a `eletricidade-2025` e a `eletricidade-2025-algodao-2025-26`, para a saída web. |

`source_id` é o ID do inventário em minúsculas, porque o contrato não admite maiúsculas nesse campo. `inventory_id` guarda a forma original. O único ID afetado é `eurostat-prodcOM`.

As edições compartilhadas estão separadas em [shared-editions.json](shared-editions.json): mapa, ícones, textos e código, os 55 nomes de países do Unicode CLDR e as cinco famílias de fontes. Todas estão identificadas. A de textos e código é fixada, em cada edição, pelos resumos `assets_sha256` e `html_sha256` da autorização. A futura política de publicação deve reunir esse arquivo e `source-editions.json`, sem dispensar a identificação dos ativos.

`edition_identified` é `true` quando o título, o endereço ou uma prova registrada em `identification` fixa a edição. Bases atualizadas de forma contínua, sem essa prova, ficam em `false` e não podem ser liberadas. Das 77 edições, 57 estão identificadas. Entre as 20 restantes, 19 nunca foram usadas no acervo e uma está em uso ([detalhes](#edições-identificadas-na-lic-01)).

Uma decisão do responsável pode ser registrada antes de a fonte entrar no acervo. A edição fica com `uses` vazio, e o componente já traz o estado. Foi o caso do cobalto do USGS e do petróleo bruto da EIA (decisões 25 e 32), em uso no acervo desde 29 e 30/12/2026.

**Componentes.** `values` abrange o registro inteiro, inclusive rótulos e notas. `coordinates` cobre a localização de instalações, que pode ter fonte própria. `audit` cobre fontes usadas em validação. `geometry`, `icons`, `editorial`, `code`, `font` e `names` acompanham qualquer edição. `names` cobre só os 55 nomes de países tirados do Unicode CLDR ([lista](../../THIRD-PARTY-NOTICES.md#unicode-cldr)). A barreira exige o crédito deles, mas não confere se o aviso e a licença da Unicode estão na página. Apenas o registro bibliográfico mínimo, formado pelos campos `id`, `edition_id`, `publisher`, `title`, `url`, `accessed_at`, `license_id` e `license_url`, não exige decisão do componente `metadata`. Qualquer campo adicional previsto na estrutura, como papel da fonte, nível, prontidão ou lista de recursos, exige direito de redistribuição do componente `metadata` da edição correspondente. Campos não previstos, incluindo notas avulsas no registro, continuam recusados. A isenção de metadados bibliográficos mínimos não dispensa a identificação da edição, a validação dos campos nem o crédito exigido pela licença para outros componentes.

## Conciliação das 57 fontes com os sete produtos

A contagem usa o acervo no commit `220d2f1` de `caminhos-tecidos`, com as mudanças de fontes do commit `76b2d48`, que não alteram os totais. Em relação ao corte anterior, `0b14a77`, as camadas passaram de 1.006 para 1.054 registros, porque a geração elétrica trocou a OWID, com 44, pela Ember, com 92 ([parecer](ALTERNATIVES.md#geração-elétrica)). O corte `0b14a77` já tinha levado as camadas de 840 para 1.006, com a ampliação da Ember de 19 para 184 e a entrada do Brasil na lã. Os detalhes nacionais passaram de 50 para 91 ([o que mudou](#fontes-nacionais-acrescentadas)). São 26 camadas. No corte anterior, as 21 camadas sem vínculo somavam 394 registros, e não 390, porque o refino da IEA passou de 6 para 10 depois da primeira auditoria.

| Produto acrescentado | Registros | Estado | O que falta para liberar |
|---|---:|---|---|
| Energy Institute, edições 2025 e 2026 | 131 | 2025 em pending_review, 2026 condicional | Obter permissão escrita. O relatório de 2026 a exige para reprodução extensa |
| USDA FAS, algodão, agosto de 2026 | 78 | condicional neste corte | Direitos resolvidos em 30/12/2026, com 81 registros (atualização abaixo). O pacote `usda-algodao`, da circular de dezembro, entrou na edição autorizada em 31/12/2026 (#7) |
| USGS, MCS 2026 | 68 | condicional | Citar no acervo o conjunto em CC0, com o qual os 68 valores coincidem, e obter a revisão humana (por ora do responsável, [decisão 22](#22-revisão-pelo-responsável), não independente) |
| FAOSTAT QCL | 45 | condicional | Conferir valores vindos do Eurostat |
| OWID, geração elétrica | 0 | condicional | Nada. Deixou de alimentar o acervo em 22/12/2026 |
| Ember, dados anuais | 276 | aberta (CC BY 4.0) | Autorizada em 29/12/2026 na edição `eletricidade-2025` e em 31/12/2026 na `eletricidade-2025-algodao-2025-26`, só na saída web. A versão da abertura desta última foi autorizada em 01/01/2027. Outra edição ou outra página pede [nova autorização](../HOSPEDAGEM.md#autorização) |
| IEA, GCMO 2025 | 10 | condicional | Incluir o crédito e o aviso de obra derivada da IEA e obter a revisão humana (por ora do responsável, [decisão 22](#22-revisão-pelo-responsável), não independente) |

Outros 446 registros já tinham fonte no inventário: IRENA (417), FAO Forestry (21) e Cobalt Institute (8).

| Onde | Aberta | Condicional | Em revisão | Restrita | Total |
|---|---:|---:|---:|---:|---:|
| Camadas do mapa | 276 | 672 | 98 | 8 | 1.054 |
| Detalhes nacionais | 0 | 50 | 24 | 17 | 91 |
| Contexto global | 0 | 0 | 0 | 12 | 12 |
| Medidas industriais | 0 | 0 | 1 | 4 | 5 |
| Coordenadas industriais | 1 | 1 | 0 | 3 | 5 |

Ao todo, 40 fontes alimentam valores ou coordenadas. "Aberta" ainda depende de edição identificada e de autorização. Os 98 registros de petróleo e gás formam a coluna "Em revisão" das camadas. A tabela inclui a troca da fonte suíça e a coordenada de Purwakarta, pelas [decisões 36 e 37](../AUDITORIA-FONTES.md#decisões-do-responsável--24122026). A troca e a retirada das republicações da CCFA estão no commit `76b2d48` do acervo. Os 21 da FAO Forestry passaram a condicionais em 24/12/2026, pela [decisão 26](ALTERNATIVES.md#celulose-dissolvente).

**Atualização do algodão em 30/12/2026.** Os quadros acima ficam como estavam em 24/12/2026. O responsável aprovou (#7, comentário 8233653668) o reúso, sob CC BY 4.0, dos valores de 2025/26 das Tabelas 06A, 02 e 01 da circular de agosto de 2026. O componente passou a aberto, com crédito a USDA/FAS–PSD e indicação da conversão de fardos no consumo industrial. O acervo, em `32fe338`, incluiu três países que faltavam: a produção tem 64 registros, e o componente, 81, com 10 de consumo industrial e 7 de exportação. O total mundial é o publicado. A aprovação não alcança o resto da circular, que tem material de terceiros. A barreira não distingue a tabela, então a revisão do pacote confere esse limite. A edição e o destino pedem autorização própria.

**Edição de dezembro, 30/12/2026.** O responsável aprovou (#7, comentário 8240363420) também o reúso das mesmas três tabelas da circular de dezembro de 2026, em componente separado, e o pacote do algodão passa a usar essa edição. O acervo continua com os valores de agosto.

**Conciliação das camadas em 30/12/2026.** `source-editions.json` acompanha o acervo em `b5b7952`. Além do algodão, duas camadas trocaram de fonte. O refino de cobalto passou do Cobalt Institute, com 8 registros, para o USGS, com 15 (`a131b49` do acervo), e o petróleo, do Energy Institute, com 50, para a EIA, com 97 (`2b07c98` do acervo e `b5b7952` do acervo). A contagem é de registros com valor: Índia, no cobalto, e Papua-Nova Guiné e Uzbequistão, no petróleo, aparecem sem valor e ficam fora dela.

| Onde | Aberta | Condicional | Em revisão | Restrita | Total |
|---|---:|---:|---:|---:|---:|
| Camadas do mapa | 357 | 691 | 63 | 0 | 1.111 |

Em revisão ficam o gás natural, com 48, e o cobalto, com 15. As trocas não liberam nenhuma das duas fontes: o cobalto traz valores da Darton, e o petróleo segue condicional. Os detalhes nacionais e as demais partes do acervo não foram contados de novo.

**Mineração do USGS em 31/12/2026.** O responsável decidiu (#8, comentário 8244722724) abrir os 68 valores do MCS 2026, sob CC0, e o acervo passou a citar o conjunto de dados. A abertura é decisão dele (#8, comentário 8244779754), com base na comparação dos 68 valores com o conjunto em CC0, feita com assistência de IA. Não houve revisão independente dos valores. O componente não entra na próxima edição. O petróleo da EIA continua condicional, e o refino de cobalto, em revisão. Nas camadas do mapa, passam a ser 425 abertas, 623 condicionais e 63 em revisão, e o inventário acompanha a nova citação do acervo (`521726a`).

## O que a releitura mudou

- **IRENA.** Os termos foram lidos na página. Permitem reprodução não comercial com atribuição e exigem permissão para qualquer outro uso. A indicação "reuso livre com atribuição" nas três camadas de capacidade do acervo estava incorreta e foi corrigida em 22/12/2026. Os termos também vedam acesso automatizado ao site.
- **Energy Institute.** O guia de 2026 (p. 10) permite usar e replicar os dados com citação, mas o relatório do mesmo ano (p. 85) exige permissão para reprodução extensa e veda redistribuir dados da S&P Global. Vale a leitura mais restritiva. A planilha de petróleo e gás corresponde à edição 2025.
- **FAO Forestry.** A divergência continua. O texto diz CC BY 4.0 e o endereço leva à BY-NC-SA 3.0 IGO. Para a celulose dissolvente, o responsável decidiu depois que vale a CC BY 4.0 ([decisão 26](ALTERNATIVES.md)).
- **USGS.** O conjunto de dados de 18/09/2026 tem CC0, confirmada na página e no registro do DOI.

## Edições identificadas na LIC-01

Verificação de 22/12/2026, com metadados públicos das fontes. Os estados de direitos não mudaram. A identificação é por data ou por coincidência da coordenada; a comparação dos valores está em [Conferência dos valores](#conferência-dos-valores).

| Fonte em uso | Edição | Como foi identificada |
|---|---|---|
| FAO Forestry | revisão de 09/01/2026 | Vigente na coleta. Em 24/12/2026, a API do catálogo ainda servia esta revisão, e os 21 valores do acervo coincidem com ela. A FAO publicou nova versão em 21/12/2026 no arquivo de downloads, com 8 valores diferentes ([detalhes](#celulose-dissolvente--duas-edições-distintas)). |
| FAOSTAT QCL | revisão de 31/12/2025 | Vigente na coleta e ainda atual. |
| OWID, geração elétrica | 30/06/2026 | Vigente na coleta e ainda atual. |
| IRENASTAT | 2026 H1 | Nome da tabela registrado na coleta. O site não foi consultado, porque os termos vedam acesso automatizado. |
| ANM | Anuário Mineral Brasileiro 2025, versão 2 | Vigente na coleta. O registro usa o anuário, e não a base do RAL. O PDF autoriza a reprodução com crédito. |
| Statista/KCFA, duas séries | 19/01/2023 | Última atualização. A fonte não as mantém mais. |
| Wikidata, Pangkalan Kerinci | revisão 2531405576 | Vigente na coleta, com a mesma coordenada. |
| Ember, dados anuais | 01/12/2026 | Data na página e no servidor. O acervo guarda o recorte usado e a assinatura do arquivo, porque a fonte não mantém versões anteriores. |
| SFOE, balanço elétrico anual | 20/11/2026 | Data do arquivo no servidor, na coleta de 24/12/2026. O acervo guarda a linha de 2025 e a assinatura do arquivo. |
| Destatis, geração bruta | setembro de 2026 | Data na nota da tabela, consultada em 24/12/2026. O acervo guarda a linha de 2025. |
| Mapcarta, Purwakarta | OpenStreetMap, nó 3307637471, versão 13 | A coordenada coincide com essa versão. A origem está sob ODbL. |
| METI | anuário de 2025, tabela `h2daa` | Arquivo registrado na coleta. Publicado em 30/06/2026. Arquivo baixado pelo responsável e conferido em 23/12/2026. |
| Eurostat PRODCOM, DS-059368 e DS-059367 | 15/12/2026 | Vigente na coleta, segundo a API. |
| Comex Stat | 04/12/2026 | Vigente na coleta, segundo a API. O acervo usa 2025 completo. |
| ASFI, exercício 2025-26 | boletim de novembro de 2026 | Nome do boletim. Os registros de 2024-25 seguem no boletim de outubro de 2025. |

Continua sem edição:

- **MOEA.** Base contínua, sem versão na página nem data de consulta no acervo. Só verifica a classificação, sem fornecer valores.

### Fontes nacionais acrescentadas

O acervo integrou em 22/12/2026 as fontes de poliéster (DATA-02) e as brasileiras de cinco temas (DATA-03), depois do primeiro inventário. O efeito nos direitos:

| Fonte | Registros antes | Agora | Estado |
|---|---:|---:|---|
| ABRAFAS | 0 | 8 | em revisão |
| IBGE, PIA-Produto | 0 | 5 | condicional |
| Comex Stat | 0 | 3 | condicional |
| IBGE, PAM, PEVS e PPM | 0 | 4 | condicional |
| Conab, 3º levantamento 2026/27 | 0 | 1 | condicional |
| ANM, Sumário Mineral 2026 | 0 | 6 | condicional |
| EPE, BEN 2026 | 6 | 7 | condicional |
| ABIPET | 0 | 2 | em revisão |
| METI | 0 | 2 | condicional |
| Eurostat PRODCOM, produção total | 0 | 2 | condicional |
| Eurostat PRODCOM, produção vendida | 0 | 7 | condicional |
| CNTAC | 4 | 6 | em revisão |
| ASFI | 3 | 5 | em revisão |
| JCFA | 14 | 12 | restrita |
| Republicações da CCFA, duas | 2 | 0 | em revisão, sem uso desde 24/12/2026 (decisão 39) |

- **Japão.** O poliéster passou da JCFA, restrita, para o METI, condicional. Os termos do METI, lidos em 23/12/2026, aplicam a PDL 1.0, com crédito e aviso de edição.
- **China.** A tabela da CNTAC substituiu as duas republicações. Continua sem termo de reuso.
- **Brasil.** Os termos da Conab, do IBGE e da ANM foram lidos na DATA-03, sem releitura nesta conciliação. Na EPE, um PDF proíbe o uso comercial e o site declara CC BY 4.0, então o uso comercial passou a condicional. Em 23/12/2026, o responsável a classificou como fonte não comercial ([decisão 24](#19-restrição-de-uso-comercial)). O registro por componente continua condicional até a categoria existir (#8). A lã do IBGE é a origem do valor brasileiro da FAOSTAT e não serve de confirmação independente.
- **Coreia do Sul e Taiwan.** Seguem na JCFA, que veda a republicação.

### Celulose dissolvente · duas edições distintas

Conferência da #7 com assistência do Codex. No acervo `0b14a77`, cruzar `data/ingestion/fao-dissolving-2024-report.json` de 01/09/2026 com `data/materials.json` por ISO. As 21 medidas convertidas de toneladas para mil toneladas e as 21 marcas de origem coincidem. Isso confirma a transcrição do relatório preservado. Em 24/12/2026, a API do catálogo, que ainda serve a revisão de 09/01/2026, devolveu os mesmos 21 valores. O arquivo original da coleta não foi preservado.

O [catálogo de downloads](https://bulks-faostat.fao.org/production/datasets_E.json) já oferece a revisão de 21/12/2026. SHA-256 do [ZIP Forestry](https://bulks-faostat.fao.org/production/Forestry_E_All_Data_(Normalized).zip) consultado — `23fa0991b25105742ca77d07bd938dac5557d0f6be805ec74d13b740163fc5c1`. Filtrar item 1667, elemento 5510, ano 2024, unidade t e cruzar por M49 antes de aplicar o filtro de produção positiva.

| Resultado em relação ao mapa preservado | Territórios |
|---|---|
| 13 medidas inalteradas | Demais registros do mapa |
| 3 medidas revisadas com a mesma marca | Finlândia, Noruega e Polônia |
| 5 medidas e marcas revisadas | Chile (E → A), Indonésia, Laos e Suécia (I → E), Estados Unidos (I → A) |
| Produção positiva fora das 21 linhas | França (E), com geometria, e Hong Kong (I), já presente no relatório sem polígono |

Na revisão, a Finlândia tem zero imputado. Preservar a marca e distinguir esse caso de ausência. Uma atualização precisa de nova edição, relatório de diferenças, revisão dos critérios do mapa e decisão sobre direitos. Não substituir o corte anterior nem tratar revisões retrospectivas como evolução temporal.

### Conferência dos valores

Em 22/12/2026, a comparação inicial cobriu 88 registros de FAOSTAT e OWID. A nova conferência da FAOSTAT incluiu o Brasil na lã, elevando o conjunto a 89 registros. O arquivo QCL foi processado em memória.

| Fonte | Coincidem | Diferenças |
|---|---:|---|
| FAOSTAT: lã, linho, cânhamo e borracha natural | 45 de 45 | Nenhuma na precisão armazenada |
| OWID, geração elétrica, até a troca | 44 de 44 | Quatro valores estavam sem o ano correto, já corrigido no acervo |
| Ember, geração elétrica | 92 de 92 | Nenhuma |

- **Ember.** Na primeira comparação com a edição de 01/12/2026, 5 de 19 valores coincidiam. Os 19 foram trocados em conjunto pelos desta edição. Após a ampliação, o relatório original coincide com o CSV nas 190 observações. Das 184 com geometria, 182 são idênticas no mapa do acervo e duas são ajustadas. Ver [decisão e reprodução](../D07.md#participações-acima-de-100).
- **Ano corrigido em quatro países, na camada anterior.** Emirados Árabes Unidos, Iraque e Argélia têm valor de 2024, e a Ucrânia, de 2022. O acervo os apresentava como 2025 e passou a indicar o ano de cada um.
- **Brasil na lã.** M49 076, item 987, elemento 5510, ano 2024, marca A. Coincide após divisão por mil e arredondamento a três casas. A concordância com o IBGE tem origem comum.
- **Reprodução QCL.** Revisão de 31/12/2025 do [arquivo normalizado](https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip), SHA-256 do ZIP `c5835418c18f9322e7decbd6800f93a216eaae3cdfa31acb08f0518c0c6d6853`. Cruzar M49 com `data/m49-iso3.json` e `data/materials.json` no corte `0b14a77`. Selecionar produção (5510) em toneladas para lã (987), linho (771) e borracha (836) em 2024 e cânhamo (777) em 2019. Comparar em mil toneladas com três casas, quatro no cânhamo da Coreia do Sul. Foram 4, 16, 12 e 13 pares distintos por produto. As categorias de linho e cânhamo são de material bruto ou macerado. Rever os rótulos de fibra antes de comparações industriais.
- **Origem dos 45 valores da FAOSTAT.** A fonte registra 25 oficiais (A), 13 estimados pela FAO (E), 2 imputados (I) e 5 de organização externa (X). Nos cinco de organização externa, a FAO não informa o método, e a origem continua desconhecida.
- **Países com valor na fonte e fora do acervo.** No linho falta Taiwan. No cânhamo faltam oito, entre eles Coreia do Norte, Lituânia e Áustria. A cobertura é parcial, e a ordenação não deve ser lida como mundial. Em lã e borracha natural, os ausentes têm produção menor que a dos listados.
- **Condição do Eurostat.** As marcas da FAO não informam quais valores europeus vieram do Eurostat. A condição de uso continua pendente.

A cobertura do linho e do cânhamo e a condição do Eurostat continuam em aberto.

As edições compartilhadas (mapa, ícones, textos e código, nomes do Unicode CLDR, fontes) têm direitos decididos, dependem da autorização de cada edição e não entram nessa conta. Mudanças do acervo posteriores ao commit `85a4b50` que alterem fontes ou contagens pedem nova conciliação.

### Segunda conferência · 24/12/2026

O Claude comparou 49 registros do acervo, no commit `144a6b5`, com as APIs e páginas públicas das fontes. Os dados foram lidos em memória, sem gravar arquivo. É conferência com assistência de IA e não substitui a revisão do responsável.

| Fonte | Coincidem | Diferenças |
|---|---:|---|
| FAO Forestry, celulose dissolvente | 21 de 21 | Nenhuma nos valores, com a revisão de 09/01/2026, que a API do catálogo ainda serve. A versão de 21/12/2026, no arquivo de downloads, [muda 8 deles](#celulose-dissolvente--duas-edições-distintas). Na API, 9 marcas passaram de "Official value" para "Official figure" |
| Eurostat PRODCOM, produção total e vendida | 9 de 9 | Nenhuma |
| IBGE: PIA-Produto, PAM, PEVS e PPM | 9 de 9 | Lã na precisão armazenada |
| Comex Stat | 3 de 3 | Na precisão armazenada |
| NBS da China | 2 de 2 | Nenhuma |
| ANP | 2 de 2 | Na precisão armazenada. A tabela por bacia do anuário e a série mensal dão o mesmo resultado |
| UBA | 1 de 1 | Nenhuma |
| Destatis | 0 de 2 | A tabela de setembro de 2026 trazia outros valores para 2025. O acervo foi atualizado depois |

- **Destatis.** Os dois valores de 2025, provisórios e coletados em 01/09/2026, diferiam da tabela atual em menos de 0,2%. A causa não foi provada: pode ser revisão da fonte ou, na participação renovável, igual à de 2024 na tabela atual, troca de coluna na transcrição. Por decisão do responsável, em 24/12/2026, o acervo passou aos valores da tabela de setembro de 2026, no commit `85a4b50`. A fonte segue em revisão de direitos.
- **Limite.** A conferência mostra que o valor coincide com a versão consultada em 24/12/2026, e não prova qual foi usada na coleta. Na FAO, a versão consultada é a de 09/01/2026.

**Situação de todos os valores.** Com as conferências anteriores, inclusive a [leitura pelo navegador](../CONFERENCIA-FONTES.md#leitura-pelo-navegador--23122026), foram comparados 585 dos 1.162 registros com valor: Ember 276, Energy Institute 131, USGS 68, FAOSTAT 45, IEA 10, SFOE 4, METI 2 e os 49 desta rodada. Faltam 577:

| Fontes | Registros | Por que falta |
|---|---:|---|
| USDA, algodão | 78 | A edição de agosto de 2026 está em PDF, e o servidor do USDA não respondeu em 24/12/2026 |
| ANM, EPE e Conab | 15 | Publicações em PDF |
| USDA NASS, cânhamo | 3 | O site recusou o acesso automatizado (403) |
| IRENA e Cobalt Institute | 425 | Os termos vedam acesso automatizado |
| Textile Exchange, JCFA, Lenzing e Textile Commissioner | 33 | Fontes restritas |
| CNTAC, ASFI, MATEXIL, ABRAFAS, ABIPET e APR | 23 | Fontes bloqueadas, em imagem, PDF ou planilha |

As três primeiras linhas dependiam de o responsável baixar os documentos. São 96 registros de fontes condicionais.

**Situação em 30/12/2026.** As três primeiras linhas foram conferidas. O responsável aceitou como conferidos 70 valores da IRENA, pela planilha do Energy Institute (`b79156b` do acervo). Ela confere a transcrição e não é segunda fonte. Os 8 valores do Cobalt Institute saíram do acervo com a troca do cobalto (`a131b49` do acervo). Dos 577, restam **403**: 347 da IRENA e 56 das duas últimas linhas (#7, comentário 8236384786). A conta não inclui registros acrescentados ao acervo depois de 24/12/2026.

## Barreira de publicação

São duas saídas, cada uma com o seu destino na autorização: um só arquivo (`html`) e a página web com os dados ao lado (`web`). O destino `html` cobre dois arquivos: o completo, com os valores na própria página, que a demonstração usa, e o [arquivo único com os dados de uma edição](#arquivo-único-com-os-dados-de-uma-edição), que segue as regras da web. Esta parte descreve o completo e as regras comuns. O que muda na web está em [Saída web](#saída-web--destino-próprio).

[publication-gate.mjs](../../src/publication-gate.mjs) roda dentro de [render.mjs](../../scripts/render.mjs), antes da montagem do HTML. A publicação trabalha com um snapshot imutável do conteúdo, da política e dos arquivos que compõem a edição: valida e rende a mesma cópia, sem reler entradas mutáveis durante a geração. Quando algo não está liberado, a edição candidata inteira é recusada. A barreira não retira trechos em silêncio, porque uma camada suprimida pareceria falta de dado. A exclusão é uma escolha da curadoria, feita na seleção da edição.

Em modo de demonstração, só a fonte `demo-synthetic` passa. A demonstração não autoriza dados reais. Para dados reais, cada componente precisa de:

1. fonte e edição declaradas de forma inequívoca; edição identificada no registro, inclusive para os componentes compartilhados;
2. uma única decisão `verified_open`, com redistribuição, uso comercial e adaptação `true`, licença, endereço HTTP(S) da licença, evidência HTTP(S) individual, data válida e indicação inequívoca sobre atribuição. Os textos do próprio ModAtlas, em CC BY-NC-SA 4.0, são a única exceção ao uso comercial ([decisão 40](LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa)). Na saída web, os dados de uma edição não comercial seguem a regra da [decisão 19](#19-restrição-de-uso-comercial);
3. crédito inequívoco no registro de fontes com publicador, título, endereço HTTP(S) e a mesma identificação e endereço de licença que a decisão, quando a atribuição for obrigatória; os vínculos com a edição e a consistência dos créditos são verificados;
4. autorização para a versão (`release_id`) e o destino exatos (`target`, `html` no arquivo completo) da edição, com identificação do responsável (`decided_by`), data de calendário válida (`decided_at`), IDs dos direitos empregados (`rights_ids`) e três hashes: do conteúdo (`payload_sha256`), dos ativos efetivamente utilizados (`assets_sha256`) e do HTML final (`html_sha256`). `assets_sha256` é o SHA-256 do JSON ordenado de pares `[caminho, SHA-256 dos bytes]`, incluindo mapa, ícones, template, estilos e código.

A política e os registros são validados estritamente: tipos, campos necessários, identificadores, endereços, datas de calendário, unicidade dos IDs e vínculos entre fonte, edição, componente, crédito e autorização. Uma política malformada, decisão contraditória, atribuição indefinida, edição ambígua ou autorização incompatível bloqueia a edição candidata. A aprovação não decorre do simples preenchimento de um campo nem do estado `verified_open` isoladamente.

`prepareAtlasAuthorization({ root, payload, policy })` permite obter os três hashes para revisão, condicionados à validação dos direitos, sem gravar arquivos nem devolver o HTML ao chamador. Vale só para o arquivo com os valores na própria página, como a demonstração completa. Os resumos da saída web saem de `prepareWebAuthorization`, e os do [arquivo único com os dados de uma edição](#arquivo-único-com-os-dados-de-uma-edição), de `preparePortableAuthorization`. Calcular hashes não equivale a autorizar a edição.

A geração de `publishAtlas` revalida os hashes e a política e usa área temporária isolada, fora da edição ativa. O HTML e seus hashes são verificados antes da substituição atômica da saída local por renomeação. Qualquer erro de validação, montagem ou gravação elimina os arquivos temporários da candidata e preserva a edição ativa anteriormente validada; se não havia edição ativa, a recusa não cria saída pública. A publicação não é concluída quando o HTML gerado não corresponde ao autorizado.

| Código | O que fazer |
|---|---|
| UNDECLARED | Campo, tipo ou coleção fora da lista. Acrescente à lista só com revisão. Auditorias, achados e fotos precisam estar vazios. As comparações entre séries vão em `tables`, com a fonte da tabela (D04). |
| SOURCE_MISSING / DEMO_SOURCE | Declare a fonte. Na demonstração, retire conteúdo de outra origem. |
| EDITION | Identifique a edição em `source-editions.json`. |
| RIGHTS | Falta decisão, ela é condicional ou restrita, está duplicada ou não tem evidência válida. |
| ATTRIBUTION | Complete o crédito, a edição e a licença em `sourceRegistry`. |
| AUTHORIZATION / POLICY | Não há autorização válida para este conteúdo, arquivos, HTML e destino. Alteração substantiva pede nova autorização. |
| OUTPUT | O HTML difere do conteúdo aprovado. |
| USE | Só na web. O uso declarado no catálogo difere do calculado pelos direitos. Gere de novo com `buildArtifacts`. |
| ARTIFACTS | Só na web. O índice, o catálogo e os arquivos de dados não se correspondem. Gere todos de novo com `buildArtifacts`. |

As mensagens indicam regra e posição, sem repetir o conteúdo. Os [testes da barreira](../../tests/publication-gate.test.mjs) exercitam recusas e publicação sintéticas, inclusive a preservação da saída em falhas de geração. A verificação por hash detecta diferenças de conteúdo, não comprova titularidade nem constitui assinatura digital.

### Saída web · destino próprio

**Decisão de Felipe Fonseca da Silva, 23/12/2026** (#117).

1. A saída web usa o destino `web`. A autorização de um destino não vale para o outro.
2. Cada edição incluída tem a sua autorização, ligada aos dados dela e à página exata. Se uma não estiver autorizada, nada sai. Retirar uma edição não invalida as outras se a página não mudar. Mudança na página pede nova autorização de todas.

Nenhuma edição foi autorizada por esta decisão.

`checkWebOutput` confere a estrutura da página e todos os arquivos de dados em conjunto:

- **Página.** Só identidade de temas e etapas. Valor, fonte ou cobertura na estrutura é campo não previsto. Cada etapa, com o seu indicador, precisa existir como camada em uma edição ativa, onde a fonte é conferida.
- **Arquivos.** Índice, catálogo, metadados e observações passam por lista de permissão, e os resumos precisam coincidir, sem arquivo a mais ou a menos. Tudo em um arquivo pertence à série, à fonte e ao pacote do catálogo, sem repetição, e entidades e métodos são só os usados pelas observações. Da instalação, só saem os trechos do histórico em vigor nelas, e cada coordenada precisa vir de uma oferta de pontos com valor nesse trecho. O que o catálogo anuncia precisa existir na série e nas observações, e nenhum registro sai fora dos recortes oferecidos. A edição ativa precisa estar no índice e não pode estar retirada.
- **Direitos.** Valem as regras 1 e 2 acima para os valores, para cada componente vinculado à fonte, para as coordenadas e para os componentes compartilhados. A decisão gravada nos metadados precisa ser a vigente. As anotações internas dela (`notes`) não podem sair.
- **Crédito.** O dos valores e o das coordenadas são o texto pronto registrado na seleção da edição, um para cada fonte, sem falta nem sobra. A fonte dos valores traz também publicador, localização da tabela e endereço. O dos componentes compartilhados vem do `sourceRegistry` da página, preenchido na montagem com a licença de cada decisão. Só o ModAtlas pode ter dois, um para os textos e um para o código. Crédito com licença diferente da decisão é recusado, mesmo o voluntário, do mapa. A barreira confere que o texto existe, não a redação dele.
- **Nota do indicador.** Desde o contrato 0.4.0, o crédito dos valores pode trazer uma nota da própria série, obrigatória quando algum valor oferecido foi transformado pelo ModAtlas. A regra não alcança as edições gravadas em 0.3.0, que trazem o crédito inteiro. Edição nova sai em 0.4.0, e a revisão recusa índice novo em 0.3.0. A regra vê se a nota existe, e não se está certa. Também não percebe mudança feita antes do pacote, como soma de linhas, preenchimento de lacuna ou arredondamento: isso cabe à revisão humana do crédito. README do pacote e depósito levam o texto comum e todas as notas.
- **Estado.** Cada catálogo declara `synthetic` ou `scientific`, e o estado precisa concordar com `demo_only` da página, nos dois sentidos (`STATE`). Falta ou outro valor é recusa. O estado não libera nada: a edição científica continua a exigir direitos, crédito e autorização, e a fonte dela não pode usar o endereço `.invalid`, reservado a exemplos (`DEMO_SOURCE`).
- **Uso.** O catálogo traz `open` ou `noncommercial` para a edição e para cada seleção. A barreira refaz a conta pelos direitos que acompanham os arquivos e recusa diferença ou falta (`USE`, `UNDECLARED`). Basta uma fonte não comercial, de valores ou de coordenadas, para a edição inteira ser não comercial.
- **Contrato.** A edição científica precisa da seleção registrada (contrato 0.3.0 ou 0.4.0, com data), e toda edição, da versão atual do conversor. A fictícia anterior passa só na demonstração.
- **Autorização.** Além dos campos do arquivo completo, cada linha traz `data_sha256`, o resumo do `catalog.json` da edição, que lista o resumo de cada arquivo. `payload_sha256` é o da estrutura embutida na página. A linha de uma edição não comercial traz também `use: "noncommercial"`. Sem esse campo, ela não vale para a edição, e com ele não vale para uma edição aberta (`AUTHORIZATION`).

A demonstração web aceita só fontes com endereço `.invalid`, que o contrato de pacotes reserva às fictícias, e com decisão aberta nos metadados. O endereço é declarado pelo pacote e não prova que o conteúdo é fictício. O endereço da fonte das coordenadas não está nos arquivos e não é conferido. A decisão dela está, e é.

A barreira não repete a conferência dos esquemas do pacote, como campos obrigatórios de cada observação. Ela vem antes, em `npm run validate:packages`.

**Por conta de outros.** A barreira não refaz a conversão inteira, embora confira se a série admite pontos. Métodos são conferidos pelo identificador: se o pacote tiver duas versões do mesmo método, as duas saem. O catálogo pode listar pacotes da edição que nenhuma seleção usa. Textos da página, como rótulos e descrições, não são comparados com o catálogo, e um número escrito neles depende da conferência humana ao autorizar.

**Erros na web.** `STATE` indica edição fictícia em página científica ou o contrário. `ATTRIBUTION` em um arquivo de dados pede o crédito na seleção da edição e a identificação da fonte no pacote, e não em `sourceRegistry`. `SOURCE_MISSING` pode indicar etapa que nenhuma edição ativa oferece ou coordenada sem oferta de pontos.

#### Arquivo único com os dados de uma edição

O arquivo para uso sem internet (#92) leva os mesmos dados da saída web dentro da página. `checkWebOutput` os confere com `target: 'html'`, com todas as regras acima e três próprias:

- **Uma edição só,** a ativa (`ARTIFACTS`).
- **Nenhum uso não comercial,** mesmo com autorização (`USE`, `RIGHTS`).
- **Autorização do destino `html`,** com os campos da saída web, inclusive `data_sha256`. A autorização da web não vale, mesmo com o destino trocado, porque o HTML é outro. O rascunho sai de `preparePortableAuthorization`.

A montagem exige a lista de edições retiradas (`withdrawn`) e recusa a edição que estiver nela, porque a barreira não vê retiradas neste destino.

Uma cópia já baixada não recebe retirada nem correção. Quem autoriza este destino aceita esse limite, que o arquivo informa em Sobre.

As linhas de `release-authorizations.json` servem aos dois destinos. Quem monta a política separa as do seu destino, porque uma linha de outro destino invalida a política (`POLICY`).

A chamada está no [contrato de leitura](../DATA-READ-CONTRACT.md#barreira-na-saída-web), e os testes, em [publication-gate-web.test.mjs](../../tests/publication-gate-web.test.mjs).

### Limites

A barreira não reconhece conteúdo real rotulado como fictício nem julga se a licença registrada está correta. Uma nota de fonte liberada que cite número de outra fonte requer revisão. Os hashes dos arquivos protegem o conteúdo exato aprovado; a inspeção da origem e dos direitos dos componentes `editorial`, `code`, `geometry` e `icons` continua sendo tarefa da curadoria. O histórico do Git fica fora (LIC-03). O build atual não lê os registros reais: ligá-los é trabalho da D07. Nem estes registros nem os testes sintéticos validam juridicamente ou publicam uma edição científica real; não há implantação real nesta etapa. Revogação e retirada de uma edição ativa ficam para D05/D07.

## Como atualizar uma decisão

1. Leia os termos na origem e atualize `source-rights.json`, com data e evidência. Mantenha em `evidence_url` um único endereço HTTP(S) principal (ou `null` quando não há evidência); grave endereços adicionais individualmente na lista `source_rights` de `evidence-links.json`, sob o ID da fonte, sem repetir o endereço principal. Parafraseie e separe inferência.
2. Identifique a edição em `source-editions.json` e ajuste `uses`.
3. Atualize `component-rights.json`. Se houver mais de uma página de evidência, mantenha o endereço principal em `evidence_url` e os demais na lista `component_rights` de `evidence-links.json`, sob o ID da decisão. A decisão do componente pode ser mais restritiva que a do inventário, nunca mais permissiva. O arquivo complementar mantém o esquema D01/D02 0.1.0 intacto; seus links não liberam conteúdo por conta própria.
4. Rode `npm test`. Peça revisão de quem não redigiu a decisão. Enquanto não houver outra pessoa, vale a [revisão pelo responsável](#22-revisão-pelo-responsável), registrada como não independente.

## Decisões 18 e 19 · 22/12/2026

Felipe Fonseca da Silva aprovou as regras abaixo após a [revisão técnica](../REVISAO-DADOS.md) do PR #76. A revisão independente das decisões existentes e da barreira continua necessária. A #50 acompanhou a barreira e a primeira edição e foi encerrada em 23/12/2026 com a revisão do responsável, que não é independente. O acompanhamento das demais fontes fica na #7, na #54 e na #63. Desde 23/12/2026, vale temporariamente a [revisão pelo responsável](#22-revisão-pelo-responsável), que não é independente.

### 18. Evidência por componente e autorização por edição

Registrar a evidência do cumprimento das condições por fonte, edição e componente, conforme os passos acima. Conferir atribuição, redistribuição, adaptação e finalidade de uso. Manter `verified_conditional` bloqueado. Só reclassificar um componente como `verified_open` se os termos e a revisão independente sustentarem essa classificação (enquanto durar a exceção da [decisão 22](#22-revisão-pelo-responsável), vale a revisão do responsável, não independente). O cumprimento de uma condição não altera a licença de origem.

**Um caso particular, 31/12/2026.** A mineração do USGS (MCS 2026) passou a `verified_open` por decisão do responsável, com base numa comparação feita com assistência de IA, que pela [decisão 22](#22-revisão-pelo-responsável) não conta como revisão. Não houve revisão independente dos valores, e o registro declara isso (#8, comentário 8244779754). O caso é único: as decisões 18 e 22 não mudam, inclusive quanto à revisão independente futura.

O responsável pelo projeto autoriza expressamente cada edição para o destino indicado, enquanto vigorar a governança atual. Vincular a autorização aos componentes, conteúdo, ativos e HTML conferidos. Nenhuma edição foi autorizada nesta decisão.

### 22. Revisão pelo responsável

Decisão de Felipe Fonseca da Silva, 23/12/2026. Enquanto o projeto não tiver outra pessoa para revisar, o próprio responsável faz a revisão humana das pesquisas e decisões feitas com assistência de IA, das decisões de direitos e da barreira de publicação. Onde a decisão 18 e as issues #50, #54 e #63 pedem revisão independente ou de outra pessoa, vale essa revisão.

Ela **não é revisão independente**, porque o responsável também aprova as decisões, e nenhum documento ou página deve chamá-la assim. Registrar em cada item revisado a data, a evidência aberta na origem e o resultado. Uma resposta de IA não conta como revisão. Quando o projeto ganhar outras pessoas, a revisão independente volta a ser exigida e alcança o que foi liberado neste período. Nenhuma revisão foi concluída por esta decisão, e nenhuma fonte foi liberada.

### 19. Restrição de uso comercial

**Revista em 23/12/2026.** Felipe Fonseca da Silva decidiu criar uma categoria própria para fontes que permitem apenas uso não comercial, separada das abertas, em coerência com a [decisão 5](LICENSING.md#decisão-5--licenças). Cada fonte ainda precisa ter os termos conferidos, inclusive se permitem a adaptação feita pelo mapa, e passar pela autorização por edição. A regra implementada está [abaixo](#regra-da-categoria-não-comercial). A exceção da [decisão 40](LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa) vale só para os textos do ModAtlas. Nenhuma fonte foi liberada.

**EPE · decisão 24, 23/12/2026.** Diante da divergência entre o site (CC BY 4.0) e o PDF completo, que proíbe o uso comercial, o responsável classificou a EPE como fonte não comercial, a leitura mais restritiva. A evidência da divergência está nas [fontes brasileiras](../BRAZIL-SOURCES.md). O registro por componente continua condicional, e a barreira continua bloqueando a fonte, até haver confirmação por escrito de que ela permite redistribuir e adaptar os dados sem fim comercial (#8).

#### Regra da categoria não comercial

[Desenho](../superpowers/specs/2026-12-24-categoria-nao-comercial-design.md) aprovado em 25/12/2026. Um componente entra na categoria quando o registro tem, ao mesmo tempo:

- estado `verified_noncommercial`, com redistribuição e adaptação `true` e uso comercial `false`;
- componente `values` ou `coordinates` de fonte de terceiros. Mapa, ícones, fontes tipográficas, código e textos da página ficam fora;
- licença, endereço da licença, evidência, data e indicação sobre atribuição preenchidos;
- licença que não obrigue o resultado à mesma licença (SA) nem proíba adaptação (ND). O código procura essas siglas e os nomes por extenso em `license_id` e em `license_url`, sem o domínio. Termos escritos de outra forma dependem da leitura de quem preenche o registro. Um endereço com `sa` ou `nd` isolado por outro motivo, como `/en-sa/`, também é recusado.

Os pacotes ficam em `packages-nao-comercial/` ([decisão 30](../DATA-GOVERNANCE.md#pacotes-não-comerciais--decisão-30)). A montagem só os aceita com pedido expresso (`noncommercial: true`), e a edição precisa de autorização que diga o uso. O destino `html` recusa a categoria. O site abre sempre uma edição aberta, e a barreira recusa a não comercial como edição ativa (`USE`).

**Condição da autorização.** Enquanto o site oferecer edição com dados de uso não comercial, não pode ter anúncio, patrocínio nem acesso pago. O código não confere essa condição: ela cabe a quem autoriza.

Faltam o comando para gerar a edição e os avisos de uso na página, que vêm antes do primeiro pacote. Nenhuma fonte está na categoria.

A regra original, de 22/12/2026, fica registrada abaixo.

Manter bloqueadas as fontes limitadas a uso não comercial. A LIC-02 #8 deve priorizar alternativas abertas e demonstrar equivalência científica e direitos antes de qualquer substituição. Isso mantém fora da edição as três camadas de capacidade da IRENA (solar fotovoltaica, eólica e hídrica renovável). Na EPE, a divergência entre o site e o PDF continua pendente na LIC-01.

**Nota de 24/12/2026.** O tratamento da EPE foi decidido em 23/12/2026, pela decisão 24, acima.

Preparado com assistência de IA para revisão humana.
