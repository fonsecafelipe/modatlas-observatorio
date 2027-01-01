# UX-01 — Especificação funcional de componentes e estados

**Data:** 22/12/2026.  
**Situação:** quatro regras de interação aprovadas pelo mantenedor em 22/12/2026 (§7); não implementada. Os demais pontos marcados como proposta seguem sujeitos à avaliação dos wireframes.  
**Issue:** #11 do repositório anterior — UX-01.

Base: [taxonomia](INFORMATION-ARCHITECTURE.md), [sitemap](UX-SITEMAP.md), [fluxos aprovados](UX-FLOWS.md), [DDR-001 a DDR-019](DESIGN-DECISIONS.md), [auditoria e baseline](FND-03-BASELINE.md), [acessibilidade](ACCESSIBILITY.md) e [governança dos dados](DATA-GOVERNANCE.md). Este é um inventário funcional, não um design system visual, especificação CSS, nem escolha de framework. Tokens, anatomia visual definitiva e implementação de componentes dependem da direção escolhida nos wireframes A/B. Nenhum dado real ou fonte nova entra no demo.

## 1. Princípios e fronteiras

- Explorar é a entrada neutra, com o mapa como protagonista. Aprender e Sobre são ambientes de primeiro nível, não gavetas obrigatórias.
- Cada elemento informa, permite uma operação ou comunica seu estado. Evitar rótulos redundantes e ações concorrentes. O seletor único de Temas serve descoberta e composição contextual.
- Separar estado científico (camadas/recortes/modo/escala) de estado de navegação (ambiente/retorno/histórico), estado transitório (busca/inspeção/painel) e feedback (carregamento/erro). Uma entidade canônica tem um único ID; as associações a eixos não a duplicam.
- Componentes consomem contratos derivados de fonte única; não inferem disponibilidade, comparabilidade, ranking, denominador ou autorização localmente. Estado ausente, indisponível, não aplicável, erro de carga e zero reportado não são equivalentes.
- A lista abaixo é lógica: um componente pode aparecer como painel, seção, diálogo ou ação conforme composição e viewport. Não fixar sidebar, modais, direção de arte, breakpoint, paleta, tipografia, ícones, agrupamento final de ferramentas, teto de camadas ou formato de persistência.
- Aviso de demo inequívoco e acessível em todos os ambientes e artefatos gerados; não confundir representação de desenvolvimento com evidência empírica.

## 2. Inventário funcional e rastreabilidade

Os IDs Cxx identificam requisitos de documentação, não nomes obrigatórios de módulos, seletores DOM ou componentes de biblioteca. **P1** essencial aos wireframes UX-01; **P2** representar contrato/estado nos wireframes, implementar e validar na issue dependente; **F** futuro, sem ação simulada.

| ID | Componente / responsabilidade | Fluxos | Prioridade / issue |
|---|---|---|---|
| C01 | Navegação global, marca, retorno, idioma e ajuda | F01, F05, F06, F08 | P1 #11; idioma #15 |
| C02 | Workspace: mapa, contexto da vista e representação alternativa | F01–F05, F07, F08 | P1 #11; #12, #14 |
| C03 | Seletor Temas: busca/eixos/tema/indicador/recorte | F01–F03, F08 | P1 #11 |
| C04 | Ficha de disponibilidade e contexto (sem camada) | F02, F08 | P1 #11; #8 |
| C05 | Gerenciador de camadas e composição | F01, F03, F05, F07 | P1 #11; #12 |
| C06 | Comparação de etapas e controle de saída | F03, F05, F07 | P2 #12 |
| C07 | Legenda, estados de dado e escala por camada | F01, F03, F04, F08 | P2 #12 |
| C08 | Análise e tabela/resumo equivalente | F01, F03, F04, F08 | P2 #12, #14 |
| C09 | Inspeção territorial / busca por território | F04, F08 | P2 #12, #14 |
| C10 | Inspeção de instalação industrial | F04, F08 | P2 #12, #14 |
| C11 | Ficha de indicador e proveniência | F04, F06, F08 | P2 #12, #13 |
| C12 | Galeria e card de Aprender | F05, F08 | P1 #11; #13 |
| C13 | Sobre e navegação documental | F06, F08 | P1 #11; #13 |
| C14 | Ações da vista: compartilhar, limpar, citar, exportar | F05, F07, F08 | P1 #11; #16; exportar em #121 |
| C15 | Retorno a card e retomada de investigação anterior | F05, F08 | P1 #11; #13 |
| C16 | Feedback contextual, mensagens de restauração e recuperação | F01–F08 | P1 #11; #14 |
| C17 | Fluxos origem-destino / evolução temporal | F02 | F #17, #18 |

P1/P2 são escopo de representação e rastreabilidade, não mudança da ordem do backlog. Não entregar funcionalidade de outra issue apenas por aparecer no wireframe.

## 3. Contratos e anatomia mínima

### C01 — Navegação global
- Marca é acesso a Explorar, não reset. Destinos Explorar, Aprender, Sobre acessíveis em qualquer viewport, indicador de ambiente ativo e posicionamento consistente. Idioma com nomes nativos e rótulo atual; não usar bandeiras como idioma. Até 410 px o indicador estático PT sai do cabeçalho, para dar lugar ao botão Acessibilidade (PR #112). Ajuda contextual e acesso a documentação.
- Entrar por URL/preset não força passagem por outro ambiente. Alternar destinos conserva vista ativa e contexto anterior. Navegação por links semânticos, foco ao conteúdo principal quando muda de ambiente, acesso por teclado e alternativa não visual. Sem navegação escondida permanentemente em mobile.
- Estados: ambiente ativo/inativo, idioma disponível/indisponível (não simular tradução), menu aberto/fechado se houver, retorno contextual quando existir origem.

### C02 — Workspace cartográfico
- Em neutro: mapa-base sem coloração de indicador, ação Temas disponível e instrução breve de seleção; sem título de recurso, legenda/ranking falsos. Em vista configurada: tema, indicador/etapa, período, unidade, tipo de representação e identificação da(s) camada(s). Acesso a ficha e equivalentes não visuais.
- Em cruzamento: identificar cor e hachura, seus papéis, legendas e escalas. Em comparação: duas representações lado a lado em espaço suficiente; em viewport estreita permitir reflow mantendo correspondência e distinção dos recortes; não sobrepor duas etapas nem supor sincronização de viewport sem avaliar.
- Mapas pontuais apresentam natureza da evidência e precisão, não coroplético nacional. Seleção territorial/industrial deve ter caminho via busca/texto/tabela; tooltip é complemento, nunca único acesso. Se mapa falhar preservar metadados e alternativa quando disponíveis, com mensagem de falha.
- Estados: neutro, simples, cruzado, comparado, pontual, carregando, falha, restauração parcial (mensagem). Menções a períodos, unidades, recortes ou cobertura devem vir do contrato do dado.

### C03 — Seletor Temas
- Entrada por ação Temas ou ação de adicionar/trocar camada; título/mensagem deve distinguir intenção (primeira, substituição ou adicional). Busca por tema, alias localizado e indicador; navegação por eixo Produção têxtil / Infraestrutura digital / Energia. Resultado canônico por tema com associações relevantes; não duplicar a entidade na busca nem somar estatísticas de eixo.
- Hierarquia de descoberta: tema → indicador/etapa → recorte disponível → visualização admissível. Preservar os IDs do schema. Mostrar unidade, período e tipo de representação na opção antes de confirmar; se houver uma única opção admissível, seleção direta com identificação explícita (DDR-019). Múltiplas opções não selecionadas silenciosamente.
- Proposta: busca sem filtro consulta todos os eixos; combinar texto e eixo quando explicitamente selecionado; limpeza de texto não limpa a vista; sem resultados permitir remover filtro/alterar consulta. Disponibilidade visível antes da seleção. Tema que já está ativo é identificável; tentar duplicar não modifica estado, oferece editar a camada existente.
- A seleção confirmada aplica a intenção, fecha o seletor ou devolve foco ao mapa/controle ativo (composição a testar). Cancelar/fechar preserva vista, nenhuma ação de hover altera camada. Pesquisa e posição podem ser mantidas durante a sessão.
- Buscar tema sem camada abre C04 (não desabilitar sua consulta). Selecionar recorte inadmissível informa porquê antes de qualquer commit. Estados: descoberta inicial, resultados, nenhum resultado, expansão de tema, ativo, indisponível, carregando/falha. Teclado com ordem previsível, campo rotulado e feedback de contagem contextual; não impor padrão ARIA complexo sem comportamento correspondente.

### C04 — Disponibilidade
- Ficha de tema sem mapa ou recorte bloqueado: título, motivo quando conhecido, contexto permitido, limites e fontes verificadas quando disponíveis. No demo, Poliéster, Poliamida/nylon e Fibras químicas (agregado) sem camada; Silício ainda é tema de pesquisa, não incluído automaticamente.
- Diferenciar “sem camada cartográfica”, “representação incompatível”, “acesso/reuso não confirmado”, “em pesquisa” e falha de carregamento. Não indicar direitos liberados se desconhecidos.
- Voltar ao seletor preservando contexto; se outra camada permanece no mapa, identificar separadamente a ficha e a camada ativa. Não exibir mapa, ranking ou valor numérico substituto. Acessar contexto é ação válida mesmo com cartografia indisponível.

### C05 — Camadas
- Lista da composição com tema, indicador, período, papel de cada camada, escala aplicável, ações nomeadas por camada (trocar indicador/recorte, remover, abrir ficha). Adicionar ou trocar abre C03 com intenção identificável. Estado neutro: ação de primeira seleção, sem “1/2” fictício. Duplicata canônica não é adicionada. Proposta: ordenação via ação explícita acessível, não somente arrastar; troca de papel revalida modo/legenda.
- Composição progressiva: seleção inicial cria uma camada. Cruzamento e comparação são operações diferentes, identificadas no controle e nos mapas. Só habilitar cruzamento admissível, não fundir métricas nem representar ponto industrial como total nacional.
- Remoção (DDR-019): ao remover secundária, manter primária com suas propriedades; ao remover primária em cruzamento, promover secundária válida, comunicar mudança; ao remover última camada, retornar a neutro (não apagar histórico). Substituição incompatível não descarta camada secundária silenciosamente: mostrar conflito e permitir decisão explícita. Teto de duas é limitação atual do demo; wireframes mostram uma e duas, não fixam teto de produto.
- Estados: zero/uma/duas (cenários de wireframe), ocupação vigente, seleção em andamento, conflito, indisponível. Mensagens devem nomear a operação e camada afetada.

### C06 — Comparação de etapas
- Controle indica tema comum, duas etapas distintas e elegíveis (definição, medida, período, unidade, cobertura e legenda por representação). Alterar uma etapa não troca a outra silenciosamente; quando cálculo quantitativo não for válido, mostrar limite sem impedir contraste espacial qualitativo admissível.
- Ao entrar: preservar configuração anterior, em particular camada primária e escala aprovadas para retorno. Se houver cruzamento ativo (DDR-019): comparação e cruzamento não coexistem visualmente; preservar configuração prévia e informar que a comparação suspende o cruzamento. Ao sair recuperar automaticamente a primária anterior, como DDR-018; retomar a secundária prévia apenas quando ainda admissível e com comunicação (DDR-019), sem confundir com camadas da comparação. Se primária indisponível, informar e oferecer recuperação explícita.
- Estados: comparação disponível, não elegível (ex.: um indicador só, ponto), em seleção, ativa, conflito, saída. Não inferir fluxo, soma, razão ou causalidade; não impor escala comum. Escalas individuais quando admissíveis são requisito #12, ainda não suportadas integralmente pelo estado atual.

### C07 — Legenda e escala
- Uma unidade lógica por camada/representação; título de indicador e recorte, período, unidade, classificação/normalização e intervalo efetivamente utilizado; marcas legíveis; chave de cor/hachura/pontos e estados. “Posição relativa” não é volume físico. Evitar legenda ambígua ao alternar entre camada primária e secundária; se houver texto compartilhado de estados, identificar contagens por camada.
- Escala absoluta/relativa quando válida para o recorte; seletor afeta somente sua camada. Para mapa de pontos, chave de natureza de medida e precisão; não oferecer escala nacional incompatível.
- Estados: neutro (sem legenda temática), simples, cruzado, comparação, ponto, restrição de escala, carregamento/falha. Legenda acessível em texto, próxima à vista, sem corte ou rolagem bidimensional obrigatória nos cenários previstos.

### C08 — Análise e equivalente não visual
- Resumo e tabela orientados ao recorte, com cabeçalhos de indicador/unidade/período e estado do valor, ordenação e busca quando aplicável; acesso por território fora do mapa se houver registro consultável. Identificar cobertura e universo do ranking. Não imputar valores, redistribuir agregados, nem apresentar total/concentração se denominador não for compatível. Ranking parcial identificado.
- Para pontos: contagens de instalações, localizações e medidas documentadas, não soma de produção/capacidade nem ranking nacional. Sem camada: sem análise temática. Tabela/resumo são equivalentes de acesso à evidência, não dados adicionais.
- Estados: normal, sem valores elegíveis, parcial, não aplicável, falha. Não ocultar toda a alternativa textual por depender de gesto de mapa.

### C09, C10, C11 — Inspeções
| Componente | Campos mínimos | Operação / estados |
|---|---|---|
| C09 território | Nome/ID territorial; estado e valor, unidade, período e fonte por camada ativa; entradas fora do polígono distinguíveis | Abrir por mapa, busca, tabela ou ranking; consultar sem polígono quando houver evidência; fechar e restaurar foco; sem valor, parcial, múltiplas camadas, falha |
| C10 instalação | Nome/ID e localização; precisão (instalação/localidade), natureza e unidade de cada medida, período e fonte por medida/localização | Abrir por marcador ou lista; não confundir produção e capacidade; fechar/restaurar foco; estado de precisão aproximada e medida indisponível |
| C11 indicador | Definição, tipo de etapa, recorte, unidade, período, cobertura, fonte/versão, método, proveniência, limitações e acesso/direitos conhecidos | Identificar camada alvo; abrir por legenda/ação de camada; link às seções pertinentes de Sobre; estado parcial/desconhecido explícito; não reproduzir fonte divergente |
- Inspeção transitória não modifica composição. Se entidade perde relação com camada ativa, encerrar ou atualizar explicitamente com aviso; não deixar ficha obsoleta. Quando abertura for modal, foco inicial, contenção de foco, Escape e restauração; painel não modal não deve simular modal ou bloquear mapa inadvertidamente.

### C12 — Aprender
- Galeria dos cinco cards na fonte única [LEARN-CARDS.md](LEARN-CARDS.md). Card fechado com gravura, pergunta e linha. A pergunta é o botão que abre a contextualização, a ação “Abrir vista”, a condução em aula, os limites e as referências. Abrir um card não fecha outro. Com convite a explorar outra vista. Sem copiar conteúdos divergentes, números, respostas pré-computadas ou fluxo pedagógico obrigatório.
- Vista direta e editável, sem herdar outras camadas. Indicar origem após abertura (C15). Em preset indisponível, informar motivo e preservar retorno ao card; não abrir indicador diferente silenciosamente. Cenários sintéticos controlados para testar países citados, sem transformar demo em evidência empírica.
- Estados: card normal, conteúdo expandido/recolhido, preset indisponível/falha. Galeria mantém posição e foco quando possível. Poliéster adicional sujeito a EDU-01 e dados, não pronto.

### C13 — Sobre
- Duas páginas documentais, com índice e endereço por seção: Sobre (`#sobre`), com observatório, fundamentação teórica, metodologia e limites, fontes, acessibilidade, desenvolvimento e transparência, autoria e citação; e Licenças e privacidade (`#licencas`), com código, textos e dados, mapa e limites territoriais, nomes de países, fontes tipográficas, uso dos dados e privacidade. A segunda é aberta por Sobre, no índice e no rodapé, e não tem item na navegação. No computador, o índice fica ao lado e marca a seção em leitura; no celular, fica no alto. Direção escolhida pelo responsável em 31/12/2026.
- Estado de subseção atual, link direto, fonte externa indisponível/erro. Navegação global e local não são concorrentes; ler e navegar por teclado, títulos hierárquicos coerentes, sem repetir fichas específicas de indicador.

### C14 — Ações da vista
| Ação | Condição e feedback |
|---|---|
| Compartilhar | Vista reproduzível (incluindo neutra se suportada pelo contrato final); gerar URL da vista efetiva, confirmar cópia apenas se ocorreu, oferecer seleção manual ao falhar; mensagem explícita de restauração parcial, sem reivindicar reprodução integral |
| Limpar vista (rótulo provisório) | Vista não neutra; retorna ao neutro só na vista ativa. Preserva histórico/investigação anterior/idioma; “Desfazer” como ação explícita após o reset, navegável por teclado, sem confirmação modal prévia (DDR-019) |
| Citar | Separar software, vista e fontes; informar demo fictício; versão/período/recorte pertinentes. Se ausentes requisitos, informar indisponibilidade, não gerar citação enganosa |
| Exportar | PNG/SVG da vista sem interface, com legenda, unidades, períodos, fontes/versão e aviso demo; disponibilidade e falhas explícitas; validação #121 |
- O demo atual cita só o software, no painel "Compartilhar e citar". A exportação ainda não existe. Wireframes representam lugar/estado contextual, não promessa de funcionalidade. O agrupamento dessas ações em um só botão foi acordado na DDR-015. O modo foco (DDR-005) foi aceito em 23/12/2026 como preferência opcional do grupo de acessibilidade.
- Mensagens por operação: pronta/ocupada/sucesso/falha/indisponível (não anunciar sucesso sem resultado).

### C15 — Retorno editorial e histórico
- Identificar origem de preset, ação voltar ao card e ação distinta “Retomar investigação anterior” (rótulos de trabalho). Investigação anterior e exploração derivada do preset são estados distintos. Voltar ao card guarda exploração feita a partir dele e recupera posição quando possível; nav global Explorar recupera vista ativa. Reabrir card carrega definição original.
- Histórico preservado ao limpar vista. Proposta de escopo: pontos de retorno e transições de investigação explícitas na sessão, não histórico de cursor/hover nem coleção infinita de projetos; política de persistência após fechar aplicativo, estratégia de URL/histórico e limites técnicos ainda abertos. Reset não remove investigação prévia.
- Estados: sem origem, origem card, investigação anterior disponível/indisponível, retomada, vista limpa após reset. Não apresentar ação de retorno quando não há contexto correspondente.

### C16 — Feedback e recuperação
- Carregamento, erro, vazio, incompatibilidade, sucesso por ação, aviso persistente de semântica/indisponibilidade; mensagens breves com ação útil quando houver. Status de atualização sem deslocar foco; erros acionáveis junto ao controle; aviso de restauração parcial persistente até reconhecimento/edição, identificando componentes omitidos.
- URL inválida: preservar apenas parte semanticamente inequívoca de acordo com DDR-018; se nenhuma, neutro com motivo. Não escolher algodão como fallback. Decodificação malformada, parâmetros desconhecidos, escala inválida, modo incompatível e versões não disponíveis tratados como casos distintos; política definitiva #16. Não misturar com vista residual.
- Se a operação falhar antes do commit, manter última vista válida. Tentativa novamente ou cancelar. Erro de carregamento não vira estado estatístico e não remove automaticamente dados já válidos. Nunca anunciar “copiado” ou exportado antes de confirmação.

### C17 — Futuro
Fluxos e evolução temporal: registrar disponibilidade e informação acessível quando mencionados em contexto; não mostrar ação funcional simulada. As issues #17/#18 definirão representação, matriz, temporalidade e controles. Preservar arquitetura extensível sem prometer datas, dados, fenômenos ou UI específicos.

## 4. Matriz de estados para wireframes e validação

### Estado da vista e composição
| Cenário | Conteúdo disponível | Ações/resultado esperado |
|---|---|---|
| V0 entrada neutra | mapa-base, aviso demo, Temas | escolher tema; navegação global; sem ranking, legenda temática ou ficha de camada |
| V1 camada nacional | indicador, mapa, legenda, análise/tabela, ficha | trocar, adicionar/compare se válido, inspecionar, limpar/compartilhar |
| V2 cruzamento | duas camadas identificadas, legendas e escalas independentes | editar papel, escala, remover; operação inválida preserva configuração |
| V3 comparação | dois recortes/etapas distintos, metadados e limites | alterar etapa; sair restaura primária prévia |
| V4 instalação | pontos e chave de precisão/medida, lista/inspeção | selecionar instalação, ficha, limpar; sem ranking nacional |
| V5 ficha contextual sem mapa | disponibilidade e contexto; vista prévia permanece se existente | retornar/consultar, sem visualização fictícia |
| V6 erro de carga | último estado válido ou neutro, aviso | tentar novamente/cancelar, não substituir camada |
| V7 link parcial | subconjunto semanticamente válido, lista de omissões e aviso | editar ou limpar; não indicar restauração integral |
| V8 preset editado | configuração independente, origem e eventual investigação anterior | editar, retornar ao card, retomar investigação prévia |
| V9 reset | vista neutra + histórico preservado | desfazer, nova investigação |
| V10 busca sem resultado | texto/filtros e mensagem | limpar/editar busca, cancelar, sem alterar mapa |

V5, V6, V7, V8, V9 e V10 são condições/overlays lógicos, não modos mutuamente exclusivos; podem coexistir com uma vista válida. Ex.: V2 + V5 consulta tema indisponível mantendo duas camadas ativas.

### Disponibilidade não é estado de valor
| Natureza | Estados / comunicação |
|---|---|
| Disponibilidade de capacidade/tema/recorte | disponível no demo; contextual sem mapa; incompatível/indisponível com motivo; futuro; falha de carga |
| Observação territorial | `reported` (com valor), `reported_zero` (zero reportado), `below_reporting_threshold` (abaixo do limiar), `not_separately_reported` (não reportado separadamente/agregado quando indicado), `not_available` (sem dado), `not_applicable` (não aplicável) |
| Direito e acesso | condição de fonte/redistribuição verificada, condicionada, desconhecida ou restrita conforme governança; acesso público não autoriza uso |
| Ação/interface | neutro, disponível, selecionado, aberto/fechado quando aplicável, ocupado, indisponível com explicação, sucesso ou falha |

Não associar categoria visual definitiva (cor, padrão ou ícone) nesta etapa. Toda codificação cartográfica combina pistas identificáveis e alternativa textual. Evitar rótulo “sem dado” para não aplicável, zero ou agregado. A palavra “zero” só para valor explicitamente reportado.

## 5. Contratos de integração e regressões observadas

Leitura de `src/state.mjs`, `src/index.template.html`, `src/app.js` (dividido depois em `src/ui/`), `src/logic.mjs`, `src/visibility.mjs` na main; FND-03 fornece evidência histórica de execução. O quadro não afirma testes novos ou conformidade.

| Evidência na baseline | Alteração a especificar/validar |
|---|---|
| `createInitialAtlasState` escolhe recurso padrão; `removeLayer` não retira última primária | representar zero camadas, limpar vista e remover última sem quebrar renderização; evitar chamadas que pressupõem contexto primário |
| `setPrimaryResource` escolhe primeira etapa e retém secundária ou a remove ao trocar para ponto; `addSecondaryLayer` limita duas e não trata identidade duplicada explicitamente | seletor com intenção/recorte explícito, transição validada e não destrutiva; deduplicar e comunicar incompatibilidade; deixar teto final aberto |
| `enterStageCompare` guarda estágio de comparação em separado; escalas na lista de camadas; `exitStageCompare` só apaga modo | contrato de retorno primário preservado, escalas por representação e estado de cruzamento suspenso a validar |
| `parseAtlasState` usa fallback temático, limita dois tokens, descarta inválidos, normaliza escala inválida e pode decodificar fora do bloco de captura | neutro por padrão, validação robusta e resultados estruturados (válido/parcial/inválido), falha inequívoca com mensagem, compatibilidade dos cinco presets; não substituir sem informar |
| Navegação por âncoras e catálogo `resourceRail`; `renderResources`, `renderStages`, `renderActiveLayers` | ambientes de nível superior, busca canônica e disponibilidade, foco/retorno e gerenciamento sem duplicar catálogo |
| `renderLegend`, `renderAnalysis`, `renderCountryProfile`, `renderLayerInfo`, `renderIndustrialSiteInspector` | preservar conteúdo científico, adicionar estados neutros/erros, leitura equivalente, identificação de camadas e reflow; não reescrever semântica em UI |
| `reportedEntries`, `concentration`, `resourceVisibilityProfile` e testes existentes | reutilizar lógica e verificar elegibilidade/denominador compatível antes de análise; distinguir visibilidade, direito e disponibilidade estrutural |
| `shareButton` e sincronização de URL; navegação mobile em `mobileDock` | share confiável, retorno/histórico e navegação global mobile acessível; citação nova em #16 e exportação em #121 |

Todo comportamento de estado requer testes unitários de transição (incluindo não mutação da vista anterior em falha), testes de integração do componente e validação manual no navegador. Reusar testes recuperados na FND-02; código de produção ainda não alterado.

## 6. Regras transversais e entregas de wireframe

- Uma hierarquia de títulos; nomes acessíveis para controles; ordem lógica e foco visível; status anunciado sem excesso; diálogo com retorno de foco e Escape quando aplicável. Não depender de hover ou cor; não converter cada polígono em parada de tabulação obrigatória para chegar às ferramentas, oferecer busca/tabela equivalente. Testar leitores de tela/teclado, toque, contraste e movimento reduzido na #14; não declarar conformidade.
- Localizar rótulos, aliases, unidades/formatos e mensagens sem alterar IDs; prever textos longos e expansão de idioma; preparar `zh-Hans` e `zh-Hant`, começando a tradução pelo simplificado (#15).
- Mapas, legendas, tabelas e metadados com espaço suficiente. Reflow a 1440×810, 1366×768, 1024×768, 390×844, 320×700 e zoom 200%; evitar cortes, rolagem aninhada problemática e áreas encobertas. Wireframes iniciais em 1440×810 e 390×844, validação dos demais após protótipo.
- A e B devem cumprir a mesma matriz funcional. **A** catálogo recolhível/acionado sob demanda, maior área cartográfica; **B** coluna persistente desktop, adaptada em mobile. Comparar visibilidade do mapa, descobribilidade de Temas, leitura de legenda, quantidade de ações para F01/F03/F05, retorno/foco, clareza de indisponibilidade e reflow. Nenhuma opção aprovada antecipadamente.
- Conjunto mínimo de quadros para cada direção: Explorar neutro; Temas aberto (busca e tema sem camada); vista única; cruzamento/comparação (quadros distintos); inspeção contextual; Aprender com card e retorno; Sobre com subseções. Em mobile, mostrar seleção, retorno ao mapa e acesso a Aprender/Sobre; verificar estados críticos (V0–V10), sem exigir um mockup separado por todo estado transitório se anotação suficiente.
- Métricas da avaliação: área relativa de mapa (sem threshold artificial), acesso e passos para tarefas, leitura sem truncamento, clareza de camada/medida/estado, continuidade do histórico, alternativas textuais. Avaliar as composições pelos resultados de tarefa, não apenas pela preferência estética.

## 7. Regras de interação aprovadas (22/12/2026)

O mantenedor aprovou as quatro regras abaixo, registradas na DDR-019. Elas complementam as da DDR-018 e orientam os wireframes A e B. As alternativas não adotadas ficam registradas para referência:

1. **Seleção:** aplicar imediatamente opção única admissível quando medida/recorte estiverem explícitos, sem confirmação extra; com múltiplas, permitir seleção deliberada do indicador/recorte. Alternativa não adotada: confirmar sempre.
2. **Remoção/alteração de camadas:** promover secundária válida ao remover primária; última camada removida volta a neutro; incompatibilidade ao trocar exige decisão explícita antes de descartar outra camada. Alternativa não adotada: solicitar escolha de camada a manter sempre que remover primária.
3. **Comparação com cruzamento anterior:** suspender cruzamento enquanto compara e retomar configuração prévia válida ao sair (primária automaticamente, secundária apenas admissível e informada). Alternativa não adotada: manter apenas primária após comparação, com secundária anterior recuperável pelo histórico.
4. **Reset:** oferecer “Desfazer” após limpar vista, sem confirmação modal extra para operação reversível. Alternativa não adotada: confirmação prévia. O reset nunca apaga o histórico aprovado.

A especificação não fixa design visual, painel/modal definitivo, modo foco, formato de histórico ou persistência fora da sessão. O teto é de duas camadas (DDR-008, decisão 10).

**Transparência:** proposta preparada com assistência do ChatGPT a partir dos fluxos aceitos, dos arquivos atuais do repositório e do relatório FND-03. Não foram produzidos wireframes, código de UI, dados, testes novos nem artefatos publicados nesta etapa.
