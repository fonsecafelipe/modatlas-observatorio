# Auditoria científica após o PR #83

23/12/2026 · Frente A da #84 do repositório anterior · Base `2a61886`, contagens refeitas em `92caffb` · Análise documental com assistência do Codex e do Claude, pendente da revisão do responsável ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)), que não é independente. Depois da auditoria, o responsável decidiu os direitos das cinco fontes tipográficas, em 23/12/2026. Até aquela data, nenhum outro direito mudou. Em 24/12/2026, a FAO Forestry passou a condicional, pela decisão 26, e as [decisões 35 a 37](#decisões-do-responsável--24122026) mudaram IWTO, a fonte suíça e a coordenada de Purwakarta, e a [decisão 40](licensing/LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa) abriu mapa, ícones, textos e código ([situação atual](#bloqueio-de-cada-fonte-em-revisão--24122026)). Nenhuma autorização de publicação mudou.

## Conciliação da #7 e da #50

Em `9e1b2e6` (#83), só `iea-gcmo-2025` mudou de estado entre as [fontes](licensing/source-rights.json). A categoria em revisão caiu de 26 para **25** e a condicional subiu de 29 para **30**. O conjunto de minerais da IEA de 2026 é outro produto.

| Unidade | Aberta | Condicional | Em revisão | Restrita | Total |
|---|---:|---:|---:|---:|---:|
| Fontes ou produtos | 4 | 30 | 25 | 13 | 72 |
| Decisões por componente | 7 | 27 | 22 | 12 | 68 |

A contagem de 64 decisões da #50 corresponde a `85aa904`. O PR #80 retirou a decisão de valores da OWID em `af1ec2a` após a troca pela Ember. A fonte segue no inventário sem uso. O PR #94 acrescentou depois cinco decisões de fontes tipográficas, e o total passou a 68. O responsável as aprovou como abertas em 23/12/2026 ([registro](REVISAO-PRIMEIRO-PACOTE.md#5-fontes-tipográficas-cinco-componentes)). As [74 edições](licensing/source-editions.json) geram 59 combinações distintas de fonte, edição e componente em uso. As [oito edições compartilhadas](licensing/shared-editions.json) acrescentam nove decisões de geometria, ícones, textos, código e fontes. As identificações do mapa, dos ícones e das fontes já constam. A de textos e código foi identificada em 24/12/2026. Em 30/12/2026, são 77 edições, com 58 combinações em uso, e nove compartilhadas, com dez decisões, depois do registro dos 55 nomes do Unicode CLDR. Somam **68** decisões.

### Como revisar as 25 pendências

A contagem abaixo é de 23/12/2026. A situação atual, fonte a fonte, está em [Bloqueio de cada fonte em revisão](#bloqueio-de-cada-fonte-em-revisão--24122026).

O teste em `node --test tests/rights-evidence.test.mjs` cruza `inventory_id` com as edições que têm `uses`, inclusive auditoria e coordenadas. As [notas por ID](licensing/source-rights.json) detalham os bloqueios. A contagem abaixo exclui as 13 fontes restritas e as condições ainda não cumpridas em outras categorias.

| Em uso | Quantidade | O que conferir antes de mudar o estado |
|---|---:|---|
| FAO Forestry | 1 | Resolver a divergência entre o catálogo e o destino do link da licença. |
| Destatis e SFOE | 2 | Confirmar direitos da coorigem e abrangência do termo sobre o comunicado. |
| CNTAC/CCFA e duas republicações da CCFA | 3 | Identificar crédito e permissões da tabela primária e evitar duplicação. |
| ASFI, MATEXIL, KCFA e APR | 4 | Conferir autorizações por edição, origem das tabelas e limites do uso de metadados. |
| Mapcarta | 1 | Rever a atribuição ao OpenStreetMap e as obrigações da ODbL para a base derivada. |
| ABRAFAS e ABIPET | 2 | Verificar autorização das entidades e separar produção, comércio e reciclagem. |

Outras **12** estão sem uso. Identificar edição ou publicação original de FAO Pulp and Paper, Cochilco e MIIT. Verificar permissões específicas de IWTO, Rubber Board, OAE, IRSG, JODI Oil e Gas, BGR, ACFIF e Canopy antes de qualquer inclusão. Acesso a um relatório ou indicação de crédito isolada não comprova permissão de redistribuição.

## Bloqueio de cada fonte em revisão · 24/12/2026

Frente A, #7. Releitura na origem de 14 das 25 fontes, com assistência do Claude, pendente da revisão do responsável. As outras 11 mantêm a evidência anterior. Nessa releitura nenhum dado foi baixado. O arquivo suíço foi lido depois, para a decisão 36, e a linha de 2025 está só no acervo privado. **Nenhuma fonte foi liberada.**

A FAO Forestry saiu desta lista: a [decisão 26](licensing/ALTERNATIVES.md#celulose-dissolvente) do responsável, que fixou a CC BY 4.0, foi registrada, e a fonte passou a condicional. Depois das decisões 35 a 39, abaixo, restaram 22. O registro da decisão 25 acrescentou o cobalto do USGS, e são **23**. Com ele e com o petróleo da EIA (decisão 32), o inventário tem 75 fontes: 4 abertas, 34 condicionais, 23 em revisão e 14 restritas. Por componente: 11, 31, 14 e 12, depois da [decisão 40](licensing/LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa), que abriu mapa, ícones, textos e código. Em 30/12/2026, com o algodão do USDA e os nomes do Unicode CLDR, as fontes são 5 abertas, 33 condicionais, 23 em revisão e 14 restritas, e os componentes, 13, 30, 14 e 11, sem o Cobalt Institute, que deixou o acervo. Em 31/12/2026, com o componente do algodão de dezembro (decidido em 30/12 e registrado em 31/12) e a [abertura da mineração do USGS](licensing/SOURCE-RIGHTS.md#histórico-do-inventário), as fontes são 6 abertas, 32 condicionais, 23 em revisão e 14 restritas (75 ao todo), e os componentes, 15, 29, 14 e 11 (69).

| Fonte | Em uso no acervo | Motivo do bloqueio | O que desbloqueia |
|---|---|---|---|
| `fao-pulp-paper-capacities` | não | Edição não identificada | Identificar a edição e ler o aviso dela |
| `rubber-board-india` | não | Direitos reservados no rodapé, sem política de reuso | Termo de reuso ou autorização |
| `thai-oae-rubber` | não | Direitos reservados no rodapé, sem licença geral | Achar conjunto de borracha com licença própria |
| `irsg-statistics` | não | Só copyright, sem termos | Termo aplicável ou autorização |
| `cochilco-lithium` | não | Página sem licença. Série não identificada | Ler o aviso dentro do anuário e identificar a série |
| `china-miit-rare-earths` | não | Publicação primária não identificada. O site recusou o acesso automatizado | Identificar a publicação e o termo dela |
| `usgs-myb-cobalt-2023` | sim | A tabela traz valores da Darton, fora do domínio público do documento. O risco aceito (decisão 25) não é permissão | Permissão da Darton verificada, ou fonte sem os valores dela |
| `jodi-oil` | não | Os termos reservam os direitos e não concedem redistribuição. O guia prevê publicações e derivados com crédito, sem licença | Licença ou autorização expressa |
| `jodi-gas` | não | Os termos reservam os direitos e não concedem redistribuição. O guia prevê publicações e derivados com crédito, sem licença | Licença ou autorização expressa |
| `destatis-electricity-2025` | sim | A tabela credita só a AGEB, e a permissão da Destatis vale onde ela é a titular | Termo da AGEB, ou trocar a fonte |
| `sfoe-electricity-2025` | não | A política de dados abertos não menciona o comunicado. Inferimos que ele não está coberto, e a regra geral exige consentimento | Dispensável: substituído pelo conjunto do opendata.swiss (decisão 36) |
| `bgr-energy-data` | não | Impressum e notas de uso sem licença. A página do produto não respondeu | Ler a ficha do produto |
| `cntac-ccfa-chemical-fiber-2025` | sim | Aviso de titularidade, sem regra de reprodução. Os dados são da CCFA | Termo ou autorização da CCFA. Sem nova busca (decisão 38) |
| `acfif-chemical-fiber-industry` | não | Só copyright. Área de membros fechada | Autorização. Fonte só de contexto |
| `asfi-mmf-statistics-2025` | sim | Direitos reservados. Parte dos dados é do Textile Commissioner | Autorização da ASFI e do Textile Commissioner. Sem nova busca (decisão 38) |
| `matexil-annual-report-2023-24` | sim | Só copyright. Origem da tabela de comércio desconhecida | Origem da tabela e autorização. Sem nova busca (decisão 38) |
| `ccfa-polyester-filament-2025-public` | não | Republicação de terceiros, com quatro elos até a CCFA | Dispensável: a tabela da CNTAC traz a mesma linha |
| `ccfa-polyester-staple-2025-public` | não | Republicação de terceiros | Dispensável, pelo mesmo motivo |
| `kcfa-chemical-fiber-handbook-2025` | só auditoria | Ficha sem licença. O site da KCFA não abre com segurança | Leitura pelo responsável ou autorização |
| `apr-sustainability-report-2025` | sim | Comunicado só com copyright. Relatório não lido | Ler o aviso do relatório ou obter autorização |
| `canopy-hot-button-lenzing-2025` | não | O aviso legal não concede reprodução. Repete dados da Lenzing | Nenhuma saída enquanto a Lenzing for restrita |
| `abrafas-estatisticas-anuais-2025` | sim | Planilhas públicas, sem licença | Termo ou autorização da ABRAFAS. Sem nova busca (decisão 38) |
| `abipet-censo-reciclagem-pet-2024` | sim | Folheto sem licença | Termo ou autorização da ABIPET. Sem nova busca (decisão 38) |

As notas completas e os endereços lidos estão em [source-rights.json](licensing/source-rights.json) e [evidence-links.json](licensing/evidence-links.json).

A tabela é por fonte. O maior volume em revisão do acervo fica fora dela: os 48 registros de gás da Energy Institute de 2025, em revisão por componente, embora a fonte seja condicional ([curadoria](licensing/CURATION.md), [decisão 32](licensing/ALTERNATIVES.md#eia)).

### Decisões do responsável · 24/12/2026

Felipe Fonseca da Silva aceitou as cinco recomendações desta auditoria. Nenhuma libera fonte para publicação.

- **Decisão 35 · IWTO.** Passa a restrita. Critério: os termos do site vedam de forma expressa republicar e redistribuir. As fontes que só reservam direitos, como a JODI, continuam em revisão. O critério não reabre as restrições já registradas.
- **Decisão 36 · Suíça.** O comunicado dá lugar ao [balanço elétrico anual](https://opendata.swiss/en/dataset/enstat-elektrizitatsbilanz-der-schweiz-jahreswerte) do mesmo órgão, de [uso livre com fonte obrigatória](https://opendata.swiss/en/terms-of-use). A conferência de 24/12/2026 mostrou que o arquivo cobre 2025 e que o total e as três participações coincidem com os do comunicado. As participações passam a ser cálculo do atlas. A fonte fica condicional.
- **Decisão 37 · Coordenada de Purwakarta.** O ponto fica, com crédito ao OpenStreetMap e indicação da ODbL, como extração não substancial. A base é a cláusula 6.2 da [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) e a [diretriz da comunidade](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Substantial_-_Guideline), que é orientação, e não garantia jurídica. **O projeto não pode extrair outros pontos do OpenStreetMap** sem rever esta decisão. A coordenada fica condicional, e a medida da mesma instalação, da APR, continua em revisão.
- **Decisão 38 · Fontes que só avançam com termo novo ou autorização.** CNTAC/CCFA, ASFI, MATEXIL, ABRAFAS e ABIPET são aceitas como bloqueadas, sem nova busca. O critério das [alternativas](licensing/ALTERNATIVES.md#critério) não prevê pedido a terceiros. KCFA, APR e Destatis ficam fora, porque ainda têm leitura ou troca possível.
- **Decisão 39 · Republicações da CCFA.** As duas saem do acervo, porque a tabela da CNTAC traz as mesmas linhas.

As decisões 36 e 39 foram aplicadas no acervo privado `caminhos-tecidos`, no commit `76b2d48`.

## Conferência de termos na origem

- **IEA, #50.** O [aviso para conteúdo CC](https://www.iea.org/terms/creative-commons-cc-licenses) exige crédito com ano, título, URL e licença no formato preferido pela agência. Para adaptações, inclusive traduções, usar integralmente o texto do item *Adaptations*, preenchendo as duas ocorrências de `[insert your name]` com o responsável. O aviso atribui a ele a responsabilidade pela derivação e exclui endosso da agência e dos países membros. A frente B deve aplicar e conferir o texto oficial na peça. Verificar terceiros separadamente e excluir fotos e marcas sem permissão. A decisão do [GCMO 2025](https://www.iea.org/reports/global-critical-minerals-outlook-2025) permanece condicional.
- **METI, #50 e #54.** O [texto japonês da PDL 1.0](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0), §§ 1 e 1.1, permite adaptação e uso comercial do conteúdo coberto. A própria norma exclui do seu alcance dados numéricos e tabelas e gráficos simples. Para o conteúdo coberto, indicar fonte, declarar a edição realizada e identificar quem a fez, sem apresentar a adaptação como original oficial. Conferir os [termos do METI](https://www.meti.go.jp/main/rules.html), [exceções](https://www.meti.go.jp/main/rules_02.html) e direitos de terceiros por componente. Manter os créditos também para números por rastreabilidade. O anuário de 2025 segue condicional, sem estender a verificação à planilha de 2024.
- **IBGE, #63.** Leitura pelo navegador do [termo do portal](https://www.ibge.gov.br/acesso-informacao/acoes-e-programas/politica-de-privacidade.html), versão 1 de 11/03/2024. A seção de responsabilidades trata de violações de propriedade intelectual e a de coleta protege respostas individuais. Não encontrei licença específica para redistribuição comercial ou adaptação das tabelas agregadas. Manter PIA-Produto, PAM, PEVS e PPM condicionais. Verificar a cobertura do Plano de Dados Abertos 2024–2025 e a aplicação do art. 4º do [Decreto 8.777](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8777.htm) por tabela. A ressalva comercial da EPE foi decidida: fonte não comercial ([decisão 24](licensing/CURATION.md#19-restrição-de-uso-comercial)). Em nova leitura em 23/12/2026, o texto vigente do decreto (art. 4º, redação do Decreto 9.903/2019) declara os dados disponibilizados de livre utilização pelos poderes públicos e pela sociedade, e o art. 2º, III, limita a exigência da licença aberta ao crédito de autoria ou fonte. Falta demonstrar que cada tabela está coberta. A página de dados abertos do IBGE recusou o acesso automatizado (403), e o site da KCFA apresentou certificado de outro domínio. Essas duas leituras ficam para a revisão do responsável. A consulta do MOEA também recusou o acesso automatizado e foi lida depois no navegador do responsável, com assistência de IA, o que não substitui a revisão da decisão 22.

## Revisão pelo responsável

1. Reproduzir a contagem acima e comparar `git diff 9e1b2e6^ 9e1b2e6 -- docs/licensing/source-rights.json` com a decisão da IEA. Confrontar edição, componente e termos de cada fonte, incluindo as abertas. Registrar divergências sem transcrever observações.
2. Na [#54](POLYESTER-SOURCES.md), manter a tabela por fonte. A evidência coreana de 2024 cobre associadas e não prova 2025. Para Taiwan, conferir a vigência da classificação e o tratamento dos reciclados. A consulta MOEA é a única edição em uso sem identificação: por decisão do responsável em 23/12/2026, segue assim e bloqueada, com o aviso de autorização anotado como evidência. O aviso abre em janela pelo rodapé da [consulta](https://service.moea.gov.tw/EE520/investigate/InvestigateDA.aspx?lang=E), sem endereço próprio exibido. A leitura de 23/12/2026 mostrou série mensal até 2026/10, sem versão ou data de atualização. Não extrapolar a data da classificação nem a dessa leitura para o uso anterior.
3. Rever os [19 pareceres brasileiros](BRAZIL-SOURCES.md), inclusive sigilo, quebras de série e restrições de uso. Registrar revisor, data, documento e conclusão por pendência.
4. Conferir a [barreira](CONFERENCIA-FONTES.md#barreira-de-publicação--50), a autorização por edição e destino e a preservação da edição ativa na recusa. O [registro de autorizações](licensing/release-authorizations.json) tem só a edição `eletricidade-2025`, para a saída web, desde 29/12/2026. O teste de inventário não concede aprovação.
