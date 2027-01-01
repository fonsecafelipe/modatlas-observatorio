# Referências de interface e de estrutura de dados

**Consulta:** 22/12/2026. **Situação:** levantamento para os wireframes da UX-01. Nenhuma dependência, código, dado ou imagem foi incorporado.

As interfaces foram vistas em largura de computador; as versões para celular não foram avaliadas. Nas buscas feitas, nenhum repositório reunia moda, infraestrutura digital e energia.

## Interfaces

| Referência | O que aproveitar | Licença do código |
|---|---|---|
| [Our World in Data](https://ourworldindata.org/grapher/cotton-yield?tab=map) | Alternância entre mapa e tabela; busca de países com valores; fonte junto ao mapa | [Grapher](https://github.com/owid/owid-grapher): somente consulta, sem cópia ou adaptação |
| [Global Nature Watch](https://globalnaturewatch.org/map/), antigo Global Forest Watch | Um cartão por camada, com legenda, ficha e remoção; abas Legenda e Análise | [MIT](https://github.com/wri/gfw) |
| [Trase](https://trase.earth/explore/supply-chain) | Conjuntos prontos como entrada, com período visível | [MIT](https://github.com/Vizzuality/trase), repositório sem atualização desde 01/2024 |
| [Open Supply Hub](https://opensupplyhub.org/) | Lista de instalações ao lado do mapa. O mapa não carregou na consulta | [MIT](https://github.com/opensupplyhub/open-supply-hub) |

**Atenção:** o Our World in Data usa hachura para "sem dado". No ModAtlas, a hachura representa a segunda camada (DDR-003), e os dois padrões precisam ser inequívocos.

Componentes vistos no 21st.dev, só como padrão de comportamento: [busca com prévia](https://21st.dev/@uvain/components/command-menu-palette), [árvore com filtro](https://21st.dev/@originui/components/tree), [lateral recolhível](https://21st.dev/@xevrion/components/xevrion-collapsible-sidebar) e [gaveta](https://21st.dev/@coss.com/components/drawer). São componentes React; o ModAtlas não usa React.

Para a direção visual, também só como ideia, sem código copiado:

| Referência | O que aproveitar |
|---|---|
| [shadcn/ui](https://ui.shadcn.com/docs/components) | Sobriedade de botões, abas, gaveta e busca |
| 21st.dev: [busca com prévia](https://21st.dev/@vovalopuh13/components/command-palette) e [gaveta](https://21st.dev/@wensity/components/drawer) | Painel Temas com prévia ao lado; gaveta arrastável no celular |
| [Aceternity UI: World Map](https://ui.aceternity.com/components/world-map) | Mapa que se acende aos poucos. Fundos com brilho e partículas ficam fora, porque competem com os dados |
| [Uiverse](https://uiverse.io/switches) | Interruptores do painel de acessibilidade |

## Movimento

[Anime.js](https://github.com/juliangarnier/anime) (MIT) desenha linhas SVG, anima percursos e consulta a preferência por movimento reduzido. Não é necessário agora: as transições atuais usam CSS. Reavaliar na FLOW-01. [MotionSites](https://motionsites.ai/) e [Supahero](https://supahero.io/) são voltados a páginas de apresentação e tiveram pouca relação com o atlas.

## Estrutura de dados

| Referência | O que aproveitar | Condição |
|---|---|---|
| [Argentina Poverty Atlas](https://github.com/matuteiglesias/argentina-poverty-atlas) | Separação entre fixture e versão científica; permissões por operação (valor, ranking, comparação no tempo); sem permissão declarada, a leitura fica restrita | Sem licença identificada: só ideias, sem copiar código |
| [ETL do Our World in Data](https://github.com/owid/etl) | Origem, licença, data de acesso e processamento registrados por indicador | MIT |
| [AI Supply Chain Map](https://github.com/APXAXN/ai-supply-chain-map) | Hierarquia de fontes e confiança por fluxo. Evitar valores guardados como texto | README declara MIT, mas o GitHub não identifica arquivo de licença |
| [Global Data Center Map](https://github.com/Ringmast4r/Global-Data-Center-Map) | Possível fonte de data centers, a auditar na LIC-01. 6.131 de 18.110 registros têm coordenadas, muitas no centro da cidade | Licença própria, com atribuição obrigatória |

Estas referências não alteram decisões já registradas em [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md).
