# Lacunas da UX-02: desenho

**Data:** 23/12/2026
**Situação:** desenho aprovado pelo responsável em 23/12/2026. Implementado e incorporado no PR 130 do repositório anterior. O limite de 741 px de altura foi recusado pelo responsável depois. No PR 137, os cartões ficam à esquerda do mapa acima de 1250×560.
**Issue:** #12, frente C da #84.

## Objetivo

Tratar os cinco critérios que a [conferência de 23/12/2026](../../VALIDACAO-INTERFACE.md) deixou com lacuna: três correções na página, uma transferência de escopo e um limite aceito.

## 1. Mapa sem cartões nem zoom por cima

**Cartões.** Com janela de pelo menos 1251×741 px, uma ou duas camadas ativas e Análise fechada, `#mapCanvas` reserva à esquerda a largura da coluna dos cartões (24 px de margem, 332 px de cartão e 16 px de folga, 372 px no total). A reserva vale também com Temas aberto, para o mapa não mudar de lugar. Mapa neutro, comparação, tabela e Análise não reservam a coluna. Abaixo desse tamanho, os cartões continuam sob o mapa.

**Zoom.** Acima de 820 px de largura, a barra `.map-zoom` fica centralizada na faixa `.map-credit`, sob o mapa, inclusive na comparação.

- A faixa ganha altura para os botões, que mantêm a altura atual.
- Com Análise aberta em janela de até 1250 px, a faixa ganha uma segunda linha para a barra, sem encobrir o texto de orientação.
- O aviso de detalhe e "Tentar novamente" aparecem logo acima da faixa e só com o mapa ampliado, como hoje.
- A ordem no HTML não muda: quem usa o teclado continua a encontrar o zoom antes dos países.
- Com Temas aberto, a barra some e sai da ordem do teclado, porque o painel pode cobri-la (achado da revisão do PR).
- No celular, nada muda.

**Ensaio em cópia temporária, com contagem dos contornos sob cartões, zoom e ferramentas:**

| Janela | Camadas | Territórios apontados antes | Depois | Largura do mapa |
|---|---:|---:|---:|---|
| 1440×810 | 1 | 12 | 1 | 1174 → 1056 px |
| 1440×810 | 2 | 14 | 1 | 1174 → 1056 px |
| 1920×1080 | 2 | 10 | 1 | 1694 → 1536 px |
| 1024×768 | 2 | 4 | 3 | 723 → 707 px |

O que resta é a Antártida e, a 1024×768, também Canadá e Groenlândia. A causa é o trecho de contorno que o mapa já corta na borda. Na implementação, contando só a parte visível, nenhum território ficou coberto na vista mundial.

A perda de largura varia com a janela. Na implementação, chegou a 22% a 1280×800 (de 1155 para 896 px).

Alternativas descartadas: cartões sempre sob o mapa, que reduziria muito a altura dele, e cartões menores, que ainda cobririam ilhas.

## 2. Estados no cartão de camada

`layerCard`, em `src/ui/legend.mjs`, usa `statusCounts` e os textos de `STATUS_LABELS`. Zero e sem dado continuam sempre visíveis. "Abaixo do limiar de divulgação", "incluído em agregado" e "não aplicável" só aparecem quando algum território do mapa está nesse estado.

- **Em tons e na comparação:** cada estado presente traz a mesma amostra usada no mapa e na Análise.
- **Em linhas:** o mapa não desenha esses estados na segunda camada. O item "sem linhas" passa a listar os presentes, como em "sem linhas: sem dado, incluído em agregado". Sem eles, o texto fica como está.
- **Instalações:** sem mudança.

A chave quebra linha quando faltar largura. A demonstração não muda. Os testes usam camadas fictícias próprias.

## 3. Alvos no computador

Os botões do aviso `#resourceHint`, como Desfazer, e os da lista de instalações `.site-list` passam a ter pelo menos 24 px de altura e de largura. Em tela de toque e no celular, 44 px.

## 4. Carga de um tema com falha

O critério sai da #12 e entra na #87, na ligação da página. Na demonstração, os dados vêm no HTML e essa falha não existe. A #84 também manda a ligação esperar a #12, o que travaria as duas.

Na #87, vale o cenário V6 de [componentes](../../UX-COMPONENTS.md): manter a última vista válida, ou o mapa neutro, avisar e oferecer nova tentativa ou cancelamento, sem trocar a camada nem tratar a falha como ausência de dado.

## 5. Comparação em telas pequenas

Limite aceito pelo responsável em 23/12/2026. Cada mapa mantém ao menos 110 px de altura. A 390×844, com a gaveta recolhida, os dois aparecem inteiros. Em telas menores, ou com a gaveta aberta, o segundo pede rolagem.

## Verificação

- Testes automáticos dos cartões: cada estado presente e ausente, em tons e em linhas, com zero e sem dado distintos.
- Medição no navegador a 1440×810, 1024×768, 390×844 e 320×700, e também a 1250, 1251 e 1920 px de largura: territórios cobertos, sobreposição, rolagem lateral, texto cortado e altura dos alvos.
- Estados medidos: neutro, uma e duas camadas, instalações, comparação, Análise, tabela, aviso com Desfazer e mapa ampliado com falha no detalhe.
- Ordem do foco, alto contraste, modo foco e padrões para daltonismo.
- `npm test` completo e revisão por agente sem o contexto de quem escreveu.

Celular real e leitor de tela continuam na #14.

## Entrega

Um PR com `src/app.css`, `src/styles.css` e sua cópia em `design-systems/` (inclinação da amostra de "abaixo do limiar"), `src/map-zoom.css`, `src/ui/legend.mjs`, testes e `docs/VALIDACAO-INTERFACE.md`. Depois do merge, que é do responsável, atualizar as caixas da #12 e acrescentar o critério transferido à #87. O aceite final e o fechamento da #12 também são do responsável.

Desenho preparado com assistência do Claude.
