# Alternativas abertas às fontes bloqueadas · LIC-02

22/12/2026 · Issue #8 do repositório anterior · [Inventário de direitos](SOURCE-RIGHTS.md) · [Curadoria](CURATION.md) · [Primeira avaliação da IRENA](../D07.md#alternativa-à-irena--8)

Pesquisa documental com assistência de IA, para revisão humana. Sem valores das séries. **Nenhuma fonte foi liberada.** No acervo privado, foram trocados a geração elétrica, o refino de cobalto e o petróleo bruto. Os números entre parênteses são registros do acervo no commit `0b14a77`, anterior à troca da geração elétrica.

**Como ler.** Os pareceres registram a pesquisa de 22 a 24/12/2026. Onde houver decisão do responsável, vale a decisão. Situação em 30/12/2026:

| Decisão | O que foi decidido | O que falta |
|---|---|---|
| [25](#refino-de-cobalto) · cobalto | Usar os valores do USGS, com crédito ao USGS e à Darton | Registrada por componente, em revisão, e aplicada no acervo em 29/12/2026. Faltam a permissão da Darton e a autorização da edição. O risco aceito não torna o componente aberto |
| [26](#celulose-dissolvente) · FAO | Vale a CC BY 4.0 | Registrada por componente em 24/12/2026 (#145), como condicional. Faltam as condições e a autorização da edição |
| [32](#eia) · EIA | Usar só no petróleo bruto e condensado | Registrada por componente, como condicional, e aplicada no acervo em 30/12/2026. Faltam a decisão do responsável sobre a condição e a autorização da edição. Gás e carvão seguem bloqueados |

Nenhuma dessas decisões libera a fonte na barreira.

## Critério

A alternativa precisa medir a mesma coisa, na mesma unidade, com período, cobertura e método próximos, e permitir redistribuição e adaptação, inclusive em uso comercial. Agregador que republica fonte restrita não resolve o direito. Comércio não substitui produção. A governança do projeto não prevê pedido de autorização a terceiros.

## Resultado por camada

| Camada | Fonte atual | Melhor alternativa | Parecer |
|---|---|---|---|
| Geração elétrica (44) | OWID, condicional | Ember, edição de 01/12/2026, já no acervo | **Troca decidida e feita no acervo.** Mesma medida, licença aberta e cobertura maior |
| Refino de cobalto (8) | Cobalt Institute, restrita | USGS, Minerals Yearbook 2023, tabela 8 | **Troca feita no acervo em 29/12/2026** ([decisão 25](#refino-de-cobalto)). Ano 2023, e parte dos valores vem de empresa privada |
| Petróleo e gás (98) | Energy Institute 2025, em revisão | EIA, estatísticas internacionais | **Petróleo bruto:** troca feita no acervo em 30/12/2026 ([decisão 32](#eia)). **Gás:** bloqueado: os termos da AIE (#8, comentário 8235069817), lidos em 30/12/2026, não cobrem a redistribuição |
| Carvão (33) | Energy Institute 2026, condicional | EIA, estatísticas internacionais | **Bloqueado:** os termos da AIE (#8, comentário 8235069817), lidos em 30/12/2026, não cobrem a redistribuição |
| Capacidade solar, eólica e hídrica (417) | IRENA, uso não comercial | Nenhuma mundial | **Manter bloqueada.** A Eurostat atende só à Europa |
| Celulose dissolvente (21) | FAO Forestry, condicional | Nenhuma independente | **Manter a FAO, em CC BY 4.0** (decisão 26). As demais bases usam o mesmo questionário |
| Fibras manufaturadas por país | Associações e órgãos, em revisão ou restritas | Índia, departamento de petroquímicos | **Parcial.** Só Índia, sem viscose e sem unidade declarada |
| Indicadores globais de fibras (12) | Textile Exchange, restrita | Nenhuma | **Manter bloqueados** |
| Instalações de MMCF | Lenzing, APR e Mapcarta | Nenhuma para capacidade | **Manter bloqueadas.** Há pistas só para coordenadas. A de Purwakarta passou a condicional ([decisão 37](../AUDITORIA-FONTES.md#decisões-do-responsável--24122026)) |

## Geração elétrica

A OWID combina a Ember com o Energy Institute. A edição da Ember que já está no acervo traz a geração total em TWh, na mesma licença CC BY 4.0 das outras duas camadas de eletricidade.

| Ano | Países com valor | Com geometria no mapa |
|---|---:|---:|
| 2025 | 95 | 92 |
| 2024 | 194 | 166 |

Os 44 países atuais têm valor na Ember para o mesmo ano. Em 22 deles a diferença fica dentro de 0,5%. Nos outros 22 ela é maior e, em alguns casos, ampla, como Indonésia, Paquistão e México. As fontes têm abrangências diferentes, então a troca precisa ser da camada inteira, com nova edição e relatório de diferenças. Não misturar valores das duas.

**Ganho.** As três camadas de eletricidade passam a ter fonte, edição e licença únicas, o que favorece o piloto da D07.

**Decisão do responsável, 22/12/2026.** Usar 2025, o mesmo ano das outras camadas da Ember. A troca foi feita no acervo no commit `220d2f1` de `caminhos-tecidos`, com os 92 valores conferidos no arquivo da fonte. Iraque, Argélia e Ucrânia saem da camada, porque não têm valor de 2025.

O [inventário](CURATION.md#conciliação-das-57-fontes-com-os-sete-produtos) já descreve a troca, com 1.054 registros nas camadas. A Ember segue bloqueada até a autorização da edição.

## Refino de cobalto

O [Minerals Yearbook 2023 do USGS](https://pubs.usgs.gov/myb/vol1/2023/myb1-2023-cobalt.pdf) publica a produção refinada por país, em toneladas de conteúdo de cobalto, a mesma unidade da camada. Traz os oito países atuais e mais seis (África do Sul, Bélgica, França, Marrocos, México e Rússia). A Índia aparece como não disponível, o que não é zero.

- **Período.** 2023, contra 2024 na camada atual. A tabela considera informação até setembro de 2024.
- **Objeto.** Cobalto refinado de minério, concentrado ou intermediário. O USGS separa essa produção da de produtos derivados.
- **Direitos.** O documento se declara em domínio público na maior parte, com ressalva para material de terceiros indicado no texto. A nota 3 da tabela atribui à Darton Commodities os valores de Bélgica, China e Japão em 2023. A China é o maior produtor, então a ressalva atinge o centro da camada.
- **Estimativas.** Parte dos valores é marcada como estimada e precisa manter essa marca.

**Parecer anterior à decisão 25.** Serve para substituir a fonte atual depois de resolvida a nota da Darton. Se os três valores não puderem ser usados, a camada perde o principal produtor e não se sustenta. Os resumos anuais do USGS não têm refino por país.

**Decisão 25, 23/12/2026.** Felipe Fonseca da Silva decidiu usar os valores que o USGS atribui à Darton Commodities, com crédito ao USGS e à Darton. Aceitou o risco de a Darton não permitir a redistribuição. O documento exclui do domínio público o material de terceiros. Aceitar o risco não muda o estado na barreira, que exige `verified_open` com as três permissões confirmadas. O registro por componente foi feito em 24/12/2026, como `pending_review`: a tabela traz os valores da Darton, e a barreira não separa linhas. A troca no acervo foi feita em 29/12/2026. A autorização da edição segue pendente.

## Petróleo, gás natural e carvão

| Candidata | Direitos | Comparação | Parecer |
|---|---|---|---|
| EIA | [Domínio público](https://www.eia.gov/about/copyrights_reuse.php), com crédito e ressalva para conteúdo de terceiros. Lido na origem | Petróleo com condensado, líquidos de gás à parte. O Energy Institute soma os dois. Gás seco | Em uso no petróleo bruto desde 30/12/2026 ([decisão 32](#eia)) |
| Energy Institute 2026 | Permite citar. Reprodução extensa e dados da S&P Global pedem autorização | É a fonte atual | Sem licença aberta |
| JODI | Acesso gratuito. Os [termos](https://www.jodidata.org/terms-of-use.aspx), lidos em 24/12/2026, reservam os direitos, sem conceder licença | Dados mensais. A média anual seria cálculo próprio | Direitos não verificados |
| ONU, estatísticas de energia | Termos contraditórios entre as páginas da própria ONU | Massa e energia. Exige conversão | Direitos não verificados |
| BGS | Uso comercial e repasse dependem de permissão | Só carvão | Descartada |
| OWID | Republica Energy Institute e EIA | Em energia, não em volume ou massa | Não equivalente |

A consulta automatizada às séries da EIA havia sido recusada. Os arquivos foram depois [conferidos](#eia). Os termos do Energy Institute, antes lidos em cópia de terceiro, foram confirmados em 23/12/2026 no relatório de 2026 (p. 85).

## Capacidade solar, eólica e hídrica

| Candidata | Por que não resolve |
|---|---|
| Ember | Publica capacidade sob CC BY 4.0, mas a [metodologia](https://files.ember-energy.org/public-downloads/ember_electricity_data_methodology.pdf) informa que toda a capacidade não fóssil vem da IRENASTAT. A licença da Ember não afasta a restrição da origem |
| Our World in Data e Energy Institute | A capacidade solar da OWID e as tabelas do Energy Institute citam a IRENA |
| Global Energy Monitor | Corta usinas pequenas. Avaliado e rejeitado no PR #75 |
| ONU | Questionário próprio, completado com IRENA e AIE sem marcar onde. Termos contraditórios |
| EIA | Termo aberto, mas a origem da capacidade renovável não foi localizada. Pode ser a IRENA |
| Eurostat, `nrg_inf_epcrw` | Licença e origem lidas, com dados de 2024 em MW. Cobre só a Europa e exclui alguns países do uso comercial |

**Parecer.** Manter as três camadas bloqueadas. A saída possível é um recorte europeu com a Eurostat, em camada própria e identificada como regional. O mapa mundial depende de a EIA declarar origem independente da IRENA.

O bloqueio não impede a primeira edição. A participação renovável e a intensidade de carbono, da Ember, continuam disponíveis para o tema.

## Celulose dissolvente

A Eurostat, a UNECE, a ITTO e a FAO coletam pelo mesmo questionário florestal conjunto. Trocar uma pela outra muda a licença, e não a origem do dado, então nenhuma serve de confirmação independente.

- **FAO.** Os [termos das bases estatísticas](https://www.fao.org/contact-us/terms/db-terms-of-use/en/), relidos em 22/12/2026, dão CC BY 4.0 por padrão, salvo indicação nos metadados. Acrescentam vedação ao uso ligado à promoção de empresa ou produto e ressalvam dados de terceiros. A [ficha do conjunto](https://data.fao.org/catalog/iso/0f95f45b-029f-46dc-b3cd-49bed7690ca9) mantém a contradição já registrada, com texto CC BY 4.0 e endereço da BY-NC-SA 3.0 IGO.
- **Eurostat, `for_pp`.** Reuso comercial com crédito, com exceções por país. Mesma unidade, só Europa. Desde 2015, sete países têm produção positiva. Suécia e Finlândia incluem a dissolvente em outra categoria.

**Parecer anterior à decisão 26.** Manter a FAO e o estado em revisão. O texto da licença e a regra geral apontam para CC BY 4.0, o que favorece a liberação, mas a decisão cabe à revisão humana, com o endereço divergente registrado.

**Decisão 26, 23/12/2026.** Felipe Fonseca da Silva decidiu que vale a CC BY 4.0, do texto da ficha e da regra geral das bases estatísticas, com o endereço divergente registrado. A vedação da FAO ao uso ligado à promoção de empresa ou produto continua valendo. A decisão foi registrada por componente em 24/12/2026 (#145), como condicional, e a edição ainda depende de autorização.

## Fibras manufaturadas por país

| País | Candidata | Direitos | Limite | Parecer |
|---|---|---|---|---|
| Índia | Departamento de químicos e petroquímicos, [catálogo de produção](https://www.data.gov.in/catalog/production-major-petrochemicals-product-wise-group-wise) | Licença aberta GODL, vista no catálogo | Só grandes e médios produtores. O anuário separa filamento e fibra cortada de poliéster e filamento de náilon, sem viscose | Candidata, sem uso: o recurso mais recente não declara a unidade. Conferir a publicação anual do departamento |
| Taiwan | Conjunto 67172 do portal de dados abertos | Licença aberta, compatível com CC BY 4.0 | Encerrado em 2018, com datas anuais e mensais misturadas | Só histórico |
| Coreia do Sul | KOSIS | Livre só no material com o selo KOGL tipo 1 | Itens de fibra e selo da tabela não localizados | Não verificável |
| China | Departamento nacional de estatística | Uso com crédito e finalidade limitada. Veda autorizar terceiros a reproduzir | Só o total de fibras químicas | Não equivalente |

As associações setoriais seguem bloqueadas. Nenhuma candidata cobre as formas e os países juntos, o que confirma a conclusão da [DATA-02](../POLYESTER-SOURCES.md).

## Indicadores globais de fibras

| Candidata | Por que não resolve |
|---|---|
| [Gavigan e outros, 2020](https://doi.org/10.1371/journal.pone.0237839) | CC0, com poliéster até 2016. Os dados partem de consultorias comerciais, e a licença dos autores não prova direito sobre eles |
| Geyer e outros, 2017 | CC BY-NC e insumos comerciais |
| Agência Europeia do Ambiente | Relatórios próprios em CC BY, com produção global citada da Textile Exchange, segundo trechos de busca |
| FAO e ICAC | Consumo de vestuário, e não produção |
| OCDE e USDA | Páginas recusaram a consulta. Não verificadas |

Reciclados, reciclagem de têxtil para têxtil e algodão certificado não têm fonte aberta localizada. Para o algodão, a soma mundial do USDA já usada nas camadas pode dar o contexto, em outro indicador.

## Instalações de MMCF

Não há fonte aberta para capacidade. Para coordenadas, as pistas são estas.

| Fonte | Licença | Achado |
|---|---|---|
| OpenStreetMap | ODbL, que se estende à base derivada. A [decisão 37](../AUDITORIA-FONTES.md#decisões-do-responsável--24122026) limita o uso ao ponto de Purwakarta | Lenzing e Heiligenkreuz. As plantas da Indonésia não apareceram pelo nome |
| Climate TRACE | CC BY 4.0, com exceções | Só Lenzing. Falta a origem do ponto |
| Open Supply Hub | CC BY-SA 4.0 | Registros das quatro plantas não verificados |
| Wikidata | CC0 | As empresas existem, sem coordenada |

Um ponto sem capacidade muda o que a camada diz. Se só a localização for liberada, tratar como outro indicador.

## O que fazer, por retorno

1. **EIA.** [Decisão 32](#eia): só o petróleo bruto, registrada por componente em 24/12/2026 e aplicada no acervo em 30/12/2026. Falta decidir a condição. Para gás e carvão, os termos da AIE, lidos em 30/12/2026, não cobrem a redistribuição (#8, comentário 8235069817).
2. **Cobalto.** Uso com crédito decidido (decisão 25) e registrado por componente em 24/12/2026, em revisão, e aplicado no acervo em 29/12/2026. Faltam a permissão da Darton e a autorização da edição.
3. **FAO.** CC BY 4.0 decidida (decisão 26) e registrada por componente em 24/12/2026. Falta cumprir as condições e autorizar a edição.
4. **Índia.** Achar a unidade do recurso de 2015-16 a 2024-25 na publicação anual do departamento.

## Conferência no navegador · 23/12/2026

Leitura da frente B, com assistência do Claude. Não vale como a revisão da [decisão 22](CURATION.md#22-revisão-pelo-responsável). Três arquivos CSV da EIA foram baixados para fora do repositório, com autorização do responsável, e nenhum valor foi copiado.

### EIA

- As estatísticas internacionais estão em [eia.gov/international/data](https://www.eia.gov/international/data/), em CSV. O endereço `/international/data/world` responde 404. A página informa atualização em 18/12/2026 e avisa que um novo navegador de dados virá em 2027.
- Petróleo, gás natural e carvão têm arquivo anual até 2025. O `metadata.json` publica tamanho e SHA-256 de cada arquivo, o que permite identificar a edição.
- Os [termos](https://www.eia.gov/about/copyrights_reuse.php) seguem em domínio público, com crédito que traga a data da publicação e ressalva para material de terceiros.
- **Ressalva nova.** A própria página informa que a EIA não coleta esses dados em pesquisas próprias e que todos são estimados com métodos e fontes variados, entre eles fontes governamentais e **comerciais de terceiros**. A página não diz qual fonte vale para cada série. Os arquivos informam a origem em cada linha.

**Arquivos abertos**, com autorização do responsável, fora do repositório:

| Arquivo | SHA-256 |
|---|---|
| `petroleum_annual.csv` | `73893d16d3e25eff9e9b42fc7317c35d8428b76c997aff173d651fb60c38bbd5` |
| `naturalgas_annual.csv` | `d8e4e93d9beb91d0af496d20cda0ce883ccea13f985e55e8e96d91cabeca7ae5` |
| `coal-prod_annual.csv` | `68472228bcfbf2f2a9b073ed050d433e3d717f3857d2c2c1c3d2a126c08441fc` |

Cada linha informa a origem em `SOURCE_NAME`. **Em algumas unidades, a conversão troca a origem para EIA e esconde a fonte original.** No gás, é o que ocorre com bilhões de m³; no carvão, as toneladas métricas preservam a origem. A tabela conta as linhas que a preservam, para países e territórios com produção acima de zero, sem o agregado mundial e sem valores:

| Série | Ano | Com valor | EIA | Agência Internacional de Energia (AIE) | Outras |
|---|---|---:|---:|---:|---:|
| Petróleo bruto e condensado (mil barris por dia) | 2024 e 2025 | 99 | 97 | 2 (Papua-Nova Guiné e Uzbequistão) | 0 |
| Petróleo bruto, líquidos de gás e outros líquidos (mil barris por dia) | 2024 e 2025 | 117 | 117 | 0 | 0 |
| Líquidos de gás natural (mil barris por dia) | 2024 | 59 | 40 | 19 | 0 |
| Líquidos de gás natural | 2025 | 59 | 43 | 16 | 0 |
| Gás seco (bilhões de pés cúbicos) | 2024 | 96 | 12 | 63 | 21 |
| Gás seco | 2025 | 97 | 14 | 69 | 14 |
| Carvão (mil toneladas métricas, convertidas de toneladas curtas) | 2024 | 67 | 21 | 46 | 0 |
| Carvão | 2025 | 67 | 20 | 47 | 0 |

As outras origens do gás incluem BP, OPEP, JODI, Eurostat, Aramco e órgãos nacionais. As séries agregadas, de petróleo e de carvão, podem somar componentes de origem AIE sob o rótulo EIA.

**Termos da AIE.** As entradas da AIE no [inventário](SOURCE-RIGHTS.md) são de outros produtos, e as estatísticas de energia não têm registro. A página de termos pede verificação contra robôs e não foi lida. Pelo resumo de uma busca, o [material fora das licenças Creative Commons](https://www.iea.org/terms/terms-of-use-for-non-cc-material) só pode ser reproduzido em público em quantidade insubstancial, de até 5 dados, e não admite bases derivadas. Falta ler na origem e confirmar em que termos essas estatísticas estão.

**Parecer.** O petróleo bruto e a série agregada de líquidos são candidatas. A escolha muda o que a camada mede, porque a fonte atual soma bruto e líquidos de gás. **No gás e no carvão, a maior parte dos países vem da AIE**, então nenhum dos dois é uma substituição limpa. A origem "EIA" não afasta o uso de fontes comerciais na estimativa.

**Decisão 32, 23/12/2026.** Com as contagens corrigidas, Felipe Fonseca da Silva decidiu usar a EIA só no petróleo bruto e condensado, com os dois países de origem AIE sem valor, marcados como sem permissão. Gás natural e carvão seguem com a fonte atual, bloqueados até os termos das estatísticas da AIE serem lidos na origem. Substitui a decisão tomada antes, no mesmo dia, sobre a contagem errada. A camada de petróleo passa a excluir os líquidos de gás, e o título, a ficha e o crédito precisam dizer isso. O registro por componente foi feito em 24/12/2026, como `verified_conditional`, só para o petróleo bruto e condensado. A troca no acervo foi feita em 30/12/2026, com 97 países e territórios. A edição ainda depende de autorização.

### Índia

- O [catálogo](https://www.data.gov.in/catalog/production-major-petrochemicals-product-wise-group-wise) do departamento de químicos e petroquímicos tem 18 recursos, atualizado em 10/02/2026. O mais recente cobre os anos fiscais de 2015-16 a 2024-25.
- A prévia mostra, na categoria de fibras e fios sintéticos, acrílico, enchimento de poliéster, filamento de náilon, fio industrial de náilon, filamento e fibra cortada de poliéster e polipropileno. Só os dez primeiros dos 70 registros foram vistos, com os dez anos fiscais. Viscose não apareceu.
- **O recurso mais recente não declara a unidade.** Em nova consulta, em 23/12/2026, o catálogo traz as notas dele como `NA`, e a página do recurso e a prévia também não trazem unidade. Recursos anteriores do mesmo catálogo declaram toneladas métricas ou mil toneladas métricas, conforme o arquivo, o que impede presumir qualquer das duas. O download, autorizado pelo responsável, não entregou o arquivo no navegador da sessão.
- A [Government Open Data License](https://www.data.gov.in/Godl) permite usar, adaptar e redistribuir, inclusive com fim comercial, com declaração de atribuição e sem sugerir endosso. Ficam fora dados que o provedor não possa licenciar.
- Os dados vêm de fabricantes de grande e médio porte.

**Parecer.** Candidata para acrílico, náilon e poliéster, por ano fiscal, mas **sem uso enquanto a unidade não for declarada**. Um caminho a conferir é a publicação anual do departamento, indicada como referência nos recursos anteriores. Sem viscose e só Índia, continua parcial.

## Correção sobre a Ember

A licença CC BY 4.0 da Ember foi conferida para geração e emissões. Não estender a conclusão ao campo de capacidade do mesmo arquivo. O conversor da D07 deve ler só as colunas aprovadas.

## Buscas sem êxito

| O que foi tentado | Resultado |
|---|---|
| Download em lote das séries internacionais da EIA | Recusado (403) |
| Origem da capacidade renovável na EIA | Nenhuma nota localizada |
| Termos de licença da JODI | Página ausente (404) na busca de 22/12/2026. Lida em 24/12/2026 em outro endereço: reserva os direitos, sem conceder licença |
| Contagem de países por ano no UNdata | Consulta em lote falhou |
| Base mundial de capacidade do JRC | Não localizada |
| Termos da USDA, OCDE, ICAC, UNECE e MOEA | Recusados (403) ou sem conexão |
| Capacidade de MMCF por planta em fonte aberta | Nenhuma |
| IRENA | Não consultada, porque os termos vedam acesso automatizado |
