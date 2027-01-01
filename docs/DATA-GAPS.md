# ModAtlas | Lacunas de dados por tema e indicador

**22 de dezembro de 2026** · Diagnóstico para o planejamento das fontes · As fontes citadas sem link estão no acervo de pesquisa, que é privado

Duas lacunas orientam a pesquisa. Em Produção têxtil, falta uma série nacional comparável de poliéster. Em Infraestrutura digital, o silício ainda precisa entrar no catálogo para que se possa investigar a cadeia dos semicondutores.

Para o poliéster, a primeira prioridade é obter produção efetiva por país. Antes de procurar novos números, vale distinguir três perguntas. Quais países publicam um total nacional? Quais distinguem filamento de fibra descontínua? Quais informam como contabilizam material reciclado? As respostas determinam se o recorte admite comparação, consulta individual ou apenas uma nota de disponibilidade.

## 1. O que foi conferido

Cruzei os identificadores de tema e etapa da versão de redesign (`fixtures/resource-schema.json`, no commit `c442f57` do repositório anterior) com os três arquivos do catálogo anterior. Os 20 temas e os 27 pares de tema e etapa coincidem. A divergência em duas métricas de refino encontrada na versão inicial foi corrigida pelo PR 32. Considerei a taxonomia do PR 33 do repositório anterior, o sitemap do PR 34 e os cards do PR 32 como referências de projeto. Os textos dos cards já estão na branch principal.

| Eixo | Temas | Com mapa por país | Só pontos | Sem mapa | Camadas |
|---|---:|---:|---:|---:|---:|
| Produção têxtil | 10 | 6 | 1 | 3 | 9 |
| Infraestrutura digital | 6 | 6 | 0 | 0 | 9 |
| Energia | 4 | 4 | 0 | 0 | 9 |
| **Total** | **20** | **16** | **1** | **3** | **27** |

O gerador do redesign (`fixtures/demo-data.mjs`, no commit `c442f57`) usa dados fictícios. Todas as contagens de cobertura a seguir se referem ao acervo científico consultado no GitHub. Elas medem registros disponíveis, sem estimar quantos países deveriam produzir cada material.

- As 26 camadas nacionais somam 840 registros de país por indicador, com 170 códigos territoriais distintos. Todas as chaves desses registros têm correspondência no SVG do redesign. Só a produção de algodão declara cobertura completa dentro do universo reportado pela fonte. Cobertura parcial não invalida um mapa com escopo explícito.
- Fora dessas camadas, há 50 detalhes nacionais em nove territórios, 12 indicadores globais e cinco medidas industriais em quatro instalações. Não somei esses conjuntos aos registros nacionais.
- As fontes mencionadas abaixo são as documentadas nos repositórios. A consulta às referências de silício foi exploratória. Esta auditoria não revalidou integralmente os bancos externos, as licenças ou a atualidade de cada série. Nenhum dado científico foi integrado ao redesign.

## 2. O que falta para mapear os quatro temas têxteis sem série nacional comparável

| Tema | Evidência existente | Lacuna prioritária | Visualização adequada à evidência, após revisão de uso |
|---|---|---|---|
| Poliéster | Cinco indicadores globais e detalhes de China, Japão, Coreia do Sul, Taiwan e Índia. A [pesquisa de fontes](POLYESTER-SOURCES.md) acrescentou Brasil e países da União Europeia | Fonte primária da Coreia do Sul e de Taiwan, regra japonesa para reciclados e termos de reuso das fontes setoriais | Ficha global e tabela por fonte, sem classificação entre países |
| Poliamida / nylon | Total chinês, filamento no Japão, Coreia e Taiwan, fios de filamento em duas séries indianas | Obter uma mesma forma industrial, com período e cobertura equivalentes. A auditoria anterior elegeu o filamento como candidato | Tabela por forma industrial e período |
| Fibras químicas (agregado) | NBS e CCFA na China, registros do Japão e Taiwan e agregado de sintéticas na Coreia | Identificar os componentes de cada total. Distinguir fibras químicas de fibras exclusivamente sintéticas e separar etileno como insumo | Quadro de definições e fichas nacionais. Evitar somar o agregado às fibras que o compõem |
| Fibras celulósicas manufaturadas | Categorias amplas na China e no Japão, viscose na Índia, medidas em instalações na Áustria e na Indonésia | Obter produção nacional de escopo comum. Uma medida local representa produção e quatro representam capacidade nominal | Pontos com precisão e natureza da medida, ficha global e tabela nacional por subtipo |

A auditoria asiática bloqueou explicitamente cinco propostas de mapa. Três são de poliéster (total, filamento e fibra descontínua), uma de nylon (filamento) e uma de fibras celulósicas (produção). O agregado químico é uma questão adicional de classificação.

### O que a pesquisa de poliéster respondeu

A DATA-02 (issue #54) conferiu as fontes em 22/12/2026. O resultado mantém o bloqueio dos três mapas e admite tabela por fonte. Fichas, direitos e buscas sem êxito estão em [fontes de poliéster](POLYESTER-SOURCES.md). Falta a revisão humana, que por ora cabe ao responsável ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)) e não é independente.

| Território | Pergunta | Resposta | O que falta |
|---|---|---|---|
| China | A fonte primária confirma os reciclados em cada forma? | Sim, em nota da tabela da CNTAC, que também exclui os texturizados | Termo de reuso |
| Japão | O PET reciclado entra em 2025? | As instruções do METI não tratam do assunto | Consultar o METI |
| Coreia do Sul | Qual é a fonte primária? Cobre todas as empresas? | Sem resposta. O site da KCFA não abre | Obter a edição da KCFA |
| Taiwan | Desde quando vale a categoria reciclada? | A revisão é de outubro de 2026 e não alcança 2025 | Ler o texto do MOEA |
| Índia | Há ano civil? Os universos coincidem? | Não há ano civil. Os universos se sobrepõem, com abrangências distintas | Autorização das duas fontes |
| União Europeia | Há mais produção nacional divulgada? | Não na produção total. A produção vendida tem poucos valores, em produtos diferentes | Reconsultar a cada revisão |
| Brasil | Que fontes existem? | ABRAFAS por forma, com estimativas. No IBGE, os fios estão sob sigilo | Termo de reuso da ABRAFAS e esclarecimento do IBGE |

Referências de verificação · Reciclados no Leste Asiático · Origem dos dados coreanos · Séries indianas · PRODCOM

## 3. Silício e colonialismo digital

**Eixo prioritário** · Infraestrutura digital  
**Tema a incorporar** · Silício (`silicio`, identificador proposto)  
**Disponibilidade** · Ausente dos 20 temas auditados. Ainda sem indicador integrado, recorte validado ou camada. Sua inclusão futura como tema distinto elevaria o catálogo a 21 temas.

**Pergunta de investigação** · Os territórios que produzem silício metálico também concentram a purificação para uso eletrônico e a fabricação dos componentes presentes em celulares e dispositivos vestíveis?

A pergunta permite investigar a divisão territorial do trabalho na infraestrutura digital. Para discutir colonialismo digital, interessa também saber onde estão as sedes das empresas, quem controla as tecnologias e onde se concentra o valor gerado. Localização industrial e tonelagem, isoladamente, não respondem a essas questões.

| Indicador a investigar | Recorte necessário | Visualização possível após validação | Limite de interpretação |
|---|---|---|---|
| Produção de silício metálico | País, ano e toneladas, com a base de medida indicada | Mapa nacional e tabela | Exigir separação do ferrossilício. Registrar se a fonte mede massa do produto ou conteúdo de silício. |
| Produção de polissilício de grau eletrônico | País ou instalação, ano, grau e toneladas efetivamente produzidas | Tabela por grau e pontos quando houver precisão espacial | Manter separado o grau solar. Se a fonte só informar o total de polissilício, indicar falta de desagregação. |
| Produção de lâminas de silício para microeletrônica (*wafers*) | País ou instalação, ano, diâmetro, unidade e produção efetiva | Tabela por diâmetro e mapa de instalações | Comparar unidades compatíveis e manter a capacidade nominal em indicador separado. |
| Capacidade de fabricação de semicondutores em silício | Local da fábrica, período, tecnologia, diâmetro e lâminas processáveis por mês | Pontos industriais e tabela de capacidade | Distinguir produção de lâminas, processamento de circuitos e montagem de chips. A sede da empresa pode estar em outro território. |

### Fontes iniciais e critérios de seleção

- O [USGS, em Silicon Statistics and Information](https://www.usgs.gov/centers/national-minerals-information-center/silicon-statistics-and-information), distingue quartzo e quartzito, ferrossilício, silício metálico e material de alta pureza. Evitar atribuir à indústria digital toda a extração de sílica ou toda a produção metalúrgica.
- O [USGS, em World Minerals Outlook, seção Silicon Metal](https://pubs.usgs.gov/publication/sir20265081/full), trata separadamente o silício metálico e distingue os usos de alta pureza. Conferir na série de origem a cobertura por país e separar observações históricas, estimativas e projeções.
- Usar o [capítulo Silicon do Mineral Commodity Summaries 2026](https://pubs.usgs.gov/periodicals/mcs2026/mcs2026.pdf#page=174) para conferir unidades e agregações. A presença de uma estatística nacional combinada não habilita a camada de silício metálico.
- Para os três indicadores seguintes, ainda faltam fontes com recortes industriais comparáveis e condições de reutilização verificadas. Se houver apenas evidências locais, exibi-las como tais. A associação adicional ao eixo Energia pode ser avaliada para o grau solar, mantendo uma única identidade para o tema.

Estas referências orientam a pesquisa. Nenhuma série de silício foi importada, autorizada para distribuição ou aprovada para comparação internacional.

## 4. Matriz das 27 camadas do acervo

Cada linha corresponde a um indicador do catálogo. A cobertura conta chaves de país individualizadas em `values`. A coluna Brasil verifica se há registro próprio no recorte. “Sem registro” não significa zero. A visualização de referência é o mapa por país com tabela equivalente, exceto na linha de instalações. O uso em uma edição pública depende de revisão própria.

### Produção têxtil

| Tema | Indicador | Período | Unidade | Fonte | Cobertura | Brasil | Próxima verificação |
|---|---|---|---|---|---:|---|---|
| Algodão | Produção agrícola | safra 2025/26 | mil t | USDA FAS | 61 | Sim | Acervo dos links. O pacote `usda-algodao`, da circular de dezembro de 2026, tem 64 países com valor próprio. Preservar a safra e conferir a revisão do USDA com o ICAC. |
| Algodão | Consumo industrial / fiação (mill use) | ano comercial 2025/26 | mil t | USDA FAS | 10 + outros | Sim | Individualizar mais países e preservar a conversão de fardos. |
| Algodão | Exportação de algodão em pluma | ano comercial 2025/26 | mil t | USDA FAS | 7 + outros | Sim | Separar o agregado residual. Vietnã sem dado individual. |
| Celulose dissolvente | Produção de celulose dissolvente | 2024 | mil t | FAO Forestry | 21 | Sim | Manter Hong Kong acessível em tabela, fora do mapa. Distinguir polpa de fibra. |
| Lã | Produção de lã bruta | 2024 | mil t | FAOSTAT QCL | 4 | Sim | Conferir o novo registro brasileiro na FAOSTAT. A PPM é a origem, sem confirmação independente. |
| Linho (fibra) | Produção de fibra de linho | 2024 | mil t | FAOSTAT QCL | 16 | Sem registro | Conferir cobertura europeia e identificar estimativas da fonte. |
| Cânhamo (fibra) | Produção de fibra de cânhamo | 2019 | mil t | FAOSTAT QCL | 13 | Sem registro | Buscar período comum mais recente. EUA 2025 permanece detalhe nacional. |
| Borracha natural | Produção de borracha natural | 2024 | mil t | FAOSTAT QCL | 12 | Sim | Ampliar além dos principais produtores e validar com fontes nacionais. |
| Fibras celulósicas manufaturadas | Evidência industrial localizada | 2025 | Produção ou capacidade | APR e Lenzing | 4 instalações | Sem ponto | Separar capacidade de produção e precisão de localidade de coordenada da planta. |

### Infraestrutura digital

| Tema | Indicador | Período | Unidade | Fonte | Cobertura | Brasil | Próxima verificação |
|---|---|---|---|---|---:|---|---|
| Lítio | Mineração | 2025 (estimativa) | t (conteúdo de lítio) / ano | USGS MCS 2026 | 9 | Sim | Alinhar com o ano de refino para comparar etapas no mesmo período. |
| Lítio | Refino químico | 2024 | t (conteúdo de lítio) / ano | IEA 2025 | 6 + outros | Sem registro | Usar primeira produção de compostos em conteúdo de lítio. Revisar período e países agrupados. |
| Cobalto | Mineração | 2025 (estimativa) | t (conteúdo de cobalto) / ano | USGS MCS 2026 | 12 | Sem registro | Valores abertos sob CC0 em 31/12/2026. Falta o pacote, com autorização própria. O ano difere do refino. |
| Cobalto | Refino / transformação | 2023 | t (conteúdo de cobalto) / ano | USGS, Minerals Yearbook 2023 | 16 (14 com valor) | Sem registro | Série do acervo desde 29/12/2026, no lugar da de 2024. Aguarda resposta da Darton (#207). Marcar por país os valores estimados antes de qualquer pacote. |
| Grafite | Mineração | 2025 (estimativa) | t / ano | USGS MCS 2026 | 18 | Sim | Definir a transformação a investigar se houver comparação industrial. Só há mineração. |
| Manganês | Mineração | 2025 (estimativa) | mil t (conteúdo de manganês) / ano | USGS MCS 2026 | 8 | Sim | Definir o produto de transformação e a base de conteúdo metálico. Só há mineração. |
| Níquel | Mineração | 2025 (estimativa) | t (conteúdo de níquel) / ano | USGS MCS 2026 | 9 | Sim | Definir a etapa de refino e o conteúdo de níquel. Só há mineração. |
| Terras-raras | Mineração | 2025 (estimativa) | t (equivalente REO) / ano | USGS MCS 2026 | 12 | Sim | Separar o subconjunto de ímãs para uma comparação quantitativa com o refino. |
| Terras-raras | Separação e refino | 2024 | t (terras-raras de ímãs) / ano | IEA 2025 | 4 + outros | Sem registro | Somente quatro elementos de ímãs. Preservar o arredondamento da fonte. |

### Energia

| Tema | Indicador | Período | Unidade | Fonte | Cobertura | Brasil | Próxima verificação |
|---|---|---|---|---|---:|---|---|
| Petróleo | Produção de petróleo | 2024 | mil barris/dia | Energy Institute | 50 + outros | Sim | Conferir o agregado residual e validar a série anual com JODI. |
| Gás natural | Produção de gás natural | 2024 | bilhões m³ | Energy Institute | 48 + outros | Sim | Manter o Bahrein consultável fora do mapa. Validar com JODI. |
| Carvão | Produção de carvão | 2025 | milhões t | Energy Institute | 33 | Sim | Ampliar cobertura. O total mundial apenas fornece o denominador. |
| Eletricidade | Geração de eletricidade | 2025 | TWh | Ember | 92 | Sim | Fonte trocada em 22/12/2026, com ano único. Iraque, Argélia e Ucrânia saíram, sem valor de 2025 na fonte. |
| Eletricidade | Intensidade de carbono da eletricidade | 2025 | gCO₂e/kWh | Ember | 92 | Sim | Ampliado em 22/12/2026. Outros 74 países do mapa têm dados só até 2024. É média nacional da rede. |
| Eletricidade | Participação renovável na geração | 2025 | % | Ember | 92 | Sim | Ampliado em 22/12/2026. Outros 74 países do mapa têm dados só até 2024. |
| Eletricidade | Capacidade instalada — energia solar fotovoltaica | 2024 | MW | IRENA | 163 | Sim | Verificar condições da série IRENA. Separar potência instalada de geração. |
| Eletricidade | Capacidade instalada — energia eólica | 2024 | MW | IRENA | 108 | Sim | Verificar condições da série IRENA. Separar potência instalada de geração. |
| Eletricidade | Capacidade instalada — energia hídrica renovável | 2024 | MW | IRENA | 146 | Sim | Confirmar escopo hídrico renovável e condições da série IRENA. |

O Brasil tem registro próprio em **20 das 26 camadas nacionais**. Faltam registros individuais de linho, cânhamo, mineração e refino de cobalto, refino de lítio e refino de terras-raras. A ausência pode refletir o recorte da fonte, a inclusão em um agregado ou outra limitação. Não se conclui que haja produção em todos esses casos.

A [conciliação do acervo](licensing/CURATION.md) no commit `0b14a77` acrescentou o Brasil à lã. As [fichas brasileiras da DATA-03](BRAZIL-SOURCES.md) cobrem os 19 temas além do poliéster. Para linho e cânhamo, não se identificou produção brasileira comparável de fibra. Para as celulósicas manufaturadas, sigilo e diferenças de uso impedem equiparar os agregados às instalações. Manter os três recortes sem preenchimento artificial.

## 5. O que as vistas de Aprender permitem investigar

> Nota de 23/12/2026: a análise usa as vistas anteriores dos cards. O card 1 passou a abrir produção e fiação do algodão, e o card 3 trocou o lítio por petróleo e gás natural. A cobertura da vista nova do petróleo e gás natural não foi calculada. A do algodão, na edição atual, está na tabela.

Conferi os países presentes nas duas camadas de cada vista proposta no PR 32. A interseção conta países com registros em ambas, inclusive quando unidades, escopos ou anos diferem.

A linha do cobalto, aqui e na tabela de Infraestrutura digital, foi revista em 31/12/2026 e descreve o acervo no commit `da662a1`, posterior ao dos links.

| Card | Países nas duas camadas | Implicação para a aula |
|---|---:|---|
| Algodão | 3 na vista anterior | A vista anterior comparava exportação e fiação. O card atual compara produção e fiação. Na edição `eletricidade-2025-algodao-2025-26`, nove países têm valores próprios nas duas etapas, incluindo Brasil, Vietnã e Estados Unidos. A exportação fica fora dessa edição. |
| Cobalto | 6 | Austrália, Canadá, China, Indonésia, Madagascar e Rússia têm valores nas duas etapas, com a série de refino de 2023. A ausência em uma etapa não demonstra produção nula. Os anos diferem. |
| Lítio | 4 | Austrália, Chile e Argentina aparecem nas duas, assim como a China. O contraste territorial é viável com aviso de períodos diferentes. |
| Terras-raras | 4 | China, Malásia, Estados Unidos e Vietnã aparecem nas duas. O universo de elementos e a unidade variam entre as etapas. Evitar calcular razões entre os volumes. |
| Carvão e intensidade de carbono | 11 | Brasil e Cazaquistão aparecem em ambas. O Vietnã tem intensidade de 2024. A média nacional da rede não mede consumo de centros de dados. |

**Teste do redesign.** Reproduzi a seleção determinística dos países do gerador com os 177 códigos do SVG. No card 1, o Brasil não tem valor fictício em nenhuma das duas etapas. No card 5, o Brasil aparece apenas em intensidade e o Cazaquistão apenas em carvão. Para testar esses percursos, prever cenários sintéticos controlados de presença e ausência. A abertura da vista por URL, por si só, não testa a atividade proposta.

## 6. Como aplicar a hierarquia

| Nível | O que registrar | Exemplo de trabalho |
|---|---|---|
| Eixo | Identificador e associações sem duplicar o tema | Produção têxtil |
| Tema | Identidade, sinônimos e disponibilidade | Poliéster |
| Indicador | Medida, forma industrial, unidade, versão e fonte | Produção efetiva de fibra descontínua de poliéster em toneladas |
| Recorte | Território, período, universo, inclusão de reciclados, cobertura, método e estado do valor | China, 2025, ano civil, inclui reciclados segundo a documentação consultada |
| Visualização | Representações admissíveis e motivo de eventual bloqueio | Ficha territorial após revisão de uso. Comparação internacional bloqueada enquanto os universos divergirem |

Manter o tema pesquisável mesmo sem camada. Quando só houver evidência global, oferecer contexto global. Quando os dados nacionais tiverem definições diferentes, apresentar essas definições em tabela e evitar ranking. Quando houver instalações, indicar a precisão espacial de cada ponto. Para cada país, distinguir valor informado, zero informado, abaixo do limiar, sem desagregação, indisponível e não aplicável.

## 7. Sequência recomendada

1. **Na revisão da taxonomia**, a correspondência do PR 33 foi alinhada ao esquema atualizado pelo PR 32 (`fixtures/resource-schema.json`, no commit `a74dbfd`). A correção do acervo (commit `41a061d` do acervo) já chegou à branch principal. A [taxonomia incorporada](INFORMATION-ARCHITECTURE.md) usa `litio_chemicals_production` e `terras_raras_magnet_refined_production`, preservando as chaves de tema e etapa.
2. **Na pesquisa de fontes**, concluir as pendências das [fontes de poliéster](POLYESTER-SOURCES.md) e buscar uma série de silício metálico separada do ferrossilício. Em paralelo, verificar as séries mais limitadas de lã, cânhamo, eletricidade e os países necessários aos cards. Priorizar fontes que permitam o uso pretendido sem pedir autorização individual.
3. **Na revisão de direitos**, conciliar o inventário de fontes (`docs/licensing/SOURCE-RIGHTS.md`, no commit `c442f57`) com a versão consultada. As 21 camadas ligadas aos sete produtos adicionais somam 394 registros na versão examinada, frente aos 390 reportados na auditoria. A diferença requer reconciliação de versões. Os outros 446 registros se distribuem entre IRENA (417), FAO Forestry (21) e refino de cobalto (8). A camada pontual é contabilizada à parte. Verificar separadamente os direitos de valores, coordenadas e contexto.
4. **Para fluxos**, conferir o registro de códigos comerciais e registrar origem, destino, ano, código, revisão, quantidade, valor e unidade. O HS 5503.20 é candidato para comércio de fibra descontínua de poliéster ainda não preparada para fiação. Nunca usá-lo para inferir produção. Os códigos de minerais ainda exigem definição individual. A issue 17 também prevê uma matriz não visual.
5. **Para evolução temporal**, organizar observações por período e por versão da fonte, separando ano civil, ano fiscal e safra. As camadas atuais são recortes isolados. As duas da Ember são boas candidatas a piloto: a fonte publica série anual com a mesma definição, e 74 países sem valor de 2025 apareceriam em 2024. A issue 18 prevê seleção temporal e lacunas explícitas. Trabalho e descarte são expansões futuras, fora dos 20 temas auditados.

### Conferência e limites

A contagem foi feita por chaves de território, sem redistribuir agregados nem preencher ausências. A comparação com os polígonos não inclui territórios excluídos antes da criação das camadas, como Hong Kong no relatório da celulose. Os arquivos de referência são o acervo em `fde0dd9` e o redesign em `c442f57`, com conferência posterior do esquema em `a74dbfd`. A matriz resume metadados e decisões metodológicas, sem reproduzir os valores científicos das séries.

**Transparência** · Diagnóstico elaborado com assistência de IA para revisão do responsável pelo ModAtlas. O silício foi indicado pelo responsável como lacuna para o estudo do colonialismo digital. Os indicadores e as visualizações sugeridos para esse tema são propostas de pesquisa.
