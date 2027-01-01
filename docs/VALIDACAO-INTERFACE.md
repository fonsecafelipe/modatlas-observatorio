# Validação da interface Atlas vivo

Conferência de 22/12/2026 na branch `codex/frente-c-atlas-vivo`, com dados fictícios. Referências: [componentes](UX-COMPONENTS.md), [composição aprovada](wireframes/ux-01/README.md), [direção visual](wireframes/direcao-visual-autoral/README.md) e [acessibilidade](ACCESSIBILITY.md). Issues #11, #12, #13 e #14.

O trabalho foi feito com assistência do Codex (primeira e segunda etapas) e do Claude (revisão, correções e esta conferência). O responsável aprovou o visual em 22/12/2026, a partir de imagens de antes e depois. O resultado não equivale a conformidade com a WCAG.

## Atualização de 23/12/2026 · nomes e leitura do mapa (#11, #12 e #14)

A frente C completou os 62 nomes ausentes e expandiu a abreviação de República do Congo. O dicionário da demonstração cobre os 177 territórios. Os identificadores continuam disponíveis na busca. O mapa com camada ativa agrupa os botões e inclui o período efetivo de cada medida no nome acessível do território.

O comando `node --test tests/ui-map.test.mjs` verifica os atributos com elementos simulados, a distinção entre zero e ausência e a busca por ALB ou albania. Para a conferência manual, abrir uma camada no celular, localizar Albânia na tabela com o leitor de tela, abrir e fechar a ficha e conferir a volta do foco. Comparar nome, estado e período com o anúncio do mapa. Essa conferência continua pendente. Registro com assistência do Codex.

## Como foi conferido

Página gerada por `npm run build`, aberta no Chrome sem janela, com roteiro automático fora do repositório. Foram 15 estados: mapa neutro, Temas, busca vazia, uma camada, análise, tabela, cruzamento, comparação, instalações em pontos, país aberto pelo link, ficha da camada, link com parte inválida, Aprender, card aberto e Sobre.

| Tamanho | Representa | Resultado |
|---|---|---|
| 1440×810 e 1024×768 | Computador | 15 de 15 sem ocorrência |
| 390×844 e 320×700 | Celular, com toque simulado | 15 de 15 sem ocorrência |
| 720×405 | 1440×810 com zoom de 200% | 15 de 15 sem ocorrência |
| 844×390 e 1024×500 | Celular deitado e janela baixa | 15 de 15 sem ocorrência |

Em cada estado o roteiro mede rolagem lateral, texto cortado ou fora da tela, sobreposição entre ferramentas e cartões, contraste do texto (4,5:1, ou 3:1 em texto grande), nome acessível dos controles e tamanho dos alvos (24 px no computador, 44 px até 820 px de largura). Nenhum erro de execução apareceu.

| Teclado | Resultado |
|---|---|
| Temas: abrir, descer com a seta, escolher com Enter, sair com Esc | Foco no campo ao abrir e de volta ao botão ao sair |
| Ficha da camada e ficha do país pela tabela | Foco no botão de fechar e de volta à origem |
| Limpar e Desfazer | Foco em Desfazer e depois na área do mapa. A vista volta inteira |
| Movimento reduzido no sistema | Nenhuma transição restante |

## Corrigido nesta conferência

- Análise ocupava um terço da largura no celular e cortava as abas.
- Com zoom de 200%, o mapa ficava com até 63 px de altura. Em janela baixa, a página agora rola.
- A comparação não mostrava a escala de cada mapa no computador e deixava pouco espaço para os mapas no celular. A escala fica no título de cada mapa, e a gaveta se recolhe.
- O foco voltava ao início da página depois de Desfazer.
- Alvos pequenos na tabela, na classificação, nos avisos e nos botões de fechar.
- Os cards de Aprender mostravam asteriscos, começavam frases em minúscula e não traziam "Outra vista", "Ao ler" e "Referências". `tests/learn-cards.test.mjs` compara os textos com [LEARN-CARDS.md](LEARN-CARDS.md).

## Conferência dos critérios da #12 · 23/12/2026

Página gerada por `npm run build` sobre a `main` 634e0b1, com a correção da volta ao mapa mundial, servida por `scripts/serve.mjs` e percorrida com roteiro automático fora do repositório, com cliques e teclado. Dados fictícios. Tamanhos de 1440×810, 1024×768, 390×844 e 320×700. Os critérios estão no corpo da issue #12 do repositório anterior, na ordem abaixo.

| Critério | Resultado | Observação |
|---|---|---|
| Entrada neutra | Atende | |
| Cabeçalho e ações da vista | Atende | Corrigido depois: no celular, Compartilhar fica na comparação, só com o ícone |
| Temas | Atende | Busca por nome, sinônimo e indicador, três eixos, prévia e teclado |
| Busca vazia, erros e restauração parcial | Lacuna | A única carga que pode falhar é a do mapa detalhado, que avisa e permite tentar de novo. A carga de um tema com falha (V6) depende da saída web |
| Cartões de camada | Lacuna | O cartão e a Análise trazem só os estados presentes no mapa. A demonstração não tem valores nesses estados |
| Comparação e pontos | Lacuna | Corrigido em parte depois: no celular, cada mapa tem ao menos 110 px de altura. A 390×844, com a gaveta recolhida, os dois aparecem inteiros. Em telas menores, ou com a gaveta aberta, o segundo pede rolagem |
| Análise, tabela e fichas | Atende | |
| Posição dos cartões | Lacuna | A 1440×810, os cartões cobrem ilhas do Pacífico, como as da Polinésia Francesa e, com duas camadas, as de Kiribati, dos Estados Unidos e do México. A barra de zoom chega ao norte da Rússia a 1440×810 e a 1024×768 |
| Navegação e retorno de Aprender | Atende | |
| Cenários e quadros | Lacuna | Pela V6 e por dois alvos no computador: Desfazer e o botão da instalação na tabela têm 19 px de altura. Os alvos pequenos no celular foram corrigidos depois |

Sem rolagem lateral nem erro no console nos quatro tamanhos. Contraste e movimento reduzido não foram medidos de novo. Toque físico e leitor de tela ficam na #14. Conferência feita com assistência do Claude.

Depois da conferência, a comparação estreita, o Compartilhar e os alvos de toque foram corrigidos e medidos de novo, também em 844×390. O marcador de instalação tem 44 px de área de toque em tela de toque ou estreita e 24 px no computador. Mapa e Tabela têm 44 px de largura, e a marca, 44 px de altura.

Abrir um card de Aprender ou limpar a vista agora devolve o mapa à vista mundial. Desfazer recupera os temas, sem recuperar a ampliação.

## Correção das lacunas da #12 · 23/12/2026

Segue o [desenho aprovado pelo responsável](superpowers/specs/2026-12-23-lacunas-ux02-design.md). A tabela acima guarda o resultado da conferência anterior.

| Critério | Situação | Observação |
|---|---|---|
| Busca vazia, erros e restauração parcial | Corrigido na #87 | A carga de um tema com falha (V6) mantém a vista anterior, avisa e oferece nova tentativa ou cancelamento na saída web ([desenho](superpowers/specs/2026-12-23-ligacao-web-design.md)). O restante já atendia |
| Cartões de camada | Corrigido | O cartão mostra também "abaixo do limiar de divulgação", "incluído em agregado" e "não aplicável", quando há território nesse estado. Em linhas, que o mapa não desenha para esses estados, o cartão os nomeia por escrito |
| Comparação e pontos | Limite aceito | O responsável aceitou em 23/12/2026 a rolagem até o segundo mapa em telas menores que 390×844 ou com a gaveta aberta |
| Posição dos cartões | Corrigido | Acima de 1250×560, os cartões ficam empilhados à esquerda, sobre o Pacífico, e o mapa mundial começa depois deles. Ampliado, ele passa também por trás, com a mesma escala e o mesmo centro, e a parte principal do país localizado fica fora dos cartões, exceto na Antártida. Até 23/12/2026, janelas largas com menos de 741 px de altura os levavam para baixo do mapa, o que o responsável recusou. Acima de 820 px de largura, a barra de zoom fica na faixa sob o mapa |
| Cenários e quadros | Corrigido | Desfazer e o botão da instalação na tabela têm ao menos 24 px no computador e 44 px em tela de toque |

**Medição.** Quatorze estados em doze tamanhos: 1920×1080, 1440×810, 1366×768, 1280×800, 1280×720, 1251×741, 1250×810, 1024×768, 1024×500, 821×768, 390×844 e 320×700. Também com toque simulado, a 1366×1024 e 1024×768. Os estados são mapa neutro, Temas aberto com e sem camadas (acima de 820 px), uma e duas camadas, instalações, comparação, Análise, tabela de países e de instalações, aviso com Desfazer e mapa ampliado com falha no detalhe, sozinho, com Análise e na comparação. Roteiro automático no Chrome sem janela, fora do repositório, com dados fictícios.

- Acima de 820 px, nenhum território fica sob cartões, zoom ou ferramentas na vista mundial, salvo sob o painel de Temas. Com o mapa ampliado, o aviso de detalhe ainda aparece sobre ele.
- Com camada ativa, o mapa fica menor. A largura passa de 1174 para 1056 px a 1440×810 (−10%), de 1094 para 982 px a 1366×768 (−10%), de 1042 para 867 px a 1251×741 (−17%) e de 1155 para 896 px a 1280×800 (−22%).
- Com Temas aberto, a barra de zoom some e sai da ordem do teclado, porque o painel a cobriria em várias janelas.
- Sem rolagem lateral, sem controles sobre a orientação ou o crédito do mapa e sem alvo menor que 24 px no computador ou 44 px no celular. Em tablet acima de 820 px, Mapa e Tabela têm 34 px de altura, e outros botões do topo, como Temas e Ajuda, 42 px, como antes.
- No celular, o seletor e o botão de ampliar continuam sobre o mapa. Conforme o estado da vista, cobrem o norte do Canadá e da Groenlândia a 390×844 e, a 320×700, também partes da Rússia e dos Estados Unidos. O critério trata da posição no computador.

**Janela larga e baixa (PR 137).** Dez tamanhos, de 1920×561 a 1024×768, em seis estados: duas camadas, uma, pontos, Análise, Tabela e neutro. Nenhum cartão fica sobre o mapa, as ferramentas ou a faixa inferior. Duas camadas cabem sem rolagem desde 561 px de altura. Com os três estados ocasionais nos dois cartões, a coluna rola em janelas de até cerca de 700 px.

A demonstração não tem os três estados acrescentados. Eles foram vistos numa cópia de teste e estão em `tests/ui-legend.test.mjs`. A amostra de "abaixo do limiar" tinha as linhas inclinadas ao contrário do mapa e foi corrigida. Alto contraste e modo foco foram vistos a 1440×810 com duas camadas, sem medição. Os padrões para daltonismo não foram conferidos de novo. Uma revisão por agente sem o contexto de quem escreveu apontou a barra coberta por Temas e a perda maior a 1280×800. Ela não vale como revisão humana. Celular real e leitor de tela continuam na #14. Conferência feita com assistência do Claude.

## Teste em iPhone · 23/12/2026 (#14)

Feito pelo responsável no próprio aparelho, com Safari 27.2, sobre a `main` 85e633b, por um acesso temporário na rede local e só com dados fictícios. Os resultados são o relato dele. O registro do servidor confirma os acessos do iPhone à abertura e à falha provocada.

| Parte | Resultado | Observação |
|---|---|---|
| Abrir a página, com o aparelho em pé e deitado | Funcionou | |
| Tocar em país, ampliar, arrastar e voltar ao mundo | Funcionou | A pinça amplia a janela inteira, e não só o mapa |
| Cruzar dois temas, comparar etapas e usar a tabela | Funcionou | O Safari amplia a página ao tocar na busca, o teclado cobre o que se precisa ver, e a gaveta não acompanha o dedo, só responde a toques nos botões |
| Falha ao carregar o mapa detalhado | Funcionou | O aviso apareceu, e "Tentar novamente" recuperou o detalhe |
| Leitor de tela (VoiceOver) | Pendente | Roteiro preparado, sem resultado registrado |

As três primeiras partes usaram a versão portátil. A falha usou a versão web da demonstração (`npm run build`), com o mapa detalhado em arquivo separado, em uma cópia temporária: a primeira resposta do mapa detalhado era recusada de propósito, e a página recebeu um cálculo próprio de resumo, porque o Safari não oferece o dele sem HTTPS. A ligação da página web aos dados (#135, da #87), incorporada depois, não foi testada no aparelho.

Os incômodos estão na #138. Registro com assistência do Claude.

## Pendências registradas em 22/12/2026

- [x] Aceite visual do responsável (22/12/2026).
- [x] Revisão dos textos dos cards e de Sobre, aprovados em 23/12/2026 e integrados à página.
- [x] Teste em celular real, em iPhone (#14).
- [x] Teste com leitor de tela (#14). **Atualização de 31/12/2026:** o responsável testou com o VoiceOver, no Safari do iPhone, a demonstração em `d70526a`, com a camada Algodão. Mapa, tabela, ficha e abas da gaveta funcionaram. Os refinamentos ficaram na #181. A linha "Pendente" do quadro acima é o registro da época.
- [x] Painel com mais de um padrão para daltonismo e os três momentos de movimento da DDR-004 (#101 e #112).
- [x] Fontes aplicadas e tema só claro ([DDR-022](DESIGN-DECISIONS.md)). O botão de tema já havia saído na DDR-021.
- [x] Aceite visual da tipografia pelo responsável, em 23/12/2026 ([capturas](wireframes/tipografia-ddr-022/README.md)).
- [x] Nome por extenso dos países que a demonstração mostra só pelo código, como ALB (#99).
- [ ] Leitura dos pacotes científicos, que depende da #74.
