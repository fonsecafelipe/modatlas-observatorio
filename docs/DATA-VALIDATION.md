# Validação local e CI · D02

Issue #45 do repositório anterior · [Contrato](DATA-PACKAGE-CONTRACT.md) · [Plano](DATA-ENGINEERING.md)

## Antes de abrir um PR

Use Node.js 22 e PowerShell 7.4 ou superior (comando `pwsh` no PATH, disponível em Windows, Linux e macOS). O motor Test-Json verifica os esquemas JSON Schema 2020-12 locais. Não há dependências npm, download de esquemas ou consulta a fontes no validador. Execute na raiz:

```sh
npm run validate:packages
npm test
npm run validate
npm run build
```

Sem PowerShell 7, `npm test` testa as regras semânticas e pula o teste de esquema. `npm run validate:packages` recusa os pacotes, e o CI exige o motor completo.

O primeiro comando percorre todas as versões e índices em `fixtures/packages/`, verifica estruturas, inventário, SHA-256, referências, chaves, datas, direitos e conversões. A demo atual deve informar 22 documentos conformes e dois componentes bloqueados em cada edição. `USE_BLOCKED` registra ausência de autorização atual, mesmo quando a edição é estruturalmente válida. O piloto é exclusivamente sintético e nenhuma versão deste validador integra pacotes ao HTML. Nunca use a aprovação estrutural como licença.

A CI usa a mesma rotina, com histórico Git e o SHA da base do PR (`PACKAGES_BASE_SHA`), e rejeita mudanças em versões e índices existentes. Para repetir localmente, defina essa variável com o SHA completo de `main`. Quando a base já contém D02, a CI também valida a proposta e a imutabilidade com o código e os esquemas da base. O mesmo vale para `packages-nao-comercial/`, quando existir. Se a base ainda não souber conferir essa pasta, a CI a recusa com o código `BASE`. A imutabilidade vale também quando a base ainda não contém o validador. A única exceção é a migração dos oito JSON fictícios já revisados no commit `596698e` do PR #46, exclusivamente contra a base `919bf2d20660b596d171b2ee32a150f616f57043`. A lista de caminhos e seus SHA-256 está fixada em `src/package-immutability.mjs`; quaisquer outros bytes, caminhos ou bases são recusados quando alteram uma versão ou edição existente. Os conteúdos anteriores permanecem no histórico Git. Nenhuma exceção é concedida às próximas versões. O CI não roda no push direto para `main`, então toda mudança deve passar por PR. Alterações no validador, workflow ou esquemas precisam de revisão de engenharia independente antes do merge. Configurar proteção de branch e exigir CI/revisão continua sendo responsabilidade dos mantenedores. Em caso de mudança incompatível de esquema, planejar a migração separadamente.

## Diagnóstico

O comando retorna 1 em erro. Cada mensagem contém regra, caminho e, nas verificações semânticas por registro, índice começando em 1. Para erros de esquema, confira o arquivo no esquema indicado pelo nome do JSON. O programa não imprime os valores das observações, nem mensagens brutas do motor.

| Código | Correção |
|---|---|
| LAYOUT / READ / REQUIRED / EMPTY | Confira estrutura, arquivos esperados, UTF-8, JSON legível e ausência de links simbólicos. Pacote deve conter observações ou evidência. |
| SCHEMA / SCHEMA_ENGINE | Ajuste tipos, campos, padrões e estados segundo o esquema. Verifique a disponibilidade de pwsh 7.4+ se o motor falhar. |
| IDENTITY / INVENTORY / DIGEST | Refaça inventário, nome de pasta e resumos dos bytes originais. Não altere versões incorporadas. |
| DUPLICATE / REGISTRY / SERIES_CHANGE | Corrija colisão de IDs, definições, proprietários ou chaves de observação. Fontes concorrentes permanecem separadas. |
| REFERENCE / ENTITY / COORDINATES | Resolva fonte, série, tema e entidade. Preserve identificação mesmo sem polígono. Confira histórico e coordenadas. |
| CONTRACT | Pacotes usam 0.1.0 ou 0.2.0, e edições também o 0.3.0 e o 0.4.0. O índice precisa de versão igual ou mais nova que a dos pacotes. |
| SELECTION | Edição com pacote científico exige `selection.json` e índice 0.3.0 ou 0.4.0 ([contrato](DATA-PACKAGE-CONTRACT.md#versão-030--seleção-de-camadas)). |
| LAYER | `layer` só acompanha `as: "layer"` e precisa ser a camada do tema e do indicador da série. |
| PUBLISHER / CREDIT | Informe um publicador por fonte de detalhe nacional e um crédito por fonte oferecida e por fonte de coordenadas. Retire os que sobram. No 0.4.0, a [nota](DATA-PACKAGE-CONTRACT.md#versão-040--nota-do-indicador) é obrigatória para o indicador com valor transformado e só vale para série oferecida com aquela fonte. |
| OFFER | O conversor recusa a escolha indicada. Confira período, papel da fonte e operações admitidas pela série. Sem número de registro, o conflito é entre escolhas. |
| DOI | `dois.json` precisa ser uma lista de registros. Em cada um, use só o identificador (`10.…/…`) de uma edição científica existente ou retirada com o mesmo DOI. |
| WITHDRAWAL | Em `withdrawals.json`, confira campos, datas e resumo do índice. Os pacotes precisam ser os do índice. Só uma retirada aberta pode citar edição sem pasta, e uma versão removida não volta com outro conteúdo ([retirada](DATA-MAINTENANCE.md#retirar-uma-edição)). |
| STATE | Pacote científico só entra em `packages/` ou `packages-nao-comercial/`, e pacote fictício só em `fixtures/packages/`. Não misture estados na mesma edição nem entre versões do pacote. |
| RIGHTS_CLOSED / EDITION / SIZE | Em `packages/`, todo componente, inclusive as coordenadas, precisa de direito aberto e edição identificada em `docs/licensing/`. Em `packages-nao-comercial/`, vale também o direito [não comercial](licensing/CURATION.md#regra-da-categoria-não-comercial). A coordenada de uma instalação só entra se alguma edição mostrar a instalação como ponto, com valor e coordenada em vigor no recorte, e declarar a fonte. A declaração vale para todos os locais que a instalação tem naquela versão do pacote. Outras versões podem repeti-los, mas um local novo pede nova declaração. Antes da primeira incorporação, deixe sem coordenadas as instalações que nenhuma edição mostra. Cada versão tem até 5 MB. |
| COPY | Em `packages-nao-comercial/`, pacote só com direitos abertos precisa ser cópia idêntica do que está em `packages/`, e pacote não comercial não pode repetir um nome de lá. Basta a fonte das coordenadas ser não comercial. |
| SERIES_DUPLICATE | Em `packages-nao-comercial/`, a série já existe em `packages/` com outro pacote. Use outro identificador. |
| RELEASE_DUPLICATE | Uma edição de `packages-nao-comercial/` tem o nome de uma de `packages/`. Use outro nome. |
| SOURCE_URL | Pacote fictício usa endereço `.invalid`. Pacote científico usa endereço real, `http` ou `https`. |
| THEME | Use um tema de `fixtures/resource-schema.json`. A métrica de uma camada atual pertence ao tema dessa camada. |
| EVIDENCE | Zero e valor modelado pela fonte apontam, em `evidence_id`, para evidência `supports_value` da mesma série, fonte e edição. |
| SOURCE_IDENTITY | A combinação global de fonte e edição deve manter produto, publicador e URL em todos os pacotes. Papéis, localizadores, cobertura, data de acesso e referências de direitos podem ser próprios do pacote. |
| REVISION | Entre versões, a mesma edição de fonte, a entidade e a evidência não mudam. Registre nova edição ou novo ID. Correção de nome exige decisão em `revisions.json`. |
| REVISION_RECORD | A decisão em `revisions.json` não corresponde a uma retirada ou correção de nome naquela versão, ou está repetida. |
| ACTIVE / MAINTENANCE_* | Confira a edição ativa e os registros em `maintenance/` ([D05](DATA-MAINTENANCE.md)). |
| DATE / PERIOD / DIMENSIONS | Corrija datas reais, ordem e dimensões declaradas pela série. |
| NUMBER / UNIT / METHOD / METHOD_CHANGE / CONVERSION | Confira unidade de entrada/saída, método e versão, precisão e recálculo. O piloto usa precisão de até 15 casas, arredondamento decimal em empates afastados de zero e tolerância absoluta declarada, de no máximo meia unidade da última casa. Um zero explícito deve continuar zero após conversão, independentemente da tolerância. A escolha científica da tolerância requer revisão humana. |
| RIGHTS_REFERENCE / RIGHTS_CONFLICT / RIGHTS_EVIDENCE | Confira vínculo fonte/edição/componente, estado e evidência. Valores exigem vínculo ao componente values. Autorização aberta requer licença, URL, evidência e data; condições pendentes continuam bloqueadas. |
| URL | Em `rights.json`, `license_url` e `evidence_url` são `null` ou um endereço completo, `http` ou `https`, sem espaço nem barra vertical. |
| MARKUP | Retire a marcação HTML do registro indicado. O sinal `<` seguido de letra, `/`, `!` ou `?` é recusado. Aspas, `&`, `->`, `< 0,5` e `a < b` são aceitos. Em texto comum, basta um espaço depois do sinal, como em `< LOD` ou `p < n`. |
| HISTORY / CORRECTION / UNREFERENCED / PACKAGE | Crie versão distinta apontando para a imediatamente anterior, documente correções, preserve a última referência de correção de registros inalterados e inclua índice com manifesto correto. |
| BASE / IMMUTABLE | Confira SHA e histórico disponíveis; restaure bytes incorporados e crie nova versão/edição. |

## Limites e próximos passos

Os testes exercitam casos sintéticos positivos e negativos, inclusive resumos recalculados, fontes órfãs, períodos impossíveis, zero, ausência, direitos contraditórios, revogação e arredondamento. As 27 identidades legadas continuam protegidas pelos testes D01. A D02 não verifica se uma licença corresponde juridicamente à fonte; a [D03](licensing/CURATION.md) trata do inventário oficial, de notas, contexto e geometrias e da barreira de publicação. A [D04](DATA-COMPARABILITY.md) trata de comparabilidade científica, cobertura temporal de instalações, calendário fiscal/safra, denominadores, agregações e detalhes nacionais oficiais. A [D05](DATA-MAINTENANCE.md) trata de retiradas autorizadas, geração transacional, relatórios de diferenças e restauração. Revisar tolerâncias, evidência de zero/modelagem e mudanças substantivas com curadoria.
