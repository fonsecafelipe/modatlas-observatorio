# Cards do ambiente Aprender

Textos dos cinco cards sobre colonialismo digital, ligados à EDU-01 (#13 do repositório anterior). O documento trata só do conteúdo. A composição dos cards na tela depende da direção visual da UX-01 (#11), e a composição atual está na interface desde o PR #78.

**Situação:** textos aprovados pelo responsável em 23/12/2026 ([parecer](EDU-01-REVISAO.md)) e integrados à página. Em 30/12/2026, o responsável aceitou duas trocas no card 1, porque o número do USDA inclui outros usos industriais além da fiação, e aprovou a [composição e os textos de apoio](superpowers/specs/2026-12-30-cards-abertura-design.md) da abertura.

## Como cada card funciona

O card mostra a pergunta e um texto que se entende sem ter lido o artigo nem as obras. Ele abre no Explorar uma vista já configurada, que pode ser alterada ([DDR-007](DESIGN-DECISIONS.md)). As sugestões ficam recolhidas em "Para conduzir em aula", seguidas de um convite para montar outra vista.

Os textos não trazem estatísticas nem antecipam resultados, para que a turma os encontre no mapa. Assim, o mesmo texto serve aos dados fictícios de hoje e a uma futura versão com estatísticas reais. Com os dados fictícios, as vistas demonstram o funcionamento e não respondem às perguntas.

Os itens "Objetivos", "Vista" e "Ao ler" orientam a implementação e a revisão. "Ao ler" reúne os limites que o card ou a ficha da camada precisa informar. Esses limites descrevem as fontes do acervo científico, que não está neste repositório. Nos dados fictícios, todas as camadas usam a unidade "u. demo".

## Lugar dos cards na aula

As perguntas vêm de um plano de aula em dois encontros, preparado para um artigo do responsável e apoiado na estratégia dos saberes sensíveis (Sant'Anna, 2024; 2025). O primeiro encontro também funciona sozinho.

| Encontro | Parte de | Cards |
|---|---|---|
| 1 | a roupa vestida no dia e sua etiqueta | 1 e 3 |
| 2 | celular, relógio, fone, óculos ou bolsa | 2, 4 e 5 |

A estratégia orienta quem conduz a aula. Os cards não a nomeiam para a turma, e as atividades de colagem e texto ficam no plano de aula, fora da interface. O plano ainda não foi testado em aula.

## Objetivos específicos da aula

- **a)** Relacionar colonialismo, racismo e extrativismo, identificando o que se mantém e o que se transforma no contexto digital.
- **b)** Analisar as dimensões geopolíticas da extração, da transformação e da circulação de matérias.
- **c)** Reconhecer, no que se veste e se usa, a materialidade da cultura digital, dos minerais à energia, situando nela a moda dataficada.
- **d)** Problematizar oposições como centro e periferia a partir de casos que as contrariam.
- **e)** Interpretar criticamente mapas e estatísticas, considerando fonte, período, unidade e ausências.

## 1. Quem planta o algodão e quem o transforma em fio?

Quando a indústria já estava consolidada, o algodão que abastecia as fábricas de tecido era produzido por pessoas escravizadas. Para os pesquisadores Deivison Faustino e Walter Lippold (2023, p. 133), esse vínculo faz parte de uma história comum entre capitalismo, colonialismo e racismo, na qual a violência colonial se renova a cada etapa da economia.

Hoje, o algodão pode passar por vários países antes de virar roupa. Depois da colheita, a fibra é separada da semente e recebe o nome de pluma. Na fiação, a pluma vira fio. A vista põe lado a lado os países que produzem o algodão e os que o consomem na indústria, sobretudo na fiação.

**Para conduzir em aula:** Localizem o Brasil e o Vietnã nos dois mapas e descrevam a posição de cada um. Depois, acrescentem os Estados Unidos. A primeira explicação ainda se sustenta?

**Outra vista:** Procure no Explorar as matérias que estão na etiqueta da sua roupa.

- **Objetivos:** a, b, d (centrais); e (apoio)
- **Vista:** `?layers=algodao:producao:absolute&mode=stages&compare=producao,mill-use`
- **Ao ler:** No consumo industrial, poucos países aparecem individualizados, e os demais estão em um agregado. O mapa mostra quantidades por país. As condições de trabalho em cada etapa precisam ser buscadas em outras fontes.

## 2. Por onde passa o cobalto antes de chegar à bateria?

O cobalto é um metal usado em baterias recarregáveis, como as de celulares, relógios e fones, objetos que também compõem a aparência de quem os usa. Depois de extraído em minas, ele passa pelo refino, etapa que retira as impurezas e o prepara para a indústria.

Os pesquisadores Deivison Faustino e Walter Lippold (2023, p. 129) lembram que os programas de computador dependem de equipamentos, feitos com matérias-primas cuja extração carrega a violência da mineração. A vista põe lado a lado os países que extraem o cobalto e os que o refinam.

**Para conduzir em aula:** Escolham um aparelho que trazem consigo e anotem de que imaginam que ele é feito. Localizem no mapa a extração e o refino do cobalto. Depois, procurem no site do fabricante o que ele informa sobre a origem dos minerais e o que deixa de fora.

**Outra vista:** Troque o cobalto por outro mineral e veja se as posições dos países se repetem.

- **Objetivos:** a, b, c (centrais); d, e (apoio)
- **Vista:** `?layers=cobalto:mineracao:absolute&mode=stages&compare=mineracao,refino`
- **Ao ler:** As etapas vêm de fontes e anos diferentes. Um país ausente da tabela pode extrair ou refinar em pequena quantidade. O mapa não mostra as condições de trabalho nas minas.

## 3. O que a roupa de poliéster tem a ver com o petróleo?

O poliéster é uma fibra sintética feita com derivados de petróleo e de gás natural (International Energy Agency, 2018, p. 28). Ele aparece em camisetas, roupas esportivas e forros, sozinho ou misturado a outras fibras. Como o petróleo e o gás também movem transportes, indústrias e usinas, a etiqueta de uma roupa leva a uma disputa maior, que envolve quem produz energia, quem depende dela e quem controla sua passagem.

A vista mostra em cores a produção de petróleo e, em hachuras, a de gás natural.

**Para conduzir em aula:** Procurem poliéster nas etiquetas da turma. Depois, escolham um conflito, como os que envolvem Rússia e Ucrânia ou os Estados Unidos com Irã, Venezuela ou Cuba. Localizem os países no mapa e pesquisem em mais de um veículo: que papel a energia tem nesse conflito e que outros motivos aparecem?

**Outra vista:** Troque o gás natural pela geração de eletricidade e veja se os países que mais produzem petróleo são também os que mais geram energia elétrica.

- **Objetivos:** b, e (centrais); c (apoio)
- **Vista:** `?layers=petroleo:producao:absolute,gas-natural:producao:absolute`
- **Ao ler:** Os números retratam um único período e não mostram mudanças posteriores. O mapa traz a produção, sem reservas, rotas ou vendas. País sem cor está sem informação individual na fonte, e isso não significa produção zero. O atlas ainda não tem um mapa do poliéster.

## 4. O que acontece quando poucos países concentram as terras-raras?

Terras-raras são um grupo de 17 elementos químicos usados, entre outras coisas, nos ímãs pequenos e potentes de fones, alto-falantes e motores. O nome engana, já que vários deles são relativamente comuns na crosta terrestre. O difícil é encontrá-los em concentração que compense a extração e separar uns dos outros, porque são quimicamente muito parecidos (Science History Institute, [2026?]).

A vista põe lado a lado os países que extraem as terras-raras e os que fazem a separação e o refino. Quando poucos países reúnem essas etapas, os demais dependem deles para fabricar aparelhos. Os pesquisadores Deivison Faustino e Walter Lippold (2023, p. 129) falam em uma "partilha do mundo por potências tecnológicas" ao tratar do colonialismo digital.

**Para conduzir em aula:** Contem quantos países aparecem em cada etapa e vejam quais estão nas duas. Depois, procurem uma notícia recente sobre terras-raras e respondam: quem precisa delas, quem pode restringir a venda e o que isso tem a ver com os aparelhos que a turma usa?

**Outra vista:** Volte ao algodão e compare quem concentra as etapas em cada cadeia.

- **Objetivos:** b, c (centrais); a, d, e (apoio)
- **Vista:** `?layers=terras-raras:mineracao:absolute&mode=stages&compare=mineracao,refino`
- **Ao ler:** A extração soma todas as terras-raras, enquanto o refino conta só as usadas em ímãs, por isso as quantidades das duas etapas não se comparam diretamente. As etapas também vêm de fontes e anos diferentes.

## 5. Que eletricidade sustenta o digital em cada país?

Enviar uma foto, assistir a um vídeo ou pedir uma imagem à inteligência artificial consome eletricidade, tanto no aparelho quanto nos centros de dados que guardam e processam a informação. A artista e ensaísta Hito Steyerl (2025, cap. 7) relaciona essa rede digital aos combustíveis fósseis. Um de seus exemplos é o Cazaquistão, onde a eletricidade barata atraiu a mineração de criptomoedas, atividade que mantém muitos computadores ligados sem parar e cujo consumo levou a crises de falta de energia.

A vista mostra em cores a produção de carvão, um combustível fóssil. As hachuras indicam a intensidade de carbono da eletricidade, ou seja, quanto gás de efeito estufa é emitido para gerar cada quilowatt-hora.

**Para conduzir em aula:** Comparem o Cazaquistão com o Brasil e procurem no Explorar a participação das fontes renováveis em cada um. O que uma emissão baixa deixa de mostrar sobre os territórios onde a energia é gerada, como as áreas alagadas por hidrelétricas?

**Outra vista:** Troque o carvão por outra fonte de energia e procure o que muda.

- **Objetivos:** c, e (centrais); a, b, d (apoio)
- **Vista:** `?layers=carvao:producao:absolute,eletricidade:intensidade-carbono:absolute`
- **Ao ler:** A intensidade de carbono é a média da rede elétrica do país. Parte do carvão produzido pode ser exportada ou ter outros usos. O mapa não traz o consumo de centros de dados nem o da criptomineração.

## Ampliações previstas

- **Poliéster:** o responsável pretende completar a cobertura nacional da fibra antes da publicação. Com a série, cabe um sexto card, com a pergunta provisória "Onde se produz a fibra que mais vestimos?".
- **Fluxos:** as transferências entre países (FLOW-01, #17) complementam os cards 2 e 4, com a mineração e o refino vistos junto com os fluxos comerciais. Os códigos comerciais dos minerais ainda precisam ser definidos um a um.

## Referências e conferência

| Obra | Uso | Conferência |
|---|---|---|
| FAUSTINO, Deivison; LIPPOLD, Walter. Que humano é esse das humanidades digitais? Por uma crítica hacker-fanoniana ao fardo do nerd branco. **Revista de Teoria da História**, v. 26, n. 1, p. 120-143, 2023. DOI: 10.5216/rth.v26i1.76256. | Cards 1, 2 e 4 e Sobre | Páginas 129 e 133 lidas no PDF em 22/12/2026 |
| LEMOS, André. Dataficação da vida. **Civitas: Revista de Ciências Sociais**, [Porto Alegre], v. 21, n. 2, p. 193-202, ago. 2021. DOI: 10.15448/1984-7289.2021.2.39638. | Sobre | Página 196 conferida no PDF em 23/12/2026 |
| INTERNATIONAL ENERGY AGENCY. **The future of petrochemicals**: towards more sustainable plastics and fertilisers. Paris: IEA, 2018. Disponível em: https://www.iea.org/reports/the-future-of-petrochemicals. Acesso em: 23 dez. 2026. | Card 3 | Páginas 28 e 74 conferidas no PDF em 23/12/2026 |
| SCIENCE HISTORY INSTITUTE. **Science of rare earth elements**. [Philadelphia]: Science History Institute, [2026?]. Disponível em: https://sciencehistory.org/education/classroom-activities/role-playing-games/case-of-rare-earth-elements/science/. Acesso em: 23 dez. 2026. | Card 4 | Página conferida em 23/12/2026 |
| STEYERL, Hito. **Meio quente**: as imagens na era do calor. Tradução de André Albert. São Paulo: Ubu Editora, 2025. | Card 5 | Capítulo 7 lido em exemplar digital sem paginação impressa, por isso a citação indica o capítulo |
| SANT'ANNA, Mara Rúbia (org.). **Perceber a si, ver o outro, estar no mundo**: experimentos de composição visual. Florianópolis: Udesc, 2024. | Plano de aula | Citação registrada na documentação da pesquisa do responsável |
| SANT'ANNA, Mara Rúbia. Saberes sensíveis: uma proposta para a educação emancipadora. *In*: LEMONCHOIS, Myriam; SANT'ANNA, Mara Rúbia; FRANCEZ, Letícia (org.). **Educação estética em perspectiva**. Florianópolis: Editora Udesc, 2025. p. 177-195. | Plano de aula | Ficha de leitura do responsável; editora confirmada pelo autor em 22/12/2026 |

O card só abre quando a edição tem tudo o que a vista dele usa. Fora disso, aparece "Em preparação", com a gravura, a pergunta e a linha, sem texto de apoio e sem clique. O estado sai das camadas da edição (`src/ui/lessons.mjs`), sem lista escrita à mão.

O card que abre começa fechado, com gravura, pergunta e linha. Ao ser aberto, mostra os dois parágrafos, "Abrir vista" e as quatro seções. Só um fica aberto por vez: abrir um fecha o outro.

As cinco vistas são conferidas por `tests/learn-cards.test.mjs` com os dados fictícios: cada endereço abre por inteiro, com duas camadas ou uma comparação.

## Antes da edição científica

- Conferir os limites de "Ao ler" quando houver dados reais liberados, porque anos, unidades e países individualizados dependem da fonte integrada.
- Testar os cinco percursos na edição científica (D07 #74).
