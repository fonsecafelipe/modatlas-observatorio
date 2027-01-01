# Registro de decisões de design (DDR)

Registro inicial consolidado de discussões anteriores. Decisão de produto não equivale a implementação ou validação. Cada DDR deverá evoluir com contexto, alternativas, justificativa, status, implementação e evidências de validação.

A situação das DDR-001 a DDR-015 foi definida pelo responsável em 21/12/2026; as DDR-016 a DDR-021 foram acordadas em 22/12/2026. Uma direção acordada orienta a especificação da Sprint 1. Uma direção proposta pode ser testada nos wireframes e só passa a valer depois de decisão.

| ID | Direção | Situação | Validação |
|---|---|---|---|
| DDR-001 | Mapa protagonista, neutro inicialmente; sem sidebar permanente | Acordada; ausência de sidebar permanente confirmada em 22/12/2026 pela DDR-020 | Pendente |
| DDR-002 | Divulgação progressiva; classificação no seletor aberto | Acordada | Pendente |
| DDR-003 | Cor e hachuras; legendas independentes | Acordada | Pendente |
| DDR-004 | Posições estáveis e baixa carga cognitiva. Movimento com momentos de destaque: transições curtas entre estados e três momentos marcantes (entrada do mapa, chegada do segundo tema e divisão na comparação), sem deixar a página lenta. Quem pede menos movimento no sistema continua atendido | Acordada; parte sobre movimento revista em 22/12/2026 | Pendente |
| DDR-005 | Modo foco | Acordada em 23/12/2026 | Pendente |
| DDR-006 | Seletor Temas pesquisável; IDs estáveis | Acordada | Pendente |
| DDR-007 | Aprender: perguntas abrem presets editáveis de Explorar | Acordada | Pendente |
| DDR-008 | Composição progressiva; uma camada inicial após seleção; no máximo duas camadas combinadas, teto definido em 23/12/2026 (decisão 10), a reavaliar após observação de uso | Acordada | Pendente |
| DDR-009 | Equivalentes não visuais: tabelas, resumos, busca, matriz origem-destino | Acordada | Pendente |
| DDR-010 | Fluxos e evolução temporal futuros: controles acessíveis, indisponibilidade explícita | Acordada | Pendente |
| DDR-011 | Internacionalização desde a arquitetura; nomes nativos, sem bandeiras | Acordada | Pendente |
| DDR-012 | Citação contextual de software, vista e fontes separadamente | Acordada | Pendente |
| DDR-013 | Estado reproduzível, períodos, versões de dados e software | Acordada | Pendente |
| DDR-014 | Exportação científica sem interface, com legenda, unidade, período, fontes e versão | Acordada | Pendente |
| DDR-015 | Compartilhar, citar e exportar em um só botão, "Compartilhar e citar", encurtado para "Compartilhar" onde faltar espaço; o painel traz copiar link, citar e baixar imagem ([CIT-02](CIT-02.md)) | Acordada em 23/12/2026 | Link e citação do software no painel (#16). Demais citações na #74 e imagem na #121 |
| DDR-016 | Eixo Produção têxtil; associação de temas a múltiplos eixos; manter temas sem camada com disponibilidade explícita ([especificação](INFORMATION-ARCHITECTURE.md)) | Acordada em 22/12/2026 | Pendente |
| DDR-017 | Entrada direta em Explorar neutro; Aprender em galeria com vistas diretas; Sobre documental por subseções; preservar vista ao alternar ambientes, retorno e reset explícitos ([sitemap](UX-SITEMAP.md)) | Acordada em 22/12/2026 | Pendente | 
| DDR-018 | Preservar investigação anterior separada de preset; reset só da vista ativa com histórico preservado; retornar automaticamente à camada primária anterior; restaurar parte inequívoca de link inválido com aviso ([fluxos](UX-FLOWS.md)) | Acordada em 22/12/2026 | Pendente |
| DDR-019 | Aplicar direto a opção única admissível; promover a camada secundária válida ao remover a primária, voltar ao neutro sem camadas e exigir decisão antes de descartar camada em troca incompatível; suspender o cruzamento durante a comparação e retomá-lo ao sair, se válido; limpar a vista sem confirmação, com “Desfazer” ([componentes](UX-COMPONENTS.md)) | Acordada em 22/12/2026 | Pendente |
| DDR-020 | Composição: no computador, mapa amplo com Temas em painel sob demanda (direção A); no celular, gaveta sempre presente com abas Temas, Legenda e Análise (direção B) ([wireframes](wireframes/ux-01/README.md)) | Acordada em 22/12/2026 | Pendente |
| DDR-021 | Direção visual “Atlas vivo”: composição do estudo B1 com as cores do B3, cabeçalho azul-noite, ações em petróleo, mapa em quatro tons de azul com hachuras castanhas e a família de ícones do estudo ([estudo e valores](wireframes/direcao-visual-autoral/README.md)). Fontes e tema definidos na DDR-022; o painel com mais de um padrão para daltonismo, pedido pelo responsável, não está no estudo e continua a fazer | Acordada em 22/12/2026 | Pendente |
| DDR-022 | Só tema claro no lançamento. Fontes de licença aberta por papel: WDXL Lubrifont no logo e nos títulos em chinês; Saira Condensed em títulos e subtítulos; Saira em parágrafos e textos de apoio; Saira Extra Condensed em rótulos apertados; Ubuntu Mono em números e legendas; Noto Sans SC no texto corrido em chinês. Embutir só os caracteres usados, com a licença de cada família (SIL OFL; Ubuntu Font Licence), respeitando nomes reservados | Acordada em 23/12/2026 (decisão 21) | Implementada com recortes e textos de licença ([fontes](../src/fonts/README.md)); o HTML de demonstração passou de 499 para 656 KiB. Aceite visual do responsável em 23/12/2026 |
| DDR-023 | Grupo de botões de acessibilidade na interface, com lugar próprio para os padrões para daltonismo, ao lado de recursos como modo foco (DDR-005) e alto contraste. A lista completa, a posição no computador e no celular e a duração das escolhas ficam para a especificação ([padrões atuais](UX-PADROES.md)). Implementado no PR #112, com o modo foco aceito na DDR-005 | Acordada em 23/12/2026 | Pendente |

A direção de arte está na DDR-021. A tradução para o chinês começa pelo simplificado (`zh-Hans`), com revisão por pessoa falante, e a arquitetura aceita também o tradicional (`zh-Hant`), decisão 11, de 23/12/2026. As citações usam módulo próprio, em ABNT ([decisão 12](CITATION-POLICY.md#formatação-das-citações--decisão-12)). Sonificação é hipótese futura de pesquisa. A conformidade WCAG 2.2 AA é meta, não certificação.
