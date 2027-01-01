# Roteiro de revisão · primeiro pacote

23/12/2026 · D07 #74 do repositório anterior · [Recorte proposto](D07.md) · [Decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)

Revisão do responsável para o recorte do piloto: três camadas de eletricidade da Ember e os nove componentes compartilhados (mapa, ícones, textos, código e cinco famílias tipográficas). **Não é revisão independente.** Montado com assistência de IA.

## Como usar

1. Abra cada fonte na origem. Uma resposta de IA não vale como conferência.
2. Anote data, o que abriu e o resultado nas linhas **Data**, **Vi** e **Resultado** (`confere`, `não confere` ou `dúvida`).
3. Em caso de dúvida ou divergência, não ajuste o registro: anote e traga para decisão.
4. Faça na ordem. O item 1 é o que sustenta os valores.

Concluir este roteiro **não libera nem publica** o pacote. Depois dele ainda faltam os itens de [Depois da revisão](#depois-da-revisão).

## 1. Ember · valores (276 registros, três camadas)

### 1.1 Termos

Abra [ember-energy.org/creative-commons](https://ember-energy.org/creative-commons/).

- O conteúdo está sob CC BY 4.0, sem exceção que alcance a base anual de geração?
- Redistribuição, uso comercial e adaptação são permitidos?
- O que a página diz sobre o logotipo? O ModAtlas não o usa.

Data: 23/12/2026
Vi: a página [ember-energy.org/creative-commons](https://ember-energy.org/creative-commons/), aberta no navegador do responsável com apoio de IA.
Resultado: confere

### 1.2 Edição e arquivo

Abra a [página dos dados](https://ember-energy.org/data/yearly-electricity-data/) e baixe o [CSV anual](https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv). Calcule a assinatura:

```powershell
Get-FileHash "$HOME\Downloads\release_generation_yearly_global.csv" -Algorithm SHA256
```

- O resultado é `130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81`?
- Se for diferente, a Ember publicou outra edição no mesmo endereço (a base muda duas vezes por mês). Compare com o arquivo guardado no acervo e não siga sem decidir a edição.

Data: 23/12/2026
Vi: a [página dos dados](https://ember-energy.org/data/yearly-electricity-data/), com atualização de 1º/12/2026, e o CSV anual baixado pelo responsável, com a assinatura SHA-256 calculada no próprio computador.
Resultado: confere

### 1.3 Valores por amostra

No CSV, filtre `Country or economy` e 2025. Confira no acervo (commit indicado no [D07](D07.md#recorte-proposto-e-evidência)) pelo menos dez países por medida, incluindo o maior, o menor e o Brasil.

| Medida | Data | Evidência (arquivo e edição) | Países conferidos | Divergências | Resultado |
|---|---|---|---|---|---|
| Intensidade de carbono (gCO₂e/kWh) | 23/12/2026 | CSV anual, edição de 1º/12/2026; acervo no commit `220d2f1` | AUS, BRA, EST, ETH, KGZ, KWT, LTU, MKD, PER, UZB | nenhuma | confere |
| Participação renovável (%) | 23/12/2026 | CSV anual, edição de 1º/12/2026; acervo no commit `220d2f1` | ARM, AUS, AZE, BRA, DNK, ETH, GBR, KWT, LVA, MEX | ETH, pelo ajuste para 100% (item 1.4) | confere |
| Geração (TWh) | 23/12/2026 | CSV anual, edição de 1º/12/2026; acervo no commit `220d2f1` | BGD, BRA, CHN, ECU, GRC, LKA, LUX, MNG, MYS, SAU | nenhuma | confere |

**Como a amostra foi feita.** A escolha dos países (maior, menor, Brasil e intermediários) e a tabela com os valores do CSV e do acervo foram geradas com IA e apresentadas ao responsável, que deu o resultado. Em 23/12/2026, o responsável confirmou que também conferiu valores direto no CSV. Quais países conferiu ali não foi anotado.

Além da amostra, também com IA: os 276 registros das três medidas foram confrontados com o CSV. São 274 idênticos; os outros dois são a participação renovável de Etiópia e Islândia, exibida em 100%.

### 1.4 Etiópia e Islândia

Para `ETH` e `ISL` em 2025, compare as linhas `Renewables` e `Total generation`.

- A geração em TWh é igual nas duas linhas?
- Você mantém a decisão de exibir 100% no mapa e o percentual original na tabela, com explicação?

Data: 23/12/2026
Vi: as linhas `Renewables` e `Total generation` de ETH e ISL em 2025, lidas do CSV com apoio de IA e apresentadas ao responsável. A geração é igual nas duas. A decisão de exibir 100% no mapa e o percentual original na tabela, com explicação, está mantida.
Resultado: confere

### 1.5 Crédito

Leia o crédito proposto no [D07](D07.md#recorte-proposto-e-evidência).

- Nomeia Ember, a base, a edição, a licença com link e as transformações (recorte de 2025, associação ao mapa, ajuste de 1.4)?
- A ficha da geração avisa que geração não é consumo do país nem gasto de energia da moda?

Data: 23/12/2026
Vi: o crédito proposto no D07 e a nota da camada de geração no acervo, com apoio de IA. O crédito não citava o ajuste de 1.4, e a ficha não trazia o aviso. Os dois textos corrigidos, agora no [D07](D07.md#recorte-proposto-e-evidência), foram aprovados.
Resultado: não confere no que foi lido (crédito sem o ajuste, ficha sem aviso). Textos corrigidos e aprovados; o aviso segue pendente na camada
Atualização de 24/12/2026: o aviso entrou na ficha da geração (#156). O crédito aprovado entrou no pacote em 25/12/2026.

## 2. Mapa

A escala 1:50 milhões e o uso de geometria simplificada na vista mundial e integral na ampliação foram aprovados em 23/12/2026. A conferência pelo responsável foi feita no mesmo dia, com os resultados na tabela.

1. Abra os [termos do Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/). Eles declaram domínio público e dispensam autorização e crédito?
2. Confira a [origem e as transformações](licensing/LICENSING.md#mapa) contra o GeoJSON 5.1.2 e execute o comando de verificação ali indicado. A vista mundial (`src/map.svg`) e o detalhe (`src/map-detail.json`) representam as mesmas 242 unidades? Os contornos de PSE coincidem?
3. Verifique se a Cidade de Gaza e Ramala levam à ficha Palestina. Confira se os nomes, limites e o crédito voluntário estão adequados nas versões web e portátil. Anote as ressalvas territoriais necessárias.
4. Antes de integrar a Ember, confira o [cruzamento técnico dos identificadores](D07.md#recorte-proposto-e-evidência), incluindo Malta, Singapura e a divergência XKX/KOS. As contagens do bloco 1 documentam a revisão anterior à migração. A mudança de cobertura não autoriza novas observações.

| Item | Data | Evidência aberta (arquivo, versão ou URL) | Resultado e ressalvas |
|---|---|---|---|
| Termos | 23/12/2026 | [Termos do Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), lidos pelo responsável no navegador, com apoio de IA | **Confere, com ressalva.** Domínio público, sem exigência de autorização ou crédito, com modificação e uso comercial permitidos. A página informa que o Washington Post licenciou dados ao Natural Earth para criar um mapa-base mundial e não identifica quais. O projeto se apoia na declaração de domínio público do Natural Earth |
| Vista mundial e ampliação | 23/12/2026 | [Origem e transformações](licensing/LICENSING.md#mapa), lidas pelo responsável. GeoJSON 5.1.2 baixado do GitHub e `verify-map-50m.mjs` executado com assistência de IA, sobre o commit `4ca4847` | **Confere.** Os dois arquivos são reproduzidos com as assinaturas registradas e representam as mesmas 242 unidades. Os contornos de PSE coincidem. Na simplificação, o Mapshaper corrigiu 40 cruzamentos de linhas |
| Representação e crédito | 23/12/2026 | Página web gerada do commit `4ca4847`. Com assistência de IA, os cliques na Cidade de Gaza e em Ramala abriram a ficha Palestina, e os textos de crédito e ressalva foram localizados nas versões web e portátil. O responsável abriu as duas versões e deu o resultado | **Confere, com ressalvas territoriais.** O responsável manteve os contornos da fonte e o texto da página. Os [territórios disputados](licensing/LICENSING.md#mapa) estão listados só na documentação |
| Cobertura do piloto | 23/12/2026 | Relatório da Ember no commit `220d2f1` do acervo cruzado com `src/map-detail.json`, e definição de Kosovo comparada no CSV, na [metodologia da Ember](https://files.ember-energy.org/public-downloads/ember_electricity_data_methodology.pdf) e no GeoJSON 5.1.2, com assistência de IA. O responsável abriu na origem o CSV e a metodologia e deu o resultado | **Confere, com ressalva.** Das 95 unidades por medida, 94 têm contorno com o mesmo código, incluindo Malta e Singapura. O responsável aprovou o vínculo de Kosovo ([decisão 34](D07.md#kosovo--decisão-34)). O contorno de Marrocos inclui a parte oeste do Saara Ocidental, com El Aaiún, embora a Ember trate esse território à parte. Nenhuma observação nova foi autorizada. O vínculo foi implementado depois, em 24/12/2026 (#156) |

## 3. Ícones

- Releia a [evidência](licensing/LICENSING.md#ícones). A confirmação de autoria de 22/12 continua correta?
- Os ícones dos temas não reproduzem marca nem conjunto conhecido?
- Os ícones da interface, em `src/index.template.html`, têm [registro](licensing/LICENSING.md#ícones), os 29 com desenho por IA confirmado em 23/12/2026. A confirmação continua correta?

Data: 23/12/2026
Vi: a [evidência](licensing/LICENSING.md#ícones) e uma folha com os 20 ícones dos temas e os 29 da interface. Com assistência de IA, os 19 símbolos ainda não comparados foram confrontados com Lucide 1.96.0, Feather 4.29.2 e Tabler 3.61.0, sem ícone igual. Só um retângulo simples coincide.
Resultado: confere. As confirmações de autoria de 22 e 23/12 continuam corretas, e o responsável não reconheceu marca nem conjunto conhecido. O modelo da página ainda guarda 17 desenhos antigos, do commit `4b5062b` do acervo, que não entram na página gerada. Falta removê-los.

## 4. ModAtlas · textos e código

- Os textos de Aprender e Sobre têm referência para cada afirmação de terceiro? A citação de Lemos (2021, p. 196) foi conferida em 23/12/2026, e o aceite dos textos está em [EDU-01-REVISAO.md](EDU-01-REVISAO.md).
- Há trecho copiado de obra ou de código alheio sem licença registrada?
- A [transparência sobre IA](AI-TRANSPARENCY.md) descreve o que de fato aconteceu?
- A licença é a da [decisão 5](licensing/LICENSING.md#decisão-5--licenças)?

Data: 23/12/2026
Vi: os documentos indicados neste bloco, abertos pelo responsável, e a evidência reunida com assistência de IA. Os textos aprovados em EDU-01 coincidem com a página, e cada autor citado tem referência completa. A busca não encontrou dependência nem aviso de código alheio, fora os das fontes tipográficas. Ela não detecta cópia sem aviso. `LICENSE` e `LICENSES/CC-BY-NC-SA-4.0.txt` coincidem com os textos oficiais e com a decisão 5.
Resultado: a transparência sobre IA não conferia. O texto omitia os ícones da interface, a redação dos textos com IA e as ferramentas, e atribuía ao responsável a revisão do código. Textos corrigidos e aprovados em [AI-TRANSPARENCY.md](AI-TRANSPARENCY.md) e em Sobre. Os demais pontos conferem. Ressalva: o card 4 cita ímãs de fones, que a fonte não menciona. O texto foi mantido.

## 5. Fontes tipográficas (cinco componentes)

**Concluída em 23/12/2026.** O responsável aprovou as cinco famílias como abertas. Antes, com assistência de IA, os nomes internos dos recortes e os avisos no HTML foram conferidos, e os originais e textos de licença foram comparados com o `google/fonts` no commit fixado, sem diferença. A aprovação é uma revisão não independente e não autoriza publicação.

Respostas da conferência assistida por IA, para as cinco famílias:

- **Permissões e crédito.** As duas licenças permitem redistribuir, modificar (recortar) e usar comercialmente, com o aviso de direitos e o texto da licença junto de cada cópia. O recorte segue sob a licença de origem. A SIL OFL não permite vender a fonte sozinha.
- **Nome.** Os recortes não usam o nome reservado “Saira”, e os da Ubuntu Mono se chamam “Ubuntu Mono derivative ModAtlas”. Os avisos estão em `src/fonts/NOTICE.txt` e no HTML gerado.
- **Arquivos.** O SHA-256 dos originais bate com `source_sha256` em `src/fonts/fonts.json`, e o dos recortes é conferido por `npm test`. Os recortes não foram gerados de novo.

**Leitura pelo responsável, 23/12/2026.** Vi os textos da SIL OFL 1.1, no [arquivo da Saira](../src/fonts/licenses/OFL-Saira.txt), e da [Ubuntu Font Licence 1.0](../src/fonts/licenses/UFL.txt), no repositório. O corpo da SIL OFL é o mesmo nas quatro famílias que a usam. A comparação com a origem, indicada na coluna de evidência, foi a assistida por IA.

| Componente | Licença indicada | Data | Evidência (endereço e arquivo) | Resultado |
|---|---|---|---|---|
| `fonte-wdxl-lubrifont` | SIL OFL 1.1 | 23/12/2026 | [origem](https://github.com/google/fonts/blob/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/wdxllubrifontsc/OFL.txt) e [arquivo](../src/fonts/licenses/OFL-WDXL.txt) | Aprovada como aberta |
| `fonte-saira` | SIL OFL 1.1 | 23/12/2026 | [origem](https://github.com/google/fonts/blob/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/saira/OFL.txt) e [arquivo](../src/fonts/licenses/OFL-Saira.txt) | Aprovada como aberta |
| `fonte-saira-condensed` | SIL OFL 1.1, nome reservado “Saira” | 23/12/2026 | [origem](https://github.com/google/fonts/blob/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/sairacondensed/OFL.txt) e [arquivo](../src/fonts/licenses/OFL-SairaCondensed.txt) | Aprovada como aberta |
| `fonte-saira-extra-condensed` | SIL OFL 1.1, nome reservado “Saira” | 23/12/2026 | [origem](https://github.com/google/fonts/blob/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/sairaextracondensed/OFL.txt) e [arquivo](../src/fonts/licenses/OFL-SairaExtraCondensed.txt) | Aprovada como aberta |
| `fonte-ubuntu-mono` | Ubuntu Font Licence 1.0 | 23/12/2026 | [origem](https://github.com/google/fonts/blob/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ufl/ubuntumono/UFL.txt) e [arquivo](../src/fonts/licenses/UFL.txt) | Aprovada como aberta |

## 6. Barreira de publicação

Rode `npm test` e, em [publication-gate.test.mjs](../tests/publication-gate.test.mjs), leia o **cenário e as asserções** de cada teste, além do nome. Para cada regra, responda se o teste prova o que você decidiu. Anote o commit lido (`git rev-parse --short HEAD`).

**Como foi feita, 23/12/2026.** O responsável não leu o código. Os testes lhe foram explicados em linguagem comum, com assistência de IA, que também fez a prova de desligar as regras em cópias. O resultado de cada linha é dele. A revisão não é independente e não autoriza fonte, edição nem publicação. Os números de linha são os do commit `d8e4320`.

| Regra decidida | Teste (nome) e linha | Data | Evidência (teste e commit) | Resultado |
|---|---|---|---|---|
| Demonstração não aceita outra fonte | "demonstração passa e qualquer conteúdo de outra fonte é recusado", 56 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Desligada a regra em uma cópia, o teste falha | Confere. Não detecta dado real rotulado como fictício |
| Direito ausente, condicional ou sem evidência bloqueia | "direito ausente, condicional, revogado, ambíguo ou sem evidência bloqueia", 113 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. A prova de desligar cada exigência achou duas sem teste, embora a barreira já as bloqueasse: atribuição indefinida e licença sem identificação | Confere, com os dois casos acrescentados ao teste em 23/12/2026 |
| Autorização vale para um conteúdo e um destino | "direito verificado não basta: a autorização vale para um conteúdo e um destino", 129 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. A prova de desligar cada comparação achou uma sem teste, embora a barreira já a fizesse: a versão da edição | Confere, com esse caso acrescentado ao teste em 23/12/2026. A barreira exige o nome de quem decidiu e não comprova a identidade |
| Crédito exigido precisa estar na edição | "atribuição exigida precisa estar na edição", 140 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. A prova de desligar cada exigência achou quatro sem teste, embora a barreira já as fizesse: publicador, título, endereço da fonte e identificação da licença | Confere, com os quatro casos acrescentados ao teste em 23/12/2026. A redação do crédito depende de conferência humana |
| HTML diferente do aprovado é recusado | "HTML com conteúdo diferente do aprovado é recusado", 148 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Este teste confere os dados embutidos. O restante da página é conferido por "autorização vincula o snapshot aos ativos e a todo o HTML". Desligada cada regra em uma cópia, o teste correspondente falha | Confere, com os dois testes em conjunto |
| Nenhum componente real está autorizado | "nenhum componente real está autorizado para publicação", 203 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. O teste lê os registros reais | Confere. O teste terá de mudar no PR que autorizar a primeira edição |
| Fonte sem decisão bloqueia a edição científica | "edição científica sem decisão sobre uma fonte tipográfica é recusada", 216 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Retirada uma fonte da lista em uma cópia, o teste falha | Confere, para as cinco famílias atuais |
| Falha não substitui a edição ativa | "falha não promove a candidata nem substitui edição ativa; sucesso promove integralmente", 290 | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Com gravação antes da conferência, em uma cópia, os testes falham | Confere, para o arquivo portátil. Queda de energia durante a gravação não é simulada. Na página web, a garantia é menor. Uma recusa da barreira não altera a saída anterior. Uma falha até a troca da página mantém a anterior, mas pode misturar arquivos de dados de duas versões. O leitor recusa os que não correspondem, sem mostrar valor trocado. O responsável aceitou esse limite em 23/12/2026. Uma falha na limpeza, depois da troca, deixa a página nova no lugar e pode manter acessível uma edição que saiu. Repetir o build corrige os dois casos. Testes em [build-web.test.mjs](../tests/build-web.test.mjs) (#133) |

A saída web (#117) tem testes próprios em [publication-gate-web.test.mjs](../tests/publication-gate-web.test.mjs). Eles usam edições fictícias. O build web, que chama a barreira, entrou durante a revisão (#133). As regras não mudaram, e a prova foi repetida sobre o commit `36abd27`, com os casos novos do teste.

| Regra da saída web | Teste (nome) | Data | Evidência (teste e commit) | Resultado |
|---|---|---|---|---|
| A página não traz observação | "observação, fonte ou campo novo na estrutura é recusado, também na demonstração" | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Desligada a regra em uma cópia, o teste falha | Confere. Número escrito em texto, como em uma descrição, não é detectado e depende da leitura ao autorizar |
| Um componente bloqueado impede a saída inteira | "um componente bloqueado em uma das edições impede a saída inteira" | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Desligada a regra em uma cópia, o teste falha | Confere |
| Cada edição tem a sua autorização | "a autorização vale para uma edição, um conteúdo, uma página e um destino" | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Desligada a regra em uma cópia, o teste falha | Confere |
| A autorização de um destino não vale para o outro | "a autorização de um destino não vale para o outro" | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Desligada a regra em uma cópia, o teste falha | Confere |
| Retirar uma edição não invalida a outra | "retirar uma edição não invalida a outra se a página não mudar" | 23/12/2026 | Explicação do teste com assistência de IA, commit `d8e4320`. Desligada a regra em uma cópia, o teste falha | Confere |

Procure pelo nome: a linha muda quando o arquivo é alterado.

**Mudança posterior.** Em 24/12/2026, a [decisão 40](licensing/LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa) alterou a barreira (#158): a CC BY-NC-SA 4.0 é aceita só nos textos do próprio ModAtlas, e a conferência dos créditos mudou. As tabelas acima são de 23/12/2026 e não cobrem essa mudança, que tem testes próprios e passou por revisão cega de agentes. Essa revisão não vale como a do responsável. As linhas próprias estão em [mudanças posteriores](#mudanças-posteriores-ao-bloco-6).

Limites que o teste não cobre, descritos na [curadoria](licensing/CURATION.md#barreira-de-publicação): conteúdo real rotulado como fictício e licença registrada de forma errada.

### Mudanças posteriores ao bloco 6

Quatro PRs mudaram a barreira ou as saídas que a chamam depois das tabelas acima: #158, #161, #166 e #169. Cada linha traz a regra em linguagem comum e a prova de desligá-la em uma cópia, feita em 25/12/2026 sobre o commit `76988e9`, com assistência de IA. O responsável recebeu as nove regras e as provas em resumo e confirmou, em 25/12/2026, que conferem com o que decidiu. A conferência não é independente e não autoriza fonte, edição nem publicação.

| Regra | O que significa | Teste (nome) | Prova | Resultado |
|---|---|---|---|---|
| A exceção da decisão 40 vale só para os textos do ModAtlas (#158) | Os textos próprios são CC BY-NC-SA, que não permite uso comercial. A página pode levá-los, e nenhum outro componente ou pacote de dados ganha essa permissão | "decisão 40: sem uso comercial, só os textos do ModAtlas passam, e só em CC BY-NC-SA 4.0" e, na web, "decisão 40 na web: só os textos da página, e nunca um pacote de dados que se declare ModAtlas" | Aceitar outra licença, deixar de olhar o uso comercial ou parar de conferir os direitos do pacote faz um teste falhar. A comparação do nome da fonte é uma segunda tranca: retirada sozinha, nenhum teste falha, porque o pacote já é recusado antes | Confere (25/12/2026) |
| O crédito de mapa, ícones, fontes, textos e código traz a licença da decisão registrada (#158) | Um crédito com licença trocada é recusado, mesmo quando o crédito é voluntário | "textos e código do ModAtlas têm um crédito para cada licença, e outra fonte só pode ter um" | Retirada a regra, dois testes falham | Confere (25/12/2026) |
| Só o ModAtlas pode ter dois créditos na mesma edição (#158) | Textos e código têm licenças diferentes. Outra fonte com dois créditos é recusada | O mesmo da linha anterior | Permitir dois créditos a qualquer fonte faz o teste falhar | Confere (25/12/2026) |
| Dado fictício e dado real não se misturam (#161) | A edição declara o seu estado. Se ele contradisser a página, nada é gravado. Uma edição real com endereço de exemplo também é recusada | "o estado da edição precisa ser declarado e concordar com a página, nos dois sentidos" e "o estado não libera nada, e a fonte precisa combinar com ele" | Retirada cada uma das três conferências, um teste falha | Confere (25/12/2026) |
| A página já aberta não lê dados do outro estado (#161) | Vale para uma aba antiga e para uma gravação interrompida | "página de um estado nunca lê dados do outro, em gravação interrompida ou aba antiga", em web-scientific.test.mjs | Retirada a regra, o teste falha | Confere (25/12/2026) |
| Declarar uma edição como real não a autoriza (#161) | Sem a sua autorização para os arquivos exatos, nada é gravado | "sem política, sem autorização ou com autorização de outro conteúdo, nada é gravado", em web-scientific.test.mjs | Retirada a conferência final, dois testes falham. Montar pacote real sem pedido expresso também faz três falharem | Confere (25/12/2026) |
| A prévia sai sem autorização, mas só no computador e com aviso (#166) | É a única saída que dispensa a autorização. Só grava dentro de `local/`, que o Git ignora, e os direitos continuam conferidos | "a prévia só é gravada em local/, e um atalho de pasta não contorna a regra" e "a prévia leva os textos aprovados, esconde Aprender e o rascunho não autoriza", em ember-page.test.mjs | Permitir outra pasta ou dispensar o aviso faz um teste falhar | Confere (25/12/2026) |
| A página aceita três campos novos no catálogo: aviso, nota das fontes e Aprender (#166) | Os dois primeiros são textos livres e entram na página como texto, sem virar código. Um número escrito neles não é detectado e depende da sua leitura | "o aviso e a nota entram como texto, e a demonstração não muda", em ember-page.test.mjs | Retirados os campos da lista, a prévia é recusada e um teste falha | Confere (25/12/2026) |
| A tabela pode mostrar o percentual publicado ao lado do calculado (#169) | Usado em Etiópia e Islândia. Só entra como número | "o percentual publicado ao lado do valor calculado só entra como número" | A prova achou esta regra sem teste, embora a barreira já a aplicasse. O teste foi acrescentado em 25/12/2026. Trocada a regra, ele falha | Confere (25/12/2026) |

Os testes sem arquivo indicado estão em [publication-gate.test.mjs](../tests/publication-gate.test.mjs) e [publication-gate-web.test.mjs](../tests/publication-gate-web.test.mjs).

**O que a barreira não percebe**

- Dado real rotulado como fictício em todos os lugares, com endereço de exemplo.
- Licença registrada de forma errada: ela confere o registro, e não a página da fonte.
- Número ou afirmação errada dentro de um texto.
- Quem de fato autorizou: ela exige o nome e a data, sem comprovar a identidade.
- O endereço de publicação: a autorização fixa os arquivos e a saída web, e o endereço fica registrado na #74.

## Decisão sobre a edição

**29/12/2026.** Felipe Fonseca da Silva declarou concluída a revisão científica e autorizou a edição `eletricidade-2025` para a saída web, em endereço `https` privado com senha. A decisão está em [release-authorizations.json](licensing/release-authorizations.json) e vale só para os arquivos identificados ali. A revisão não é independente ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)). O pedido informou o que ficou sem teste (servidor real, celular físico, leitor de tela, Safari e Firefox) e que a citação feita só da geração traz também a nota sobre a participação renovável. Mudança no servidor, abertura ao público, release e DOI continuam a pedir decisão própria.

**Nova autorização, 29/12/2026.** Uma análise da página no ar mostrou que os três indicadores usavam escala logarítmica sem que a legenda avisasse. O responsável decidiu passar a participação renovável e a intensidade de carbono para a escala linear, mostrar a escala e os limites das faixas na legenda e corrigir o foco do teclado com zoom. Depois de ver a prévia, aprovou os textos novos e autorizou a edição com a nova página, para o mesmo destino. Os dados são os mesmos da autorização anterior, que este registro substitui e o histórico do Git conserva. Continuam sem teste: celular físico com a nova página, leitor de tela, Safari e Firefox.

## Depois da revisão

- Feito em 24/12/2026 (#158): direitos de mapa, ícones, textos e código em `component-rights.json` ([decisão 40](licensing/LICENSING.md#decisão-40--direitos-dos-componentes-próprios-e-do-mapa)). As cinco famílias tipográficas já estavam decididas.
- Feito em 24/12/2026 (#158): edição de textos e código identificada em `shared-editions.json`. Cada autorização fixa a versão pelos resumos dos arquivos.
- Conferir o `LICENSE` e o `LICENSES/`, já incluídos, e o aviso na página. Os textos das fontes estão em `src/fonts/licenses/`.
- Feito em 24/12/2026 (#158): a montagem da página científica inclui em `sourceRegistry` o crédito das cinco fontes, do mapa, dos ícones, dos textos e do código, com a licença de cada decisão.
- Feito em 25/12/2026 (#74): o crédito aprovado no item 1.5 está no pacote. O aviso da geração já está na ficha desde 24/12/2026 (#156). O pacote guarda, para Etiópia e Islândia, o percentual original que a tabela mostra.
- Kosovo ficou fora do primeiro pacote. O vínculo do código com `KOS` da [decisão 34](D07.md#kosovo--decisão-34) está implementado desde 24/12/2026 (#156). A inclusão dos valores de Kosovo exige revisão do escopo de autorização.
- Feito em 24/12/2026 (#74): os 17 desenhos antigos de ícones saíram de `src/index.template.html`, e `scripts/render.mjs` insere os atuais no ponto marcado.
- Feito em 25/12/2026 (#74): o pacote foi reproduzido na pasta `packages/`, com o gerador ligado a ela desde 24/12/2026 (#157; sequência do [D07](D07.md#sequência-de-aceite)). A página é montada a partir dele com [`npm run edition`](HOSPEDAGEM.md#montar-a-página), desde 29/12/2026.
- Feito em 29/12/2026 (#74): falha, reversão e retirada ensaiadas em pastas locais.
- Feito em 29/12/2026 (#74): edição e destino [autorizados de forma expressa](#decisão-sobre-a-edição) (decisão 18).
