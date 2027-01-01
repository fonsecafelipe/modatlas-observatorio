# UX-01 — Sitemap detalhado do ModAtlas

**Data:** 22/12/2026.  
**Situação:** arquitetura navegacional aprovada pelo mantenedor em 22/12/2026; detalhamento de fluxos e implementação pendentes.  
**Issue:** #11 do repositório anterior.

Base: [visão do produto](PRODUCT-VISION.md), [DDR](DESIGN-DECISIONS.md), [taxonomia aprovada](INFORMATION-ARCHITECTURE.md) (PR #33) e [conteúdo dos cinco cards de Aprender](LEARN-CARDS.md) (PR #32), ambos incorporados à main. O detalhamento comportamental está em [fluxos de navegação](UX-FLOWS.md), sujeito a aceite.

## 1. Princípio

Três ambientes de primeiro nível: Explorar, Aprender e Sobre. Decisão aprovada: não criar uma home intermediária; o mapa neutro em Explorar é a entrada padrão, enquanto links compartilhados e presets de Aprender abrem diretamente uma vista válida. O sitemap organiza destinos e relações sem fixar layout, componentes visuais, rotas físicas ou novos frameworks.

## 2. Sitemap lógico

```text
ModAtlas
├── Explorar [ambiente inicial]
│   ├── Workspace cartográfico
│   │   ├── Vista neutra
│   │   └── Vista configurada / recebida por URL
│   ├── Temas [seletor contextual]
│   │   ├── Busca de temas / indicadores
│   │   ├── Eixos
│   │   │   ├── Produção têxtil
│   │   │   ├── Infraestrutura digital
│   │   │   └── Energia
│   │   ├── Tema → indicador → recorte → visualização admissível
│   │   └── Tema ou indicador sem camada: disponibilidade e contexto
│   ├── Camadas e composição [estado da vista]
│   │   ├── Seleção / troca / remoção
│   │   ├── Cruzamento de camadas
│   │   ├── Comparação de etapas
│   │   ├── Escalas / legendas independentes
│   │   ├── Fluxos [futuro: #17]
│   │   └── Evolução temporal [futuro: #18]
│   ├── Inspeção e evidências [contexto da vista]
│   │   ├── Território: busca, mapa, perfil e dados disponíveis
│   │   ├── Instalação industrial: precisão, medida e suas fontes
│   │   ├── Indicador: ficha, proveniência, cobertura, limitações
│   │   └── Análise: ranking, concentração, tabela / resumo equivalente
│   └── Ferramentas da vista
│       ├── Compartilhar
│       ├── Citar [#16]
│       └── Exportar PNG/SVG [#121]
├── Aprender [ambiente editorial]
│   ├── Galeria de perguntas-problema
│   │   ├── Algodão
│   │   ├── Cobalto
│   │   ├── Poliéster e petróleo
│   │   ├── Terras-raras
│   │   └── Energia
│   └── Conteúdo associado a cada card
│       ├── Pergunta e contextualização
│       ├── Para conduzir em aula [divulgação progressiva]
│       ├── Outra vista [convite para explorar]
│       ├── Referências e limites de leitura
│       └── Abrir vista editável → Explorar
└── Sobre [ambiente documental]
    ├── O observatório
    │   └── Origem, finalidade, autoria e escopo
    ├── Fundamentação teórica
    ├── Metodologia
    │   ├── Organização dos indicadores
    │   ├── Cartografia e modos de representação
    │   └── Estados do dado, comparabilidade e limites
    ├── Fontes e rastreabilidade
    │   ├── Registro de fontes e papéis
    │   └── Proveniência, acesso, direitos e restrições
    ├── Acessibilidade
    ├── Desenvolvimento e transparência
    │   ├── Repositório, versões e contribuição
    │   └── Assistência de IA
    ├── Autoria e citação
    │   └── Como citar software, vista e fontes separadamente
    └── Licenças e privacidade [página própria, `#licencas`, sem item na navegação]
        ├── Código, textos e dados
        ├── Mapa e limites territoriais
        ├── Nomes de países
        ├── Fontes tipográficas
        ├── Uso dos dados
        └── Privacidade

Transversal: navegação global, idioma, acessibilidade, ajuda contextual, aviso de demo,
equivalentes não visuais e estados de erro/indisponibilidade.
```

## 3. Tipos de destino e comportamento

| Destino | Classificação | Comportamento definido / a detalhar |
|---|---|---|
| Explorar / Aprender / Sobre | Ambiente de primeiro nível | Navegação global coerente em desktop e mobile. |
| Temas, busca, indicadores e recortes | Seletor contextual de Explorar | Abrir sem abandonar o mapa; seleção progressiva; busca retorna tema canônico com suas associações a eixos. |
| Tema sem camada | Estado navegável de Explorar | Consultar disponibilidade e evidências documentadas, sem mapa fictício adicional, ranking ou substituição de dados. |
| Camadas, escalas, comparação e cruzamento | Configuração da vista | Não são páginas independentes; preservam estado e semântica. Diferenciar cruzar recursos de comparar etapas. |
| Território, instalação e ficha da camada | Inspeções contextuais | Manter relação com seleção; fechar/voltar recupera contexto e foco. Busca territorial alternativa ao mapa, inclusive sem polígono. |
| Análise, resumo e tabela | Representações de evidência da vista | Leitura equivalente quando aplicável; ausência de total mundial explícito impede concentração. |
| Card de Aprender | Item editorial dentro da galeria | Pergunta e parágrafo visíveis; conteúdo de condução em aula progressivo. Abertura direta do preset, sem obrigar uma página intermediária. |
| Sobre | Ambiente documental | Página documental única com navegação local por subseções/âncoras endereçáveis. |
| Compartilhar, citar, exportar | Ações contextuais | Compartilhar vista e citar artefatos distintamente; exportar somente visualização com contexto científico. Ficam em um só botão, "Compartilhar e citar" (DDR-015). O painel traz o link e a citação do software; as demais citações esperam a #74, e a imagem, a #121. |
| Fluxos e evolução temporal | Capacidades previstas | Indisponibilidade comunicada de forma acessível enquanto futuras, sem simular ação pronta. |

O mapa deve continuar protagonista durante seleção e inspeções. Não pressupor painel lateral permanente nem sua ausência; testar nas direções A e B. O modo foco é opcional (DDR-005, acordada em 23/12/2026). O limite é de duas camadas (DDR-008).

## 4. Aprender → Explorar: conexão com EDU-01

Os destinos abaixo são os identificadores das vistas já documentadas em [LEARN-CARDS.md](LEARN-CARDS.md) (PR #32). Não são rotas físicas novas e não definem o texto editorial. O documento da EDU-01 é a fonte de verdade para perguntas, parágrafos, objetivos, referências e limites de leitura; não duplicar esses conteúdos. Os parâmetros atuais foram validados pelo PR #32 quanto ao parse/serialização; a nova implementação deverá preservá-los ou demonstrar migração compatível.

| Card | Destino | Vista legada (referência) |
|---|---|---|
| Algodão | Comparar produção de pluma e fiação | `?layers=algodao:producao:absolute&mode=stages&compare=producao,mill-use` |
| Cobalto | Comparar mineração e refino | `?layers=cobalto:mineracao:absolute&mode=stages&compare=mineracao,refino` |
| Poliéster e petróleo | Cruzar produção de petróleo e de gás natural | `?layers=petroleo:producao:absolute,gas-natural:producao:absolute` |
| Terras-raras | Comparar mineração e separação/refino | `?layers=terras-raras:mineracao:absolute&mode=stages&compare=mineracao,refino` |
| Energia | Cruzar carvão e intensidade de carbono da eletricidade | `?layers=carvao:producao:absolute,eletricidade:intensidade-carbono:absolute` |

As quatro comparações e o cruzamento são operações distintas. A vista aberta é editável, não conclusiva; não impor roteiro linear, pontuação ou resultado correto. O card abre a configuração indicada de modo determinístico, sem combinar automaticamente a seleção anterior. Oferecer retorno explícito ao card de origem, preservando a posição na galeria quando possível. Se o preset não puder ser restaurado, informar a indisponibilidade; não substituir indicador por outro. Com os dados sintéticos, perguntas não têm resposta empírica: manter aviso.

Os agrupamentos pelos dois encontros são contexto pedagógico, não barreira de navegação. Não incluir atividades de colagem e texto como telas do aplicativo. O card sobre a produção de poliéster e os fluxos são ampliação futura, não cards/funcionalidades disponíveis.

## 5. Relações entre ambientes

| Origem | Ação | Destino |
|---|---|---|
| Entrada sem configuração | Iniciar investigação | Explorar neutro |
| Link compartilhado | Abrir vista | Explorar configurado, ou aviso de configuração indisponível |
| Explorar | Consultar fundamentação, método ou fonte | Seção pertinente de Sobre; retorno à vista sem redefini-la |
| Explorar | Buscar uma investigação mediada | Aprender |
| Aprender | Abrir pergunta-problema | Explorar com preset limpo e editável |
| Explorar a partir de card | Retornar ao card | Aprender na posição anterior, quando possível |
| Aprender | Consultar referência/limite | Seção documental pertinente ou referência externa verificada |
| Sobre | Iniciar exploração | Explorar |
| Navegação global | Trocar ambiente | Preservar a vista de trabalho em uma sessão, salvo nova seleção explícita, novo preset ou reset informado |

A entrada padrão neutra não deve sobrescrever links de vistas válidos. A marca é acesso ao ambiente inicial, sem reset destrutivo silencioso. Ação de reset explícita em Explorar (rótulo a definir: "Limpar vista" ou "Nova vista"). O histórico de navegação e retomada será detalhado nos fluxos; o formato definitivo de URL, versionamento e citação pertence à CIT-02.

## 6. Critérios para aceitar o sitemap

- Três ambientes acessíveis em desktop e mobile, sem ocultar Aprender/Sobre permanentemente; nenhuma home redundante.
- Temas, camadas, detalhes territoriais e fontes são encontráveis sem sequência de páginas obrigatórias; busca alternativa acessível.
- Presets mantêm os cinco destinos já documentados, suas operações e limites, sem replicar conteúdo editorial.
- Sobre diferencia documentação global do observatório da ficha de indicador e da citação de vista; não duplicar fonte/definição de forma divergente.
- Todo destino existente tem retorno previsível e preservação de contexto; estados não cartografáveis têm acesso e limites explícitos.
- Não apresentar futuro, dado fictício ou acesso restrito como evidência científica. Acessibilidade e localização contempladas desde a arquitetura.
- Não selecionar direção de arte, sidebar, máximo de camadas ou implementação de rotas nesta etapa.

## 7. Decisões aprovadas pelo mantenedor (22/12/2026)

1. **Entrada:** Explorar diretamente, com mapa neutro.
2. **Aprender:** Galeria de cards com abertura direta da vista.
3. **Sobre:** Página documental com navegação por subseções.
4. **Navegação:** Preservar a vista ao alternar ambientes, com retorno e reset explícito.

A aprovação é da estrutura navegacional, sem fixar detalhes de implementação. O comportamento do histórico, a retomada da investigação anterior ao abrir um preset, os rótulos de ações e as regras de persistência serão especificados nos fluxos.

Com o aceite registrado, avançar para os fluxos detalhados (vista neutra → seleção; tema indisponível; cruzamento/comparação; inspeção; card → preset → retorno; fontes; URL válida/inválida; mobile) e os wireframes. Este documento foi elaborado com assistência do ChatGPT. Nenhuma alteração na interface, dado, texto dos cards, publicação ou licença.
