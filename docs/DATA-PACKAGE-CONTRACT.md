# Contrato de pacotes · 0.1.0 a 0.4.0

D01 · #43 do repositório anterior · [Plano](DATA-ENGINEERING.md) · [Decisão 14](#decisão-14--versão-020).

Este repositório guarda os exemplos inventados em `fixtures/packages/` e, em `packages/`, os pacotes com dados reais de direitos abertos ([decisão 15](DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15)). Nenhum pacote autoriza coleta, redistribuição ou publicação.

## Decisão 14 · versão 0.2.0

Felipe Fonseca da Silva aprovou o contrato em 22/12/2026, com três ajustes para dados reais. A versão 0.1.0 continua válida para os exemplos fictícios, sem mudança nos arquivos. O dicionário abaixo vale para as duas, com estas diferenças:

| Arquivo | O que muda no 0.2.0 |
|---|---|
| manifest.json | `state` admite `synthetic` e `scientific`. O estado não muda entre versões do pacote, e uma edição não mistura os dois. |
| sources.json | `url` admite endereço `http` ou `https`. Pacote científico usa endereço real, e pacote fictício continua com `.invalid`. |
| methods.json | `operation` admite `ratio`, a razão entre duas medidas multiplicada por `factor`. `input_unit` é a unidade das duas medidas. Para porcentagem, o fator é 100. |
| observations.json | Com `ratio`, `transformation` traz `operands`, com `numerator` e `denominator`. Cada um tem `indicator`, `value` e `unit`. `original_value` guarda o número publicado, e `evidence_id` é obrigatório. O validador recalcula a razão. |
| index.json | `contract_version` é a mais nova entre as dos pacotes da edição, ou a da edição (0.3.0 ou 0.4.0) quando ela tem seleção. |

Os [esquemas 0.2.0](../schemas/packages/0.2.0/) trazem só os cinco arquivos que mudaram. Os outros seguem no 0.1.0.

`scientific` descreve o conteúdo e não libera nada. O validador recusa esse estado por padrão, inclusive em `fixtures/packages/`. Ele só é aceito em `packages/`, a pasta de dados reais da [decisão 15](DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15), com direitos abertos. Os direitos e a autorização da edição continuam verificados à parte.

Ensaio local de 23/12/2026, fora do repositório, com o recorte da Ember da [D07](D07.md). O pacote com três séries e 285 registros foi aceito e convertido, com 92 países em cada camada do mapa. Etiópia e Islândia usam a razão e preservam o percentual publicado. Nada do ensaio foi guardado.

## Versão 0.3.0 · seleção de camadas

O responsável decidiu em 23/12/2026 que [cada edição guarda a sua seleção de camadas](CIT-02.md#decisões-do-responsável--23122026). O 0.3.0 implementa a decisão (#118) e **muda só a edição**. Os pacotes continuam em 0.1.0 ou 0.2.0.

| Arquivo | O que muda no 0.3.0 |
|---|---|
| `releases/<id>/index.json` | Traz `date`, a data da decisão que gerou a edição, e `selection_sha256`, o resumo da seleção. `contract_version` é a da edição, 0.3.0 nas gravadas antes da [nota do indicador](#versão-040--nota-do-indicador) e 0.4.0 nas novas, mesmo quando todos os pacotes são anteriores. |
| `releases/<id>/selection.json` | Novo. O que a edição oferece, os publicadores dos detalhes nacionais e o crédito de cada fonte. |
| dois.json | Novo e opcional, na raiz dos pacotes. Liga uma edição científica ao DOI do depósito. |

**A seleção é obrigatória em toda edição com pacote científico.** Sem ela, o validador e a leitura recusam a edição, inclusive a montada só com pacotes 0.2.0. Índice 0.3.0 ou 0.4.0 sempre tem `selection.json`, e índice anterior nunca tem. As edições fictícias 0.1.0 e 0.2.0 seguem válidas e restauráveis, sem mudança nos arquivos.

### selection.json

| Campo | Regra |
|---|---|
| `selections` | Lista ordenada, com pelo menos um item. Cada item traz `id`, `label`, `as` (`layer`, `table`, `detail`, `context` ou `sites`), `series_id`, `source_id`, `edition_id`, `dimensions` e `period`. O mesmo recorte não se repete no mesmo destino. |
| `period` | `{ "mode": "common", "start", "end" }` para datas exatas ou `{ "mode": "latest" }` para o último valor de cada entidade. |
| `layer` | Só com `as: "layer"`: `resource_id`, `stage_id` e `stage_type`. É o `legacy` do conversor. Precisa corresponder ao tema e ao indicador da série em `fixtures/resource-schema.json`. Duas escolhas não ocupam a mesma camada. |
| `measure_type`, `coordinate_source` | Só com `as: "sites"`: o tipo de medida e a fonte e a edição das coordenadas. A fonte das coordenadas precisa de decisão `coordinates` em `rights.json`. As ofertas de pontos da mesma série, fonte e dimensões usam a mesma medida e a mesma fonte de coordenadas. Em `packages/`, essa fonte precisa de direito aberto e edição identificada no inventário oficial. |
| `publishers` | Tipo e território do publicador de cada fonte usada com `as: "detail"`, sem faltar nem sobrar. Copiar de [source-publishers.json](curation/source-publishers.json). |
| `credits` | Texto pronto por fonte, edição e componente, com licença e aviso de transformação: `values` para cada fonte oferecida e `coordinates` para cada fonte de coordenadas, sem faltar nem sobrar. No 0.4.0, o crédito dos valores pode trazer [`notes`](#versão-040--nota-do-indicador). |

O crédito fica na edição, e não no pacote ou no registro de direitos, por dois motivos. A fonte das coordenadas pode não estar em pacote algum, e uma edição só com pacotes 0.2.0 também precisa dele. A redação é de A e B, e o texto não concede direito.

```json
{
  "selections": [
    { "id": "geracao", "label": "Geração fictícia", "as": "layer",
      "series_id": "demo-geracao", "source_id": "demo-rede", "edition_id": "ed-2026",
      "dimensions": {}, "period": { "mode": "common", "start": "2025-01-01", "end": "2025-12-31" },
      "layer": { "resource_id": "eletricidade", "stage_id": "geracao", "stage_type": "energy_context" } }
  ],
  "publishers": [],
  "credits": [
    { "source_id": "demo-rede", "edition_id": "ed-2026", "component": "values",
      "text": "Observatório elétrico fictício, edição 2026, licença fictícia. Recorte de 2025 pelo ModAtlas." }
  ]
}
```

### Versão 0.4.0 · nota do indicador

O responsável aprovou em 30/12/2026 a [divisão do crédito](superpowers/specs/2026-12-30-credito-por-indicador-design.md) em texto comum da fonte, em `text`, e nota de cada indicador, em `notes` (#16). A citação junta o texto comum, uma vez, às notas dos indicadores na tela.

```json
{ "source_id": "demo-rede", "edition_id": "ed-2026", "component": "values",
  "text": "Observatório elétrico fictício, edição 2026, licença fictícia. Recorte de 2025 pelo ModAtlas.",
  "notes": [{ "series_id": "demo-renovaveis", "text": "Na participação renovável fictícia, um valor é calculado pelo ModAtlas." }] }
```

- `notes` é opcional, só acompanha `component: "values"` e não pode ser lista vazia. Cada série aparece uma vez e precisa ser oferecida pela edição com aquela fonte.
- **A nota é obrigatória quando o recorte oferecido traz valor transformado pelo ModAtlas** (`transformation` preenchido), por razão ou por conversão de unidade. Correção entre versões (`correction`) não a exige.
- A nota diz de que indicador trata, porque numa vista com dois ela vem depois do texto comum. O validador confere se ela existe, e a [curadoria](licensing/CURATION.md), se está certa.
- As edições novas com seleção saem em 0.4.0, com ou sem notas. As gravadas em 0.3.0, como a `eletricidade-2025`, continuam válidas, restauráveis e com o crédito inteiro em cada indicador. Um índice 0.3.0 com `notes` é recusado.

O [esquema de direitos 0.4.0](../schemas/packages/0.4.0/rights.schema.json) é outra mudança, a da categoria não comercial (#8). Ele depende da pasta, e não do contrato da edição: em `packages/`, `rights.json` segue no 0.1.0.

### dois.json

Lista com `release_id`, `doi` (só o identificador, como `10.1234/exemplo`), `registered_on` e `reference`, o link da issue ou do PR. Fica fora da pasta da edição porque o depósito pode vir depois, e a pasta não pode ser regravada. Cada edição tem no máximo um DOI, e edição fictícia não recebe nenhum. O arquivo é mantido à mão e não autoriza depósito.

### withdrawals.json

Lista opcional, na raiz dos pacotes, escrita pelos comandos `withdraw` e `reinstate` ([manutenção](DATA-MAINTENANCE.md#retirar-uma-edição)). Cada linha traz `release_id`, `index_sha256`, `packages` (cópia da lista do índice), `selection_sha256` ou nulo, `series` (os `series_id` da edição), `doi` ou nulo, copiado de `dois.json`, `withdrawn_on`, `reason`, `decided_by`, `reference` ou nulo e `reinstated`, que é nulo enquanto a retirada vale. Na volta, `reinstated` recebe `decided_on`, `reason`, `decided_by` e `reference`. Nova retirada da mesma edição é outra linha. A regra está em código, em [package-release.mjs](../src/package-release.mjs), e não em esquema.

A **edição ativa** continua em `maintenance/active-release.json` ([manutenção](DATA-MAINTENANCE.md)). Uma edição com retirada aberta nunca é a ativa, mesmo que o arquivo a cite.

Nenhuma edição 0.3.0 ou 0.4.0 está em `fixtures/packages/`. Os [testes](../tests/package-selection.test.mjs) geram edições fictícias em pasta temporária, com o [piloto fictício](../fixtures/pilot-ember.mjs).

## Como reproduzir

Na raiz do repositório com Node.js 22, execute `node --test tests/packages.test.mjs` sem rede ou instalação de dependências. Abra os [índices](../fixtures/packages/releases/) e compare as versões [1.0.0](../fixtures/packages/demo-celulose/1.0.0/) e [1.1.0](../fixtures/packages/demo-celulose/1.1.0/). A segunda preserva quatro registros e acrescenta um quinto. Confira o sinal E, a unidade original em kg, a conversão em t, o zero do local B sem polígono e a ausência do local C.

Os testes verificam casos conhecidos. Para conferir também a estrutura de cada JSON contra os [esquemas 2020-12](../schemas/packages/0.1.0/), use, por exemplo, PowerShell 7.4 ou superior na raiz.

```powershell
$ErrorActionPreference='Stop'
$tests=0
Get-ChildItem fixtures/packages -File -Recurse -Filter '*.json' | Where-Object BaseName -notin legacy,incompatibilities | ForEach-Object {
  $n=$_.BaseName
  if(!(Test-Json -LiteralPath $_.FullName -SchemaFile "schemas/packages/0.1.0/$n.schema.json")){throw $_}
  $tests++
}
"validated $tests"
```

O arquivo de regressão `legacy.json` guarda tuplas de recurso, etapa, métrica e tipo das 27 identidades anteriores, e `incompatibilities.json` reúne séries fictícias de poliéster e silício que não podem compartilhar identidade. Os dois ficam fora do contrato de pacotes. A D02 automatiza a validação geral de esquemas, datas, referências, unicidade entre pacotes, coerência de unidades e recálculo com mensagens por arquivo e registro. Para conferir, execute `npm run validate:packages` e consulte o [manual de validação](DATA-VALIDATION.md). O CI verifica os esquemas e as regras semânticas do piloto.

## Dicionário

JSON UTF-8 com LF. Os esquemas definem tipos e enumerações. A raiz do ensaio é [fixtures/packages](../fixtures/packages/). Cada pasta `<package_id>/<version>/` contém o manifesto, listas de registros e documentação conforme [seção 2 do plano](DATA-ENGINEERING.md). Para atualizar, crie outra pasta e outro índice. Preserve os anteriores. Registre escopo, créditos, responsáveis, reprodução e reversão no README e justifique mudanças no CHANGELOG.

### Edição e autoria

| Arquivo | Campos e regras |
|---|---|
| releases/<id>/index.json | `release_id` identifica o corte do atlas. `contract_version` seleciona os esquemas e `converter_version` fixa a versão do conversor. `packages` fixa `package_id`, `version` e `manifest_sha256` por pacote. `registry_sha256` e `rights_sha256` fixam as cópias `registry.json` e `rights.json` guardadas na mesma pasta. A edição se reproduz a partir dessas cópias, sem voltar a um commit antigo. |
| registry.json | Cada `series_id` global tem um único `package_id` responsável e aponta para `indicator_id` e `definition_version`. Nunca recicle IDs. O registro atual cresce. Cada entrada guardada numa edição deve continuar nele sem alteração. |
| revisions.json | Opcional, na raiz. Cada decisão traz `package_id`, `version`, `type`, `decided_on`, `reason` e `reference`. `observation_withdrawn` identifica em `observation` a chave retirada. `entity_renamed` traz `entity`, `previous_name` e `name`. Precisa corresponder a uma mudança real entre a versão indicada e a anterior. |
| manifest.json | `package_id` é estável. `version` identifica conteúdo imutável. A exceção única de migração das oito fixtures do PR #46 está documentada no [manual D02](DATA-VALIDATION.md). `contract_version` identifica o formato. `history` traz `debut_reason` na estreia ou `previous` na atualização. `state` admite apenas `synthetic` no 0.1.0. |
| manifest.json | `maintainers.primary` e `backup` indicam equipes titular e suplente na criação. `cadence` é a periodicidade de revisão e `first_review` é a primeira data prevista. `files` lista cada arquivo exceto o manifesto, com nome relativo `path`, tamanho `bytes`, contagem `records` (null em Markdown) e `sha256` dos bytes exatos. |

### Série, fonte e evidência

| Arquivo | Campos e regras |
|---|---|
| series.json | `series_id` liga o tema `theme_id` ao indicador `indicator_id` na definição `definition_version`. A relação entre eixo e tema fica fora das observações. `product`, `process`, `unit`, `basis` e `universe` especificam produto, etapa, unidade final, base de medida e população coberta. Mudança substantiva exige nova identidade ou definição com ruptura documentada. |
| series.json | `frequency` indica periodicidade, `calendar` distingue ano civil, fiscal e safra. `dimensions` lista os nomes das dimensões. Cada item de `operations` traz operação `operation`, permissão `allowed` e justificativa `reason`. Omissão não concede permissão. |
| series.json | Com o mesmo `series_id` e a mesma `definition_version`, nenhum campo substantivo muda entre versões. Quando a série alimenta uma das 27 camadas atuais, `indicator_id` é igual à `metric` e `theme_id` ao recurso, e a etapa e o tipo vêm desse par. |
| sources.json | `source_id` identifica a fonte, `edition_id` a publicação dentro dela e `product_id` o produto consultado. `publisher` é o publicador, `role` o papel segundo src/provenance.mjs, `url` o endereço fictício, `accessed_at` a data da consulta, `locator` a tabela ou página e `coverage` a cobertura. A combinação de `source_id` e `edition_id` é global. Produto, publicador e URL não mudam entre pacotes; papel, cobertura, localizador, data de acesso e referências de direitos podem ser específicos de cada pacote. Na futura adaptação para a interface, projetar `source_id` em `source.id` sem gravar dois identificadores. |
| sources.json | Cada item de `rights` liga `component` a `rights_id`. A fonte só referencia a decisão. Para dados reais, a referência resolve para o ID único em [component-rights.json](licensing/component-rights.json), que separa `source_id`, `edition_id` e `component` ([curadoria D03](licensing/CURATION.md)). O inventário por fonte guarda a evidência dos termos. |
| rights.json | Simulação externa ao pacote. Em `packages-nao-comercial/`, segue o esquema 0.4.0, que só acrescenta o estado `verified_noncommercial` (#8). As demais pastas continuam no 0.1.0. `id` identifica a decisão para `source_id`, `edition_id` e `component`. `estado` usa o vocabulário da [governança](DATA-GOVERNANCE.md). Os campos `license_id`, `license_url`, `verified_at`, `redistribution_allowed`, `commercial_use_allowed`, `derivatives_allowed`, `attribution_required`, `evidence_url` e `notes` seguem a governança. `notes` corresponde a `notas_e_inferencia` no inventário. null significa incerteza. Nenhum estado simulado libera uso real. |
| Permissão de uso | A cópia da edição registra o que se sabia no corte. A permissão vale pelo registro atual. O piloto exige um ID único e uma única decisão para a combinação de fonte, edição e componente, com `estado` igual a `verified_open` e `redistribution_allowed`, `commercial_use_allowed` e `derivatives_allowed` iguais a true (decisões 18 e 19). Até haver comprovação do cumprimento das condições, `verified_conditional` fica bloqueado mesmo com o campo de redistribuição positivo. Revogação, condição, ausência ou incerteza bloqueiam também as edições antigas ([package-release.mjs](../src/package-release.mjs)). |
| evidence.json | `evidence_id` identifica uma decisão metodológica `decision` com justificativa `reason`, fonte `source_id`, edição `edition_id`, tema `theme_id` e série `series_id` (null para contexto do tema). Pacotes documentais omitem observações. |

### Valores e métodos

| Arquivo | Campos e regras |
|---|---|
| observations.json | A chave por versão combina `series_id`, `source_id`, `edition_id`, `entity`, limites inclusivos `start` e `end` e os pares de `dimensions` ordenados pelo nome. Uma troca de valor ou sinalizador não abre uma segunda linha. Fontes concorrentes permanecem separadas até decisão de curadoria. |
| observations.json | `entity.kind` distingue território, instalação ou agregado global com `id` estável. O id global `outros` é reservado ao agregado em que a fonte reúne os países que não individualiza (#7). Ele fica na tabela de dados da edição, na legenda, na imagem da vista e, quando tem número, em uma linha da tabela da tela, fora do mapa, do ranking e do denominador, que continua a ser o total mundial publicado. No mesmo recorte são obrigatórios os países e, quando `outros` tem valor, um país com valor e um único total mundial. Em unidade que se soma, os países com `outros` não podem passar do total além da folga de arredondamento. No último disponível, um `outros` mais antigo que o restante sai do recorte. Um segundo agregado global com outro id é recusado. Nada atribui valor ou pertencimento de `outros` a um país. Territórios, origem e destino usam três letras maiúsculas no padrão ISO 3166-1. Os exemplos usam a faixa reservada XAA a XZZ. Fluxos usam `flow` com origem `origin`, destino `destination`, direção `direction`, classificação `classification`, revisão `revision` e código textual `product_code`. A ordem importa. |
| observations.json | `original_value` e `original_unit` preservam a medida recebida. `status` distingue valor informado, zero explícito e quatro motivos de ausência. Ausência exige valor e transformação null e justificativa `reason`. `flag` preserva o sinal da fonte ou null. |
| observations.json | `origin` descreve a origem estatística, inclusive estimativa ou imputação. `revision_state` separa provisório, revisado e não especificado. `transformation` é null ou contém `method_id`, `version` e resultado `value`. Na projeção legada, conversões correspondem a `atlas_converted`. Reservar `atlas_derived` para derivações futuras. Preservar origem e revisão no pacote. |
| observations.json | `correction` é null ou traz `previous_version`, `previous_value`, `previous_status` e `reason`. Um registro que muda de valor, sinal ou estado precisa dessa referência, e nenhum registro some sem justificativa. Quando o registro permanece inalterado, preserve a última referência de correção. A retirada autorizada é registrada em `revisions.json` ([manutenção de pacotes](DATA-MAINTENANCE.md)). |
| observations.json | `evidence_id` é null ou aponta para uma evidência `supports_value` da mesma série, fonte e edição. É obrigatório para zero explícito e para `modeled_by_source`. A evidência é uma declaração a revisar, sem conferência automática do conteúdo. Uma conversão de zero explícito deve resultar exatamente em zero. |
| Entre versões | A mesma edição de fonte só muda `accessed_at` e os vínculos de direitos. Entidade mantém nome e polígono (que pode passar a existir), histórico de instalação só cresce ou encerra o período aberto, e evidência não muda. A correção de um nome é registrada em `revisions.json`. |
| entities.json | Obrigatório quando há observações. Cada entidade citada tem `kind`, `id` e `name`. Território informa em `mappable` se há polígono. Instalação traz `history` com início, fim, operador, território, coordenadas e precisão, sem mudar de ID. |
| methods.json | `method_id` e `version` fixam a regra. `operation` multiplica ou divide a entrada em `input_unit` pelo `factor` positivo para obter `output_unit`. `precision` indica casas decimais e `tolerance` o erro absoluto admissível na saída. `missing` propaga null. O 0.1.0 só admite essas conversões declarativas. |

Os testes de poliéster e silício mostram que universos, produtos e medidas diferentes exigem séries distintas, sem soma nem comparação. A avaliação de comparabilidade, inclusive o tratamento dos detalhes nacionais, está em [recortes e comparabilidade](DATA-COMPARABILITY.md). A geração e a restauração do índice estão em [manutenção de pacotes](DATA-MAINTENANCE.md).
