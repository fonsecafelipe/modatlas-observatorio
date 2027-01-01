# FND-03 — Validação da baseline e especificação da Sprint 1

**Data:** 22/12/2026  
**Baseline avaliada:** `main`, commit 7d7d08f do repositório anterior.  
**Estado:** validação técnica e funcional concluída; Sprint 0A aceita pelo responsável em 22/12/2026, com ressalvas de layout encaminhadas à Sprint 1. Issue #6 do repositório anterior.

## 1. Evidências técnicas

A conexão Git direta falhou por resolução DNS. Foi reconstruída uma cópia isolada exclusivamente dos 59 blobs versionados nesse commit, obtidos pela API do GitHub. Cada arquivo foi validado com `git hash-object --no-filters` contra o SHA registrado. Nenhum arquivo do acervo histórico foi copiado, incluído nesta branch ou executado. Ambiente Windows, Node.js v26.15.0, npm 12.2.3. O CI usa Node.js 22 no Ubuntu.

| Verificação | Resultado |
|---|---|
| Integridade da cópia | 59/59 blobs conferidos |
| `npm run validate` | 7/7 aprovados |
| `npm test` | 108/108 aprovados (inclui os 7 acima), zero falhas ou skips |
| `npm run build` | Aprovado, duas execuções |
| Reprodutibilidade na mesma máquina | HTML com 500.595 bytes; hashes idênticos |
| SHA-256 | `08d8654cd895a92c644672173c8540bbfbbcd138963f8a7f189f9cb47a292cdf` |
| CI do commit | Run 31 (execução 50954660820) aprovado; validação, regressão, build e verificação de arquivos versionados |

O build e os testes não exigem instalação de dependências npm externas. O HTML gerado fica fora do Git. A reprodutibilidade verificada é byte a byte entre as duas execuções locais, não uma comparação entre os artefatos Windows e Ubuntu. O CI aprovou a existência do build e a ausência de alterações em arquivos rastreados.

Os testes recuperados na FND-02 exercitam comparabilidade, proveniência, visibilidade, integridade, estados de valor, cobertura, pontos industriais, BACI, escalas, estado e servidor. A validação do demo confirma 20 recursos, 27 camadas, origem fictícia, períodos/unidades explícitos, determinismo, aviso visível e scripts com sintaxe válida. Isso não certifica a correção científica do acervo real nem a conformidade da interface.

## 2. Auditoria funcional da interface

A avaliação anterior está em [UX-AUDITORIA.md](UX-AUDITORIA.md). O Chrome headless não iniciou (erro do Crashpad); o Edge headless abriu, mas a navegação normal para arquivo local e HTTP local excedeu o timeout. A tentativa de captura de tela também expirou.

Como diagnóstico complementar, o HTML exato gerado foi carregado no Edge em um documento `about:blank` via protocolo de depuração, sem modificar os arquivos. Na primeira renderização foram enumerados 20 recursos e 177 polígonos de país. O documento alternativo não tem origem HTTP adequada para `history.replaceState`; reinjeções no mesmo contexto também podem redeclarar constantes. Portanto, erros de história/recarga nesse procedimento **não são evidência de defeito da aplicação servida normalmente**.

Resultados do diagnóstico headless anterior (históricos; a validação manual posterior consta abaixo):

| Jornada | Evidência | Estado |
|---|---|---|
| Inicialização, catálogo e mapa | DOM renderizado, recurso Algodão e três etapas; aviso de demo presente | Parcialmente verificado |
| Preset de lítio, comparação de etapas | Interação alterou recurso/etapa e abriu/fechou segundo mapa | Evidência parcial |
| Cruzamento de camadas, escala independente e remoção | Estado testado na suíte; interação até a alteração da escala; restauração da URL inconclusiva por origem inadequada | Pendente no navegador HTTP |
| Ficha da camada | Abriu com métrica, período, unidade, cobertura e fonte sintética; fechamento acionado | Evidência parcial |
| Perfil de país e foco | Testes de estado; abertura por teclado inconclusiva por falha de history no ambiente | Pendente no navegador HTTP |
| Instalações industriais | Preset produziu marcador; restrição de cruzamento/comparação coberta por testes de estado | Pendente inspeção visual e diálogo |
| Mobile | Gaveta acionada; clique no preset não foi confirmado no diagnóstico | Pendente no navegador HTTP |
| Compartilhamento | Serializable/parse cobertos; servidor aceita parâmetros; cópia e restauração real da URL não comprovadas | Pendente no navegador HTTP |

O diagnóstico do DOM mediu a posição do aviso, navegação, mapa e legenda em 1440×810, 1366×768, 1024×768, 390×844 e 320×700 CSS px. Não foi encontrado overflow horizontal do documento nessas medições iniciais; a navegação principal ficou oculta nos dois tamanhos móveis. Isso não substitui screenshots nem inspeção de sobreposições, rolagem, teclado, foco e toque.

### Validação manual em Chrome — 22/12/2026

O responsável executou o checklist na baseline local, servida em `http://127.0.0.1:4173/`, e reportou **21/21 verificações aprovadas**. A captura enviada na conversa confirma a interface desktop, aviso de demonstração, mapa pontual de fibras celulósicas manufaturadas, legenda e análise da camada. O registro abaixo é o relato do mantenedor, não execução automatizada adicional.

| Grupo | Resultado | Verificações aprovadas |
|---|---:|---|
| Inicialização | 3/3 | Carregamento sem erros percebidos; aviso visível; mapa, cabeçalho, catálogo e legenda |
| Exploração e comparação | 7/7 | Seleção de algodão e etapas, lítio, entrada/saída da comparação, cruzamento, escalas independentes e remoção da camada secundária |
| Países e proveniência | 4/4 | Abertura e fechamento do perfil de país, ficha da camada, preset MMCF e clique em instalação |
| Compartilhamento | 4/4 | Configuração de duas camadas, copiar endereço, nova aba e restauração da configuração |
| Acessibilidade básica | 3/3 | Tab/Shift+Tab, Enter e Esc |

O teste manual em Chrome resolve as inconclusões funcionais do ambiente headless quanto ao uso normal da interface e à restauração da configuração compartilhada. Não comprova conformidade de acessibilidade nem confirma cada campo serializável isoladamente.

### Evidência visual responsiva e console — 22/12/2026

O responsável enviou cinco capturas no Chrome, na ordem do roteiro, e informou que não houve erros no console. As três primeiras mostram as dimensões no DevTools; as duas capturas móveis são associadas às dimensões solicitadas pela ordem de envio (sem cabeçalho do DevTools visível). Todas mostram a identificação de dados fictícios. A inspeção visual encontrou:

| Dimensão | Resultado visual | Achados e encaminhamento |
|---|---|---|
| 1440×810 | Aprovado para baseline | Mapa, catálogo, legenda, análise, etapas e navegação legíveis na captura. |
| 1366×768 | Com ressalva | Metadados da segunda etapa muito próximos da borda inferior e parcialmente fora do cartão; dimensionar conteúdo com altura variável (#11/#12). |
| 1024×768 | Com problemas | Subtítulo compete com o mapa, legenda recortada à direita, análise com barras de rolagem aninhadas e etapas cortadas/truncadas; reorganizar composição e pontos de quebra (#11/#12). |
| 390×844 | Com problemas | Legenda parcialmente encoberta pelo dock; catálogo exibido na captura longa e aparente competição com conteúdo editorial; organizar painéis em fluxo/gaveta acessível e reservar espaço para o dock (#11/#12/#14). |
| 320×700 | Com problemas | Ajuda cortada na borda direita, subtítulo compete com controles de mapa, legenda e etapas parcialmente encobertas ou cortadas; ajustar navegação, mapa, painéis, reflow e alvos de toque (#11/#12/#14). |

As capturas móveis são imagens longas; não demonstram sozinhas a sequência de abertura/fechamento da gaveta ou a interação de seleção em cada viewport. O recorte/encobrimento observado é um risco real de layout, mas a causa e extensão de cada sobreposição precisam ser verificadas em interação normal. Em 22/12/2026, o mantenedor confirmou que conseguiu selecionar outro recurso pelo catálogo mobile e retornar ao mapa. Não foi reportado erro de execução no console (relato do responsável; não foi fornecido log). Nenhum dos achados altera os 21 resultados funcionais aprovados em desktop.

Decisão aprovada pelo responsável em 22/12/2026: tratar esses achados de composição como critérios explícitos da Sprint 1, em vez de reconstruir preventivamente o layout que será substituído. Preservar todos os controles e conteúdos essenciais e verificar a utilização efetiva em telas pequenas; se houver bloqueio funcional móvel, registrar sua reprodução e decidir seu tratamento. Não declarar a baseline responsivamente aprovada sem ressalvas.

### Checklist de validação normal — andamento

Executar em navegador real com `npm run serve` (http://127.0.0.1:4173/), dados fictícios e sem publicar artefatos:

- [x] Inspecionar capturas de desktop 1440×810, 1366×768, 1024×768 e mobile 390×844, 320px; achados registrados acima.
- [x] Confirmar seleção de recurso pelo catálogo mobile e retorno ao mapa (relato do responsável; sem registro separado por dimensão).
- [x] Trocar recurso/etapa, escolher preset, cruzar duas camadas, alterar escalas independentes, remover camada, entrar/sair de comparação de etapas (Chrome, relato do responsável).
- [x] Abrir/fechar perfil de país e ficha da camada; selecionar e clicar em instalação industrial; Tab/Shift+Tab, Enter e Esc (Chrome, relato do responsável).
- Verificação detalhada de restauração do foco e controles indisponíveis transferida à #14 e #12, respectivamente; Tab/Shift+Tab, Enter e Esc aprovados no teste básico.
- [x] Compartilhar vista de duas camadas e reabrir em nova aba, confirmando a restauração da configuração (Chrome, relato do responsável).
- [x] Conferir console do Chrome: nenhum erro reportado pelo responsável.
- [x] Registrar problemas observados por dimensão e encaminhamento proposto às issues de redesign.

Não usar a aparência da baseline histórica como requisito de layout. Pendências de UX já conhecidas (ausência de busca, recurso ativo inicial, navegação móvel, muitas paradas de foco, contraste, sobreposições e arquitetura de estado incompleta) orientam a Sprint 1, não constituem automaticamente regressões da FND-03.

## 3. Especificação aceita — Sprint 1 privada

Objetivo: transformar o demo em uma experiência de exploração cartográfica protagonizada pelo mapa, preservando semântica científica, sem importar dados reais. A divisão 0A/0B foi adotada em 21/12/2026 conforme [roadmap](ROADMAP.md); 0B não bloqueia esta Sprint 1 privada. Nenhum DOI, release, Pages, dado científico, histórico antigo ou ativo pendente deve ser incorporado nesta sprint.

| Issue | Entrega e aceite proposto | Dependência |
|---|---|---|
| #11 UX-01 | Wireframes estruturalmente distintos A (catálogo recolhível) e B (coluna persistente) em desktop e mobile; mapa inicialmente neutro; busca de temas/indicadores; navegação Explorar/Aprender/Sobre; ferramentas contextuais e direção escolhida pelo responsável antes de implementar. Definir tokens e componentes somente após aceite. | #6 |
| #12 UX-02 | Seleção progressiva, composição e comparação de etapas como operações distintas; legendas e escalas independentes; seis estados de dado sem confundir zero com ausência; unidade, período, cobertura e proveniência próximos da vista; pontos industriais distintos de coroplético; limites testados, sem presumir um teto definitivo de camadas. | #11 |
| #13 EDU-01 | Aprender com perguntas e presets editáveis, referências verificadas e Guia de Escrita revisado; Sobre com fundamentação, metodologia, fontes, limites, acessibilidade, autoria e créditos; confirmar nome/subtítulo e referência de Lemos antes do aceite. | #11 |
| #14 A11Y-01 | Avaliação transversal teclado/foco/contraste/toque/movimento reduzido; equivalentes textuais, tabelas e busca; zoom 200%, 320px e simulações cromáticas; evidência registrada, WCAG 2.2 AA como meta e não certificação. | #11 |
| #15 I18N-01 | Externalizar strings, formatos por locale, IDs estáveis e preservar estado ao trocar idioma; arquitetura preparada para variantes chinesas, sem decidir a tradução. | #11 |
| #16 CIT-02 | Estado reproduzível por URL com seleção, recortes e versões pertinentes; software, vista e fontes citáveis separadamente; PNG/SVG da vista sem interface, com legenda, unidades, períodos, fontes e versão; demo identificado como fictício; decidir CSL após estilos necessários. | #12 |

Fluxos e evolução temporal ficam nas Sprints 2 e 3, com indisponibilidade explícita, sem controles que simulem função pronta. Decisões propostas continuam abertas conforme [DDR](DESIGN-DECISIONS.md) e [PENDING-DECISIONS.md): direção visual, lateral, modo foco, limite de camadas, agrupamento de ferramentas, variante chinesa e formatação de citações. A direção A é recomendação de exploração, não decisão definitiva.

### Critérios transversais

- Regressões automatizadas verdes, build reproduzível e conferência visual em navegador; manter os testes científicos sintéticos.
- Preservar IDs estáveis, contratos de estado e separação entre modelo, semântica científica, apresentação, design system e localização.
- Não atribuir comércio a fluxo físico; não somar indicadores incompatíveis nem inferir valores ausentes.
- Validar jornadas simples e compostas, painéis, estados sem dado e indisponível, textos extensos e leitura em projeção.
- Registrar decisões, limitações, revisão humana e assistência de IA; nenhum deploy ou publicação.

## 4. Encerramento da FND-03

- [x] Dependências #4 e #5 concluídas.
- [x] Build reproduzível e CI aprovado.
- [x] Auditoria funcional técnica e diagnóstico inicial de DOM registrados.
- [x] Escopo e critérios de Sprint 1 registrados e aceitos.
- [x] Checklist funcional manual no Chrome: 21/21 aprovados.
- [x] Inspeção responsiva em cinco dimensões e console documentados, com ressalvas de layout.
- [x] Interação móvel confirmada pelo responsável; ressalvas de responsividade encaminhadas para #11, #12 e #14. Validação detalhada de foco e indisponibilidade integra esses aceites.
- [x] Aceite expresso do responsável sobre encerramento técnico da Sprint 0A e avanço para a Sprint 1 (22/12/2026).

Este registro foi preparado com assistência do ChatGPT, com base no repositório, resultados locais e CI. A conclusão técnica da Sprint 0A foi aceita, com as ressalvas explicitadas acima. A Sprint 0B continua em andamento e não bloqueia o redesign privado. O registro não autoriza publicação ou integração científica.
