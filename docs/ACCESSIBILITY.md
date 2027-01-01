# Acessibilidade

Meta: WCAG 2.2 nível AA, com atenção às orientações COGA e padrões ARIA APG. Referências normativas a consultar: https://www.w3.org/TR/WCAG22/ ; https://www.w3.org/TR/coga-usable/ ; https://www.w3.org/WAI/ARIA/apg/ .

Teclado, foco visível, ordem lógica, nomes acessíveis, contraste, cor combinada com padrões, redução de movimento, divulgação progressiva e posições estáveis. Não depender de cor, hover ou mapa visual para acessar informação. Disponibilizar equivalentes em texto e tabelas, busca por país e, futuramente, matriz de fluxos. Estados indisponíveis devem ser comunicados sem permitir ação.

Resultados e pendências da interface atual: [validação de 22/12/2026](VALIDACAO-INTERFACE.md) e, sobre o grupo de acessibilidade, [padrões e preferências](UX-PADROES.md).

Validar desktop e mobile, zoom, leitor de tela, navegação por teclado e usuários com diferentes necessidades. Registrar resultados e limitações. Não declarar conformidade integral antes de auditoria. Sonificação permanece hipótese de pesquisa.

## Ampliação do mapa

O seletor “Localizar território” e os botões de ampliar, reduzir e voltar ao mundo funcionam pelo teclado, e as setas deslocam a vista ampliada. No limite, o botão recebe `aria-disabled` e conserva o foco. Os controles ficam sobre o mapa; na comparação de etapas, têm linha própria. Em tela estreita ou baixa, a vista mundial mostra só o seletor e o botão de ampliar. Localizar um território não leva o foco a ele nem abre a ficha; a tabela é o caminho alternativo. O toque físico foi testado em um iPhone em 23/12/2026 ([validação](VALIDACAO-INTERFACE.md)). O leitor de tela ainda não foi testado.
