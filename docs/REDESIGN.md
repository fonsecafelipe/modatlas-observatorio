# Sprint de redesign

Registro do escopo da baseline. O planejamento vigente está no [roadmap](ROADMAP.md).

**Objetivo:** evoluir a experiência e a identidade do ModAtlas, sem bloquear a sprint por incertezas de licenciamento dos dados científicos.

## Baseline
- Prioridade: mapa e navegação de recursos, camadas e comparação; ficha de camada/país, legendas e contexto.
- Preservar as funções de seleção, ranking demonstrativo, escalas, sobreposição e comparação. Não transformar indicadores científicos.
- Usar a interface original como ponto de partida, com 20 recursos e 27 camadas, sem séries reais.
- Trabalhar componentes, estados vazios, responsividade, legibilidade, contraste e acessibilidade (inclusive protanopia), fontes e iconografia.
- Mockups anteriores permanecem no arquivo local até curadoria. Não afirmar que os estilos desta baseline constituem um redesign aprovado.

## Limites de inclusão no Git
- Somente código e esquema, dados artificiais, mapa Natural Earth documentado, ícones da interface (proveniência registrada depois, nos [avisos de terceiros](../THIRD-PARTY-NOTICES.md)) e documentação de desenvolvimento.
- Nenhum acervo histórico, série real, relatório de ingestão, planilha, HTML científico, captura de tela histórica, fonte binária ou fotografia nesta primeira base.
- Não publicar nem implantar nesta fase. O CI incorporado pelo PR #1 apenas valida, testa e gera o build, sem publicar artefatos.
- Arquivo científico intacto: extração higienizada local, bundle validado, refs master e archive/iconografia-v2. Não fazer merge do histórico original na main de redesign.

## Etapas
1. Baseline técnica privada e isolamento dos dados: entrega inicial deste repositório.
2. Auditoria visual e UX orientada a fluxo e componentes; comparar com identidade e referências aprovadas. O diagnóstico heurístico está na [auditoria de UX](UX-AUDITORIA.md).
3. Explorações de layout, hierarquia e tokens; validar em desktop e mobile.
4. Consolidar design system e implementar a direção de arte escolhida.
5. Integrar exclusivamente recortes científicos autorizáveis em uma frente independente; avaliar substitutos abertos antes de incorporar.
