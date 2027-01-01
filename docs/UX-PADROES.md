# Padrões e movimento no Atlas vivo

Rodada da #84 para #11, #12 e #14. Demonstração fictícia sobre fe864fa, com a tipografia da #94 e sem depender da #99.

## Como conferir

1. Abra a demonstração com `?layers=algodao:producao:absolute,la:producao:absolute`. As diagonais são o padrão inicial. Em Acessibilidade, escolha Horizontais com a seta para a direita. Esc devolve o foco a Acessibilidade.
2. Confira o mapa e as quatro amostras da legenda. A orientação muda nas duas representações. Densidade, contorno de zero, ausência, valores e escalas permanecem. A escolha dura enquanto a página estiver aberta e fica fora da URL.
3. Entre na comparação de etapas. A divisão é horizontal no computador e vertical no celular. Ao sair, confira a segunda camada. Repita com movimento reduzido no sistema.

## Evidência anterior à DDR-023

Chrome 159 sem janela, em 1440×810, 1024×768, 390×844 e 320×700. A opção horizontal girou os padrões SVG em 45 graus e mudou o gradiente da legenda. O painel coube sem rolagem horizontal e Esc restaurou o foco. Com movimento normal nas três primeiras larguras, foram observados eventos de entrada, sobreposição e divisão nos dois cartões. A 320 px com movimento reduzido não houve evento de animação. A entrada dura 280 ms, a sobreposição 220 ms e a divisão 240 ms.

A simulação de largura e as verificações de DOM não substituem o teste com pessoas com daltonismo, celular físico ou leitor de tela. O aceite permanece com o responsável.

## Correções da revisão

- **Legenda.** As amostras passaram de 16 para 28 px de altura, com linhas a cada 9, 7 e 5 px nas três primeiras faixas. Na opção Horizontais elas mostram duas, três e cinco linhas. Antes, as três mostravam duas.
- **Movimento.** Cada momento toca uma vez, quando o fato acontece. A sobreposição anima quando um tema passa a ocupar as linhas, e a divisão, ao entrar na comparação. Voltar da tabela, de Aprender ou da comparação não repete a animação.

## Grupo de acessibilidade · DDR-023

A [DDR-023](DESIGN-DECISIONS.md) prevê um lugar próprio para os padrões. A posição, os recursos e a duração abaixo são a proposta da frente C para a #14. O responsável aceitou o modo foco (DDR-005) em 23/12/2026.

- O botão Acessibilidade fica ao lado de Ajuda nos três ambientes, no computador e no celular. Até 410 px o indicador estático PT sai do cabeçalho para acomodar os dois botões.
- Alto contraste reforça texto, bordas e controles. No mapa, o selecionado fica preenchido e o desativado, tracejado. O contorno dos países não muda. Mantém a escala aprovada, as hachuras e os estados dos dados.
- Modo foco contorna a área onde está o foco (barras de ferramentas, cartões, navegação, painéis, inclusive o do país, abas e ações do celular, tabela, mapa, seções e caixas de diálogo) e desativa animações e transições. Ao desmarcar, volta a valer a preferência do sistema. As ações e os dados continuam disponíveis.
- A direção das linhas vale para a segunda camada e pode ser definida antes de cruzar temas. Ajuda explica onde mudar a opção.
- Cada escolha tem efeito imediato e independente. Mudar de ambiente mantém as escolhas. Fechar ou recarregar a página encerra a preferência. Nada é gravado na URL ou no armazenamento do navegador.

### Verificação da proposta

No Chrome sem janela, sobre a demonstração da main 1066f8e com esta alteração, abrir a vista da etapa 1 e seguir este roteiro.

1. Abrir Acessibilidade por toque ou Enter. A partir de Fechar, usar Tab e Espaço para marcar Alto contraste e Modo foco. Usar Tab e seta para a direita para selecionar Horizontais. Verificar o mapa e a legenda após Esc.
2. Abrir Aprender e conferir as opções. Fechar pelo botão. Em Sobre, clicar fora da caixa. Em cada fechamento o foco voltou a Acessibilidade. Recarregar restaurou as diagonais e desmarcou as duas caixas.
3. Com modo foco ativo, entrar na comparação. Nenhuma animação ativa foi observada a 320 e 1440 px. Os 177 controles territoriais permaneceram no mapa principal.

Foram exercitadas janelas de 1440×810, 1024×768, 821×750, 390×844, 320×700 e 640×360. O botão tem 44 px de altura. O cabeçalho e a caixa não tiveram excesso de largura. A troca de orientação preservou a URL. Toque simulado a 390 e 320 px.

O axe-core 4.14.1 não apontou violações no diálogo a 320 e 1440 px com as opções desligadas ou ligadas. A avaliação automática do contraste da legenda do grupo de padrões foi inconclusiva em parte das execuções. As cores computadas sobre fundo branco foram #172635 (15,38 para 1) e preto (21 para 1) em alto contraste. A inspeção da captura confirmou que o contorno não atravessa o texto. Não houve ensaio em celular físico ou com leitor de tela. Permanecem pendentes a avaliação humana e o aceite da proposta.
