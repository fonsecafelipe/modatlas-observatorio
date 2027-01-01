# Auditoria de UX e direção visual — ModAtlas

**Data:** 21/12/2026  
**Base:** `main` no commit `ba8b931831c0ffd5e1f1ad1c559a7fed4c5e1129`  
**Estado:** diagnóstico e proposta de exploração, não direção de arte aprovada.  
**Atualização (21/12/2026):** o achado UX-01 desta auditoria foi confirmado no navegador e corrigido no PR #19. Os demais seguem como descritos na data da análise. Os identificadores UX-01 a UX-09 são desta auditoria e não correspondem às issues UX-01 e UX-02 de docs/BACKLOG.md.

## 1. Escopo e evidência

Avaliação heurística do HTML, CSS, interação, estado, estrutura dos dados artificiais, testes e design system. Consulta ao handoff histórico e a uma captura de 1440 × 810 somente para diagnóstico (não copiados para este repositório). O handoff explicitamente orienta que a interface antiga não seja adotada como referência de layout: preservar os requisitos, não a composição. Há 20 recursos e 27 camadas na baseline atual; a descrição histórica contém contagens anteriores, portanto não é usada como inventário atual.

Build concluído e suíte de 25 testes aprovada. A verificação visual da versão atual em navegador não foi possível nesta sessão: o servidor local não era acessível pelo navegador remoto e não havia executável Chromium funcional no ambiente de execução. Não foram conduzidos testes com usuários, leitores de tela ou simulação atual de daltonismo. A captura histórica não comprova o estado visual da baseline. Os resultados são classificados como **confirmado no código**, **observado na captura histórica** ou **a validar em renderização**.

## 2. O que define o produto

O Atlas permite pensar a materialidade da moda dataficada por meio da geografia da moda, infraestrutura digital e energia. Seu diferencial não é apenas identificar concentrações, mas permitir comparação territorial e consulta à proveniência, às limitações e às diferenças entre etapas, métricas e períodos.

### Jornadas prioritárias

| Intenção | Fluxo disponível | Critério do redesign |
|---|---|---|
| Explorar um recurso | Família → recurso → etapa → mapa | Recurso e etapa ativos inequívocos; menos deslocamento visual |
| Investigar uma cadeia | Recurso → trocar/comparar etapas | Geografia, legendas independentes e destaque sincronizado preservados |
| Cruzar materialidades | Ativar cruzamento → escolher secundária e etapa | Estado de adição explícito; distinguir cruzamento de comparação |
| Investigar território | Selecionar país → perfil transversal → voltar | Acesso alternativo ao clique direto; restauração de foco |
| Avaliar confiança | Legenda → ficha de camada → proveniência | Unidade, período, estado e cobertura próximos do dado; fonte acessível |
| Ensinar e compartilhar | Preparar vista → compartilhar seu estado | Link reproduz seleção sem expor dados; boa leitura projetada |

A comparação de etapas e o cruzamento de recursos são operações distintas. Não trocar automaticamente suas semânticas nem somar métricas incompatíveis. Manter as seis categorias de estado do dado, as escalas independentes, as instalações industriais e os casos sem polígono ou sem cobertura.

## 3. Diagnóstico

### Preservar

- O mapa como objeto de investigação, não decoração.
- A organização conceitual das três famílias, os recortes por etapa e o vínculo com a unidade/período.
- A identidade editorial em potencial: contraste entre serifa e sans, fundo claro, tratamento cartográfico autoral. Explorar novamente esses ingredientes, sem congelar o visual anterior.
- A legenda semântica, padrões além da cor, distinção entre valor zero e ausência de informação, consulta de fonte, perfil de país e concentração.
- As boas bases já implementadas: atualização de estado serializável, aria-live, rótulos de controles, retorno de foco, preferência por movimento reduzido, comparação com destaque vinculado, gavetas e padrão de sobreposição.

### Prioridades

| ID | Severidade | Achado / evidência | Ação |
|---|---|---|---|
| UX-01 | P0 | Aviso fictício entra como primeiro filho de .ws-tela, grade desktop de três linhas; aviso sem linha/coluna explícitas, nav com span integral mas sem linha explícita, demais linhas já ocupadas. Risco de posicionamento automático e linha implícita. Confirmado no código; efeito visual a validar. | Reservar lugar inequívoco para o aviso, jamais ocultá-lo ou torná-lo ambíguo; testar desktop/mobile. |
| UX-02 | P1 | Composição histórica distribui seleção à esquerda, comparação no rodapé, cruzamento à direita, escalas na legenda. O código atual continua usando zonas distintas. | Agrupar ações de análise em uma barra contextual junto da camada ativa. Manter as funções distintas e indicar número de camadas. |
| UX-03 | P1 | Grade fixa de referência, altura mínima de 720px, mapa e painéis com posicionamento absoluto em desktop (styles.css/app.css); captura histórica mostra mapa deslocado e título destacado. Risco de competição por área em telas pequenas, títulos longos e dupla camada. | Novo layout fluido em fluxo, mapa dimensionado pelo espaço real disponível. Validar as sobreposições e a área útil com painéis abertos. |
| UX-04 | P1 | Acesso a recursos por acordeões e destaques; país por mapa/ranking. Não há campo de busca dedicado na interface. Confirmado no código. | Busca por recurso e país, com resultados textuais, agrupamento e inclusão de territórios sem polígono quando suportado. |
| UX-05 | P1 | src/ui/map.mjs (antes, app.js) atribui tabindex=0 a cada país interativo na renderização coroplética. Grande número de paradas sequenciais antes dos painéis seguintes. Confirmado no código. | Testar navegação por grupo com foco gerenciado ou lista pesquisável equivalente; criar atalho para ignorar mapa sem remover acesso individual. |
| UX-06 | P1 | Contraste calculado de tokens: accent-ink #d42a41 sobre accent-soft #fee3e6 = 4,12:1; combinação efetivamente usada em .visibility-chip.is-caution. Contornos #9aa1a9 sobre mar = 2,16:1 e terra sem dado = 2,25:1 (não constituem por si só prova de falha de WCAG para todas as fronteiras). | Escurecer texto de cautela para ≥4,5:1; validar contorno, rampa, padrões e seleção por tarefa, não apenas por paleta. |
| UX-07 | P1 | A experiência móvel esconde navegação principal, usa gaveta de recursos, rodapé fixo, mapa de 62vh e etapas em rolagem horizontal. Confirmado no código. | Tornar seleção, etapa, legenda e análise essenciais alcançáveis sem múltiplos scrolls/gavetas; testar teclado móvel, zoom do navegador e orientação. |
| UX-08 | P2 | A captura histórica tem miniaturas de recurso e mapas de etapa; nesta base, mídia original e fontes binárias não foram migradas. | Não simular acervo indisponível. Explorar iconografia própria, recursos tipográficos e fontes licenciadas localmente após revisão. |
| UX-09 | P2 | Não há teste de renderização ou fluxo de navegador na suíte atual; testes exercitam contratos, dados e estado. | Acrescentar cobertura de interação e regressão visual privada, exclusivamente com dados artificiais. Não publicar screenshots/artefatos. |

Contrastes positivos calculados: ink-3 #5e6677 sobre papel #f8f8f7 = 5,42:1; sobre mar #e1ebf0 = 4,76:1; sobre rosa claro #fee3e6 = 4,76:1. A auditoria de contraste não certifica acessibilidade global. As afirmações históricas sobre simulação cromática no CSS deverão ser revalidadas.

## 4. Explorações a produzir

### A — Atlas editorial cartográfico (recomendação inicial)

Interface de pesquisa visual, como publicação acadêmica interativa: marca discreta, título contextual com serifa e camadas/indicadores em sans. Catálogo recolhível à esquerda; barra contextual de recurso, etapa e modo de análise; mapa amplo, legenda legível junto dele; painel de investigação lateral quando necessário; síntese e proveniência acessíveis sem disputar a área cartográfica. Em desktop, comparação lado a lado, sem reduzir legibilidade dos mapas; em celular, mapas empilhados e painéis em fluxo ou gaveta acessível.

### B — Mesa de investigação geográfica

Uma alternativa mais instrumental: catálogo compacto e uma coluna persistente para seleção, legenda, análise e fontes; área cartográfica única e flexível, com controles no topo. Facilita manipulação e comparação rápida em pesquisa, mas precisa evitar aparência de dashboard empresarial e reservar espaço adequado ao mapa. Em telas estreitas, painel alternável.

As duas explorações devem ter diferenças estruturais de hierarquia e organização, não apenas de cor. Sem mockups históricos reutilizados. Evitar cards redundantes, gradientes e adornos sem função. A decisão visual permanece aberta.

## 5. Entregas e validação

1. Wireframes das duas direções (desktop 1440 × 810 e mobile 390 × 844), para cenário de exploração simples, cruzamento, comparação de etapas e consulta de país/fonte.
2. Definir a direção; prototipar a composição selecionada incluindo estados indisponível, sem dado, zero, dado agregado, instalações industriais e erros de operação.
3. Validar renderização em 1440×810, 1366×768, 1024×768, 390×844 e 320px de largura, incluindo zoom de 200%, textos longos, dois mapas e painéis de contexto.
4. Validar teclado, foco, leitura dos estados, alvos de toque, contraste textual, protanopia/deuteranopia/tritanopia e escala de cinza; testar mapa e legenda como conjunto. Validar uso em projeção.
5. Consolidar tokens, tipografia, iconografia, componentes, regras de uso e testes. Alterar CSS de referência no design system quando aplicável, não editar diretamente o arquivo gerado.
6. Implementar em branch privada, manter testes aprovados e checar que nenhum dado científico ou ativo pendente foi adicionado.

**Fora desta sprint:** integração de dados reais, pedido de autorização a terceiros, publicação, decisão de licença final. O acervo científico continua separado. O aviso de demonstração permanece obrigatório; os dados fictícios nunca são evidência científica.

Referências internas de implementação: src/index.template.html, src/ui/, src/app.css, src/styles.css, src/state.mjs, src/legend-scale.mjs, design-systems/atlas-ds/styles.css, tests/, docs/REDESIGN.md.
