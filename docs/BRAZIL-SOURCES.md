# Fontes brasileiras por tema

22/12/2026 · DATA-03, issue #63 do repositório anterior · [Fontes de poliéster](POLYESTER-SOURCES.md) · [Lacunas de dados](DATA-GAPS.md)

Referências, definições e direitos, sem nenhum valor das séries. A pesquisa não libera fontes nem autoriza publicação. **19 temas cobertos**. Os 12 pareceres iniciais foram complementados pelos três temas em investigação e pelos quatro já presentes no acervo. Falta a revisão humana, que por ora cabe ao responsável ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)) e não é independente.

## Aceite do recorte · 22/12/2026

O responsável aceitou os pareceres de indisponibilidade. Manter linho e cânhamo sem valor brasileiro de fibra e as celulósicas manufaturadas apenas como contexto. Preservar o bloqueio de fontes sem autorização de reuso demonstrada. Continuam pendentes a conferência dos termos e a revisão humana, por ora do responsável (decisão 22). A revisão por outra pessoa volta a ser exigida quando houver quem a faça.

## Pareceres

| Tema | Fonte brasileira | Parecer | Relação com a fonte do mapa |
|---|---|---|---|
| Algodão | Conab, pluma | Utilizável | Mesma medida e mesma safra do USDA, em datas distintas |
| Algodão | IBGE, PAM e PIA-Produto | Só contexto | Algodão em caroço e fios são outros produtos |
| Lã | IBGE, PPM | Utilizável | A FAOSTAT coincide com o IBGE em 2024. O Brasil faltava no mapa por extração parcial do acervo e foi incluído em 22/12/2026 |
| Borracha natural | IBGE, PAM e PEVS | Só contexto, até haver fator documentado | A FAOSTAT equivale a uma fração quase constante do IBGE, provável conversão para borracha seca |
| Poliamida / náilon | IBGE, PIA-Produto | Utilizável por tipo de fio | Sem mapa. O fio texturizado pode usar o fio simples como insumo |
| Poliamida / náilon | ABRAFAS | Bloqueada até haver termo de reuso | Por uso, com estimativas. Não se soma ao IBGE |
| Celulose dissolvente | Comex Stat | Só contexto | A exportação sustenta o valor oficial da FAO, sem substituí-lo |
| Celulose dissolvente | IBGE, PIA-Produto | Bloqueada | Sigilo de 2014 a 2022 e zero registrado em 2023 e 2024, em contraste com a exportação |
| Lítio | ANM, Sumário Mineral | Utilizável como detalhe | Mede Li₂O contido, e o USGS mede lítio contido |
| Grafite | ANM, Sumário Mineral | Utilizável como detalhe | A ANM declara ter corrigido o valor do USGS para o Brasil |
| Manganês | ANM, Sumário Mineral | Utilizável como detalhe | Mesma medida do USGS, com valores diferentes. O Sumário e o Anuário da ANM também divergem em 2024 |
| Níquel | ANM, Sumário Mineral | Utilizável como detalhe | Coincide com o USGS em 2024 e diverge em 2025 |
| Terras-raras | ANM, Sumário Mineral | Utilizável como detalhe, com a divergência declarada | Muito abaixo do USGS, por causa não esclarecida |
| Cobalto | ANM, Sumário Mineral | Só contexto | Nenhuma lavra declarada. O zero da ANM não entra no mapa |
| Carvão | EPE, Balanço Energético Nacional | Utilizável como detalhe | Só carvão vapor, abaixo da Statistical Review por causa não esclarecida |
| Grafite, manganês e carvão | IBGE, PIA-Produto | Só contexto | Universos industriais e massa bruta, sem equivalência com a ANM e a EPE |

Os sete pareceres complementares estão nas fichas abaixo. “Só contexto” exclui o uso como medida de produção no mapa. “Bloqueada” indica que falta evidência para o recorte, sem inferir produção nula.

## Fichas

**Unidades e períodos das fichas industriais e agropecuárias.** A [consulta de unidades da PIA](https://apisidra.ibge.gov.br/values/t/10476/n1/all/v/214/p/2024/c1264/52580,52581,52591,52597,52606,52993,54059,54076,54081) de 2024 indica quilogramas para as duas linhas de linho e 1313.2020, toneladas para 2040.2050, os dois fios de náilon, os dois fios de algodão e a celulose dissolvente. Para PAM, PEVS e PPM, o inventário registra a edição de 2025 por município, ano civil. Usar o ano da observação na comparação com o mapa. A PAM de borracha mede toneladas. As estatísticas anuais de fios da ABRAFAS seguem o universo indicado em fibras químicas. Para o Comex Stat, consultar exportações brasileiras de 2024, massa líquida em kg, sem presumir o ano de produção.

### Linho

**Bloqueada para fibra.** A [PAM de 2025](https://servicodados.ibge.gov.br/api/v3/agregados/1612/periodos/2025/variaveis/214?localidades=N1%5Ball%5D&classificacao=81%5B2705%5D) mede a produção agrícola municipal brasileira em toneladas de **semente** de linho (categoria 2705, ano civil). Para 2025, a consulta nacional devolveu `...` (não disponível). De 2021 a 2024 há valor nacional, sempre de semente. A [Embrapa, seção sobre linho têxtil](https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/124265/4/AGRICULTURATROPICALVOL1ed012008.pdf#page=662) distingue o cultivo para fibra do oleaginoso. A PIA de 2024 registra `-` em 1312.2060 (fibra preparada e resíduos) e `X` em 1312.2120 (fios). Nenhum desses produtos substitui fibra agrícola da FAOSTAT QCL de 2024, em mil toneladas.

### Cânhamo

**Bloqueada para fibra.** Nos catálogos de produtos da [PAM, classificação 81](https://servicodados.ibge.gov.br/api/v3/agregados/1612/metadados) e da [PIA, classificação 1264](https://servicodados.ibge.gov.br/api/v3/agregados/10476/metadados), a busca por “cânhamo” não encontrou categoria nominal. As [RDCs 1.012 e 1.013 de 2026, Anvisa](https://www.gov.br/anvisa/pt-br/assuntos/medicamentos/controlados/rdcs-no-1-012-2026-e-no-1-013-2026) tratam de pessoas jurídicas e cultivo para pesquisa e fins medicinais ou farmacêuticos. São referência de escopo, sem unidade de produção. Não se identificou série anual brasileira de fibra comparável à FAOSTAT QCL de 2019 (mil toneladas). Não se infere proibição geral nem produção zero.

### Fibras celulósicas manufaturadas

**Só contexto.** A [ABRAFAS, planilha de 2025](https://www.abrafas.org.br/estatisticas-anuais) distingue raiom viscose e raiom acetato, incluindo cabo para filtro de cigarro. O cabo não equivale à fibra para vestuário. A [PIA de 2024](https://servicodados.ibge.gov.br/api/v3/agregados/10476/periodos/2024/variaveis/214?localidades=N1%5Ball%5D&classificacao=1264%5B52591,52597,52606,54059%5D) devolveu `X` (sigilo) nas duas categorias de fibras artificiais descontínuas, preparadas (1313.2020) e não cardadas nem penteadas (2040.2050). As linhas não isolam viscose. Não somar estágios nem comparar esse agregado nacional com capacidade ou produção por instalação de APR e Lenzing.

**Leitura das consultas industriais.** Variável 214, Brasil, ano civil, unidade por produto no [SIDRA 10476](https://sidra.ibge.gov.br/tabela/10476). Não converter símbolos em massa. O IBGE usa `-` para zero não resultante de arredondamento e `X` para valor omitido por sigilo. A [Nota Técnica 01/2026](https://agenciadenoticias.ibge.gov.br/media/com_mediaibge/arquivos/6f184ef4322aefa1711374ece56b67fb.pdf) declara quebra de série em 2024. Não ligar a tabela 10476 à 7752. A [PIA-Produto](https://www.ibge.gov.br/estatisticas/economicas/industria/9044-pesquisa-industrial-anual-produto.html) cobre empresas industriais formais com 30 ou mais pessoas ocupadas ou receita industrial acima do corte da pesquisa. Não cobre toda a agricultura.

### Fibras químicas

**Só contexto.** [ABRAFAS, estatísticas de 2025](https://www.abrafas.org.br/estatisticas-anuais), produção brasileira anual em toneladas. A associação combina declarações de associadas e estimativas. Não especifica um corte de porte universal. Separar artificiais e sintéticas e não somar o agregado aos componentes. O catálogo não tem camada nacional homogênea. Confrontar a cesta por polímero e forma antes de comparar com NBS, CCFA ou as séries asiáticas só de sintéticas.

### Petróleo e gás natural

**Utilizáveis como detalhes nacionais**, sujeitos à LIC-01. [Anuário ANP 2026, seção 2](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/anuario/anuario-estatistico-2026-dados-abertos), produção brasileira por bacia sedimentar, anos civis de 2016 a 2025. Conferir 2024 contra o Energy Institute na mesma edição e com a mesma definição de produto.

- **Petróleo.** [Tabela 2.13](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/arquivos/anuario-estatistico-2026/secao-2/anuario-abertos-metadados-tabela2-13.pdf), mil barris anuais. Para confrontar com mil barris/dia, usar os dias do ano e conferir o tratamento dos líquidos de gás natural, publicados à parte na tabela 2.15. A nota da tabela informa que o condensado está incluído.
- **Gás natural.** [Tabela 2.18](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos/arquivos/anuario-estatistico-2026/secao-2/anuario-abertos-metadados-tabela2-18.pdf), milhões de m³ anuais. Converter para bilhões de m³ não resolve diferenças entre produção bruta e comercializada. A nota da tabela informa que o total inclui reinjeção, queima, perdas e consumo próprio.

### Eletricidade

**Utilizável como detalhe nacional.** [EPE, BEN 2026, Relatório Síntese, cap. 4](https://www.epe.gov.br/sites-pt/publicacoes-dados-abertos/publicacoes/PublicacoesArquivos/publicacao-975/topico-847/BEN_S%C3%ADntese_2026_PT.pdf#page=41). Geração elétrica brasileira por fonte, em GWh, ano civil de 2025. A geração distribuída está incluída, segundo a nota da página. Conferir a autoprodução antes de comparar com a geração da OWID em TWh. A geração não mede potência instalada (IRENA) nem equivale à intensidade de carbono (Ember). A ressalva comercial da EPE vem do relatório completo e não aparece no Síntese. O alcance dela segue em aberto.

### Algodão

- **Conab:** [Acompanhamento da safra de grãos, 3º levantamento 2026/27](https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/safras/safra-de-graos/boletim-da-safra-de-graos/3o-levantamento-safra-2026-27/e-book_boletim-de-safras-3o-levantamento_2026.pdf), tabela 1, p. 11. Pluma, em mil toneladas, por safra. É estimativa revista ao longo do ciclo.
- **IBGE, PAM:** [tabela 1612](https://sidra.ibge.gov.br/tabela/1612). Algodão herbáceo em caroço, em toneladas, ano civil.
- **IBGE, PIA-Produto:** [tabela 10476](https://sidra.ibge.gov.br/tabela/10476), Prodlist 1311.2060 (retorcidos) e 1311.2070 (singelos), 2024. As duas linhas não se somam.

### Lã

- **IBGE, PPM:** [tabela 74](https://sidra.ibge.gov.br/tabela/74). Lã bruta de velo, de garreio ou de cordeiro, em quilogramas, ano civil ([notas técnicas](https://biblioteca.ibge.gov.br/visualizacao/periodicos/84/ppm_2024_v52_br_notas_tecnicas.pdf), PDF, p. 8).
- **FAOSTAT:** traz o Brasil com marca de valor oficial.
- **Lã lavada, cardada e fios:** sob sigilo na PIA-Produto de 2024.

### Borracha natural

- **IBGE, PAM:** [tabela 1613](https://sidra.ibge.gov.br/tabela/1613), látex coagulado de cultivo.
- **IBGE, PEVS:** [tabela 289](https://sidra.ibge.gov.br/tabela/289), hévea do extrativismo. Os dois universos são separados.
- **Pendência:** nenhuma das fontes lidas informa se o peso é úmido ou seco.

### Poliamida / náilon

- **IBGE, PIA-Produto:** Prodlist 2040.2100 (fios simples) e 2040.2150 (texturizados), 2024. A linha de alta tenacidade reúne náilon e poliéster.
- **ABRAFAS:** [estatísticas anuais](https://www.abrafas.org.br/estatisticas-anuais), 2025, filamento têxtil e industrial. Sem fibra cortada.

### Celulose dissolvente

- **Comex Stat:** SH 4702.00, peso líquido, por ano.
- **IBGE, PIA-Produto:** Prodlist 1710.2040. O IBGE registra `-` em 2023 e 2024, ou seja, zero no universo de empresas da PIA. O zero contrasta com a exportação do mesmo ano e não prova ausência de produção no país. A causa pode ser a classificação informada pelas empresas, hipótese a confirmar.

### Minerais (lítio, grafite, manganês, níquel, terras-raras e cobalto)

- **ANM:** [Sumário Mineral Brasileiro 2026](https://www.gov.br/anm/pt-br/assuntos/economia-mineral/publicacoes/sumario-mineral/sumario-mineral-brasileiro-2026/sumario-mineral-2026-pt-completo-compactado.pdf), ano-base 2025, capítulo de cada substância, item "Produção Interna" (PDF, p. 21, 87, 98, 111, 133 e 199). Produção beneficiada, em toneladas de conteúdo, declarada pelas empresas nos Relatórios Anuais de Lavra. A grafita vem em massa de produto, e as terras-raras, em óxidos contidos (TREO).
- **ANM, complemento:** [Anuário Mineral Brasileiro 2025](https://www.gov.br/anm/pt-br/assuntos/economia-mineral/publicacoes/anuario-mineral/anuario-mineral-brasileiro/amb_metalicos__rev_2.pdf), ano-base 2024 (PDF, p. 16 e 17). Abre a produção por estado. Terras-raras e cobalto ficam fora.
- **Lítio:** a tabela mundial do Sumário (p. 96) apresenta Li₂O como lítio contido. A comparação com o USGS exige converter a unidade.
- **Cobalto:** o IBGE mantém sob sigilo os minérios e os óxidos de cobalto em 2024, e sigilo indica informante. O zero da ANM vale só para a lavra declarada.
- **Decisão sobre o mapa:** o USGS permanece em todos os países. Trocar só o Brasil misturaria declaração nacional e estimativa na mesma camada.

### Carvão

- **EPE:** [Balanço Energético Nacional 2026](https://www.epe.gov.br/sites-pt/publicacoes-dados-abertos/publicacoes/PublicacoesArquivos/publicacao-975/topico-850/BEN2026.pdf), tabelas 2.4 e 2.5 (p. 47 e 48 impressas, p. 43 e 44 do PDF). Carvão vapor e carvão metalúrgico, em mil toneladas, série de 2016 a 2025. A fonte não registra produção de carvão metalúrgico.
- **ANM:** o Sumário Mineral 2026 não tem capítulo de carvão.

## Direitos

| Fonte | Termo | Leitura |
|---|---|---|
| Conab | "Qualquer parte desta publicação pode ser reproduzida, desde que citada a fonte" (p. 5). O site declara CC BY-ND 3.0 | 22/12/2026 |
| IBGE (PAM, PPM, PEVS, PIA-Produto) | [Decreto 8.777/2016, art. 4º](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8777.htm), na redação do Decreto 9.903/2019. A aplicação ao SIDRA é inferência. O portal recusou a leitura dos termos próprios | 22/12/2026 |
| Comex Stat | O mesmo decreto. O site do MDIC e a documentação da API declaram CC BY-ND 3.0 | 22/12/2026 |
| ANP, Anuário Estatístico | Sem licença própria na página do anuário. O rodapé declara CC BY-ND 3.0 e os [termos do portal](https://www.gov.br/anp/pt-br/acesso-a-informacao/termos-de-uso-privacidade-e-seguranca-1) autorizam a reprodução sem fins lucrativos, com citação. O conflito com o decreto segue em aberto | 22/12/2026 |
| ABRAFAS | Sem termo de reuso localizado no site nem nas planilhas de 2024 e 2025 | 22/12/2026 |
| IBÁ | Os relatórios de 2024 (PDF, p. 97), 2025 (p. 102) e 2026 (p. 82) permitem reproduzir as informações com citação da fonte. O rodapé do site reserva os direitos | 22/12/2026 |
| ANM, Sumário Mineral | Sem termo próprio no PDF. O site declara CC BY-ND 3.0, por isso convém manter a unidade publicada | 22/12/2026 |
| ANM, Anuário Mineral | "Reprodução autorizada mediante registro de créditos à fonte" (p. 3) | 22/12/2026 |
| EPE | O site declara CC BY 4.0. O PDF autoriza a reprodução com citação da fonte e proíbe o uso comercial (BEN 2026 completo, PDF, p. 3). O texto em inglês da mesma página exige consentimento prévio. O Relatório Síntese não traz esse aviso | 22/12/2026 |

Conab, PAM, PPM, PEVS e o Sumário Mineral já constam do [inventário](licensing/SOURCE-RIGHTS.md), registrados pela LIC-01. A ressalva comercial do PDF da EPE também está lá, com o uso comercial como condicional. Em 23/12/2026, o responsável classificou a EPE como fonte não comercial ([decisão 24](licensing/CURATION.md#19-restrição-de-uso-comercial)), com a implementação ainda pendente na #8.

## Buscas sem êxito

| Tema | O que foi tentado | Resultado |
|---|---|---|
| Celulose dissolvente | Relatórios anuais da IBÁ de 2024, 2025 e 2026, busca no texto | Sem produção própria. A entidade abre fibra curta, fibra longa e pasta de alto rendimento |
| Terras-raras | Sumário da ANM, USGS e Comex Stat | Sem explicação para a divergência. A exportação está em massa bruta e reúne outros compostos |
| Refino de lítio, cobalto e terras-raras | Sumário e Anuário da ANM, PIA-Produto do IBGE | Sem produção brasileira publicada |
| Minerais | Servidor de dados abertos da ANM | Sem resposta em 22/12/2026 |
| Borracha natural | Notas técnicas da PAM e apresentação do IBGE à câmara setorial | Sem indicação da base úmida ou seca |
| Linho | PAM, PIA e material agronômico da Embrapa | Sem série nacional equivalente de fibra no período do mapa |
| Cânhamo | Catálogos PAM e PIA, normas da Anvisa | Sem série identificada de produção de fibra têxtil |
| Fibras celulósicas manufaturadas | PIA e ABRAFAS | Sigilo industrial e falta de série comparável por forma e uso |

Consultas complementares de 22/12/2026 (Brasília). Para reproduzir as buscas, consultar os códigos das fichas e os [termos por fonte](licensing/SOURCE-RIGHTS.md).

**Transparência** · Pesquisa elaborada com assistência de IA, para revisão do responsável pelo ModAtlas. Análise documental, sem valor de parecer jurídico.
