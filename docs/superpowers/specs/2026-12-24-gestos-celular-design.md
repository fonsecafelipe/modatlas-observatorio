# Gestos no mapa e na gaveta, e busca no celular · #138

24/12/2026 · Issue #138 do repositório anterior

O responsável aprovou o desenho em 24/12/2026 e pediu também a roda do mouse. Preparado com assistência do Claude.

## Mapa

- **Pinça.** Dois dedos ampliam, reduzem e deslocam só o mapa, com o mesmo ponto entre eles. Um dedo arrasta o mapa ampliado. No toque, a dica com o valor não segue o dedo: o valor aparece ao tocar no país. Na comparação, os dois mapas acompanham.
- **Roda do mouse.** Amplia e reduz no ponto do cursor, e a pinça no touchpad também. Na vista mundial, girar para baixo não faz nada.
- **Onde a página rola.** Em janela de até 560 px de altura, ou quando a área dos dois mapas rola, a roda e um dedo continuam a rolar. Ali, Ctrl com a roda amplia o mapa.
- Fora do mapa, a ampliação do navegador não muda. Botões, seletor e teclado continuam iguais.

## Gaveta

- Arrasta-se pelo botão e pelas abas, com um traço que indica o gesto. O conteúdo só rola.
- Ao soltar, ela para no tamanho mais próximo: recolhida, média ou alta. Um movimento rápido a leva mais longe do que o dedo foi.
- Com Temas aberto, ela só fica alta ou se fecha, porque o tamanho médio deixaria 47 px de lista a 390×844.
- Com menos movimento ou modo foco, ela muda sem animação. Em janela de até 560 px de altura, em que a página rola, só o botão a muda.

## Busca

- Campos e seletores com 16 px no celular e em telas de toque, para o Safari não ampliar a página.
- Com o teclado aberto, a página ocupa só a parte visível. Em Temas, o botão e as abas da gaveta somem. Na tabela, some a gaveta. A área só volta ao normal quando o teclado se fecha, para o toque em um resultado não errar o alvo.
- Em janela de até 560 px de altura, como a de um celular pequeno ou deitado, a página já rola e não se ajusta ao teclado. Os campos de 16 px valem também ali.

## Sobre

"A página já foi testada em um iPhone. Como ainda faltam testes com leitor de tela e em outros celulares, além de mais padrões para daltonismo, relatos de dificuldade são bem-vindos em…"

## Limites

- O teclado e a ampliação do Safari não têm simulação fiel. A conferência no iPhone é do responsável, antes do merge.
