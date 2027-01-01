# Direção visual: propostas B e C

Estudo para a decisão pendente nº 13 (paleta, tipografia, ícones e movimento). **Situação: histórico. Nenhuma das duas foi escolhida; em 22/12/2026 o responsável aprovou o [Atlas vivo](../direcao-visual-autoral/README.md) (DDR-021).** Os quadros, os textos e a composição são os da [UX-01](../ux-01/README.md), sem mudança. Os valores do mapa são inventados.

## As duas propostas

| | B · Tintas têxteis | C · Digital |
|---|---|---|
| Fundo | Claro | Escuro |
| Primeiro tema | Do rosa ao vinho, em banhos sucessivos | Do azul-petróleo ao verde quase branco: quanto maior o valor, mais claro |
| Segundo tema | Linhas em anil | Linhas em laranja |
| Botões | Anil | Verde-limão |
| Títulos | Alegreya | Archivo, em largura expandida |
| Texto | Inter | Inter |
| Entrada do mapa | Cada país passa pelos tons até chegar ao seu | Uma linha varre o mapa e acende os países |
| Segundo tema | O contorno chega como pesponto, e depois as linhas | A mesma varredura revela as linhas |
| Comparação | O mapa único se divide em dois | Igual |

Nas duas, eixos se distinguem por ícone e nome, não por cor.

## Acessibilidade

O botão Acessibilidade reúne:

- **Cores do mapa:** Padrão, Vermelho e verde (protanopia e deuteranopia), Azul e amarelo (tritanopia) e Sem cor. O Padrão já foi pensado para todas as visões; os outros são opção de conforto.
- **Leitura:** Alto contraste, Texto maior, Reduzir movimento e Modo foco. O Modo foco continua como proposta (DDR-005).
- **Ver como tabela:** alternativa ao mapa. Não há botão "leitor de tela", porque o programa é da pessoa; cabe à página funcionar com ele.

Reduzir movimento já vem ligado para quem fez essa escolha no sistema.

`cores.mjs` guarda as paletas e as confere: `node cores.mjs` compara os tons vizinhos, e as linhas ou o contorno delas sobre cada tom, em visão típica, protanopia, deuteranopia, tritanopia e cinza. As 40 combinações passam. As linhas sozinhas somem sobre alguns tons, por isso todas têm um contorno claro (B) ou escuro (C).

## Conferência em 22/12/2026

- Todos os quadros e o painel de acessibilidade, nas duas propostas e nas quatro telas: sem corte, rolagem horizontal ou erro no console; no celular, botões com pelo menos 44 px.
- Contraste dos textos: pelo menos 4,5:1 nas cores padrão, sem contar botões desativados.
- Fluidez em 1440×810, simulando um computador quatro vezes mais lento: 95% dos quadros da animação em até 10 ms, com pausa isolada de no máximo 40 ms.
- Os cliques foram feitos por script, em molduras no computador.

**Pendente:** celular real, leitor de tela, pessoas com daltonismo e medição com o catálogo completo.

## Arquivos

- `index.html`: página com os seletores de proposta, quadro, tela, movimento e simulação de visão.
- `propostas.mjs`: cores, movimento e painel de acessibilidade, ligados aos quadros de `../ux-01/vistas.mjs`.
- `direcao.css`: aparência das duas propostas.
- `cores.mjs`: paletas e conferência.

As fontes vêm do Google Fonts só nesta página; sem internet, aparece a fonte do sistema. Nada desta pasta entra no build. O movimento usa só recursos do navegador, sem biblioteca.

## Como abrir

Na raiz do repositório:

```
python -m http.server 8799 --bind 127.0.0.1
```

Depois, abra <http://127.0.0.1:8799/docs/wireframes/direcao-visual/index.html>.

Referências consultadas: [UX-REFERENCES.md](../../UX-REFERENCES.md).
