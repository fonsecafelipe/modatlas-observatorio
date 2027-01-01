# Wireframes da UX-01

Esboços estruturais para a issue #11 do repositório anterior. São tons de cinza com a fonte do sistema: não definem paleta, tipografia, ícones nem CSS de produção. Os valores no mapa são inventados.

## Decisão

Em 22/12/2026, depois da rodada 1, o mantenedor escolheu combinar as duas direções (DDR-020): no computador, a A, com mapa amplo e Temas em painel sob demanda; no celular, a gaveta com abas da B. A rodada 2 aplica essa combinação em todos os quadros, aceitos pelo mantenedor na mesma data.

## Quadros

| Rodada | Quadro | Cenário de [UX-COMPONENTS.md](../../UX-COMPONENTS.md) |
|---|---|---|
| 1 | Mapa neutro | V0 |
| 1 | Temas aberto, com busca sem resultado e tema sem mapa | V0 com C03 e C04, V5 e V10 |
| 2 | Um tema, com análise e tabela | V1 |
| 2 | Cruzamento | V2 |
| 2 | Comparação de etapas | V3 |
| 2 | Instalações em pontos | V4 |
| 2 | Fichas do país, do indicador e da instalação; busca de país na tabela | inspeção em V1, V2 e V4 |
| 2 | Link aberto em parte | V7 |
| 2 | Erro de carga | V6 |
| 2 | Escolha incompatível | V4 e DDR-019 |
| 2 | Aprender, vista aberta por um card, retorno ao card e retomada do mapa anterior | V8 |
| 2 | Sobre, com retorno ao mapa | [UX-SITEMAP.md](../../UX-SITEMAP.md) |
| 2 | Limpar e desfazer | V9 |

Rodada 1: registro em 1440×810 e 390×844. Rodada 2: todos os quadros têm quatro molduras selecionáveis (1440×810, 1024×768, 390×844 e 320×700). Os botões Ajuda, Compartilhar e de idioma aparecem, mas não têm quadro próprio.

## Arquivos

- `index.html`: rodada 1, direções A e B. Fica como registro da comparação.
- `rodada-2.html`: combinação escolhida, em tons de cinza.
- `vistas.mjs` e `vistas.css`: quadros da rodada 2, usados também pelas [propostas de direção visual](../direcao-visual/README.md).
- `comum.mjs`: lê os temas, os países e o mapa de `fixtures/` e `src/`, sem copiar o catálogo, e monta a lista de temas das duas rodadas. Os cards do Aprender são lidos de [LEARN-CARDS.md](../../LEARN-CARDS.md), que continua sendo a fonte dos textos.
- `wireframe.css`: estilos comuns.

Nada desta pasta entra no build.

## Como abrir

Na raiz do repositório:

```
python -m http.server 8799 --bind 127.0.0.1
```

Depois, abra <http://127.0.0.1:8799/docs/wireframes/ux-01/rodada-2.html>.

## Regras aplicadas

- As quatro da DDR-019: opção única vai direto ao mapa; ao remover o primeiro tema, o segundo passa das linhas para os tons, com aviso; a comparação suspende o cruzamento e o devolve ao sair; limpar é imediato e pode ser desfeito.
- Tema sem mapa continua localizável e não sugere valor zero (DDR-016).
- Escala, legenda e zero reportado são próprios de cada tema. "Sem dado" é branco nos tons e ausência de linhas no segundo tema.
- Abrir um card troca o mapa inteiro. O mapa que estava aberto antes pode ser retomado.
- Capacidade e produção de uma instalação nunca se confundem, e o local aproximado é sempre indicado.
- Sobre traz só os tópicos aprovados. Os textos ainda serão escritos.
- Citar e exportar ficam fora, porque ainda não existem (CIT-02).

## O que a rodada 2 mostrou

- No computador, os cartões cabem sobre o Pacífico Sul sem cobrir país, inclusive com dois temas. Isso foi conferido em 1440×810 e vale para esse enquadramento. Com a Análise aberta o mapa encolhe, e por isso os cartões passam para o painel.
- No celular, cada mapa da comparação tem 356×185 px. A leitura de países pequenos depende da tabela.
- No celular, a área de toque das instalações tem cerca de 44 px, bem maior que a marca desenhada. Instalações próximas vão se sobrepor, e a lista da aba Análise é a alternativa.
- O aviso cobre parte do mapa no celular até a pessoa responder.
- As linhas do segundo tema somem em países pequenos. É um ponto para a UX-02.

Referências consultadas: [UX-REFERENCES.md](../../UX-REFERENCES.md).

## Complemento da rodada 2 — 1024×768 e 320×700

A seleção “Tela” permite alternar as quatro dimensões sem mudar a composição aprovada (DDR-020). A escala da prancha apenas encaixa a moldura na janela de apresentação; cada moldura tem largura e altura CSS próprias.

| Dimensão | Ajuste estrutural |
|---|---|
| 1024×768 | Botões em uma faixa acima do mapa; com painel ao lado, passam a duas. Cartões em faixa inferior reservada, sem cobrir países, e com um só tema os botões ficam ao lado da legenda. Com Análise ou fichas, os cartões vão para um painel de 300 px. Temas permanece sob demanda. |
| 320×700 | Gaveta em área separada do mapa, com três alturas. Ela se recolhe enquanto houver um aviso sem resposta e ao abrir a tabela, que tem uma só rolagem. Botões dos cartões em duas colunas, com pelo menos 44 px de altura. |

A retomada da investigação anterior ficou acessível também na aba Legenda durante comparação móvel. Não foram alterados arquivos de produção, catálogo, valores, paleta, tipografia ou iconografia.

**Conferência em 22/12/2026, no Chrome 159:** os 14 quadros foram abertos nas quatro dimensões, sem corte nem rolagem horizontal e sem erro no console. Foram exercitados, em 1024×768 e 320×700, escolha de tema, cruzamento, escolha incompatível, limpar e desfazer, comparação e saída, retorno ao card, retomada do mapa anterior e fichas. Os cliques foram simulados por script em molduras no computador.

| Largura do mapa em 1024×768 | Antes do ajuste | Depois |
|---|---|---|
| Um tema | 670 px | 842 px |
| Cruzamento | 670 px | 765 px |
| Um tema com aviso | 473 px | 645 px |

Na comparação em 320×700, cerca de metade do segundo mapa aparece antes de rolar. Foi mantido assim para não reduzir ainda mais os dois mapas.

**Pendente:** leitor de tela e celular real. A direção visual foi aprovada em 22/12/2026 (DDR-021). A issue #11 foi concluída em 23/12/2026, e esses testes ficaram na #14.
