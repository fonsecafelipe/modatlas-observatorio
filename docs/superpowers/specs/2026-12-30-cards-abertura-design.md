# Cards de Aprender na abertura (#13)

30/12/2026 · Frente C. **Telas e textos aprovados pelo responsável em 30/12/2026. Os cards foram implementados em 31/12/2026. O aviso do topo espera o dia da abertura.** Escrito com assistência do Claude.

## Decisão de origem

Em 30/12/2026, o responsável decidiu que Aprender aparece na abertura com o card do algodão completo e os outros quatro esmaecidos e sem clique. O card do algodão depende do PDF do USDA e de uma edição com esses dados.

## Tela

O responsável recusou a primeira proposta em 30/12/2026. Pediu o desenho aprovado antes, só esmaecido, com as imagens nos cabeçalhos, o algodão na coluna da direita e a primeira posição para o título e os textos de apoio.

A base é a galeria do [estudo "Atlas vivo"](../../wireframes/direcao-visual-autoral/README.md) (DDR-021), com as fontes atuais. A página de hoje simplificou esse desenho e não tem as gravuras. Dados fictícios, em montagens sobre a página atual:

- **1440 px:** [abertura](../../wireframes/aprender-abertura/tela-1440.png) e [cards em preparação](../../wireframes/aprender-abertura/tela-1440-em-preparacao.png)
- **390 px:** [abertura](../../wireframes/aprender-abertura/tela-390.png) e [cards em preparação](../../wireframes/aprender-abertura/tela-390-em-preparacao.png)

- **Primeira posição:** título, subtítulo e textos de apoio. No celular, vêm antes dos cards.
- **Algodão:** à direita, completo, com a gravura e "Abrir vista" no cabeçalho.
- **Outros quatro:** o mesmo desenho, esmaecido, com a gravura própria. No lugar do botão fica a etiqueta "Em preparação". Mostram o primeiro parágrafo aprovado. Ficam fora o parágrafo que descreve a vista e os itens que se abrem, porque o card não tem clique.

## Textos novos, aprovados em 30/12/2026

| Onde | Texto |
|---|---|
| Subtítulo | Cinco perguntas para investigar no mapa |
| Apoio 1 | Cada card parte de uma pergunta e leva a uma vista já montada no Explorar, que você pode alterar. As sugestões para a aula ficam no próprio card. |
| Apoio 2 | A pergunta do algodão já pode ser aberta. As outras quatro esperam os dados de cada tema. |
| Etiqueta dos quatro cards | Em preparação |
| Algodão, sob a pergunta | Compara duas etapas: produção agrícola e consumo industrial |
| Cobalto e terras-raras | Compara duas etapas: mineração e refino |
| Poliéster | Cruza dois temas: petróleo e gás natural |
| Eletricidade | Cruza dois temas: carvão e intensidade de carbono da eletricidade |

As linhas sob as perguntas adaptam as que o estudo gerava. As perguntas e os parágrafos são os aprovados em 23/12/2026. A linha do algodão passou de "consumo na fiação" para "consumo industrial" em 31/12/2026, com aprovação do responsável no mesmo dia.

## Acessibilidade

- **Contraste:** o texto não usa transparência. Na montagem, o título sobre o cabeçalho esmaecido tem 5,0:1, e o parágrafo, 5,2:1. No alto contraste, 10,3:1 e 18,5:1.
- **Sem depender da cor:** a etiqueta diz o estado, e o botão não existe nesses cards. Conferido em escala de cinza.
- **Leitor de tela:** a etiqueta é texto comum, depois da pergunta. O card não tem parada de teclado. As gravuras são decorativas e ficam ocultas.
- Sem rolagem lateral em 1440, 390 e 320 px. Falta testar com leitor de tela.

## Links antigos

- **`#aprender`:** na edição atual, sem Aprender, leva ao Explorar. Com Aprender de volta, abre a lista. Não há endereço próprio para cada card.
- **Vista de um card em preparação:** o link leva ao Explorar, e não ao card. Conferido na página web fictícia, com textos que já existem:
  - se a edição não tem nenhuma das camadas, como no cobalto, o mapa abre vazio, com "Não foi possível recuperar a vista. Escolha um tema.";
  - se tem uma delas, como no card 5, que usa eletricidade, a camada abre, com "Link aberto em parte".

## Como foi implementado

- **Estado:** `src/ui/lessons.mjs` compara a vista de cada card com a edição aberta. Sem edição lida, os cinco ficam em preparação.
- **Segundo texto de apoio:** não pediu campo novo no contrato. A frase do algodão só aparece quando ele é o único card aberto. Com os cinco abertos, vale a frase que a página já tinha (#120). Nos outros casos, não há texto aprovado, e a frase não aparece.
- **Aprender na navegação:** continua sendo escolha de cada edição (`learn`). A edição com algodão precisa deixar de declarar `learn: false`.
- **Gravuras:** desenhadas na primeira vez que Aprender abre. Com cores forçadas pelo sistema, não aparecem.

## Notas de antes da implementação

- As gravuras são desenhadas por código, sem arquivo de imagem nem direito de terceiros a registrar. O código sai de `editorial.mjs`, do estudo, e deve desenhar só quando Aprender abrir. Medir o peso e o tempo.
- O estado sai das camadas da edição aberta, como já faz `disableLessons` em `src/ui/main.mjs`. Um card abre quando a edição tem tudo o que a vista dele usa, sem lista escrita à mão.
- O segundo texto de apoio cita o algodão e o número de cards. Precisa mudar junto com a edição que abrir outro card, então deve ficar nos textos da edição, como o aviso do topo. Isso pede campo novo no contrato, com as frentes D e E.
- Enquanto a edição ainda carrega, ou se for retirada, todos os cards ficam em preparação, e a frase não pode dizer que o do algodão está aberto. Prever no desenho final.
- **Testes:** estado por edição, nenhum foco nos cards em preparação, troca de edição, 1440, 390 e 320 px, alto contraste e simulações de visão.

## Aviso do topo na abertura

Texto aprovado pelo responsável em 30/12/2026: "Primeira edição aberta do ModAtlas. Novos temas entram aos poucos."

Substitui "Edição privada para conferência, ainda não publicada" só no dia da abertura pública. Até lá, a página privada mantém o aviso atual. O texto fica em `scripts/edition-texts.mjs`, e a troca muda a página e pede nova autorização da edição. Atualizar também `docs/D07.md` e `docs/HOSPEDAGEM.md`, que citam o aviso atual.

## Cards que se abrem, 31/12/2026

Na revisão da prévia, o responsável pediu os cards encolhidos, só com imagem, título e subtítulo. Ao clicar, o card mostra o texto de apoio, "Abrir vista" e as seções. **Telas aprovadas por ele em 31/12/2026.** Isto substitui o que esta página diz sobre o botão no cabeçalho e sobre o primeiro parágrafo dos cards em preparação.

- **Clique:** a pergunta é um botão, e a área dele é o cabeçalho inteiro. Um círculo com "+" ou "−" mostra o estado. Funciona com Enter e espaço.
- **Um card aberto por vez:** pedido do responsável em 31/12/2026, no lugar da regra anterior, em que abrir um não fechava outro. O card clicado fica na mesma coluna e na mesma altura. Se o que fechou estava acima, a rolagem compensa no mesmo instante, e a troca não tem animação.
- **Colunas:** acima de 820 px, o card aberto ocupa a própria coluna, e o seguinte dela passa para a outra, para reduzir o vazio. Aberto o do algodão, o do cobalto fica no lugar, o do poliéster vai para baixo dele, e os demais descem. A ordem do teclado e do leitor de tela não muda, e o card clicado não sai do lugar. Até 820 px há uma coluna só. As gravuras não se movem dentro do cabeçalho.
- **Em preparação:** gravura, pergunta, linha e etiqueta, sem clique. O primeiro parágrafo deixa de aparecer.
- **Sem JavaScript:** a página inteira mostra só o aviso de que precisa dele, como antes. O estilo não esconde o texto por conta própria.

## Decisão

Em 30/12/2026, o responsável aprovou as telas e os textos novos. Em 31/12/2026, aprovou os cards que se abrem, os quatro em preparação sem o primeiro parágrafo, e a legenda só com os estados presentes, também no cartão e na comparação. No mesmo dia, aprovou um card aberto por vez, com o clicado no lugar. A aprovação não autoriza a edição.
