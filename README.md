# ModAtlas

O ModAtlas é um observatório para ensino e pesquisa em Moda. Reúne mapas, dados e documentação sobre as cadeias de produção e os territórios em que elas operam.

**O ModAtlas está em https://modatlas.duckdns.org/.** A edição no ar usa dados reais: eletricidade, da Ember, e algodão, do USDA, com a fonte indicada em cada mapa.

Os dados reais, com direitos abertos, ficam em `packages/` ([regras](docs/DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15)). Cada edição só vai ao ar com [autorização](docs/HOSPEDAGEM.md#autorização) do responsável.

**Para quem programa:** o código também gera uma demonstração com números inventados, para testes. Não a use em pesquisa, citação ou análise.

## Origem deste repositório

O ModAtlas começou a ser desenvolvido em setembro de 2026, por Felipe Fonseca. O trabalho anterior a este repositório ficou em dois históricos privados: o da primeira versão, de 1º de setembro a 17 de dezembro de 2026, e o do redesenho, de 21 de dezembro de 2026 a 1º de janeiro de 2027. Eles não foram publicados porque contêm dados de fontes que não permitem redistribuição ou cujos direitos ainda não foram conferidos.

Este repositório começa com um único commit, que reúne a versão aprovada em 1º de janeiro de 2027. As decisões e as mudanças anteriores estão no [histórico de alterações](CHANGELOG.md) e em `docs/`.

O desenvolvimento teve assistência de agentes de IA, principalmente Claude e Codex, na programação, nos testes, na documentação e na conferência de fontes. As decisões de produto, autoria e publicação são do responsável. Detalhes em [transparência sobre IA](docs/AI-TRANSPARENCY.md).

Os números de issues e PRs citados nos documentos e no código até a abertura, como #74, são do repositório anterior, que é privado. Não correspondem às issues deste repositório. Os commits citados até a abertura também são de lá.

## Desenvolvimento

Requer Node.js 22 ou superior. Não há dependências npm externas. `npm run validate:packages` requer também PowerShell 7.4 ou superior (`pwsh`). Sem ele, `npm test` pula o teste de esquema.

```sh
npm run validate
npm test
npm run build
npm run serve
```

Para a **versão web**, `npm run build` gera `dist/index.html` e `dist/map-detail-<sha256>.json`. Mantenha os dois juntos. O mapa mundial usa contornos simplificados e a ampliação busca os contornos integrais. Rode `npm run serve` e abra `http://127.0.0.1:4173`. A variável de ambiente `PORT` muda a porta.

Para a **versão portátil**, rode `npm run build:portable` e abra `dist/portable/index.html` diretamente no navegador. É um arquivo só, com o mapa detalhado e os dados da edição ativa do piloto fictício, e funciona sem servidor nem internet. A seção "Cópia para uso sem internet", em Sobre, diz qual edição ele traz e o que a cópia não faz. A cópia não recebe correções nem retiradas. `node scripts/check-portable.mjs <executável do Chrome>` a compara com a de `npm run build:web`, com a rede desligada.

`npm run build:demo-portable` grava a demonstração completa, com todos os temas, em `dist/demo-portable/index.html`.

Para a **versão web com os dados fora da página**, `npm run serve:web` gera `dist/web/` com o piloto fictício e abre no mesmo endereço. A página busca os valores de cada tema quando ele é escolhido. Precisa de HTTPS ou de localhost.

O Git ignora `dist/`. Os dados de demonstração são determinísticos e produzidos exclusivamente em `fixtures/demo-data.mjs`. Não são uma amostra nem transformação das séries reais.

## Organização

- `src/`: lógica, estado, HTML, estilos, SVG do mapa e ícones da aplicação. A interface fica em `src/ui/`, um módulo por parte da tela.
- `src/fonts/`: recortes das fontes embutidos no HTML, com origem, licenças e [instruções para regenerar](src/fonts/README.md).
- `design-systems/atlas-ds/`: CSS de referência do design system anterior, sem arquivos visuais de origem não revisada.
- `fixtures/`: esquema estrutural, nomes de países, gerador de dados artificiais e edição científica simulada dos testes.
- `scripts/`: build e servidor local; o carregador científico original é retido como contrato de integração, não é executado pelo demo.
- `tests/`: testes de lógica, estado, escalas da legenda, processamento BACI, servidor local e contrato de demonstração. A suíte científica completa continua na cópia histórica local.
- `docs/`: documentação do projeto, descrita a seguir.

## Documentação

Planejamento e decisões:

- [Visão do produto](docs/PRODUCT-VISION.md): o que é o observatório e como se organiza. Consulte antes de propor uma funcionalidade.
- [Roadmap](docs/ROADMAP.md): sprints, andamento e critérios de encerramento. Consulte para saber em que fase o projeto está.
- [Backlog](docs/BACKLOG.md): tarefas, dependências e issues. Consulte para escolher o próximo trabalho.
- [Decisões pendentes](docs/PENDING-DECISIONS.md): escolhas que dependem do responsável. Consulte antes de presumir uma definição.
- [Recomendações de desempenho e segurança](docs/WEB-RECOMMENDATIONS.md): parecer sobre 41 recomendações e o momento de cada uma. Consulte ao planejar desempenho, segurança ou publicação.
- [Arquitetura da informação](docs/INFORMATION-ARCHITECTURE.md): taxonomia, correspondência dos temas e indicadores da baseline e contratos de navegação.
- [Sitemap](docs/UX-SITEMAP.md): estrutura navegacional aprovada dos três ambientes.
- [Fluxos de navegação](docs/UX-FLOWS.md): jornadas, regras aprovadas e critérios de aceitação para UX-01.
- [Componentes e estados de interface](docs/UX-COMPONENTS.md): inventário funcional, contratos, regras aprovadas e cenários para os wireframes da UX-01.
- [Referências de interface e dados](docs/UX-REFERENCES.md): projetos consultados, o que aproveitar e condições de licença.
- [Wireframes da UX-01](docs/wireframes/ux-01/README.md): duas rodadas de esboços e a composição escolhida.
- [Direção visual aprovada, “Atlas vivo”](docs/wireframes/direcao-visual-autoral/README.md): cores, composição e movimento da nova interface (DDR-021). As [propostas anteriores](docs/wireframes/direcao-visual/README.md) ficam como histórico.
- [Lacunas de dados](docs/DATA-GAPS.md): diagnóstico de cobertura, poliéster, silício e prioridades de pesquisa, sem autorização de integração.
- [Conferência das fontes na origem](docs/CONFERENCIA-FONTES.md): releitura dos termos de uso, correções nas fichas e o que falta conferir nas issues #50, #54 e #63.
- [Fontes de poliéster](docs/POLYESTER-SOURCES.md): fichas, pareceres e direitos por território, sem valores.
- [Fontes brasileiras](docs/BRAZIL-SOURCES.md): pesquisa por tema em andamento, sem valores.
- [Revisão da estrutura de dados](docs/DATA-STRUCTURE-REVIEW.md): integridade, proveniência e limites do modelo do acervo. Consulte antes de mexer em carregamento ou proveniência.
- [Contrato piloto de pacotes](docs/DATA-PACKAGE-CONTRACT.md): dicionário e esquemas 0.1.0, com exemplos fictícios. Consulte antes de montar um pacote.
- [Engenharia de dados](docs/DATA-ENGINEERING.md): proposta de pacotes versionados e manutenção distribuída. Consulte antes de estruturar uma série.
- [Recortes e comparabilidade](docs/DATA-COMPARABILITY.md): território, período, unidades e operações admitidas. Consulte antes de somar, ordenar ou comparar séries.
- [Manutenção de pacotes](docs/DATA-MAINTENANCE.md): atualizar, comparar, restaurar e agendar revisões.
- [Hospedagem](docs/HOSPEDAGEM.md): montar a página de uma edição autorizada e servi-la.
- [Preparação da abertura](docs/licensing/ABERTURA.md): registro da passagem para este repositório.
- [Curadoria e direitos por componente](docs/licensing/CURATION.md): edições, decisões e barreira de publicação. Consulte antes de liberar qualquer conteúdo.
- [Roteiro de revisão do primeiro pacote](docs/REVISAO-PRIMEIRO-PACOTE.md): conferências do responsável para o piloto da Ember. Consulte ao revisar.
- [Contribuição de dados](docs/DATA-CONTRIBUTIONS.md): modelos de issue e PR para fontes e correções. Consulte antes de propor uma fonte.
- [Decisões de design](docs/DESIGN-DECISIONS.md): direções de interface e estado de validação. Consulte ao especificar ou alterar telas.
- [Cards do Aprender](docs/LEARN-CARDS.md): perguntas, textos, vistas e referências aprovados da EDU-01. Consulte ao especificar o ambiente Aprender.
- [Revisão de Aprender e Sobre](docs/EDU-01-REVISAO.md): decisões editoriais, textos aprovados e citações conferidas. Consulte antes de mudar os cards ou Sobre.
- [Auditoria de UX](docs/UX-AUDITORIA.md): diagnóstico da interface em 21/12/2026. Consulte ao planejar o redesign.
- [Validação da baseline (FND-03)](docs/FND-03-BASELINE.md): evidências técnicas, limites da avaliação em navegador e escopo proposto da Sprint 1.
- [Sprint de redesign](docs/REDESIGN.md): registro do escopo da baseline. Consulte para entender o que entrou neste repositório.

Regras e referência técnica:

- [Contribuições](CONTRIBUTING.md): passos para propor uma mudança. Consulte antes de abrir uma branch.
- [Governança](docs/GOVERNANCE.md): responsabilidades, fluxo e definição de pronto. Consulte ao preparar ou revisar um PR.
- [Arquitetura](docs/ARCHITECTURE.md): módulos, build e limites atuais. Consulte antes de mexer no código.
- [Base da nova interface](docs/superpowers/specs/2026-12-22-base-interface-design.md): especificação aprovada, com o [plano e o andamento](docs/superpowers/plans/2026-12-22-base-interface.md). Consulte para retomar o visual Atlas vivo.
- [Governança dos dados](docs/DATA-GOVERNANCE.md): direitos, proveniência e estados de valor. Consulte antes de incluir qualquer fonte.
- [Direitos das fontes](docs/licensing/SOURCE-RIGHTS.md): situação documental das fontes, com as 57 do inventário inicial e as acrescentadas depois, e lacunas. Consulte antes de integrar uma fonte ou discutir publicação.
- [Alternativas abertas](docs/licensing/ALTERNATIVES.md): pareceres sobre a troca das fontes bloqueadas. Consulte antes de propor uma substituição.
- [Licenciamento e histórico](docs/licensing/LICENSING.md): origem dos componentes, licenças decididas e revisão do Git. Consulte antes de abrir o repositório ou incluir um ativo.
- [Versões e citação](docs/CITATION-POLICY.md): política aprovada de versões, citação, release e DOI. Consulte ao preparar uma edição.
- [Compartilhar, citar e exportar](docs/CIT-02.md): especificação do endereço da vista, das citações e das imagens. Consulte ao implementar a #16.
- [Metodologia](docs/METHODOLOGY.md): exigências para indicadores e limites de interpretação. Consulte ao definir um indicador ou escrever sobre ele.
- [Acessibilidade](docs/ACCESSIBILITY.md): meta e validações previstas. Consulte ao criar ou testar um componente.
- [Transparência sobre IA](docs/AI-TRANSPARENCY.md): uso de agentes e de imagens geradas. Consulte ao registrar assistência ou incluir imagens.

Registros:

- [Histórico de alterações](CHANGELOG.md): mudanças por versão. Consulte para saber o que mudou.
- [Avisos de terceiros](THIRD-PARTY-NOTICES.md): inventário preliminar de componentes externos. Consulte antes de incluir ou redistribuir um componente.
- [Citação](CITATION.cff): metadados para citar o software. Consulte ao referenciar o projeto.

## Licenças

© 2026 Felipe Fonseca. [Decisão e alcance](docs/licensing/LICENSING.md#decisão-5--licenças).

A licença segue a natureza do conteúdo, e não só a pasta. As linhas de terceiros, de textos e do nome e logotipo prevalecem sobre a do código.

| Parte | Licença |
|---|---|
| Código, estilos, ícones e desenhos do projeto, esquemas e configuração, onde quer que estejam, incluídos os estudos em `docs/wireframes/` e, em `fixtures/`, os programas, o esquema dos temas e a lista de países, salvo os nomes da Unicode, na linha seguinte | [AGPL-3.0-only](LICENSE) |
| 55 nomes de países e territórios em português, em `fixtures/countries.json`, tirados do Unicode CLDR | [Unicode-3.0](LICENSES/Unicode-3.0.txt), com os códigos nos [avisos de terceiros](THIRD-PARTY-NOTICES.md#unicode-cldr) |
| Documentação e textos editoriais, incluídos os de Aprender e Sobre dentro de `src/` e os percursos, além de dados próprios e exemplos fictícios | [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.txt) |
| Dados de terceiros | Licença da fonte, por componente |
| Mapa (Natural Earth) e fontes tipográficas | Termos próprios, nos [avisos de terceiros](THIRD-PARTY-NOTICES.md) |
| Nome ModAtlas, sua grafia como marca e logotipo | Fora das licenças |

O nome e o logotipo não são licenciados: uma versão derivada usa os seus.

Os textos de Aprender e Sobre são obra separada do programa, apenas reunida a ele na mesma página. A AGPL não se estende a eles, e quem redistribuir a página com fim comercial precisa retirá-los.

Em `packages/`, os valores seguem a licença da fonte; fichas e textos do projeto, a CC BY-NC-SA 4.0; nomes de países, a AGPL-3.0-only, salvo os da Unicode.

Os registros em JSON de `docs/` e `maintenance/` e as capturas de `docs/wireframes/` seguem a licença da documentação. As capturas mostram as fontes tipográficas, que mantêm os próprios termos.

As citações de obras reproduzidas nos textos continuam com seus titulares. A licença não libera dado, edição ou publicação.

## Direitos e limites

O mapa usa a base [Natural Earth 5.1.2, escala 1:50 milhões](docs/licensing/LICENSING.md#mapa), em domínio público. Os limites territoriais são aproximados e não têm valor jurídico. A interface embute recortes de cinco fontes abertas ([origem e licenças](src/fonts/README.md)). As [licenças](#licenças) estão aplicadas. Releases seguem a [política de citação](docs/CITATION-POLICY.md).

Não importar `data/`, `index.html` científico, `docs/history/`, backups ou arquivos de auditoria com conteúdo de terceiros; estão excluídos por política e padrões de ignore. A presença de um arquivo em .gitignore não saneia arquivos já versionados: não usar git add -f. O acervo original não foi alterado. Futuras integrações de dados dependerão de recortes liberados e governança específica. Não haverá solicitações a terceiros; priorizar alternativas licenciadas e equivalência científica. 
