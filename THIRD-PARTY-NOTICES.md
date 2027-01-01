# Avisos de terceiros

Inventário revisto em 01/01/2027, contra a prévia da edição `eletricidade-2025-algodao-2025-26`, autorizada no mesmo dia para a saída web. A revisão final é feita na [abertura](docs/licensing/ABERTURA.md). Não substitui os textos de licença nem libera conteúdo. A [licença do projeto](README.md#licenças) não alcança os componentes de terceiros. Ver [licenciamento](docs/licensing/LICENSING.md) e [governança dos dados](docs/DATA-GOVERNANCE.md).

## Distribuídos neste repositório

### Natural Earth

- **Componente:** vista mundial em `src/map.svg` e contornos para ampliação em `src/map-detail.json`.
- **Origem:** [Natural Earth Admin 0 – Countries 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson), escala 1:50 milhões. [Conferência](docs/licensing/LICENSING.md#mapa).
- **Alterações:** projeção linear e arredondamento das coordenadas nas duas representações. A vista mundial usa simplificação topológica, com preservação dos contornos da Palestina. A ampliação conserva os vértices da fonte.
- **Termos:** domínio público, segundo os [termos de uso](https://www.naturalearthdata.com/about/terms-of-use/). O crédito é voluntário.
- **Crédito:** Elaborado com Natural Earth.

### Unicode CLDR

- **Componente:** 55 dos 242 nomes de países e territórios em português, em `fixtures/countries.json`.
- **Origem:** [Unicode CLDR](https://cldr.unicode.org/), versão 48, pela função `Intl.DisplayNames` do Node.js 26.15.0, em 23/12/2026.
- **Códigos dos 55 nomes:** ABW, AIA, AND, ASM, ATG, BLM, BMU, BRB, COK, COM, CPV, CUW, CYM, DMA, FRO, FSM, GGY, GRD, GUM, HMD, IMN, IOT, JEY, KNA, LCA, LIE, MCO, MDV, MHL, MLT, MNP, MSR, MUS, NFK, NIU, NRU, PCN, PLW, PYF, SGP, SGS, SHN, SMR, SPM, STP, SYC, TCA, TON, TUV, VAT, VCT, VGB, VIR, WLF, WSM.
- **Alterações:** nenhuma nesses 55 nomes. A situação dos outros, 116 deles sem origem registrada, está na [conferência](docs/licensing/ABERTURA.md#nomes-dos-países).
- **Termos:** [Unicode License v3](LICENSES/Unicode-3.0.txt), que exige manter o aviso de direitos e o texto da licença.
- **Aviso de direitos:** © 2004-2025 Unicode, Inc., como na [licença da versão 48](https://github.com/unicode-org/cldr/blob/release-48/LICENSE).

### Ícones e estilos

Ícones dos temas e da interface: concepção e seleção de Felipe Fonseca, desenho com assistência de IA. Sem biblioteca externa identificada, nos ícones dos temas e nos da interface. Os estilos são próprios. [Evidência](docs/licensing/LICENSING.md#ícones).

### Fontes tipográficas

Recortes embutidos no HTML, sob os nomes indicados. [Arquivos, origem e textos](src/fonts/README.md).

| Recorte | Original | Aviso de direitos | Licença |
|---|---|---|---|
| ModAtlas Logo | WDXL Lubrifont SC | © 2025 The WDXL Lubrifont Project Authors; © 2018-2020 The ZCOOL QingKe HuangYou Project Authors | [SIL OFL 1.1](src/fonts/licenses/OFL-WDXL.txt) |
| ModAtlas Texto | Saira | © 2020 The Saira Project Authors | [SIL OFL 1.1](src/fonts/licenses/OFL-Saira.txt) |
| ModAtlas Titulo | Saira Condensed | © 2016 The Saira Project Authors, nome reservado “Saira” | [SIL OFL 1.1](src/fonts/licenses/OFL-SairaCondensed.txt) |
| ModAtlas Rotulo | Saira Extra Condensed | © 2016 The Saira Project Authors, nome reservado “Saira” | [SIL OFL 1.1](src/fonts/licenses/OFL-SairaExtraCondensed.txt) |
| Ubuntu Mono derivative ModAtlas | Ubuntu Mono | © 2011 Canonical Ltd. Ubuntu e Canonical são marcas registradas da Canonical Ltd. | [Ubuntu Font Licence 1.0](src/fonts/licenses/UFL.txt) |

### Ember

- **Componente:** valores de eletricidade de 2025 no pacote [`ember-eletricidade`](packages/ember-eletricidade/1.0.0/README.md).
- **Origem:** [Yearly Electricity Data](https://ember-energy.org/data/yearly-electricity-data/), edição de 01/12/2026.
- **Alterações:** recorte de 2025, associação à geometria do mapa e razão calculada onde o percentual publicado passa de 100%.
- **Termos:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com atribuição obrigatória.
- **Crédito:** o do [README do pacote](packages/ember-eletricidade/1.0.0/README.md). A edição `eletricidade-2025` foi autorizada em 29/12/2026, e a `eletricidade-2025-algodao-2025-26`, em 01/01/2027, as duas só para a saída web.

### USDA

- **Componente:** valores de algodão de 2025/26 da edição `eletricidade-2025-algodao-2025-26`, no pacote `usda-algodao`. O pacote está em `packages/`, e a edição foi autorizada em 01/01/2027, só para a saída web.
- **Origem:** [Cotton: World Markets and Trade](https://fas-prod.azureedge.us/sites/default/files/2026-12/cotton.pdf), do USDA Foreign Agricultural Service, edição de dezembro de 2026, Tabelas 06A, 02 e 01.
- **Alterações:** recorte de 2025/26, associação à geometria do mapa e, no consumo industrial, conversão de fardos de 480 libras para mil toneladas.
- **Termos:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com atribuição obrigatória, por decisão do responsável em 30/12/2026. A decisão e o limite da evidência estão no registro `usda-fas-cotton-wmt--ed-2026-12--values`, em [component-rights.json](docs/licensing/component-rights.json).
- **Crédito:** USDA/FAS–PSD, Cotton: World Markets and Trade (https://fas-prod.azureedge.us/sites/default/files/2026-12/cotton.pdf), edição de dezembro de 2026, Tabelas 06A, 02 e 01, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Recorte de 2025/26 e associação à geometria pelo ModAtlas. Os valores são estimativas do USDA, e edições posteriores podem trazer revisões. No consumo industrial, os valores por país e o agregado “Outros” foram convertidos pelo ModAtlas de fardos de 480 libras para mil toneladas.

### Exemplos

Valores fictícios, sem fonte de terceiros e sem uso empírico.

## Chamados pela rede em um estudo

`docs/wireframes/direcao-visual/index.html` carrega famílias do Google Fonts. Nenhum arquivo de fonte está no repositório, e o estudo não faz parte da aplicação. Quem o abre no navegador envia um pedido aos servidores do Google.

## Usados na montagem, sem cópia no repositório

- **Mapa:** [Mapshaper](https://github.com/mbloch/mapshaper) 0.6.113, na simplificação dos contornos.
- **Fontes tipográficas:** fontTools e Brotli, em `scripts/subset-fonts.py`.
- **Execução e testes:** Node.js, PowerShell e as ações `actions/checkout` e `actions/setup-node`.

Nenhum código dessas ferramentas é distribuído aqui. O `package.json` não tem dependências.

## Fora do repositório

- **Imagens geradas por IA:** verificar termos e metadados antes de incluir.
- **Bases científicas:** direitos por fonte, edição e componente no [inventário](docs/licensing/SOURCE-RIGHTS.md). Acima aparecem as fontes com pacote em `packages/`.
