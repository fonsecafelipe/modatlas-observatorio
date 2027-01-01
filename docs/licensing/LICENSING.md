# Licenciamento e revisão do histórico · LIC-03

22/12/2026 · Issue #9 do repositório anterior · [Avisos de terceiros](../../THIRD-PARTY-NOTICES.md) · [Curadoria](CURATION.md) · [Decisões pendentes](../PENDING-DECISIONS.md)

Documento preparado com assistência de IA. Não é parecer jurídico. As licenças foram decididas em 23/12/2026. Os textos foram incluídos no mesmo dia, em [LICENSE](../../LICENSE) e [LICENSES/](../../LICENSES/). Mapa, ícones, textos e código têm [decisão de direitos](#decisão-40--direitos-dos-componentes-próprios-e-do-mapa) desde 24/12/2026. As edições autorizadas estão em [release-authorizations.json](release-authorizations.json).

## O que o repositório distribui hoje

| Componente | Onde está | Origem verificada | O que falta |
|---|---|---|---|
| Mapa | `src/map.svg` e `src/map-detail.json` | Natural Earth 5.1.2, escala 1:50 milhões ([prova](#mapa)) | Decidido em 24/12/2026. Falta a autorização de cada edição |
| Ícones dos temas | `src/resource-icons.svg` | Desenho feito para o projeto com IA, sob orientação do responsável ([evidência](#ícones)) | Decidido em 24/12/2026. Falta a autorização de cada edição |
| Ícones da interface | `src/index.template.html` | Desenho com IA sob direção do responsável ([registro](#ícones)) | Decidido em 24/12/2026. Os 17 desenhos antigos saíram do modelo |
| Código, estilos e testes | `src/`, `scripts/`, `tests/`, `design-systems/` | Commits do responsável, do Codex e com coautoria declarada do Claude | Decidido em 24/12/2026. Falta a autorização de cada edição |
| Textos e documentação | `docs/`, textos da página | Próprios, com citações de obras | Decidido em 24/12/2026. As citações de Aprender e Sobre foram [conferidas](../EDU-01-REVISAO.md#citações-conferidas-na-obra). Falta conferir as demais de `docs/` |
| Dados reais | `packages/` | Ember e USDA, CC BY 4.0 ([avisos](../../THIRD-PARTY-NOTICES.md#ember)) | A edição `eletricidade-2025` foi autorizada em 29/12/2026, só na saída web. A `eletricidade-2025-algodao-2025-26`, que soma o algodão, foi autorizada em 31/12/2026 para o mesmo destino, e a versão da abertura dela, em 01/01/2027. Outra edição pede nova autorização |
| Exemplos e nomes de países | `fixtures/` | Fictícios. Dos nomes de países, 55 vêm do [Unicode CLDR](../../THIRD-PARTY-NOTICES.md#unicode-cldr) | Aviso da Unicode na página ([alcance](#decisão-5--licenças)) |
| Fontes tipográficas | `src/fonts/` | Cinco famílias de [google/fonts](https://github.com/google/fonts), recortadas ([registro](#fontes-tipográficas)) | Decididos em 23/12/2026. Falta a autorização de cada edição |
| Dependências | Nenhuma em `package.json` | Conferido | Nada |

Não há fotografia. Os arquivos binários são os recortes das fontes em `src/fonts/`, as capturas de estudos em `docs/wireframes/` e, na versão da abertura, a imagem do link compartilhado, `src/imagem-de-link.jpg`, com as duas opções em `docs/wireframes/imagem-de-link/`.

### Mapa

**Decisão de 23/12/2026.** O responsável aprovou a migração para a escala 1:50 milhões, com vista mundial simplificada e contornos integrais sob demanda na ampliação. Os dois arquivos representam o mesmo componente `mapa-base`. A [revisão pelo responsável](../REVISAO-PRIMEIRO-PACOTE.md#2-mapa) foi feita em 23/12/2026, com ressalvas, e a decisão de direitos é a [40](#decisão-40--direitos-dos-componentes-próprios-e-do-mapa). Nenhuma das duas autoriza uma edição científica nem sua publicação.

**Origem.** [Natural Earth Admin 0 – Countries 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson), arquivo `ne_50m_admin_0_countries.geojson`, SHA-256 `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`. As 242 unidades territoriais incluem os 177 identificadores da base anterior e 65 novos. Usamos `ISO_A3` e, quando esse campo vale `-99`, `ADM0_A3` (ATC, CYN, FRA, IOA, KAS, KOS, NOR e SOL). A [camada original](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) adota em geral limites de fato. Os contornos não têm valor jurídico.

**Transformações.** A vista mundial em `src/map.svg` usa Mapshaper 0.6.113. Separam-se os polígonos antes de simplificar os arcos compartilhados, com retenção de 18% dos vértices removíveis e proteção de pequenas formas. Para a Palestina (`ADM0_A3=PSX`, `ISO_A3=PSE`), a retenção é de 100%. A Faixa de Gaza e a Cisjordânia integram a mesma unidade. O detalhe em `src/map-detail.json` conserva os vértices da fonte sem essa simplificação. Nas duas geometrias, o ModAtlas aplica a [projeção linear](../../scripts/verify-map.mjs) e arredonda as coordenadas para duas casas decimais.

- x = (longitude + 180) × 1000 / 360
- y = (83 − latitude) × 520 / 141

| Arquivo | SHA-256 da versão conferida |
|---|---|
| `src/map.svg` | `4e4f7b3c5f4539b33f70e4b56a69d8fca8e1e446fa56519f991183ae0f63bab3` |
| `src/map-detail.json` | `7b19bd55c5f70aa04fdb979ecc69be3039f262c1c714df817d4525cc01d2c06e` |

**Territórios disputados.** Casos conferidos na versão web em 23/12/2026, com assistência de IA. A lista não é exaustiva. O responsável decidiu manter os contornos da fonte e registrar os casos só aqui. A página traz a ressalva geral, em Sobre.

| Território | Como aparece no mapa |
|---|---|
| Crimeia (ponto em Simferopol) | Rússia |
| Colinas de Golã | Israel |
| Saara Ocidental | A parte oeste, incluindo El Aaiún, aparece em Marrocos. Só a parte leste forma a unidade Saara Ocidental |
| Caxemira | Srinagar aparece na Índia. A Geleira de Siachen é uma unidade própria |
| Jerusalém (um ponto a oeste e um a leste) | Palestina, em contorno muito generalizado |
| Kosovo, Taiwan, Somalilândia e Chipre do Norte | Unidades próprias |
| Malvinas | Unidade própria, com o nome Ilhas Malvinas |

**Reprodução.** Prepare os dois GeoJSON fora do repositório seguindo o [ensaio de desempenho](../DESEMPENHO-MAPA-50M.md#reprodução). Para gerar somente `exploded.geojson`, basta o comando do Mapshaper. Na raiz do projeto, ajuste os dois caminhos e rode a conferência.

```sh
node scripts/verify-map-50m.mjs caminho/ne_50m_admin_0_countries.geojson caminho/exploded.geojson
```

Os [termos do Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), consultados em 23/12/2026 com assistência de IA, declaram domínio público e dispensam crédito. O projeto mantém o crédito por transparência. A conferência da antiga base 1:110 milhões (`docs/licensing/LICENSING.md`, no commit `1066f8e` do repositório anterior) documenta o estado anterior à migração.

### Ícones

**Confirmação do responsável, 22/12/2026.** Os ícones foram feitos com IA, sob orientação de Felipe Fonseca. A ferramenta usada na versão em uso não ficou registrada. O projeto não afirma exclusividade sobre os desenhos.

Crédito: concepção e seleção de Felipe Fonseca, desenho com assistência de IA.

O acervo privado guarda três passos, todos de 15/09/2026.

| Commit | O que registra |
|---|---|
| `4b5062b` | Primeiro conjunto, com coautoria declarada do Claude |
| `bd76227` | "Desenha segunda versão da iconografia", sem declaração de assistência |
| `e3518c3` | Conjunto aprovado, no arquivo que o projeto usa |

A especificação da mesma data exclui biblioteca externa de ícones. Nenhum dos 55 traços do arquivo coincide com os conjuntos Lucide, Tabler e Feather consultados em 22/12/2026. Isso afasta cópia literal dessas três bibliotecas, e não de outras nem de adaptação.

**Desenhos antigos no modelo.** Os 17 ícones do primeiro conjunto (`4b5062b`) saíram de `src/index.template.html` em 24/12/2026. A montagem insere os de `src/resource-icons.svg` no ponto marcado no modelo.

**Ícones da interface.** São desenhos em linha escritos direto em `src/index.template.html`, em dois grupos:

| Grupo | Quantidade | Origem no histórico |
|---|---:|---|
| Símbolos de selos, camadas, escala, país, fonte e ações | 19 | Nascem em 15/09 e 28/09/2026 no acervo privado, em commits com coautoria declarada do Claude, e chegam ao repositório anterior no commit `1d5b343` |
| Ícones das ferramentas | 10 | Incorporados em 22/12/2026 (commit `a959750`), que declara assistência do Codex |

Os dez das ferramentas foram comparados em 23/12/2026 com os equivalentes de [Lucide](https://github.com/lucide-icons/lucide) e [Feather](https://github.com/feathericons/feather), e nenhum traço é igual, embora as ideias gráficas sejam as usuais. Os outros 19 foram comparados no mesmo dia, com assistência de IA, com Lucide 1.96.0, Feather 4.29.2 e Tabler 3.61.0. Nenhum ícone é igual. Coincide só um elemento, o retângulo de cantos arredondados de `icon-dock-source`, também presente em `cpu` e `cpu-ai` do Lucide. Setas, camadas, gráfico em pizza e outros símbolos usuais ficam próximos, com medidas próprias. Quinze ícones das bibliotecas não foram lidos pelo comparador. A comparação não afasta outras bibliotecas nem adaptação. **Confirmação do responsável, 23/12/2026:** os dois grupos foram feitos com IA, sob sua direção. Valem o crédito e a ressalva de exclusividade dos ícones dos temas.

### Fontes tipográficas

A interface embute recortes de cinco famílias (DDR-022), com os nomes, originais e textos descritos em [src/fonts](../../src/fonts/README.md). Cada família é um componente `font` da barreira de publicação, com edição identificada pelo commit de `google/fonts` em [shared-editions.json](shared-editions.json) e decisão em [component-rights.json](component-rights.json).

| Componente | Licença declarada na origem | Estado |
|---|---|---|
| `fonte-wdxl-lubrifont` | SIL OFL 1.1, sem nome reservado | `verified_open` |
| `fonte-saira` | SIL OFL 1.1, sem nome reservado | `verified_open` |
| `fonte-saira-condensed` | SIL OFL 1.1, nome reservado "Saira" | `verified_open` |
| `fonte-saira-extra-condensed` | SIL OFL 1.1, nome reservado "Saira" | `verified_open` |
| `fonte-ubuntu-mono` | Ubuntu Font Licence 1.0 | `verified_open` |

**O responsável aprovou as cinco como abertas em 23/12/2026** ([registro](../REVISAO-PRIMEIRO-PACOTE.md#5-fontes-tipográficas-cinco-componentes)), depois de conferência técnica com assistência de IA. A revisão não é independente ([decisão 22](CURATION.md#22-revisão-pelo-responsável)). A aprovação não autoriza nenhuma edição a ser publicada. A demonstração fictícia não depende dela.

## Titularidade

**Declaração do responsável, 23/12/2026.** O ModAtlas é um projeto pessoal de Felipe Fonseca da Silva. Surgiu em uma disciplina especial na USP ([corrigido adiante](#disciplina-na-usp--decisão-31): a disciplina só o inspirou), que não será validada no mestrado. Não consta de plano de trabalho nem de relatório de bolsa e não se liga à pesquisa de mestrado, apesar de ter sido armazenado de início junto ao repositório dela.

1. **Bolsa e vínculo institucional.** O art. 4º da [Lei 9.609/1998](https://www.planalto.gov.br/ccivil_03/leis/l9609.htm) atribui ao empregador ou órgão público os programas ligados ao vínculo, o § 3º estende a regra a bolsistas, e o § 2º mantém com o autor o programa sem relação com o vínculo e sem uso de recursos da instituição. Com a declaração acima, o responsável não identifica vínculo que alcance o projeto. As [normas das universidades](#normas-das-universidades) foram lidas depois.
2. **Assistência de IA.** A proteção autoral de trechos gerados por IA é incerta. Manter a [transparência sobre IA](../AI-TRANSPARENCY.md) e não afirmar exclusividade sobre esses trechos.
3. **Citações.** Os textos citam obras de terceiros. A licença do projeto não alcança esses trechos.

### Normas das universidades

Leitura de 23/12/2026, com assistência do Claude. Não é parecer jurídico.

| Norma | O que alcança | Efeito sobre o ModAtlas |
|---|---|---|
| Udesc, [Resolução 090/2014 CONSUNI](https://secon.udesc.br/consuni/resol/2014/090-2014-cni.pdf), art. 7º | Criações feitas com instalações, recursos, meios, dados, informações, conhecimentos ou equipamentos da Udesc. Alunos de pós-graduação são colaboradores (art. 5º, IV) | O responsável [declarou](#meios-da-udesc) não ter usado esses meios. Vigência posterior não conferida |
| USP, [Resolução 7035/2014](https://leginf.usp.br/resolucoes/resolucao-no-7035-de-17-de-dezembro-de-2014-2/), arts. 3º, II, e 4º | É da USP a criação que resulta de atividade regular ou de projeto, que usa meios da universidade **ou** que tem participação de pessoal a ela ligado, **estudantes incluídos** | [Declaração](#disciplina-na-usp--decisão-31) do responsável de que a disciplina só inspirou o projeto |

Na resolução da USP, o art. 1º, § 1º, excetua o software livre com código publicado e licença de livre utilização, que passa a seguir o direito autoral, e o § 2º exclui os direitos autorais. A exceção pede código **já** publicado, então não se aplicava enquanto o repositório era privado. A leitura é de 23/12/2026, anterior à abertura. A [Política de Inovação de 2021](https://leginf.usp.br/resolucoes/resolucao-no-8152-de-02-de-dezembro-de-2021/) (Resolução 8152) não traz regra de titularidade para criações de estudantes. A consolidação informa alteração pela Resolução 7930/2020. Em nova consulta, em 23/12/2026, o [texto consolidado](https://leginf.usp.br/resolucoes/resolucao-no-7035-de-17-de-dezembro-de-2014-2/) traz só a marca de alteração pela 7930/2020, sem indicação de revogação. A origem da palavra "Revogada", vista antes no índice anual de 2014, não foi identificada, e a busca do portal não mostra norma posterior que revogue a 7035.

### Meios da Udesc

**Declaração do responsável, 23/12/2026.** O ModAtlas não usou instalações, recursos, dados, conhecimentos nem equipamentos da Udesc. Foi feito com computador, contas e assinaturas do responsável. A guarda inicial junto ao repositório da pesquisa foi em repositório dele, não da universidade. Com isso, segue sem consulta à Udesc.

### Disciplina na USP · decisão 31

Felipe Fonseca da Silva declarou em 23/12/2026 que o ModAtlas não fez parte da disciplina Moda e Cultura da Dataficação, que só o inspirou. Não foi entregue nem avaliado nela e foi desenvolvido com meios próprios. Com isso, o responsável não identifica atividade nem meios da USP que alcancem o projeto, e segue sem consulta à universidade. A declaração corrige o trecho acima que dizia que o projeto surgiu na disciplina.

**Limite.** A letra do art. 3º, II, menciona a participação de estudantes sem exigir atividade ou uso de meios. Essa leitura não foi avaliada por profissional.

## Decisão 5 · licenças

Felipe Fonseca da Silva decidiu em 23/12/2026. Impedir o uso comercial é condição firme, e manter o código aberto pesa mais.

| Parte | Licença | Consequência |
|---|---|---|
| Código, salvo os nomes do Unicode CLDR | AGPL-3.0-only | Uso comercial é permitido. Quem distribuir o programa, modificado ou não, precisa oferecer o código. Quem oferecer pela rede uma versão modificada também |
| Documentação, textos e percursos | CC BY-NC-SA 4.0 | Reuso e adaptação sem fim comercial, com crédito e sob a mesma licença |
| Dados próprios e exemplos fictícios | CC BY-NC-SA 4.0 | Mesma regra dos textos |
| Dados de terceiros | Licença da fonte, por componente | Nunca recebem a licença do projeto |
| Mapa | Domínio público, com crédito voluntário | Sem restrição adicional |
| 55 nomes de países do Unicode CLDR, em `fixtures/countries.json` | [Unicode-3.0](../../LICENSES/Unicode-3.0.txt) | O aviso de direitos e o de permissão acompanham as cópias ou a documentação associada (decidido em 30/12/2026) |
| Nome ModAtlas, sua grafia como marca e logotipo | Fora das licenças | Cores, fontes, composição e ícones seguem as respectivas licenças. Como não são licenciados, uma versão derivada usa os seus (decidido em 23/12/2026) |

Uma licença não comercial no código foi descartada, porque a [definição de código aberto](https://opensource.org/osd) não admite restrição por área de atividade. A proibição de uso comercial alcança só o conteúdo próprio. Com isso, a [decisão 19](CURATION.md#19-restrição-de-uso-comercial) foi revista, e as fontes não comerciais ganharam categoria própria.

**Efeito da base aberta sobre os dados.** A coordenada de Purwakarta vem do OpenStreetMap, sob ODbL, que exige compartilhar bancos derivados nos mesmos termos. O responsável decidiu mantê-la com crédito, como extração não substancial, sem extrair outros pontos ([decisão 37](../AUDITORIA-FONTES.md#decisões-do-responsável--24122026)). O uso em uma edição ainda depende das condições e da autorização.

**Código em `fixtures/`, 23/12/2026.** Felipe Fonseca da Silva decidiu que os programas (`.mjs`), o esquema dos temas (`resource-schema.json`) e a lista de países (`countries.json`) seguem a AGPL-3.0-only, porque o programa depende deles. Exceção decidida em 30/12/2026: em `countries.json`, os 55 nomes tirados do Unicode CLDR 48 ficam sob a [Unicode-3.0](../../LICENSES/Unicode-3.0.txt), com registro próprio ([códigos e aviso](../../THIRD-PARTY-NOTICES.md#unicode-cldr)). Os valores fictícios e os pacotes de exemplo continuam CC BY-NC-SA 4.0.

**Ícones, textos da página e demais arquivos, 23/12/2026.** Felipe Fonseca da Silva decidiu que os ícones e desenhos do projeto seguem a AGPL-3.0-only, como o código. Decidiu também declarar os textos de Aprender e Sobre como obra separada, apenas reunida ao programa na mesma página: quem redistribuir a página com fim comercial precisa retirá-los.

**Aplicação, 23/12/2026.** Incluídos `LICENSE` (AGPL-3.0, de [gnu.org](https://www.gnu.org/licenses/agpl-3.0.txt)), `LICENSES/CC-BY-NC-SA-4.0.txt` (de [creativecommons.org](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.txt)), o campo `license` em `package.json` e `CITATION.cff` e o quadro no README. O aviso está na seção Sobre da página, com o texto escolhido pelo responsável em 23/12/2026. `CITATION.cff` descreve só o software.

## Decisão 40 · direitos dos componentes próprios e do mapa

Felipe Fonseca da Silva decidiu em 24/12/2026, com base na [revisão de 23/12/2026](../REVISAO-PRIMEIRO-PACOTE.md), que não é independente ([decisão 22](CURATION.md#22-revisão-pelo-responsável)). Os quatro componentes passam a `verified_open` em [component-rights.json](component-rights.json). **Essa decisão não autorizou nenhuma edição.**

| Componente | Licença | Crédito |
|---|---|---|
| Mapa | Domínio público, declarado pelo Natural Earth | Voluntário, mantido |
| Ícones | AGPL-3.0-only | Obrigatório |
| Código e estilos | AGPL-3.0-only | Obrigatório |
| Textos da página | CC BY-NC-SA 4.0 | Obrigatório |

**Exceção para os textos.** A CC BY-NC-SA 4.0 proíbe o uso comercial, e a barreira recusa essa restrição fora da categoria não comercial. O responsável decidiu aceitar essa licença só nos textos do próprio ModAtlas. A licença deles não muda: `commercial_use_allowed` continua `false`. Fontes de terceiros não comerciais seguem a categoria da [decisão 19](CURATION.md#19-restrição-de-uso-comercial).

O endereço nos créditos e em três das evidências é o deste repositório.

## Revisão do histórico

> Trata do repositório anterior, que é privado. O histórico examinado aqui não veio para este repositório, que começou com um único commit.

Varredura de 22/12/2026 sobre os 220 commits de todos os ramos remotos do repositório.

| Verificação | Resultado |
|---|---|
| Credenciais (gitleaks, conteúdo mascarado) | Nenhuma encontrada em 157 commits examinados pela ferramenta |
| E-mail pessoal nos metadados | Nenhum. Só endereços `noreply` do GitHub |
| Imagens, fontes binárias e planilhas | Nenhuma em nenhum commit |
| Valores derivados de série real | Cores de 61 países e dois números de teste, entre `1d5b343` e `1f03b90` ([decisão 2](#decisão-2--repositório-novo-na-abertura)) |

O conteúdo anterior à remoção continua acessível por três caminhos:

- os commits antigos do próprio `main`;
- nove ramos antigos, cujo topo ainda não tem a remoção;
- as referências internas dos PRs, que o GitHub mantém como somente leitura.

Reescrever o histórico não apaga o terceiro caminho. O [GitHub informa](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) que a retirada depende do suporte, que só atende casos de dado sensível.

### Decisão 2 · repositório novo na abertura

> Cumprida com a criação deste repositório. "Este repositório", no texto abaixo, é o anterior, que é privado.

Felipe Fonseca da Silva decidiu em 23/12/2026 abrir o projeto em um repositório novo e guardar este como arquivo privado. Nada muda até o dia da abertura, que é outra decisão.

O roteiro, a conferência da árvore e a nota de origem aprovada estão em [preparação da abertura](ABERTURA.md). No dia da abertura:

1. Conferir a árvore final contra esta varredura, com atenção a valores derivados de fonte não liberada.
2. Manter este repositório privado, com o mesmo nome, e dar ao novo o nome `fonsecafelipe/modatlas-observatorio` (revisto em 01/01/2027; antes, este seria renomeado). Depois da abertura, com autorização própria, arquivá-lo só para leitura.
3. Criar o novo com um commit inicial da edição aprovada: código, documentação, changelog, decisões registradas, pacotes abertos de `packages/` e, na pasta própria e identificados, os [pacotes não comerciais](../DATA-GOVERNANCE.md#pacotes-não-comerciais--decisão-30) com direitos confirmados (decidido em 23/12/2026). Revisto em 29/12/2026: na abertura não há [pacote não comercial](ABERTURA.md#decisões-do-responsável).
4. Incluir uma nota de origem, com o período do trabalho anterior e a participação de IA.
5. Recriar as issues abertas. Nos documentos, trocar os links de issues e PRs antigos por texto.
6. Conferir `CITATION.cff`, o CI e as proteções do ramo principal.

Os ramos antigos continuam onde estão, porque o arquivo permanece privado.

**Limite.** A varredura usou caminhos, extensões, tamanhos e padrões de credencial. Não houve leitura integral de cada versão, nem exame do acervo de `caminhos-tecidos`.

### Decisão 4 · histórico original

Felipe Fonseca da Silva decidiu em 23/12/2026 manter os 383 commits originais somente na cópia local e no backup em bundle. Nada é enviado a outro serviço. Uma migração pode ser reavaliada depois da auditoria de direitos (LIC-01 e LIC-03), em nova decisão.

## Sequência de aceite

1. Licença e titularidade estão registradas acima, e quem contribui declara o [DCO](../../CONTRIBUTING.md#declaração-de-origem-dco) (decisão 6).
2. A decisão de direitos do mapa, dos ícones, dos textos e do código está registrada ([decisão 40](#decisão-40--direitos-dos-componentes-próprios-e-do-mapa)).
3. Seguir a [decisão 2](#decisão-2--repositório-novo-na-abertura) na abertura. O histórico original fica na cópia local e no backup ([decisão 4](#decisão-4--histórico-original)).
4. Revisar os [avisos de terceiros](../../THIRD-PARTY-NOTICES.md) contra a edição final.
5. Textos de licença incluídos em PR próprio em 23/12/2026, com o aviso em Sobre.
