# Backlog inicial

Identificadores estáveis de planejamento; issues detalham aceitação e evidências. Não duplicar tarefas já concluídas. O marco e a prioridade de cada issue estão no GitHub ([desenho](superpowers/specs/2026-12-23-marcos-e-frentes-design.md)). Nas entregas criadas desde 23/12/2026, a coluna Sprint traz o marco.

Os números da coluna Issue são do repositório anterior. As issues recriadas aqui têm outros números e mantêm o código da primeira coluna no título. São elas: LIC-01 [#6](https://github.com/fonsecafelipe/modatlas-observatorio/issues/6), CIT-01 [#1](https://github.com/fonsecafelipe/modatlas-observatorio/issues/1), I18N-01 [#2](https://github.com/fonsecafelipe/modatlas-observatorio/issues/2), FLOW-01 [#3](https://github.com/fonsecafelipe/modatlas-observatorio/issues/3), TIME-01 [#4](https://github.com/fonsecafelipe/modatlas-observatorio/issues/4), DATA-01 [#5](https://github.com/fonsecafelipe/modatlas-observatorio/issues/5), DATA-02 [#7](https://github.com/fonsecafelipe/modatlas-observatorio/issues/7), DATA-03 [#8](https://github.com/fonsecafelipe/modatlas-observatorio/issues/8), DATA-01/D06 [#12](https://github.com/fonsecafelipe/modatlas-observatorio/issues/12).

| ID | Issue | Sprint | Entrega | Dependência |
|---|---|---|---|---|
| FND-01 | #4 do repositório anterior | 0A | Revisar documentação e roadmap | PR #3 (incorporado) |
| FND-02 | #5 | 0A | Testes sintéticos de comparabilidade, proveniência e visibilidade | CI (PR #1, incorporado) |
| FND-03 | #6 | 0A | Validar baseline e especificar Sprint 1 | FND-01, FND-02 |
| LIC-01 | #7 | 0B | Matriz de direitos das 57 fontes do inventário histórico inicial e dos componentes distribuídos. O [inventário vigente](AUDITORIA-FONTES.md#bloqueio-de-cada-fonte-em-revisão--24122026) tem 75 | Acervo local |
| LIC-02 | #8 | 0B | Alternativas abertas equivalentes e bloqueios de publicação | LIC-01 |
| LIC-03 | #9 | 0B | Avisos, licença autoral e revisão do histórico | LIC-01 |
| CIT-01 | #10 | 0B | Política de release, citação, Zenodo e DOI | LIC-02, LIC-03 |
| UX-01 | #11 | 1 | Auditoria visual, mapa protagonista, seletor Temas e ferramentas | FND-03 |
| UX-02 | #12 | 1 | Composição, comparação e legendas | UX-01 |
| EDU-01 | #13 | 1 | Aprender e Sobre | UX-01 |
| A11Y-01 | #14 | 1 | Equivalentes não visuais, foco e validação | UX-01 |
| I18N-01 | #15 | 1 | Arquitetura de localização | UX-01 |
| CIT-02 | #16 | 1 | Compartilhar e citar configuração | ARCH-02 (#87), DATA-05 |
| FLOW-01 | #17 | 2 | Modelo e representação de fluxos | Sprint 1 |
| TIME-01 | #18 | 3 | Séries comparáveis e seleção temporal | Sprint 2 |
| DATA-01 | #41 | Transversal | Plano de pacotes versionados e manutenção distribuída | Revisão técnica (PR #37, incorporado) |
| DATA-01/D07 | #74 | Integração científica | [Primeiro pacote autorizado e piloto proposto da Ember](D07.md) | D03–D05, DATA-04 a DATA-06, UX-03, CIT-02, ARCH-03 (#88), LIC-01–03 e CIT-01 no que diz respeito à edição e aos componentes compartilhados ([decisão](superpowers/specs/2026-12-23-marcos-e-frentes-design.md#decisões)) e autorizações específicas |
| WEB-01 | #47 | Imediata | Link malformado, compressão e backups da versão publicada | Nenhuma |
| WEB-02 | #47 | 1 | Tratamento dos textos dos dados, descrição, medições e decisões de desempenho | UX-01 |
| WEB-03 | #47 | Publicação | Endereço próprio, cabeçalhos, metadados e auditoria de segurança | WEB-02, CIT-01 |
| DATA-02 | #54 | 0B | [Pesquisa de fontes de produção de poliéster por país](POLYESTER-SOURCES.md), com parecer por território. Falta a revisão do responsável ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)) | Diagnóstico de lacunas (incorporado) |
| DATA-03 | #63 | 0B | [Pesquisa de fontes brasileiras para os demais temas](BRAZIL-SOURCES.md). 19 temas com parecer, aguardando a revisão do responsável (decisão 22) | DATA-02 |
| DATA-04 | #117 | M1 | Saída web na barreira de publicação | DATA-01/D03 |
| DATA-05 | #118 | M1 | Contrato de pacotes 0.3.0, com a seleção de camadas | DATA-01/D04 |
| DATA-06 | #119 | M1 | Comando para retirar a edição ativa | DATA-05 |
| DATA-07 | #129 | M2 | Coordenadas conferidas por instalação e erros da edição 0.3.0 | DATA-05. Obrigatória antes do primeiro pacote com instalações |
| UX-03 | #120 | M1 | Avisos de dados fictícios vinculados à edição | ARCH-02 (#87) |
| CIT-03 | #121 | M2 | Exportação de vistas em PNG e SVG | CIT-02 |
| REL-01 | #122 | M2 | Preparação do repositório novo | LIC-03, CIT-01, DATA-01/D07, A11Y-01, WEB-03 (#47) |
| DATA-01/D06 | #123 | M3 | Ensaio de manutenção por outras pessoas | DATA-01/D03 |

A divisão da Sprint 0 em 0A e 0B foi adotada em 21/12/2026, conforme o [roadmap](ROADMAP.md). O Guia de Escrita saiu do escopo da FND-01 na mesma data, por decisão do responsável, e passou da EDU-01 para a revisão de textos da WEB-03 (#47) em 23/12/2026. Os achados UX-01 a UX-09 da [auditoria de UX](UX-AUDITORIA.md) têm numeração própria e não correspondem às issues desta tabela. Publicação científica depende de autorização e auditoria; nenhuma issue concede direitos de redistribuição.

## Engenharia de dados em discussão

A DATA-01 (issue #41) acompanha a revisão do [plano D01–D08](DATA-ENGINEERING.md). A D01 #43 testa o [contrato piloto](DATA-PACKAGE-CONTRACT.md). A D02 #45 implementa o [validador piloto](DATA-VALIDATION.md). A D03 #50 registra a [curadoria por componente](licensing/CURATION.md) e a barreira de publicação, em apoio às LIC-01 e LIC-02. A D04 #52 define [recortes e comparabilidade](DATA-COMPARABILITY.md), inclusive os detalhes nacionais. A D05 #56 traz a [manutenção de pacotes](DATA-MAINTENANCE.md). A DATA-02 (issue #54) pesquisa fontes de poliéster em paralelo à D05, a partir das [lacunas de dados](DATA-GAPS.md), e registra só referências, definições e direitos. Antes de abrir issues de implementação, conferir a sobreposição com LIC, CIT, UX, EDU, A11Y, I18N, FLOW e TIME.
