# Arquitetura da informação — taxonomia

**Issue:** #11 do repositório anterior — UX-01.  
**Data:** 22/12/2026.  
**Estado:** decisões taxonômicas acordadas pelo mantenedor; especificação documental, ainda não implementada nem validada em interface.

## 1. Decisões

O mantenedor confirmou em 22/12/2026:

1. O primeiro eixo passa a se chamar **Produção têxtil**. Mantêm-se Infraestrutura digital e Energia como eixos iniciais.
2. Um tema pode ser associado a múltiplos eixos. A associação não duplica indicadores, dados, camadas ou registros de proveniência.
3. Temas sem dados cartográficos permanecem no catálogo, com disponibilidade explícita.

Estas decisões complementam a [visão do produto](PRODUCT-VISION.md), as DDR-002, DDR-006 e DDR-016 do [registro de decisões](DESIGN-DECISIONS.md), e a [metodologia](METHODOLOGY.md). Não implicam aprovação de direção visual, novas fontes, importação do acervo ou publicação.

## 2. Hierarquia conceitual

| Nível | Definição de trabalho | Exemplo |
|---|---|---|
| Eixo | Campo estruturante de investigação | Produção têxtil |
| Tema | Objeto de investigação, associado a um ou mais eixos | Algodão |
| Indicador | Fenômeno ou medida, com definição e contrato metodológico próprios | Produção agrícola |
| Recorte | Delimitação territorial, temporal, estatística e metodológica disponível para o indicador | País, período, cobertura e universo estatístico |
| Visualização | Forma admissível de representação do recorte | Mapa coroplético, tabela |

A sequência é uma hierarquia de navegação e descoberta, não uma árvore rígida de armazenamento: um tema pode aparecer em vários eixos, mas conserva identidade única. Recorte e visualização são dimensões relacionadas ao indicador, não novos temas. Um indicador pode oferecer mais de uma representação quando cientificamente válida. A escolha de uma vista não cria novos valores nem habilita um recorte indisponível.

## 3. Eixos e associações iniciais

| Eixo | Escopo conceitual | Temas | Camadas da baseline |
|---|---|---:|---:|
| Produção têxtil | Materiais, processos e relações da produção têxtil; abre espaço para futuras dimensões de trabalho e descarte | 10 | 9 |
| Infraestrutura digital | Recursos materiais e condições que sustentam a infraestrutura digital | 6 | 9 |
| Energia | Recursos energéticos, geração, capacidade e contexto energético | 4 | 9 |
| **Total de entidades distintas** | | **20** | **27** |

Os números resultam exclusivamente de [fixtures/resource-schema.json](../fixtures/resource-schema.json), na baseline `c442f57`, com as duas métricas de refino corrigidas pelo PR #32 (`a74dbfd`); os pares de tema e etapa e as contagens não mudaram. As associações iniciais seguem as famílias legadas, sem reclassificação especulativa. Trabalho e Descarte permanecem temas futuros; sua associação a eixos e seus indicadores dependem de especificação própria. Fluxos e evolução temporal são capacidades futuras, não dados disponíveis.

## 4. Correspondência com o catálogo legado

Os IDs de recursos e etapas são preservados como referência de integração e regressão; as métricas correspondem ao esquema após a correção do PR #32 (produção de compostos químicos de lítio e de terras-raras usadas em ímãs, não participações de capacidade); o rótulo exibido poderá ser localizado sem alterar a identidade. A combinação de recurso e etapa identifica a camada legada, pois alguns IDs de etapa são repetidos entre recursos. O tipo de etapa existente conserva seu significado científico (origem, processamento, manufatura, refino, comércio, contexto energético, pontos industriais).

| Eixo inicial | Tema / ID legado | Indicadores / etapa e métrica legadas | Disponibilidade cartográfica no demo |
|---|---|---|---|
| Produção têxtil | Algodão (`algodao`) | Produção agrícola (`producao` / `cotton_lint_production`); Consumo industrial / fiação (mill use) (`mill-use` / `cotton_domestic_use`); Exportação de algodão em pluma (`exportacao` / `cotton_lint_exports`) | Coroplético |
| Produção têxtil | Celulose dissolvente (`celulose-dissolvente`) | Produção de celulose dissolvente (`producao` / `dissolving_wood_pulp_production`) | Coroplético |
| Produção têxtil | Lã (`la`) | Produção de lã bruta (`producao` / `shorn_wool_greasy_production`) | Coroplético |
| Produção têxtil | Linho (fibra) (`linho`) | Produção de fibra de linho (`producao` / `flax_fibre_production`) | Coroplético |
| Produção têxtil | Cânhamo (fibra) (`canhamo`) | Produção de fibra de cânhamo (`producao` / `hemp_fibre_production`) | Coroplético |
| Produção têxtil | Borracha natural (`borracha-natural`) | Produção de borracha natural (`producao` / `natural_rubber_production`) | Coroplético |
| Produção têxtil | Fibras químicas (agregado) (`fibras-manufaturadas`) | Sem camada cartográfica na baseline | Sem camada |
| Produção têxtil | Poliéster (`poliester`) | Sem camada cartográfica na baseline | Sem camada |
| Produção têxtil | Poliamida / nylon (`poliamida-nylon`) | Sem camada cartográfica na baseline | Sem camada |
| Produção têxtil | Fibras celulósicas manufaturadas (`fibras-celulosicas-manufaturadas`) | Evidência industrial localizada (`industrial-sites` / `mmcf_industrial_site_evidence`) | Pontual |
| Infraestrutura digital | Lítio (`litio`) | Mineração (`mineracao` / `litio_mine_production`); Refino químico (`refino` / `litio_chemicals_production`) | Coroplético |
| Infraestrutura digital | Cobalto (`cobalto`) | Mineração (`mineracao` / `cobalto_mine_production`); Refino / transformação (`refino` / `cobalto_refined_production`) | Coroplético |
| Infraestrutura digital | Grafite (`grafite`) | Mineração (`mineracao` / `grafite_mine_production`) | Coroplético |
| Infraestrutura digital | Manganês (`manganes`) | Mineração (`mineracao` / `manganes_mine_production`) | Coroplético |
| Infraestrutura digital | Níquel (`niquel`) | Mineração (`mineracao` / `niquel_mine_production`) | Coroplético |
| Infraestrutura digital | Terras-raras (`terras-raras`) | Mineração (`mineracao` / `terras-raras_mine_production`); Separação e refino (`refino` / `terras_raras_magnet_refined_production`) | Coroplético |
| Energia | Petróleo (`petroleo`) | Produção de petróleo (`producao` / `oil_production`) | Coroplético |
| Energia | Gás natural (`gas-natural`) | Produção de gás natural (`producao` / `natural_gas_production`) | Coroplético |
| Energia | Carvão (`carvao`) | Produção de carvão (`producao` / `coal_production`) | Coroplético |
| Energia | Eletricidade (`eletricidade`) | Geração de eletricidade (`geracao` / `electricity_generation`); Intensidade de carbono da eletricidade (`intensidade-carbono` / `electricity_carbon_intensity`); Participação renovável na geração (`renovaveis` / `renewable_share_electricity`); Capacidade instalada — energia solar fotovoltaica (`capacidade-solar` / `solar_pv_installed_capacity`); Capacidade instalada — energia eólica (`capacidade-eolica` / `wind_installed_capacity`); Capacidade instalada — energia hídrica renovável (`capacidade-hidrica` / `hydropower_installed_capacity`) | Coroplético |

Conferência: 20 temas únicos, 27 camadas (26 coropléticas e uma pontual), três temas sem camada. A disponibilidade é estrutural na baseline sintética, não uma conclusão sobre disponibilidade ou direitos de dados reais. Fibras químicas (agregado), Poliéster e Poliamida / nylon não são tratadas como categorias aditivas; a condição de agregado não autoriza somar métricas nem inferir relações de equivalência.

## 5. Contratos de navegação para a próxima especificação

- Um tema deve possuir identidade estável e uma lista de associações a eixos; exibir em cada associação sem duplicar a entidade. Busca global retorna um resultado canônico por tema, podendo mostrar suas associações.
- Seleção de um tema por diferentes eixos não altera indicador, unidade, período, fonte, recorte nem identidade da camada. Selecionar duas vezes a mesma camada não cria uma duplicata; comparar recortes distintos é operação analítica própria.
- Não derivar totais por eixo ou por agrupamento taxonômico. A associação é editorial e conceitual, não medida de produção nem atribuição exclusiva ao setor da moda.
- Tema sem camada cartográfica continua localizável por busca e navegável para consultar disponibilidade, contexto, notas metodológicas e, quando houver, evidências não cartográficas. Mostrar explicitamente a razão do bloqueio ou falta de camada quando conhecida. Não fabricar mapa, valor, ranking, soma, fonte ou dado científico.
- Distinguir disponibilidade de uma visualização da disponibilidade de evidência: ausência de camada não é zero, ausência de toda informação nem autorização de acesso.
- A seleção de recortes incompatíveis ou indisponíveis deverá ser explicitada; unidades, períodos, fontes e seis estados de dado permanecem vinculados aos indicadores. Capacidade nominal, produção efetiva e comércio não são equivalentes.
- A Cartografia pontual exige precisão espacial e natureza da evidência; não representa total nacional. A representação coroplética e as escalas não devem fundir métricas incompatíveis.
- A seleção inicial do Explorar continua neutra; o seletor Temas apresenta classificação e busca sob demanda, conforme DDR-001, DDR-002 e DDR-006.
- Rótulos e aliases de busca serão externalizáveis para localização, sem duplicar identificadores. A arquitetura técnica e as regras de URL serão especificadas com UX-02, I18N-01 e CIT-02.

## 6. Escopo seguinte de UX-01

Construir o sitemap detalhado e os fluxos de Explorar, Aprender e Sobre; especificar seletor Temas, busca e estados vazios/indisponíveis; produzir wireframes A e B em desktop/mobile. A classificação detalhada de novos temas, possíveis agrupamentos intermediários, comportamento de catálogo, número máximo de camadas e direções de composição permanecem em avaliação. O registro e os exemplos são decisões de produto/contratos propostos para validação, sem alteração do schema ou implementação.

**Transparência:** consolidação com assistência do ChatGPT, a partir da visão e decisões anteriores, do schema sintético e das três escolhas expressas pelo mantenedor. Nenhum arquivo científico, ativo histórico ou dado real foi importado.
