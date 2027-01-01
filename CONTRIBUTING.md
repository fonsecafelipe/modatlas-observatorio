# Contribuições

Leia a [visão](docs/PRODUCT-VISION.md), o [roadmap](docs/ROADMAP.md), a [governança](docs/GOVERNANCE.md) e a [governança dos dados](docs/DATA-GOVERNANCE.md). Abra issue com objetivo, escopo, critérios de aceitação e riscos. Trabalhe em branch, com testes e PR revisável. Execute `npm run validate`, `npm run validate:packages`, `npm test`, `npm run build` e `npm run build:web`, os mesmos comandos do CI, ou `npm run ci:local`, que roda todos de uma vez. Para rodar todos os testes, instale o PowerShell 7.4 ou superior. Sem ele, os testes de esquema são pulados e `validate:packages` recusa os pacotes. Esse comando só confere as versões já existentes quando `PACKAGES_BASE_SHA` tem o SHA completo da `main`. Não importe dados científicos, ativos históricos ou credenciais. Não faça deploy sem autorização. Registre limitações e assistência de IA relevante. O código é [AGPL-3.0-only](LICENSE) e o conteúdo próprio é [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.txt), conforme a [decisão 5](docs/licensing/LICENSING.md#decisão-5--licenças). Não presuma autorização para redistribuir material de terceiros.

## Uso do CI

O CI do GitHub testa todo PR para a `main`. Por decisão do responsável em 31/12/2026, nenhum PR entra antes disso.

- Antes de abrir o PR, rode `npm run ci:local`. Ele junta a sua branch à `main` em uma cópia temporária e executa os mesmos passos do CI.
- Não use `[skip ci]`, porque o PR ficaria sem teste.
- PR em rascunho só é testado quando for marcado como pronto para revisão.
- Não envie commits direto para a `main`: eles não são testados.
- Antes de autorizar uma edição ou fazer uma release, rode o CI também na `main`, com `gh workflow run ci.yml`.
- CI verde em um PR de fora não basta quando ele muda `.github/`, `scripts/`, `tests/` ou `package.json`, porque o próprio PR pode alterar a conferência. Leia essas mudanças antes de aceitar.
- `npm run ci:local` executa o código da branch no computador. Não o rode em branch de outra pessoa sem ler o código.

## Declaração de origem (DCO)

Decisão 6, de 23/12/2026: quem contribui declara o [Developer Certificate of Origin 1.1](https://developercertificate.org/), ou seja, que tem o direito de enviar o material sob a licença do projeto. A declaração é uma linha em cada commit, com o nome e o e-mail de quem contribui:

```
Signed-off-by: Nome Sobrenome <email@exemplo>
```

O Git a acrescenta com `git commit -s`. Quem assina é uma pessoa, mesmo quando houve assistência de IA. Não há CLA. A regra vale para os commits novos, e o CI ainda não a confere. Os commits sem a linha de `c325a89`, que criou a regra, até `fab6f9e`, de 24/12/2026, estão cobertos por uma [declaração única](docs/licensing/DECLARACAO-DCO.md) do responsável.

## Título e label das issues

Use um dos [modelos](.github/ISSUE_TEMPLATE/). O título tem o código da entrega e começa com verbo no infinitivo, como `[UX-01] Especificar mapa protagonista e navegação`.

| Parte | Regra |
|---|---|
| Código | `[ÁREA-NN]`, com o próximo número livre no [backlog](docs/BACKLOG.md). |
| Áreas em uso | FND, LIC, CIT, UX, EDU, A11Y, I18N, FLOW, TIME, DATA e WEB. |
| Etapas do plano de dados | `[DATA-01/D06]`, com o número da etapa no [plano](docs/DATA-ENGINEERING.md). |
| Label | Ao menos uma: `enhancement` para código e especificação, `documentation` para texto, pesquisa e direitos, `bug` para erros, `accessibility` como complemento. |

Issues criadas por linha de comando ou por agentes não passam pelos modelos. Informe título e label no próprio comando:

```sh
gh issue create --title "[DATA-03] Pesquisar fontes de lã por país" --label documentation --body-file proposta.md
```

Depois de criar a issue, acrescente a linha correspondente ao backlog.

## Propostas de dados

Consulte o [guia de contribuição de dados](docs/DATA-CONTRIBUTIONS.md) para propor fontes, reportar erros e revisar documentação. O [plano de engenharia](docs/DATA-ENGINEERING.md) está em discussão. Valem os limites da [governança dos dados](docs/DATA-GOVERNANCE.md).
