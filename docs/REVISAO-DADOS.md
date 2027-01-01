# Revisão técnica de dados · 22/12/2026 (Brasília)

Base examinada: `bffed39`. Revisão com assistência do Codex para o mantenedor. A conferência técnica não substitui a revisão humana independente, o aceite científico nem a autorização de uma edição.

## Deliberação posterior à revisão · 22/12/2026

O responsável aprovou as [decisões 18 e 19](licensing/CURATION.md), a [decisão 20 e os publicadores](DATA-COMPARABILITY.md), os [limites do poliéster](POLYESTER-SOURCES.md) e os [pareceres brasileiros](BRAZIL-SOURCES.md). Isso conclui a #52. O [roadmap](ROADMAP.md) acompanha as pendências independentes das #50, #54 e #63. As seções seguintes preservam o diagnóstico anterior ao aceite.

## #50 · Direitos e barreira de publicação

Conferi os vínculos entre [inventário](licensing/source-rights.json), [edições](licensing/source-editions.json) e [decisões de componente](licensing/component-rights.json). As 57 fontes e os sete acréscimos eram o corte inicial. Em 23/12/2026 havia 72 fontes, 74 edições no catálogo e três edições compartilhadas à parte. Os 64 registros de decisão são por componente. Só os valores da Ember e as coordenadas do Wikidata constam como abertos nesse conjunto. Não há autorização real.

O [filtro de componentes](../src/package-release.mjs) exige uma decisão única, aberta e com redistribuição permitida. A [barreira](../src/publication-gate.mjs) verifica edição, evidência, licença e crédito quando exigido. A [renderização](../scripts/render.mjs) vincula a autorização ao conteúdo, aos ativos e ao HTML final. Os testes de recusa e preservação da edição ativa passaram.

**Limite encontrado.** A decisão aberta e a permissão de redistribuir não bastam para concluir que toda destinação comercial ou adaptação é válida. O filtro não avalia separadamente a finalidade de uso. A curadoria precisa conferir esses campos para o destino antes de assinar. Também permanece fora do alcance automático detectar dados reais apresentados como demonstração. Manter as edições compartilhadas bloqueadas até identificação e revisão de mapa, ícones, textos e código.

**Aceite pendente.** Outra pessoa deve confrontar as decisões com a evidência primária e revisar a barreira. Não reclassificar fontes condicionais por inferência. As decisões 18 e 19 tratam da autorização e de uso não comercial.

**Atualização de 23/12/2026.** Enquanto não houver outra pessoa, o responsável faz essa revisão ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)). Ela não é independente, segue pendente, e a revisão independente volta a ser exigida quando o projeto ganhar outras pessoas, inclusive para o que tiver sido liberado.

## #52 · Publicadores e tolerância

Cruzei os identificadores normalizados do inventário com os 72 [publicadores](curation/source-publishers.json). Somando os usos em `detalhes-nacionais` por tipo, obtive 48 registros estatais, 34 setoriais e 9 intergovernamentais. Só o órgão estatal do próprio território recebe a indicação oficial. O [relatório do MATEXIL, pp. 6 e 23](https://matexil.org/Files/337486323_325f1b0f51815d0b87a8365c8d4fef.pdf#page=23) descreve a representação dos membros e o registro sob a seção 8 do Companies Act. Recomendo manter a classificação setorial. Esta verificação não incluiu os estatutos de todas as instituições.

**Regressão reproduzida.** No exemplo fictício com total 100, as partes 60 e 40,5 eram recusadas. O cálculo anterior produzia um teto de 100,49999999999999. Calcular a margem antes de adicioná-la ao total corrige esse caso no recorte e na interface. O teste cobre as somas 100,499, 100,5 e 100,501. Aceita as duas primeiras e recusa a última.

**Decisão 20.** Manter 0,5% nos testes. Para uso científico, recomendo exigir a precisão documentada da série e justificar qualquer exceção. A correção aritmética não determina a margem científica nem implementa configuração por série.

## #54 · Poliéster

Revisei as [fichas e pareceres](POLYESTER-SOURCES.md). Mantenho a recomendação de tabela por fonte e território, sujeita aos direitos. Nenhum dos três mapas propostos tem base comparável. A inclusão de reciclados da China não pode ser presumida no Japão. A Índia tem exercício fiscal e fontes sobrepostas. No PRODCOM, produção vendida não preenche lacunas da produção total. No Brasil, o sigilo do IBGE e as estimativas setoriais impedem completar as séries por equivalência.

Em 22/12/2026, conferi os termos do [e-Stat](https://www.e-stat.go.jp/en/terms-of-use) para números e tabelas simples, as [exceções do Eurostat](https://ec.europa.eu/eurostat/help/copyright-notice) para terceiros e a [atribuição exigida em Taiwan](https://data.gov.tw/en/license). Esta última depende de a série estar sob a licença indicada. Não verifiquei todas as edições primárias nem os termos de todas as associações.

**Pendências.** A ficha coreana não comprova a fonte primária e o universo de 2025. A de Taiwan não comprova edição, vigência da revisão nem tratamento de reciclados. Obter as evidências ou aceitar explicitamente a indisponibilidade documentada. A revisão por outra pessoa continua necessária. Não solicitar termos a terceiros sem rever a [governança](GOVERNANCE.md).

## #63 · Brasil

As [fichas brasileiras](BRAZIL-SOURCES.md) cobrem os 19 temas além do poliéster. Doze foram pesquisados nas rodadas anteriores, quatro já tinham dados no acervo e três receberam parecer de indisponibilidade ou contexto. As buscas sem resultado são parte do diagnóstico. Nenhuma substituição no mapa. Conferir em revisão independente os recortes, as unidades de cada produto e as ressalvas de reuso registradas no [inventário](licensing/SOURCE-RIGHTS.md).

## Reprodução

Executar na raiz, sem o acervo científico:

```sh
node --test tests/publication-gate.test.mjs tests/rights-evidence.test.mjs tests/national-details.test.mjs tests/slice.test.mjs
npm run validate
npm test
npm run build
```
