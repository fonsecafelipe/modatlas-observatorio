# UX-01 — Fluxos de navegação e interação

**Data:** 22/12/2026.  
**Situação:** regras de navegação aprovadas pelo mantenedor em 22/12/2026; não implementadas.  
**Issue:** #11 do repositório anterior.

Base: [taxonomia](INFORMATION-ARCHITECTURE.md), [sitemap aprovado](UX-SITEMAP.md), [cards de Aprender](LEARN-CARDS.md), [diagnóstico de lacunas](DATA-GAPS.md), [DDR](DESIGN-DECISIONS.md) e [regressões FND-03](FND-03-BASELINE.md).

A estrutura aprovada é Explorar (mapa neutro por padrão), Aprender (galeria e abertura direta de vistas) e Sobre (página documental com subseções). A troca entre ambientes preserva a vista de trabalho; retorno e reset são explícitos. Este documento traduz essa estrutura em jornadas e critérios observáveis, sem decidir composição visual, rotas, framework, persistência técnica, quantidade máxima de camadas ou novas fontes.

## 1. Modelo de estado e navegação

| Estado lógico | Conteúdo | Regra de comportamento |
|---|---|---|
| Ambiente | Explorar, Aprender ou Sobre; subseção/card de origem quando pertinente | Trocar ambiente não altera a investigação cartográfica. |
| Vista | IDs canônicos de tema/indicador/recorte, modo de composição, ordem, escala e legenda; contexto territorial se suportado pelo contrato | A primeira entrada sem configuração é neutra. Alterações explícitas produzem uma vista válida. URL/preset não herdam camadas alheias. |
| Inspeção | Território, instalação ou ficha, camada a que se refere, controle de origem | Transitória; abrir/fechar não altera a composição. Quando a entidade deixa de existir na vista, encerrar a inspeção com aviso e foco válido. |
| Descoberta | Busca, eixo, tema, recorte, posição no seletor | Transitória; cancelar não muda a vista. Uma busca pode encontrar tema por qualquer associação sem duplicar sua identidade. |
| Retorno editorial | Card de origem, posição da galeria e vista anterior ao preset (se existente) | Preservar separadamente a investigação anterior ao preset como ponto de retorno; editar preset não modifica o card original. |
| Disponibilidade | Disponível no demo, contextual sem camada, recorte bloqueado, futuro, falha de carga | Não é estado estatístico de um país. Falta de evidência ou acesso não significa zero. |

### Transições e precedência

- Entrada sem configuração nem vista de sessão: neutra. Link válido de vista ou abertura de card têm precedência sobre o estado residual da sessão; a configuração recebida deve ser restaurada deterministicamente.
- Navegação global ordinária (inclusive marca) alterna ambiente sem reset; Explorar recupera a última vista ativa. Voltar/avançar do navegador deve ter comportamento previsível; não criar entrada de histórico para cada movimento de foco, scroll ou hover.
- Aprender: ao abrir um preset, preservar separadamente a vista prévia como ponto de retorno, e abrir a vista do card limpa. Retornar ao card recupera sua posição e mantém a exploração feita a partir dele; oferecer ação distinta para retomar a vista prévia quando existente. Nova abertura de preset começa a partir da definição original; não fundir seleções. Limites e implementação do histórico serão detalhados em estados/componentes.
- Reset: ação nomeada (rótulo provisório “Limpar vista”) retorna ao mapa neutro e remove configurações e inspeções da vista ativa, sem apagar o histórico anterior, a investigação prévia preservada ou o idioma. Se houver risco de perda de investigação, comunicar o efeito antes da ação ou permitir desfazer; decidir mecanismo em especificação de componentes. Troca de ambiente, mudança de idioma e fechamento de painel não são reset.
- Preservação ordinária durante a sessão é requisito. Persistência depois de fechar/reabrir o aplicativo e serialização de inspeções/posição de mapa são decisões técnicas ainda abertas; links compartilhados conservam a configuração que anunciam, não dependem de estado local. CIT-02 detalhará versão, URL, citação e exportação.

## 2. F01 — Entrada neutra e descoberta

**Objetivo:** chegar a uma primeira representação admissível sem mapa temático pré-escolhido.

1. Abrir Explorar: mapa-base neutro, aviso de demo, acesso a Temas, Aprender e Sobre. Não exibir ranking, total ou legenda de um tema inexistente.
2. Abrir Temas. Pesquisar rótulo/alias/indicador ou navegar pelos eixos (Produção têxtil, Infraestrutura digital, Energia). Exibir disponibilidade; resultado canônico único e suas associações. Ex.: algodão.
3. Consultar tema, escolher indicador e recorte disponível. Se houver apenas uma opção admissível, propõe-se permitir acesso direto a ela com identificação da medida e recorte; múltiplos indicadores não são selecionados silenciosamente.
4. Confirmar/acionar a opção de visualização: carregar uma camada válida, legenda e metadados, com análise e tabela quando aplicável. Exibir unidade e período da camada demo; não confundir mapa vazio com carregamento ou indisponibilidade.
5. Voltar ao mapa com o contexto da seleção. Reabrir Temas para trocar ou acrescentar é ação explícita (F03).

**Alternativas:** busca sem resultados oferece limpeza de filtros e nova consulta; cancelar/fechar mantém a vista anterior. Erro ao carregar indica falha e permite tentar novamente, não ativa uma camada substituta nem remove uma vista anterior válida.

**Aceitação:** entrada neutra; busca e navegação por eixo levam à mesma identidade; seleção única produz apenas a camada escolhida; cancelar não muda a vista; teclado acessa controles e há foco de retorno.

## 3. F02 — Tema sem camada ou recorte indisponível

1. Em Temas, localizar Poliéster, Poliamida/nylon ou Fibras químicas (agregado).
2. Abrir a ficha de disponibilidade/contexto com motivo conhecido (ex.: recortes sem comparabilidade ou camada ainda inexistente). Acesso às notas, referências ou evidências não cartográficas apenas se disponíveis e autorizadas.
3. Não oferecer mapa falso, ranking, valor zero, preenchimento de lacuna ou habilitação automática de outra camada. Se já existir vista cartográfica, preservá-la, deixando claro que a ficha consultada não corresponde à camada ativa.
4. Retornar à lista/estado anterior ou selecionar outro tema. Quando implementado, tema futuro Silício deverá seguir o mesmo contrato; hoje integra o plano de pesquisa de [lacunas](DATA-GAPS.md), não o inventário de 20 temas.

**Aceitação:** temas sem mapa localizáveis e consultáveis sem induzir interpretação estatística; indisponibilidade de camada distinguida da de um valor territorial; retorno sem perda da vista. Fluxos e tempo são futuras capacidades (#17, #18), com explicação acessível, não controles que simulam resultados.

## 4. F03 — Compor, cruzar e comparar

**Cruzamento:** a partir de uma camada nacional (ex.: carvão), escolher adicionar outra (ex.: intensidade de carbono da eletricidade), buscar/selecionar recorte → validar admissibilidade → composição com cor e hachuras, legendas independentes, indicação inequívoca de medida, período e escala. Trocar escala/ordem ou remover secundária não altera arbitrariamente a outra camada. A mesma identidade não pode ser inserida duas vezes.

**Comparação de etapas:** selecionar tema com múltiplas etapas (ex.: lítio) → escolher comparar → selecionar etapas elegíveis → visualizar lado a lado, com identificação de cada medida, escopo, período, unidade e legenda → sair da comparação mantendo uma camada explicitamente identificada. Retornar automaticamente à camada primária anterior, se ainda válida, sem perder sua escala. Se tiver se tornado indisponível, informar o motivo e oferecer recuperação explícita, sem selecionar outra silenciosamente. Não transformar duas etapas em fluxo comercial, soma, razão ou causalidade.

**Incompatibilidades:** verificar tipos de visualização, recortes, estados e condições metodológicas. Camada pontual industrial não é total nacional, nem deve ser convertida em coroplético por conveniência; respeitar restrições existentes do demo. Se comparação espacial qualitativa for válida mas cálculo quantitativo não for, explicar os limites (por exemplo universos distintos de terras-raras). Se operação for inadmissível, manter vista original, informar motivo e alternativas; não ocultar limitações em tooltip exclusivo.

**Aceitação:** regressão da comparação e cruzamento testados na FND-03; escalas independentes; remoção inequívoca; incompatibilidade não destrói vista anterior; cobertura parcial, agregados e ausência não se confundem com zero; nenhuma decisão de teto definitivo de camadas. UX-02 (#12) define contratos de composição e testes científicos.

## 5. F04 — Inspeção de território, instalação e camada

1. Selecionar país pelo mapa ou busca/tabela equivalente; distinguir ausência de polígono de ausência de valor. Apresentar perfil da entidade e o estado do dado para cada camada ativa pertinente, com período, medida, fonte e limites.
2. Para instalação industrial, selecionar ponto ou item da lista; exibir natureza da medida (produção efetiva ou capacidade nominal), localização/precisão e fonte; não deduzir ranking ou total nacional.
3. Abrir ficha de indicador a partir da camada/legenda: definição, unidade, período, cobertura, proveniência, estado e limitações. Ações de evidência não alteram composição.
4. Fechar ou voltar: restaurar seleção, mapa e foco anterior quando válido; a troca explícita de camada invalida detalhes dependentes que já não se aplicam. Se entidade não possui valor em um recorte, mostrar estado correspondente, não inventar dado.

**Aceitação:** mesmo caminho de acesso por teclado, mapa e alternativa textual; camada primária/secundária identificadas em perfil; equivalência dos estados e sentido das medidas; nenhuma sobreposição bloqueia navegação de retorno. A11Y-01 e UX-02 detalham alternativas e testes.

## 6. F05 — Aprender → preset → exploração → retorno

1. Abrir Aprender sem perder a vista de Explorar. Galeria dos cinco cards de [LEARN-CARDS.md](LEARN-CARDS.md); pergunta e contextualização visíveis; condução da aula progressiva, referências e limites acessíveis.
2. Abrir diretamente a vista do card: comparar algodão (produção/fiação), cobalto ou terras-raras (mineração/refino), ou cruzar petróleo/gás natural ou carvão/intensidade de carbono. Não reproduzir textos em arquivos divergentes.
3. Validar o preset; se válido, entrar em Explorar com configuração independente e editável, com contexto de origem identificável e limites acessíveis. Se inválido/indisponível, manter possibilidade de voltar ao card, informar motivo e não substituir camada.
4. Alterar indicador, escala ou composição livremente; nada modifica o preset editorial. Os dados demo não respondem empiricamente às perguntas.
5. Acionar retorno ao card → voltar à posição correspondente da galeria. Pela navegação global, recuperar a vista ativa; conforme regra de retorno (§1), permitir retomar separadamente a investigação prévia sem misturá-la com o preset.

**Aceitação:** cinco presets restauráveis; contexto e tipo de operação preservados; exemplos didáticos e ausência de dado testados com cenários sintéticos controlados (o gerador atual não garante os países mencionados nos cards); posição e foco restaurados quando possível; nenhuma tela intermediária obrigatória, avaliação automática ou roteiro linear. Um sexto card, sobre a produção de poliéster, depende de dados e revisão editorial e não integra os cinco atuais.

## 7. F06 — Sobre, metodologia e proveniência

- Navegação global abre Sobre, com subseções documentais endereçáveis (observatório, teoria, metodologia, fontes, acessibilidade, desenvolvimento, citação/créditos/licenças). Navegação contextual de Explorar ou Aprender leva à seção pertinente, não redefine a vista.
- A ficha da camada registra sua proveniência específica; Sobre explica políticas e método gerais. Link de fonte aponta para referência verificada, com informação de escopo e restrição quando conhecida; referência externa não constitui autorização de uso.
- Retorno explícito ao contexto de origem ou navegação global a Explorar; leitura por teclado e foco na subseção. Links quebrados/indisponíveis informam a condição sem substituir a fonte.
- Distinguir citar software, vista e fontes (CIT-02). Exportação científica com legenda, período, unidade, fonte e versão pertence a CIT-03 (#121); as três ações ficam em um só botão (DDR-015).

**Aceitação:** acesso direto a subseções, retorno à mesma vista, fonte correta associada ao indicador, sem duplicação divergente de definições ou alegação de direitos liberados.

## 8. F07 — Compartilhar e restaurar vista

1. Com vista configurada, acionar Compartilhar; gerar estado serializável e feedback verificável de cópia (alternativa de seleção manual se clipboard falhar).
2. Abrir a URL em nova aba/sessão. Estado válido deve restaurar a configuração equivalente sem depender de uma vista preexistente.
3. Identificadores inválidos, desconhecidos, recorte incompatível ou versão indisponível: informar exatamente o que não pode ser restaurado, sem mapear automaticamente outro indicador. Restaurar apenas o subconjunto válido quando a semântica permanecer inequívoca, com aviso explícito e ação para editar ou iniciar vista neutra; caso contrário, neutro com erro contextual. Não apresentar restauração parcial como reprodução integral.
4. A URL neutra sem parâmetros abre neutro em nova sessão; navegação interna sem nova configuração conserva a vista. Ações de citação/exportação não substituem Compartilhar.

**Aceitação:** round-trip dos cinco presets e vista cruzada, link legado válido, parâmetro inválido, recorte indisponível, falha de cópia, estado neutro e retorno. Versão, períodos, compatibilidade, forma canônica e dados serializáveis serão aprofundados em CIT-02 (#16).

## 9. F08 — Percursos em viewport móvel e teclado

- Navegação global alcançável em viewport estreita; mapa continua contexto de Explorar. Abrir Temas, pesquisar, selecionar, retornar ao mapa; cancelar sem perder estado. Seletores, inspeções, análise e legenda não devem bloquear o retorno nem encobrir informação necessária.
- A ordem de leitura e tabulação acompanha as ações; Escape fecha a superfície transitória pertinente quando aplicável e devolve foco; se modal, manter foco dentro enquanto aberto. Sem depender de hover, gestos exclusivamente cartográficos ou cor isolada. Ações têm rótulo e feedback de estado.
- Comparar etapas e cruzar camadas com legendas completas e rótulos acessíveis; aceitar reflow sem cortes, preservar leitura equivalente pelo conteúdo não visual. Não decidir aqui se painel, gaveta ou outro componente.
- Acesso a Aprender/Sobre, retorno ao card/vista, reset e compartilhamento seguem as mesmas regras de desktop.

**Aceitação:** wireframes e testes posteriores em 1440×810, 1366×768, 1024×768, 390×844, 320×700 e zoom de 200%; evitar cabeçalho cortado, sobreposição com controles do mapa, rolagens aninhadas problemáticas e etapas/metadados truncados (FND-03). Avaliação de acessibilidade posterior (#14), não certificação.

## 10. Matriz de validação da especificação

| Jornada | Casos principais | Dependência |
|---|---|---|
| F01 | neutro, pesquisa, eixo, indicador único/múltiplo, cancelar e erro | #11, #14, #15 |
| F02 | tema sem camada, recorte bloqueado, futuro, ausência territorial | #11, #12, #8 |
| F03 | cruzar, comparar, escalas, remoção, incompatibilidade e saída | #12 |
| F04 | país com/sem dado, agregado/território fora do mapa, instalação, ficha e foco | #12, #14 |
| F05 | cinco presets, editar, retorno, preservar investigação anterior, indisponibilidade | #13, #14, #16 |
| F06 | subseção, fonte, retorno, citações distintas | #13, #16 |
| F07 | link válido/legado/inválido, restauração, copiar, reset | #16 |
| F08 | reflow, teclado, toque, navegação e retorno | #11, #14, #15 |

## 11. Decisões aprovadas pelo mantenedor (22/12/2026)

1. **Retorno ao abrir um card de Aprender:** preservar a investigação anterior separadamente do preset editável.
2. **Reset da exploração:** limpar somente a vista ativa, preservando o histórico.
3. **Saída da comparação de etapas:** recuperar automaticamente a camada primária anterior.
4. **Abertura de links parcialmente inválidos:** restaurar a parte válida quando inequívoca, com aviso explícito.

Próxima etapa: especificação de estados e componentes, wireframes A e B em desktop/mobile e avaliação da direção visual. Permanecem abertas sidebar permanente, modo foco, teto de camadas e implementação de persistência. Os fluxos são contratos comportamentais aprovados quanto às quatro decisões acima; os demais detalhes de interação seguem sujeitos à especificação e validação, não resultados de testes em uma interface já implementada.

**Transparência:** documento elaborado com assistência do ChatGPT, a partir das decisões expressas do mantenedor e da documentação interna. Nenhuma alteração de dados, textos editoriais, código, direitos ou publicação.
