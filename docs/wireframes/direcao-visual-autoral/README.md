# Atlas vivo - direção visual aprovada

**Situação:** aprovada pelo responsável em 22/12/2026 ([DDR-021](../../DESIGN-DECISIONS.md)), ainda não implementada. A aprovação foi dada sobre um HTML único, `ModAtlas-Atlas-Vivo.html` (353 KB, SHA-256 `0fbb8ebd18afce69187049d51cb9222d1c2ca77d5fe1a4bd7a1a721f5a0bdedc`), que empacota os arquivos desta pasta no commit `062cf26`. A comparação linha a linha só encontrou diferenças no carregamento dos arquivos.

A aprovação cobre a aparência. Não cobre o texto provisório de Sobre, o painel de padrões para daltonismo (ausente do estudo), a fonte distribuível nem o tema escuro.

Conferência de 22/12/2026, no navegador embutido do aplicativo do Claude: 14 quadros em quatro tamanhos, sem corte nem rolagem horizontal. A corrigir na implementação: em 390 × 844, o botão de idioma tem 42 px de largura, abaixo dos 44 px adotados.

Composição B1 (Acervo), tokens cromáticos B3 (Instrumento), numa linguagem de produto digital mais fluida. Nome de trabalho, não uma alteração de marca.

## Referências
- [Language Explorer / Hook](https://www.awwwards.com/sites/language-explorer): protagonismo dos dados.
- [Oculi Mundi](https://oculi-mundi.com/): exploração e pesquisa.
- [21st.dev - Segmented Control](https://21st.dev/@halaska-studio/components/segmented-control): opções mutuamente exclusivas.
- [21st.dev - Command Palette](https://21st.dev/@rafa-porto/components/command-palette): busca em destaque e prévia contextual.
- [Uiverse - busca](https://uiverse.io/uiverse-astronaut/orange-starfish-84): ícone e foco explícito.

Componentes CSS/JS próprios; não importamos código externo. Azul noturno #101f32, petróleo #185762 e seleção #deeff0, com tokens B3 importados. Navegação segmentada, ferramentas agrupadas, cartões de camada, busca contextual e galeria Aprender em duas colunas desktop e uma mobile. Transições locais de 180 ms, com redução de movimento. A cartografia, os padrões e os dados fictícios permanecem intactos.

## Conferir
Na raiz do clone, execute python -m http.server 4173 e abra:
http://127.0.0.1:4173/docs/wireframes/direcao-visual-autoral/index.html

Selecione os quadros e tamanhos (1440×810, 1024×768, 390×844, 320×700). Exemplos:
- ?tela=pc&quadro=neutro
- ?tela=pc&quadro=tema&painel=temas
- ?tela=pc-compacto&quadro=cruzar
- ?tela=pc&quadro=aprender
- ?tela=celular-compacto&quadro=tema

Sintaxe JS e teste dos tokens B3 aprovados. Capturas Edge headless nos quatro formatos. Não constitui validação integral de estados, leitores de tela ou dispositivo real. Estudo aprovado como referência, não versão de produção.

## Revisão de Sobre, Aprender e Temas

Em Sobre, a abertura gráfica e o índice de sete seções acompanham um texto provisório. Os tópicos originais ficam em “Conteúdo em preparação”. A redação precisa de revisão editorial. Em Aprender, as cinco perguntas, os parágrafos e as vistas continuam vindo de LEARN-CARDS.md. As gravuras em canvas são ilustrações abstratas, sem valor cartográfico. As referências incluem [Wave Lines](https://21st.dev/@balick/components/wave-lines), [Spotlight](https://21st.dev/@ibelick/components/spotlight) e a [galeria de cards do Uiverse](https://uiverse.io/cards).

Na prancha, confira o menu Temas nos dois formatos desktop. Parta de Algodão rumo a um indicador, cruzando outras linhas em diagonal. A prévia deve permanecer em Algodão. Mover o cursor na vertical muda a prévia de imediato. Uma pausa de 300 ms sobre outra linha seleciona essa linha. O triângulo considera a posição real do painel na tela. Use ↑ e ↓ para mudar de tema e → e ← para alternar entre lista e indicadores. Esc fecha o catálogo. O primeiro clique fora, sobre o mapa, fecha o painel e preserva a vista.

Em celular, toque em Temas e depois em Algodão para ver as opções. Toque fora para recolher a gaveta. Em Aprender, teste a abertura e o retorno de uma vista, a expansão das orientações e seu fechamento por clique fora. Em Sobre, teste a navegação por índice e a volta à ficha. O protótipo foi exercitado em quatro formatos no Edge com eventos sintéticos. Continuam pendentes a avaliação em aparelho físico e com leitor de tela.
