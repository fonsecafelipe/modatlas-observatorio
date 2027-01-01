# Base da nova interface: especificação

**Data:** 22/12/2026
**Situação:** aprovada pelo responsável em 22/12/2026. Nada foi implementado. Planos: [interface](../plans/2026-12-22-base-interface.md) e [conferência na entrada](../plans/2026-12-22-conferencia-entrada.md).
**Issues:** #11 do repositório anterior, #12, #41 e #47
**Direção visual:** [Atlas vivo](../../wireframes/direcao-visual-autoral/README.md), DDR-021

## 1. Objetivo

Deixar a interface segura, dividida em partes e com a aparência aprovada, para que a #12, a #13 e a #14 possam avançar em paralelo. Valores, normalização das escalas, regras de estado e funções existentes não mudam.

### Fora do escopo

- Faixas discretas de cor no mapa, novo seletor de temas, gaveta do celular e tabela: #12.
- Conteúdo novo de Aprender e Sobre: #13.
- Painel com mais de um padrão para daltonismo, celular real e leitor de tela: #14.
- Extração dos textos para tradução: #15, depois da #12 e da #13.
- Tema escuro e fonte livre: [decisão pendente 21](../../PENDING-DECISIONS.md).
- Dados reais, publicação e mudança do contrato 0.1.0.

## 2. Entregas e ordem

| PR | Entrega | Depende de | Arquivos próprios |
|---|---|---|---|
| 0 | Restauração da correção do link malformado, do teste e das linhas de documentação do PR #48, desfeitos no merge do PR #51 | `main` | `src/state.mjs`, `tests/state.test.mjs`, `README.md`, `docs/BACKLOG.md` |
| 1 | Proteção da saída | PR 0 no `main` | `src/html.mjs`, `src/app.js`, `src/index.template.html`, `scripts/render.mjs`, teste novo |
| 2 | Divisão do `app.js` | PR 1 no `main` | `src/ui/*.mjs`, `src/app.js`, `src/runtime-refinements.js`, `scripts/render.mjs`, testes novos |
| 3 | Cores e cabeçalho | PR 2 e PR #61 no `main` | `src/styles.css`, `src/app.css`, `src/legend-scale.mjs`, `src/index.template.html`, `src/ui/` só no botão de tema e nas hachuras, e testes da escala |
| 4 | Conferência na entrada | `main` | `src/package-identity.mjs`, `src/package-validation.mjs`, `src/publication-gate.mjs`, seus testes, `docs/DATA-VALIDATION.md` |

O PR 0 foi incluído ao escrever o plano, quando a comparação das páginas mostrou que `?layers=%25` voltou a impedir a abertura. Um subagente faz os PRs 0 a 3, um de cada vez. Outro faz o PR 4 ao mesmo tempo. As duas frentes não têm arquivos em comum.

## 3. PR 1: proteção da saída

Hoje, `src/app.js` tem 28 linhas que atribuem `innerHTML`, a maior parte com textos dos dados inseridos sem tratamento. `escapeAttr` aparece em poucos pontos.

**`src/html.mjs`** exporta:

- `html`, função de modelo que devolve um objeto `SafeHtml`. Cada valor inserido é tratado assim: `SafeHtml` entra como está; lista é percorrida item a item; `null`, `undefined` e `false` viram texto vazio; o resto tem `&`, `<`, `>`, `"` e `'` escapados.
- `raw(texto)`, para marcação constante escrita no próprio código. Nunca recebe texto dos dados.
- `safeUrl(valor)`, que devolve o endereço `http` ou `https` válido, ou `null`.

**Regras de uso**

- Toda marcação com valor inserido usa `html`. Trechos compostos ficam em lista, sem `.join('')`. Um `join` esquecido aparece como marcação visível na tela, e não como brecha.
- Todo atributo com valor inserido fica entre aspas.
- `sourceLink` usa `safeUrl`. Sem endereço válido, mostra só o nome da fonte, sem link.
- `escapeAttr` deixa de existir.

**Página**

- Descrição em `<meta name="description">`: "Observatório para ensino e pesquisa em Moda. Demonstração com dados fictícios."
- Um aviso, presente no HTML e visível desde o início, diz: "O mapa não carregou. Recarregue a página ou use um navegador atualizado." A inicialização o oculta como último passo. Ele cobre o JavaScript desligado e o erro na carga.

**Testes**

- `html`: os cinco caracteres, listas, valores vazios, `SafeHtml` aninhado e número zero, que deve aparecer.
- `safeUrl`: `javascript:`, `data:`, endereço relativo, espaço, texto vazio e `null` recusados; `http` e `https` aceitos.
- Verificação do código: nenhum texto com marcação e `${` fora de `html`, e nenhum `raw` com argumento variável.
- No navegador: uma cópia temporária dos dados fictícios recebe, em cada campo de texto exibido, uma marcação que tentaria executar código. Nada executa, e o texto aparece literal no catálogo, na legenda, na análise, nas fichas, na dica e nos rótulos do mapa.

## 4. PR 2: divisão do `app.js`

### Módulos em `src/ui/`

| Módulo | Responsabilidade | Funções de hoje, como referência |
|---|---|---|
| `store.mjs` | Estado da vista, camadas visíveis, aviso de mudança e endereço | `commitState`, `syncUrl`, `primaryContext`, `visibleContexts` |
| `format.mjs` | Números, unidades e nomes dos estados do dado | `fmtNumber`, `displayValue`, `unitValue` |
| `sources.mjs` | Fontes, glossário, visibilidade e comparabilidade | `sourceLink`, `glossaryTerm`, `comparabilityHtml` |
| `catalog.mjs` | Catálogo, etapas, camadas ativas e barra de ferramentas | `renderResources`, `renderStages`, `renderToolbarState` |
| `map.mjs` | Pintura, segunda camada, pontos, comparação e destaque | `renderMaps`, `paintMapInstance`, `paintOverlay` |
| `legend.mjs` | Legendas e chave de escala | `renderLegend`, `rampBlock`, `patternBlock` |
| `analysis.mjs` | Cartões e ordenação de países | `renderAnalysis`, `analysisCard`, `rankRow` |
| `inspect.mjs` | Fichas de país, de indicador e de instalação, e diálogos | `openCountry`, `renderLayerInfo`, `openIndustrialSite` |
| `tooltip.mjs` | Dica do mapa | `showTooltip`, `placeTooltip` |
| `main.mjs` | Inicialização, eventos e ordem de desenho | `renderAll` e os ouvintes de eventos |

O plano pode ajustar a posição de uma função, sem criar dependência circular. `runtime-refinements.js` passa para `map.mjs` e `catalog.mjs`, com o mesmo comportamento.

### Regras

- Só `store.mjs` guarda e altera o estado compartilhado. Os outros módulos leem por funções e pedem mudanças por funções.
- `store.mjs` não importa módulos de desenho. `main.mjs` se inscreve para redesenhar quando o estado muda.
- Nenhum módulo acessa a página ao ser importado. O acesso ocorre em funções chamadas por `main.mjs`, o que permite importar os módulos nos testes em Node.
- Não há ciclo de importação.

### Build

- A página continua sendo um arquivo único, sem dependências novas.
- `scripts/render.mjs` recebe uma lista ordenada de módulos, retira `import` e `export` e reúne tudo dentro de uma única função. Assim, nomes como `status` não atingem o objeto global do navegador.
- O build falha, com o nome do arquivo, quando: dois módulos declaram o mesmo nome no nível principal; um módulo importa outro que vem depois na lista ou está fora dela; há importação com nome trocado (`as`), padrão, dinâmica ou de pacote; ou sobra `import` ou `export` na saída.
- Todos os módulos entram no resumo de arquivos conferido pela barreira de publicação.

### Prova de que nada mudou

Antes e depois da divisão, um roteiro no navegador grava o conteúdo da página já desenhada em doze estados, em 1440 × 810, 1024 × 768, 390 × 844 e 320 × 700:

1. estado inicial;
2. outro tema;
3. escala relativa;
4. duas camadas;
5. comparação de etapas;
6. instalações em pontos;
7. ficha de país;
8. ficha do indicador;
9. ficha de instalação;
10. tema sem camada;
11. ajuda aberta;
12. link com parte inválida.

O conteúdo deve ser idêntico, sem erro no console. O HTML do arquivo muda, porque o código está organizado de outra forma; o que se compara é a página desenhada. O roteiro também confere foco, Esc e Enter no mapa. Resultados ficam no PR, e os arquivos intermediários, fora do repositório.

## 5. PR 3: cores e cabeçalho

**Interface.** As variáveis de `src/styles.css` recebem os valores do B3 e os ajustes do Atlas vivo: cabeçalho `#101f32`, ações `#185762`, seleção `#deeff0`, texto `#172635`, bordas, cantos e sombras. Componentes usam as variáveis, sem cor fixa nova.

**Mapa**

- `RAMP_STOPS` passa aos quatro tons aprovados, em posições iguais: `#c2d2ec` em 0, `#86a6d6` em 1/3, `#426eb0` em 2/3 e `#193e78` em 1.
- A escala segue contínua, com a mesma normalização. O estudo mostra quatro faixas, e adotá-las mudaria a leitura dos dados; a decisão fica para a #12.
- As linhas da segunda camada passam a `#63341b`, sempre com contorno claro `#ffffff`. O contorno é obrigatório: em cálculo de 22/12/2026, sem ele a menor diferença (ΔE OKLab) em escala de cinza é 0,09, no tom mais escuro, e as linhas somem. Com ele, a menor diferença é 31,6. Em visão típica, protanopia, deuteranopia e tritanopia, as linhas sozinhas já ficam entre 15,7 e 17,8.
- `--ramp`, no CSS, e `RAMP_STOPS` devem ter os mesmos valores. Um teste compara os dois.
- Mar `#e9edf3` e sem dado `#fdfdfd`. Zero, ausência e os demais estados mantêm padrões distintos.

**Cabeçalho.** Marca, subtítulo e navegação seguem o Atlas vivo, com os destinos atuais: Explorar, Aprender e Sobre. Não entra botão sem função, como o de idioma. O botão oculto de tema e seu código saem.

**Movimento.** Transições curtas em botões e painéis, sem animar a cor dos dados ao trocar de camada além do que já existe. Com pedido de menos movimento no sistema, não há deslocamento.

**Aceite**

- Texto com contraste mínimo de 4,5:1; contornos e foco, 3:1.
- Tons, linhas e estados distinguíveis em visão típica, protanopia, deuteranopia, tritanopia e escala de cinza. O critério para as linhas é o já usado em `src/app.css`: ΔE OKLab de pelo menos 14,5 sobre toda a escala, contando o contorno.
- Se um tom aprovado não cumprir o critério, o subagente para e traz a medida ao responsável. Não troca a cor por conta própria.
- Nos quatro tamanhos, sem corte nem rolagem lateral causados pela mudança. Problemas anteriores registrados na [FND-03](../../FND-03-BASELINE.md) são apontados, e não escondidos.
- Áreas de toque alteradas têm pelo menos 44 px no celular.

## 6. PR 4: conferência na entrada

- **`URL`:** `license_url` e `evidence_url`, quando preenchidos, devem ser endereços `http` ou `https` válidos em `rights.json`, tanto na raiz quanto nas edições.
- **`MARKUP`:** nenhum texto dos arquivos JSON do pacote pode conter etiqueta HTML, comentário HTML ou `<!doctype`. Aspas, `&`, `->`, `< 0,5` e `a < b` são aceitos.
- Os códigos entram no manual de erros. As mensagens trazem regra, arquivo e linha do registro, sem reproduzir o texto recusado.
- A função de endereço da barreira de publicação passa para `src/package-identity.mjs` e é usada pela barreira e pelo validador, sem mudar o resultado da barreira.
- O código fica nesse arquivo porque o CI copia uma lista fixa de arquivos da versão base. Um arquivo novo não existiria na base e quebraria a verificação do próprio PR.
- `safeUrl`, da interface, é separada, porque o código da página não carrega módulos do validador. Depois que os PRs 1 e 4 estiverem no `main`, o coordenador acrescenta um teste que passa a mesma lista de endereços pelas duas.
- Os esquemas e as edições existentes não mudam. Os 598 textos de exemplo já cumprem as regras.

## 7. Trabalho com subagentes

1. Cada PR tem worktree e branch próprios, criados do `main` atualizado.
2. O subagente lê esta especificação, escreve primeiro o teste e faz a mudança.
3. Outro subagente, que não escreveu o código, confere o PR contra a especificação e procura defeitos.
4. O coordenador repete os testes e as conferências no navegador antes de abrir o PR.
5. Só o coordenador edita `CHANGELOG.md`, `docs/ROADMAP.md`, `docs/BACKLOG.md`, `docs/PENDING-DECISIONS.md` e `docs/ARCHITECTURE.md`.
6. Ninguém toca em `docs/licensing/`, `docs/curation/` nem nos documentos de lacunas, em uso nas frentes da #7 e da #54.
7. O merge é do responsável. O PR seguinte da frente 1 espera o merge do anterior.

Cada PR exige `npm test`, `npm run validate`, `npm run build` e CI aprovados. Nesta máquina falta o PowerShell 7, e os testes de esquema são pulados; a prova completa do PR 4 é o CI.

## 8. Riscos

| Risco | Resposta |
|---|---|
| A divisão muda um comportamento sem aviso | Comparação da página desenhada em doze estados e quatro tamanhos |
| Texto dos dados escapa do tratamento | Escape por padrão, verificação do código e dados maliciosos no navegador |
| Linhas castanhas somem sobre o azul, como ocorre em escala de cinza sem contorno | Contorno obrigatório e conferência na tela, inclusive em países pequenos |
| Conflito com as frentes da #7 e da #54 | Áreas separadas e documentos comuns só com o coordenador |

## 9. Conclusão

A etapa termina com os quatro PRs no `main`, o teste comum de endereços e a documentação atualizada. A partir daí, a #12, a #13 e a #14 podem ser especificadas sobre os módulos novos.
