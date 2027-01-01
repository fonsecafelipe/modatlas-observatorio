# Leitura de uma edição do ModAtlas

Proposta da #86 do repositório anterior para a #87. Incorpora o parecer de C (#96, comentário 7999277297) e o de D ([CIT-02](CIT-02.md)). A #87 está em [data-reader.mjs](../src/data-reader.mjs), [data-artifacts.mjs](../src/data-artifacts.mjs) e [publish-web.mjs](../scripts/publish-web.mjs), que grava `dist/web/` com `npm run build:web`. A página chama o leitor por [web-view.mjs](../src/ui/web-view.mjs).

## O que a interface solicita

O mesmo leitor assíncrono atende a web e, desde a #92, o [arquivo único](#arquivo-único) para uso sem internet. A demonstração completa continua no caminho anterior (`loadDemoData` e `buildPayload`), que não tem `release_id` nem `series_id` e traz campos que o conversor não produz, como países, eixos, contexto dos temas e registro de fontes. Cada operação sobre uma edição recebe `release_id` explícito. A versão do leitor é independente das versões do [pacote](DATA-PACKAGE-CONTRACT.md) e do [conversor](../src/package-converter.mjs).

| Operação | Entrada adicional | Resultado |
|---|---|---|
| `releases()` | Nenhuma, nem `release_id` | A edição ativa em `active`, ou `null`, e a lista de edições, com a data das retiradas |
| `catalog(release_id)` | Nenhuma | Data e DOI da edição, temas e indicadores, IDs das séries, fontes e edições oferecidas, períodos e dimensões selecionáveis. Sem observações. |
| `metadata(release_id, series_id, source_id, edition_id)` | A combinação vem do catálogo | Definição e versão, unidade, base, cobertura, calendário, método, proveniência e crédito pronto. Sem observações. |
| `read(release_id, selection)` | Lista ordenada de seleções do conversor | `tables`, `stages`, `nationalDetails`, `globalContext` e `industrialEvidence`, com os mesmos vereditos de operação e comparação. |

Cada sucesso sobre uma edição devolve `{release_id, reader_version, contract_version, converter_version, packages, data}`. `reader_version` é a versão deste formato de leitura, e `contract_version` repete a do índice da edição, que segue o contrato de pacotes. Em `packages`, preservar ID, versão e resumo do manifesto de cada pacote usado. O catálogo resolve o indicador em séries, sem escolher silenciosamente entre fontes. A edição da fonte (`edition_id`) difere da edição do Atlas (`release_id`).

Cada seleção traz `id` único na consulta, `label`, `as`, `series_id`, `source_id`, `edition_id`, todas as `dimensions` e `period`. O adaptador resolve rótulos e destinos autorizados pelo catálogo. Aplicam-se os campos adicionais de instalações do conversor. `common` exige início e fim exatos. `latest` mantém o período efetivo por entidade e os avisos sobre períodos mistos. As linhas de `latest` seguem a ordem do pacote desde a #118. Em séries com métodos diferentes, a ordem das linhas e o texto de método podem diferir dos gerados antes. Nenhum valor muda. O recorte inclui os agregados previstos. Filtrar visualmente países depois da leitura não redefine o universo nem o denominador.

**Escala do mapa.** O conversor define a escala de cada camada em `stages[].stage.scale`, pela unidade da série, e nunca pelo nome do indicador. Porcentagem usa escala linear de 0 a 100. As outras medidas que não se somam, como a intensidade de carbono, usam escala linear de 0 ao maior valor com lugar no mapa. As quantidades e as unidades desconhecidas usam escala logarítmica (`log1p`), assim como a camada sem valor acima de zero. Porcentagem acima de 100 fica na cor do limite, e a tabela traz o valor. A escala não é gravada nos dados da edição: é calculada na leitura.

**Dados para a #16.** `catalog` traz `date` e `doi`, que são `null` quando a edição não os registra. Um link sem `release` abre a edição ativa de `releases()`. Se `active` for `null`, a página não escolhe outra sozinha.

## Seleção registrada na edição

**Decisão do responsável, 23/12/2026.** Cada edição guarda a sua seleção de camadas, em arquivo próprio na pasta da edição e com o resumo no índice. Isso pede o contrato de pacotes 0.3.0. **A partir do 0.3.0, a seleção é obrigatória na edição científica**, e sem ela a edição é recusada. Os exemplos 0.1.0 e 0.2.0 continuam válidos.

O [contrato 0.3.0](DATA-PACKAGE-CONTRACT.md#versão-030--seleção-de-camadas) implementa a decisão (#118). `readRelease` devolve a seleção em `selection`, e `release_id`, tema e etapa bastam para chegar a série, fonte, edição da fonte, dimensões e período.

**A leitura só aceita o que a edição registrou.** Conferem-se série, fonte, edição da fonte, destino, dimensões e período. Um recorte diferente da mesma série é recusado, e a tabela de qualquer destino oferecido continua permitida. Cada escolha do catálogo pode ser devolvida a `read` como veio.

## O que a resposta precisa trazer

- `catalog` relaciona os IDs de recurso e etapa às seleções autorizadas, com ordem, nomes, sinônimos, eixo, unidade, períodos, tipo de representação e disponibilidade, inclusive quando há só tabela. Nomes dos países e geometria podem continuar locais. A entrada neutra e Temas não pedem observações.
- `read` liga cada camada à sua tabela, com o `id` da seleção em `stage.selection_id`. As datas de início e fim ficam nas linhas da tabela. O campo não muda nenhum valor, e a versão do conversor segue 0.1.0 para que as edições já geradas continuem restauráveis.
- `metadata` devolve o crédito pronto da fonte, com licença e aviso de transformação. A interface não monta a atribuição. O texto vem de `credits`, na seleção da edição: o dos valores e, quando a edição publica pontos, o da fonte das coordenadas. Desde o 0.4.0, o crédito traz em `note` a [nota da própria série](DATA-PACKAGE-CONTRACT.md#versão-040--nota-do-indicador), quando há, e a citação a junta ao texto comum. Uma edição anterior ao 0.3.0 devolve a lista vazia. A e B definem a redação.

## Artefatos

`buildArtifacts` recebe edições lidas por `readRelease`, os direitos atuais, a edição ativa e as retiradas. Uma edição fictícia anterior ao 0.3.0 precisa também da oferta declarada em `offered`, que é recusada quando a edição já registra a sua. Devolve textos em memória e não grava nada. Quem grava é `publishWeb`, descrito em [Gravação](#gravação). As anotações internas dos direitos (`notes`) ficam de fora. Uma edição retirada cuja pasta não foi lida continua no índice, com a data.

| Artefato | Conteúdo |
|---|---|
| `releases.json` | `active`, a edição ativa, e `releases`, com o resumo do catálogo ou a data da retirada de cada uma. É o único que continua ao lado da [página de aviso](DATA-MAINTENANCE.md#página-sem-edição) |
| `<release_id>/catalog.json` | Estado da edição em `data.state`, `synthetic` ou `scientific`, uso em `data.use`, data, DOI, seleções oferecidas, na ordem, pacotes, publicadores e o resumo de cada artefato. Sem observações |
| `<release_id>/metadata/<série>--<fonte>--<edição>.json` | Série, fonte, métodos, evidências, direitos e créditos |
| `<release_id>/observations/<série>--<fonte>--<edição>.json` | Só os registros dos recortes oferecidos da série nessa fonte. Da instalação, só o operador e o local em vigor nesses registros, com coordenadas quando a edição pode publicá-las |

`createReader` recebe uma função que busca o texto de um artefato, confere o resumo de cada um e só baixa as observações das séries pedidas. O [cache](#cache) é opcional.

Cada seleção do catálogo traz `id`, `label`, `as`, série, fonte, edição da fonte, tema, indicador, recurso e etapa (nas camadas), unidade, dimensões, período e o pacote. `period` é o recorte a pedir, e `periods` lista as datas que aparecem nele. Nas instalações, traz também a medida e a fonte das coordenadas, e a leitura usa as do catálogo, escolhidas pelas dimensões, não as de quem chama. Duas ofertas de pontos com o mesmo recorte não podem divergir nelas. A resposta de `read` e de `metadata` lista só os pacotes usados. Sinônimos e eixo ainda não têm origem nos pacotes. Uma combinação sem autorização não aparece como indisponível: ela impede gerar a edição inteira.

**Estado da edição.** `catalog()` o devolve em `data.state`. Só `scientific` indica dados reais: diante de outro valor ou da falta dele, trate a edição como fictícia. A página informa o próprio estado em `createWebReader({ state })`, e o leitor recusa com `INTEGRITY` toda leitura de edição do outro estado, também na aba que já estava aberta quando a saída foi trocada. `buildArtifacts` só aceita pacote científico com `scientific: true` e recusa a mistura de estados na edição e na saída.

**Uso da edição.** `data.use` é `open` ou `noncommercial`, e cada item de `data.selections` traz o seu `use`. O valor é calculado dos direitos na montagem e refeito na barreira, nunca declarado. Seleções da mesma série, fonte e edição dividem o arquivo e, por isso, o uso: uma tabela ao lado de pontos com coordenadas não comerciais também é `noncommercial`. Uma seleção não comercial torna a edição não comercial. A página que oferecer edição `noncommercial` precisa mostrar o aviso de uso. `buildArtifacts` só aceita fonte não comercial com `noncommercial: true`, além de `scientific: true` ([regra](licensing/CURATION.md#regra-da-categoria-não-comercial)).

Antes de emitir, `buildArtifacts` passa a oferta inteira pelo conversor, para o catálogo não anunciar o que a leitura recusa. Recusa também duas séries que gerem o mesmo nome de artefato. O gerador aplica as mesmas regras, para que toda edição gravada possa ser emitida. Uma evidência `supports_value` só sai com o registro que a cita.

**Coordenadas** têm direito próprio, o componente `coordinates` da fonte indicada na seleção. Uma instalação só leva coordenadas quando é oferecida como ponto, essa fonte tem as três permissões, ou é não comercial em uma montagem que a aceita, e a curadoria da série admite o ponto. Sem a permissão, a edição é recusada. Nas instalações oferecidas só como tabela, latitude, longitude e precisão saem vazias, mesmo que outra série publique os pontos da mesma instalação, e a operação de pontos aparece como não admitida.

## Barreira na saída web

[publication-gate.mjs](../src/publication-gate.mjs) confere a página e os artefatos juntos. As regras e a decisão sobre o destino `web` estão na [curadoria](licensing/CURATION.md#saída-web--destino-próprio). `publishWeb` chama assim, depois de `buildShell` e `buildArtifacts`:

```js
// 1. Antes de montar a página: estrutura, arquivos, direitos e crédito.
assertWebPublishable({ shell, files, policy, requireAuthorization: false })
// 2. Depois de montar: a mesma conferência, com a autorização de cada edição.
assertWebPublishable({ shell, files, policy, artifact: { assets_sha256, html_sha256 } })
assertOutput(html, shell, html_sha256)
```

- `shell` é o objeto embutido na página e `files`, o `Map` devolvido por `buildArtifacts`, sem alteração. Grave os mesmos textos que passaram pela conferência.
- `policy` é `{ decisions, editions, authorizations, target: 'web' }`, só com as autorizações de destino `web`. Na demonstração é `null`.
- Sem `artifact`, uma edição científica é recusada com `AUTHORIZATION`. `requireAuthorization: false` serve só à primeira passagem e à prévia, nunca à gravação.
- Registrar um DOI muda o catálogo e pede nova autorização da edição. Trocar a edição ativa entre as já autorizadas não pede.
- Para uma edição científica, `readWebPolicy(root)` lê a política em `docs/licensing/`, e `publishSite` a recebe em `policy`. `prepareWebAuthorization` devolve o rascunho da autorização de cada edição, com os resumos e os direitos empregados, sem gravar nada. Quem decide confere, acrescenta `decided_by` e `decided_at` e registra em `release-authorizations.json`. O rascunho sozinho não autoriza.
- `webDigests(shell, files)` devolve, por edição, `release_id`, `payload_sha256` e `data_sha256`, para montar a autorização a revisar. `assets_sha256` e `html_sha256` vêm da montagem.
- `checkWebOutput` recebe o mesmo e devolve a lista de `{ at, rule }` em vez de lançar erro. `arquivo[n]` é a posição em `files`, e `edição[n]`, a posição em `releases.json`.
- O `id` de cada seleção usa letras minúsculas, números, hífen e sublinhado, e começa por letra. O contrato 0.3.0 já exige esse formato.
- A geometria detalhada não entra em `files`. Ela é coberta por `assets_sha256`, embutida na versão portátil e gravada ao lado da página na saída web, também na científica (#47).

A barreira aceita o formato de leitura 0.2.0, descrito em [Artefatos](#artefatos). Campo novo na página ou nos artefatos precisa entrar antes na lista de permissão, com revisão de A. A edição científica precisa da seleção registrada, no contrato 0.3.0 ou 0.4.0. No 0.4.0, um indicador com valor transformado precisa da nota, e o 0.3.0 não a admite. Página científica precisa trazer em `sourceRegistry` o crédito dos componentes compartilhados que o exigem. `publishSite` os monta quando recebe a política: `fontCredits`, o das fontes tipográficas, e `projectCredits`, o do mapa, dos ícones, dos textos e do código. Cada crédito leva a licença da decisão vigente, e a barreira recusa outra.

## Gravação

`publishWeb` recebe a página e os arquivos, confere, monta e só então grava. Uma recusa não altera a saída anterior. Os arquivos de dados entram antes do índice, e a página por último. Uma falha no meio pode deixar arquivos de duas gerações, que o leitor recusa com `INTEGRITY`, pelo resumo ou porque o estado da edição não é o da página. Uma edição que saiu também pode continuar acessível pelo endereço antigo. Repetir o build corrige os dois casos. Depois da troca, os arquivos de edições que saíram são removidos. Um arquivo desconhecido em `data/` impede a gravação e não é apagado, e `data/` não pode ser um link.

O navegador só oferece o cálculo de resumos em HTTPS e em localhost. Fora disso, o leitor rejeita com `INSECURE`.

## Arquivo único

`publishPortable` grava um só `index.html` para uso sem internet (#92). É a página da saída web, com o mapa detalhado e os textos de `buildArtifacts` embutidos em `window.__ATLAS_FILES__`. Quando eles existem, `createWebReader` os lê por [portable-reader.mjs](../src/portable-reader.mjs) e não pede nada à rede. O resto da página não sabe a diferença.

- **Uma edição só, a ativa.** Um link que peça outra recebe `RELEASE_UNKNOWN`.
- **Resumos.** São conferidos como na web e acusam arquivo corrompido. Não provam que a cópia é a original, porque o resumo está no mesmo arquivo. Se o navegador não oferecer o cálculo ao abrir um arquivo do computador, a leitura segue sem ele, em vez de falhar com `INSECURE`.
- **Texto da cópia.** A seção "Cópia para uso sem internet", em Sobre, traz a edição, a data, os indicadores, os créditos e os limites, escritos na montagem.
- **Retirada.** Uma cópia baixada não consulta o índice publicado e continua a abrir depois da retirada. Ao retirar uma edição, apague as cópias sob controle do projeto e interrompa a distribuição.
- **Barreira.** O destino é `html`, com autorização própria ([curadoria](licensing/CURATION.md#arquivo-único-com-os-dados-de-uma-edição)).
- **Citação.** O arquivo aberto do computador não tem endereço público, e só as fontes dos dados podem ser copiadas. As demais citações ficam indisponíveis.

O piloto fictício tem 2,4 MB, ou cerca de 0,85 MB com gzip. Quase tudo é o mapa detalhado e a página, e os dados somam cerca de 20 KB. O ensaio com a rede desligada está em [check-portable.mjs](../scripts/check-portable.mjs).

## Entradas do conversor

Além da seleção, `convertEdition` exige `legacy` para `as: 'layer'` (recurso e etapa de cada série) e `publishers` para `as: 'detail'` (tipo de publicador). A partir do 0.3.0, os dois vêm da seleção da edição, por `converterInputs`, em [package-selection.mjs](../src/package-selection.mjs). O leitor os recebe do catálogo. Só a edição fictícia anterior ainda os recebe declarados, em `buildArtifacts`.

## Comportamento de quem consome

Na saída web, `initStore` recebe a página sem valores, e [web-view.mjs](../src/ui/web-view.mjs) lê a edição pedida no endereço ou, sem pedido, a ativa e, depois, as etapas de cada vista ([desenho](superpowers/specs/2026-12-23-ligacao-web-design.md)). O arquivo único segue o mesmo caminho, com os dados embutidos. A demonstração completa segue com o Atlas já montado.

**Avisos por edição (#120).** Os textos fixos do modelo sobre dados fictícios ficam em [edition-notices.mjs](../src/edition-notices.mjs), e a montagem os troca só quando a página declara `demo_only: false`. Sem essa marca, os avisos permanecem. Na página científica, [edition.mjs](../src/ui/edition.mjs) mostra o nome e a data da edição aberta e a fonte das camadas da vista (a demonstração completa não registra a data), e também escreve a nota da tabela. A montagem recusa edição científica com nome ou descrição de tema da demonstração. Um aviso novo no modelo precisa entrar na lista, e na interface só `edition.mjs` pode mencionar dados fictícios. `tests/edition-notices.test.mjs` confere as duas regras.

- As duas camadas de uma comparação vêm de uma única leitura ordenada.
- Só se aplica o resultado da solicitação vigente, inclusive em A → B → A. Limpar a vista também invalida a solicitação anterior. Sucesso ou erro atrasado não altera mapa, tabela, foco, anúncio ou estado de carregamento. Testar com promessas resolvidas fora de ordem.
- Zero é valor. A ausência por entidade mantém o motivo na tabela e na ficha.
- `PERIOD_CHOICE`, `DIMENSION_CHOICE` e `EMPTY` oferecem rever os filtros. `UNAVAILABLE` permite tentar de novo. Edição retirada e edição desconhecida têm mensagens diferentes. Uma operação recusada preserva as alternativas autorizadas. `INTEGRITY` e `BLOCKED` impedem a exibição do resultado.
- A nova seleção nunca é preenchida com dados da anterior.
- Carregamento e desfecho são anunciados sem mover o foco.

## Referência de paridade

Após `npm run validate:packages`, executar na raiz com Node em modo módulo. O exemplo verifica a conversão em memória, sem escrever saídas.

```js
import { readRelease } from './scripts/read-release.mjs'
import { convertEdition } from './src/package-converter.mjs'

const selection = [{
  id: 'polpa-alfa', label: 'Polpa fictícia', as: 'table',
  series_id: 'demo-polpa', source_id: 'alfa', edition_id: 'ed-a',
  dimensions: { grade: 'demo', form: 'fibra' },
  period: { mode: 'common', start: '2023-01-01', end: '2023-12-31' }
}]
for (const release of ['demo-a', 'demo-b']) {
  const { index, packages } = await readRelease('fixtures/packages', release)
  const expected = convertEdition({ packages, selection })
  console.log(index.release_id, index.packages[0].version, expected.tables.length)
}
```

O campo `data` da resposta é igual a `expected` para a mesma edição e seleção, inclusive em A → B → A, salvo nas instalações cujas coordenadas não saem, em que a operação de pontos aparece como não admitida. Valor original, unidade, origem, revisão e motivo de ausência são preservados. Um zero informado continua zero. Uma ausência mantém `null` e o estado da linha. Uma tabela válida sem autorização cartográfica continua disponível como tabela.

**Fixtures.** As edições `demo-a` e `demo-b` só admitem tabela. A paridade das camadas de mapa é testada com o [piloto fictício](../fixtures/pilot-ember.mjs), em duas edições. Detalhes nacionais e instalações são testados com as [fixtures de recorte](../fixtures/slice-cases.mjs). Contexto global e fluxos ainda não têm teste de paridade.

## Cache

`createWebReader` guarda os artefatos já conferidos na memória da página (#88).

- `releases.json` é pedido com `cache: 'no-cache'` a cada chamada, para o navegador conferir a cópia com o servidor. Sem ele, a leitura falha com `UNAVAILABLE`, mesmo com os dados guardados.
- Os demais arquivos são identificados por edição, nome e resumo, com limite de 8 MiB. Uma edição retirada ou fora do índice perde os seus.
- O endereço deles leva o resumo, em `?v=<sha256>`. Se o conteúdo não confere, o leitor pede de novo uma vez com `cache: 'reload'` e só então rejeita com `INTEGRITY`.
- `releases`, `catalog`, `metadata` e `read` aceitam `{ signal }` como último argumento. O cancelamento rejeita com `ABORTED`.

**Configuração da hospedagem**, como em `scripts/serve.mjs`:

| Endereço | `Cache-Control` |
|---|---|
| Página, `data/releases.json` e dados sem `?v=` | `no-store` |
| Dados com `?v=<sha256>` | `private, max-age=86400` |
| `map-detail-<sha256>.json` | `private, max-age=31536000, immutable` |

A validade de 1 dia limita o reaproveitamento, mas não garante que o navegador apague a cópia de uma edição retirada.

## Falhas e limites

- Rejeitar a promessa com `code` estável. Propagar os códigos de [SliceError](../src/slice.mjs). Para o que a edição não oferece, usar `SERIES`, `SOURCE_CHOICE`, `SELECTION` (destino), `DIMENSION_CHOICE` e `PERIOD_CHOICE`. `EMPTY` continua no conversor, mas uma edição com recorte vazio não chega a ser gerada. Usar `RELEASE_UNKNOWN` para edição desconhecida, `WITHDRAWN` para edição retirada, com a data da retirada, mostrada no aviso, `UNAVAILABLE` para falha de acesso, `INTEGRITY` para resumo divergente e `BLOCKED` para saída recusada. Sem resposta parcial, valores ou caminhos internos no erro. Não substituir a edição pedida por outra. Os mesmos códigos valem ao abrir um link. O leitor usa também `CONVERTER` quando a edição pede outra versão do conversor, `INSECURE` sem conexão segura e `ABORTED` quando a leitura é cancelada. Uma edição retirada não tem artefato emitido. O `readRelease`, usado para gerar os artefatos, e parte do conversor ainda lançam erros sem `code`. A retirada é registrada por `npm run packages -- withdraw` ([manutenção](DATA-MAINTENANCE.md#retirar-uma-edição)). O build web passa `withdrawnDates(root)` em `withdrawn` e `readActive(...)?.release_id ?? null` em `active`.
- Validar pacotes e integridade antes da conversão. Aplicar a [barreira](../src/publication-gate.mjs) com direitos vigentes e autorização específica por edição e destino antes de emitir qualquer arquivo. Catálogo, metadados, índices, auxiliares, cache e HTML também precisam passar por ela. Enquanto isso, `buildArtifacts` recusa a edição inteira quando algum componente oferecido não tem as permissões atuais e quando o estado de algum pacote não é o pedido. A conferência da saída web existe desde a #117 ([como chamar](#barreira-na-saída-web)), e `publishWeb` a usa. O leitor de disco do exemplo faz uma conferência parcial de integridade, sem o resumo do registro (`registry_sha256`), e não concede autorização. Rodar antes `npm run validate:packages`. Um componente bloqueado deve impedir a geração de saídas que o exponham.
- O cache segue a [seção própria](#cache). Só vale para a página aberta, que usa uma única versão do formato de leitura, e guarda arquivos, não resultados de seleção. O [arquivo único](#arquivo-único) resolve os mesmos recortes sem rede, com os mesmos erros para recortes ausentes, e não usa cache.

## Situação dos pontos de aceite

C e D responderam e o contrato pode orientar a #87 com dados sintéticos. O limite visual de duas camadas simultâneas continua valendo. O contrato 0.3.0 (#118) está implementado e vem antes do build web. Fica para a #74 o teste das três camadas sintéticas com indisponibilidade de uma delas e reversão.

Nenhum acordo sobre o build, a inicialização ou a integração do piloto está implícito nesta proposta.
