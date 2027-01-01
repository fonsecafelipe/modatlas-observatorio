# Roadmap

Desde 23/12/2026, as issues estão em três marcos: edição Ember privada, abertura pública e depois da abertura. O [desenho](superpowers/specs/2026-12-23-marcos-e-frentes-design.md) explica a ordem, e a #84 do repositório anterior traz a rodada atual.

## Sprint 0 — Fundação (0A concluída; 0B em andamento)
- [x] Repositório independente privado.
- [x] Extração e preservação local do histórico (383 commits, segundo auditoria anterior).
- [x] Auditoria técnica e higienização local; backup em bundle, com restauração integral validada pelo responsável em 21/12/2026 (383 commits, duas refs, fsck sem erro).
- [x] Conta Zenodo criada, segundo registro do responsável.
- [x] CI incorporado e aprovado após PR #1.
- [x] Testes BACI e legenda incorporados pelo PR #2, com CI aprovado após o merge.
- [x] Cabeçalho deslocado no desktop corrigido pelo PR #19.
- [x] Auditoria heurística de UX registrada em [UX-AUDITORIA.md](UX-AUDITORIA.md); direção visual definida depois, na [DDR-021](DESIGN-DECISIONS.md).
- [x] Consolidar documentação e backlog (FND-01). O que ainda depende do responsável está nas [decisões pendentes](PENDING-DECISIONS.md) e não impede o início da Sprint 1 privada.
- [x] Testes de comparabilidade, proveniência e visibilidade adaptados com fixtures sintéticas pelo PR #24 (FND-02).
- [x] Verificar build, testes e critérios de aceitação da baseline (FND-03); [validação e aceite do responsável](FND-03-BASELINE.md) em 22/12/2026, com ressalvas responsivas encaminhadas à Sprint 1.
- [x] Comprovar a origem do mapa e propor [alternativas abertas](licensing/ALTERNATIVES.md), [licenças](licensing/LICENSING.md) e [política de versões e citação](CITATION-POLICY.md) (PRs #75 e #80).
- [ ] Concluir a auditoria de direitos (LIC-01 #7), com 23 fontes ainda em revisão, cada uma com o [motivo do bloqueio](AUDITORIA-FONTES.md#bloqueio-de-cada-fonte-em-revisão--24122026).
- [ ] Conferir as candidatas abertas e decidir as ressalvas (LIC-02 #8).
- [x] Decidir as [licenças](licensing/LICENSING.md#decisão-5--licenças) e registrar a titularidade (23/12/2026).
- [ ] Fechar os avisos de terceiros (LIC-03 #9). O histórico original fica em cópia local e backup ([decisão 4](licensing/LICENSING.md#decisão-4--histórico-original)). A decisão 2 está tomada, com [repositório novo na abertura](licensing/LICENSING.md#decisão-2--repositório-novo-na-abertura).
- [x] Aprovar a política de versões, citação e DOI (CIT-01 #10), decisão 27, em 23/12/2026. Aplicação e release seguem pendentes.
- [x] Documentar fontes, buscas e limites da [DATA-02 #54](POLYESTER-SOURCES.md) e da [DATA-03 #63](BRAZIL-SOURCES.md). Poliéster admite tabela por fonte. Os outros 19 temas têm parecer brasileiro.
- [x] Registrar o aceite do responsável em 22/12/2026. Para poliéster, manter fichas e tabela por fonte, sem mapa comparativo. Para o Brasil, aceitar as lacunas documentadas e manter bloqueadas as fontes sem direitos demonstrados.
- [ ] #54 · Revisar os pareceres (responsável, [decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)) e conferir as lacunas da Coreia do Sul, de Taiwan e dos termos setoriais. Um bloqueio documentado é uma conclusão admissível.
- [ ] #63 · Concluir a conferência dos termos de uso e a revisão do responsável (decisão 22). Preservar as ressalvas da ABRAFAS, da IBÁ e da EPE.
- [ ] Avaliar migração do histórico após auditoria; não mesclar acervo na main de redesign.

A Sprint 0 tem duas partes, por decisão do responsável em 21/12/2026. A parte 0A, técnica e organizacional (FND-01 a FND-03), libera a Sprint 1 privada com dados sintéticos. A parte 0B, científica e jurídica (LIC-01 a LIC-03 e CIT-01), condiciona a integração de dados e a publicação, e pode correr em paralelo ao redesign. O piloto privado da Ember depende dela só no que diz respeito à edição e aos componentes compartilhados ([decisão de 23/12/2026](superpowers/specs/2026-12-23-marcos-e-frentes-design.md#decisões)). Não exigir DOI para iniciar redesign. Não confundir conclusão técnica com autorização de publicação.

### Correções imediatas (WEB-01)

Resultado da avaliação de [recomendações de desempenho e segurança](WEB-RECOMMENDATIONS.md) de 22/12/2026, acompanhada na issue #47. Não altera as condições de encerramento da Sprint 0.

- [x] Corrigir o link malformado que interrompe a página, com teste de regressão.
- [x] Publicar essa correção, com autorização do responsável (22/12/2026).
- [x] Ativar a compressão na versão publicada (de 919 para 372 KB).
- [x] Tirar os backups da pasta publicada.

## Sprint 1 — Redesign (liberada para início privado)
Auditar fluxos e componentes; especificar mapa neutro inicial, navegação, seletor Temas, ferramentas discretas, composição cartográfica, comparação, Aprender e Sobre. Validar direção visual antes da implementação. Implementar citação da vista e compartilhamento; a exportação em PNG e SVG fica para a abertura pública (#121). Preparar arquitetura de internacionalização e equivalentes não visuais. Fluxos e evolução temporal visíveis como futuros, sem ações enganosas.

A [base da interface](superpowers/specs/2026-12-22-base-interface-design.md) foi registrada no PR #73. Restauração, conferência na entrada, saída segura e módulos entraram nos PRs #66, #67, #71 e #72. O Atlas vivo e a nova composição de Explorar, Aprender e Sobre entraram no PR #78, com aceite visual do responsável em 22/12/2026. As pendências estão na [validação da interface](VALIDACAO-INTERFACE.md).

### Desempenho e segurança na Sprint 1 (WEB-02)

- [x] Proteger a saída: mostrar os textos dos dados só como texto e criar link só para endereços `http` e `https`. A conferência na entrada está na frente de dados.
- [x] Resolver a responsividade nos tamanhos da FND-03, com toque simulado ([validação](VALIDACAO-INTERFACE.md)).
- [x] Testar em celular real, em iPhone (#14).
- [x] Testar com leitor de tela (#14).
- [x] Incluir a descrição da página.
- [x] Medir com Lighthouse e testar rede lenta em celular emulado (#102).
- [x] Prever uma aparência neutra se o JavaScript falhar (#102).
- [ ] Decidir, com medições, fotos, fontes, arquivo único e cache, divisão do JavaScript, espera na busca e redesenho.

## Sprint 2 — Fluxos
Modelar origem/destino, unidades, período, cobertura e direção; distinguir comércio de deslocamento físico; validar representação e alternativas não visuais.

## Sprint 3 — Evolução temporal
Séries comparáveis, seleção de períodos, estado compartilhável e citação reprodutível. Não interpolar lacunas sem metodologia explícita.

## Expansões
Trabalho, Descarte, traduções (pt-BR, espanhol, mandarim, inglês; chinês começando pelo simplificado), exportações PDF/CSV/JSON e animações, aprofundamento pedagógico e acessibilidade.

## Encerramento
0A: documentação revisada, backlog priorizado, CI verde, baseline reproduzível, critérios de Sprint 1 aceitos. 0B: direitos verificados por recorte, proveniência, testes científicos, avisos, licença decidida, revisão de segurança e autorização expressa de publicação. DOI de versão arquivada após preparação da release; DOI conceitual e versões não substituem identificação da configuração e dados.

### Antes da publicação (WEB-03)

- [ ] Usar endereço próprio, separado de outros serviços, com cabeçalhos de proteção.
- [ ] Incluir Open Graph e Schema.
- [ ] Revisar textos provisórios.
- [ ] Avaliar CDN junto com o destino da publicação.
- [ ] Rodar a auditoria de segurança com a skill da Cloudflare, com custo aprovado.

Este roadmap foi incorporado pelo PR #3 e prevalece como planejamento. O arquivo [REDESIGN.md](REDESIGN.md) registra a baseline anterior. O CI interno já autorizado pelos PRs não implica autorização para deploy ou publicação.

## Frente transversal proposta · Engenharia de dados

O [plano de pacotes e manutenção distribuída](DATA-ENGINEERING.md) detalha a relação entre Sprint 0B, redesign e expansões. O ensaio sintético de autonomia antecede a delegação da manutenção. A integração científica segue as condições já definidas para a Sprint 0B, com o recorte do piloto privado ([decisão de 23/12/2026](superpowers/specs/2026-12-23-marcos-e-frentes-design.md#decisões)). A proposta não altera as condições de publicação nem a ordem das sprints.

Revisão dos pacotes e [recomendações de desempenho e segurança](WEB-RECOMMENDATIONS.md):

- [x] Conferir textos e endereços na entrada dos pacotes (PR #67, #47).
- [x] Revisar tecnicamente a barreira da D03 e a classificação da D04, incluindo o teste do limite de participação ([relatório](REVISAO-DADOS.md)).
- [x] Registrar as [decisões 18 e 19](licensing/CURATION.md) sobre evidência por componente, autorização por edição e bloqueio de fontes de uso não comercial.
- [ ] Implementar na barreira e no validador a categoria não comercial da [decisão 19 revista](licensing/CURATION.md#19-restrição-de-uso-comercial) (#8).
- [x] Concluir a D04 #52 com a aprovação dos publicadores e da [decisão 20](DATA-COMPARABILITY.md). A margem de referência de 0,5% inclui o limite exato.
- [x] Reler na origem os termos acessíveis e exigir na barreira permissão de uso comercial e de adaptação ([conferência](CONFERENCIA-FONTES.md), PR #79).
- [x] Fazer a revisão do responsável (decisão 22), não independente, da barreira e das decisões de direitos da primeira edição na D03 #50 (PRs #106, #110, #132 e #136). A mudança posterior da barreira (#158, decisão 40) não está coberta por essa revisão ([registro](REVISAO-PRIMEIRO-PACOTE.md#6-barreira-de-publicação)). O acompanhamento das demais fontes fica na #7, na #54 e na #63.
- [x] Preparar o [piloto da Ember](D07.md) com protótipo e testes sintéticos, fora do build (PR #75).
- [x] Decidir o [contrato de pacotes](DATA-PACKAGE-CONTRACT.md#decisão-14--versão-020) e o [lugar dos dados reais](DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15), decisões 14 e 15 (PR #81).
- [ ] Para integrar o primeiro pacote científico na D07 #74, cumprir os requisitos do [plano](DATA-ENGINEERING.md), incluindo, de #7 a #10, só o que diz respeito à edição e aos componentes compartilhados ([decisão de 23/12/2026](superpowers/specs/2026-12-23-marcos-e-frentes-design.md#decisões)), e autorização específica conforme a decisão 18. A aprovação da regra não libera uma edição.
- [ ] Decidir o link da fonte das instalações de MMCF, na auditoria dos dados.
