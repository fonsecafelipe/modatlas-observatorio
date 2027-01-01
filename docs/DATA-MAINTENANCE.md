# Manutenção de pacotes · D05

22/12/2026, com a retirada em 23/12/2026 · Issue #56 do repositório anterior e #119 · [Plano](DATA-ENGINEERING.md) · [Contrato](DATA-PACKAGE-CONTRACT.md) · [Validação](DATA-VALIDATION.md) · [Comparabilidade](DATA-COMPARABILITY.md)

Como criar uma nova edição, conferir o que mudou, voltar à anterior, retirar uma edição e manter a agenda em dia. Os exemplos são inventados. Para dados reais, veja [Trabalhar com dados reais](#trabalhar-com-dados-reais). Nenhum comando publica dados ou altera a página.

## Antes de começar

É preciso ter Node.js 22 e PowerShell 7.4 ou superior. Sem o PowerShell 7, `generate`, `restore` e `reinstate` recusam a operação e nada muda. `withdraw` não depende dele.

| Lugar | Conteúdo |
|---|---|
| `fixtures/packages/` | Versões, edições e registros globais. Versões e edições já incorporadas não mudam. |
| `maintenance/active-release.json` | Edição ativa, resumo do índice, edição anterior, data e motivo da escolha. |
| `fixtures/packages/withdrawals.json` | Edições retiradas, com data, motivo e responsável. Só existe depois da primeira retirada. |
| `maintenance/<pacote>.json` | Equipes, última verificação, próxima revisão e evidência. |
| `local/` | Rascunhos. O Git ignora essa pasta. |

### Trabalhar com dados reais

Os mesmos comandos, com `--scientific`, trabalham em `packages/` ([decisão 15](DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15)). Sem a opção, valem os exemplos fictícios.

```sh
npm run packages -- status --scientific
```

| | Exemplos | Dados reais |
|---|---|---|
| Pacotes, edições e retiradas | `fixtures/packages/` | `packages/` |
| Edição ativa | `maintenance/active-release.json` | `maintenance/scientific/active-release.json` |
| Agenda | `maintenance/<pacote>.json` | `maintenance/scientific/<pacote>.json` |
| Direitos | `rights.json` da pasta | Inventário de `docs/licensing/` |

- Cada pasta tem a sua edição ativa. Gerar uma edição real não altera a da demonstração.
- `generate` recusa, antes de gravar, o que o CI recusaria: direito fechado, edição de fonte não identificada e coordenada sem fonte declarada. A primeira geração cria a pasta.
- `packages/rights.json` é refeito a cada geração, só com os registros das fontes usadas. Não o edite. `restore` e `reinstate` conferem o inventário atual.
- O corte de cada edição, em `releases/<edição>/rights.json`, só leva os direitos das fontes dela. Se o registro de uma delas mudar no inventário, repetir a geração com o mesmo nome dá `CONFLICT`. Use outro nome.
- O mesmo pacote não pode aparecer nas duas agendas nem nas duas edições ativas (`MAINTENANCE_DUPLICATE`).
- **Os comandos só gravam no computador.** Cada pacote real entra por PR com aprovação expressa do responsável, e publicar é outra decisão.

O primeiro pacote, `ember-eletricidade`, está na pasta, na edição `eletricidade-2025` (#74). A edição ativa é a `eletricidade-2025-algodao-2025-26`, que reúne esse pacote e o `usda-algodao` (#7). Cada página pede a [autorização](HOSPEDAGEM.md#autorização) do responsável.

## Atualizar um pacote

1. Veja a situação atual.

   ```sh
   npm run packages -- status
   ```

2. Crie o rascunho. Ele parte da versão mais recente, mesmo que a edição ativa seja outra.

   ```sh
   npm run packages -- draft demo-celulose 1.2.0 local/demo-celulose
   ```

3. Edite os arquivos. `draft.json` guarda versão, equipes e agenda. Registre a mudança no CHANGELOG. Um valor corrigido precisa de `correction` no próprio registro. Não escreva o manifesto, porque o gerador calcula resumos e contagens.
4. Gere a edição. Vários rascunhos podem entrar juntos, um por pacote. Os demais pacotes da edição ativa são mantidos.

   ```sh
   npm run packages -- generate demo-c local/demo-celulose --reason "Ano de 2025" --reference "https://github.com/<conta>/<repositório>/issues/<número>"
   ```

5. Gere o relatório e cole no PR.

   ```sh
   npm run packages -- diff demo-b demo-c
   ```

6. Atualize `maintenance/<pacote>.json` no mesmo PR.

Tudo é montado e validado numa cópia. As pastas novas só são movidas depois da aprovação, e a edição ativa muda no último passo. Se algo falhar, o que foi criado é desfeito. Se o computador desligar no meio, a edição ativa continua íntegra, e repetir o comando conclui o trabalho.

O primeiro rascunho de um pacote novo é montado à mão, com `history` igual a `{"debut_reason": "..."}`. Sem `contract_version` e `state`, vale o contrato 0.1.0 com dados fictícios. Para o 0.2.0, informe os dois. O 0.3.0 e o 0.4.0 são só da edição e não valem para rascunhos.

## Registrar a seleção de camadas

A seleção diz o que a edição oferece e segue o [contrato da edição](DATA-PACKAGE-CONTRACT.md#versão-030--seleção-de-camadas), hoje no [0.4.0](DATA-PACKAGE-CONTRACT.md#versão-040--nota-do-indicador), com nota para o indicador que tem valor calculado ou convertido. É obrigatória quando há pacote científico. Escreva o arquivo em `local/` e informe-o ao gerar:

```sh
npm run packages -- generate demo-c local/demo-celulose --selection local/selecao.json --reason "Ano de 2025"
```

- **Só a seleção mudou?** Dispense os rascunhos. A edição nova usa os pacotes da ativa.
- Se a edição ativa já tem seleção, a próxima precisa informar a sua. O gerador não a copia nem a descarta em silêncio. Para voltar a uma edição antiga sem seleção, use `restore`.
- A data da edição é a da primeira geração. Repetir o comando em outro dia não a altera.
- O DOI, quando houver, entra em `dois.json`, na raiz dos pacotes, sem tocar na pasta da edição.

## Retirar um registro ou corrigir um nome

Um registro não pode sumir e uma entidade não pode mudar de nome sem decisão registrada. Acrescente `revisions.json` ao rascunho. O gerador completa pacote e versão e leva o conteúdo para o arquivo global.

```json
[
  {
    "type": "observation_withdrawn",
    "observation": {
      "series_id": "demo-polpa", "source_id": "alfa", "edition_id": "ed-a",
      "entity": { "kind": "territory", "id": "XAA" },
      "start": "2024-01-01", "end": "2024-12-31",
      "dimensions": { "grade": "demo", "form": "fibra" }
    },
    "decided_on": "2027-01-20",
    "reason": "A fonte fictícia retirou o quadro",
    "reference": "https://github.com/<conta>/<repositório>/issues/<número>"
  },
  {
    "type": "entity_renamed",
    "entity": { "kind": "territory", "id": "XAA" },
    "previous_name": "Nome antigo fictício", "name": "Nome corrigido fictício",
    "decided_on": "2027-01-20",
    "reason": "Erro de grafia",
    "reference": "https://github.com/<conta>/<repositório>/issues/<número>"
  }
]
```

Uma decisão que não corresponda a uma mudança real é recusada. O valor retirado continua nas versões antigas. Para impedir seu uso, altere também o registro de direitos.

## Ler o relatório

O relatório separa registros adicionados, corrigidos, retirados e inalterados. Mostra mudanças de cobertura, séries, unidades, fontes, métodos, estados e permissões. Traz chaves e estados, sem valores.

| Resultado | Quando |
|---|---|
| Revisão de rotina | Só entram períodos ou territórios. |
| Revisão ampliada | Há mudança na seleção de camadas, correção, retirada, queda de cobertura, série, fonte, método, evidência, entidade, direitos ou conversor alterado. |

A classificação segue a [seção 5 do plano](DATA-ENGINEERING.md), que ainda é proposta. A [governança atual](GOVERNANCE.md) continua valendo.

## Voltar à edição anterior

```sh
npm run packages -- restore demo-a --reason "Erro na edição demo-b" --reference "https://github.com/<conta>/<repositório>/issues/<número>"
```

O comando valida toda a pasta, confere o conversor e os direitos e troca a seleção. Nenhum pacote é apagado. Leve a mudança por PR, com a aprovação prevista.

A restauração é recusada quando uma permissão que valia no corte foi retirada depois. Vale para redistribuição, uso comercial e adaptação, uma a uma, e para o estado de verificado como aberto. Um registro que passe a descrever outro componente conta como retirada. Componentes que nunca tiveram permissão aparecem como `USE_BLOCKED`, e a [barreira de publicação](licensing/CURATION.md) continua a impedir seu uso. Isso ocorre hoje com todas as edições do ensaio.

## Retirar uma edição

Use quando uma edição não pode continuar disponível, por perda de direito ou por erro grave. Quem decide é o responsável pelo projeto.

```sh
npm run packages -- withdraw demo-b --reason "A fonte retirou a permissão" --by "Nome do responsável" --reference "https://github.com/<conta>/<repositório>/issues/<número>"
```

1. O comando registra data, motivo e responsável em `withdrawals.json`, com os pacotes, as séries, os resumos e o DOI da edição. É uma única gravação: ou a retirada vale por inteiro, ou nada muda.
2. A edição deixa de ser a ativa, mesmo que `active-release.json` ainda a cite. **Nenhuma outra toma o lugar.** Nada é apagado.
3. Leve a mudança por PR, com a aprovação prevista.
4. Escolha o que vem depois: `restore` para voltar a outra edição ou `generate` para uma corrigida. O nome da retirada não é reutilizado, e o mesmo conteúdo com outro nome é recusado.
5. **Se a causa for direito revogado, [remova os arquivos](#doi-e-remoção-dos-arquivos) logo depois.** A remoção é obrigatória.
6. Gere e publique a página de novo. **A página publicada não muda sozinha.** Se não restar edição alguma, siga [Página sem edição](#página-sem-edição).
7. Se a edição saiu em [arquivo único](DATA-READ-CONTRACT.md#arquivo-único), apague as cópias que o projeto guarda ou distribui, inclusive `dist/portable/`. O build recusa a edição retirada, mas não apaga o arquivo anterior. Cópias já baixadas por outras pessoas continuam a abrir.

A retirada funciona mesmo com defeito em outros arquivos da pasta, porque pode ser urgente. Só o índice e o registro de séries da própria edição precisam estar íntegros, porque o resumo deles fica guardado. O comando também aponta as outras edições que usam os mesmos pacotes. Também vale para uma edição que não é a ativa. Na web, o leitor responde `WITHDRAWN` com a data, mesmo que a pasta já tenha sido removida. Motivo e responsável não vão para a página.

Uma edição gerada depois da retirada parte dos pacotes da última escolhida, como sempre, e o comando avisa quando ela foi retirada. Confira se a causa não passou para a nova edição. Se a pasta da última já foi removida, escolha antes a base com `restore`.

### Desfazer uma retirada

**Decisão do responsável, 23/12/2026.** Uma edição retirada só volta com decisão registrada sobre o fim da causa.

```sh
npm run packages -- reinstate demo-b --reason "A fonte restabeleceu a permissão" --by "Nome do responsável" --reference "https://github.com/<conta>/<repositório>/issues/<número>"
```

O comando confere a pasta, o conversor e os direitos, registra a volta na mesma linha e torna a edição ativa. Enquanto um direito que valia no corte estiver retirado, a volta é recusada. `restore` não aceita edição retirada.

### Página sem edição

**Decisão do responsável, 23/12/2026.** Quando todas as edições forem retiradas, o endereço mostra uma página fixa de aviso. A [barreira](licensing/CURATION.md#saída-web--destino-próprio) recusa uma saída do atlas sem edição, e essa recusa não muda.

A página de aviso é um arquivo só, sem mapa, dados, scripts ou o leitor. Ao lado dela fica `data/releases.json`, só com o identificador e a data de cada retirada. Por ele, um atlas que já estava aberto tira os dados da tela e mostra a data na leitura seguinte (#148), ao abrir o painel de citação ou na volta à aba (#47). A volta à aba consulta o índice no máximo uma vez a cada cinco minutos. Com dados fictícios, o painel não consulta o índice. Sem ele, a página trataria a retirada como falha de rede e manteria os valores. Texto aprovado pelo responsável em 23/12/2026:

> **Edição retirada**
>
> A edição [identificador] do ModAtlas foi retirada em [data]. Os dados não estão mais disponíveis neste endereço.

Traz também o DOI, quando houver, porque o registro dele permanece. O DOI aparece sem link, porque pode levar de volta a esta página. Com mais de uma edição retirada, o título vai para o plural e a página lista todas, da retirada mais recente para a mais antiga. Não informa o motivo. Na demonstração, mantém o aviso de dados fictícios. Procedimento:

1. Retire a última edição com `withdraw`.
2. Gere a saída web de novo. O build grava o aviso quando há retirada registrada e não resta nenhuma edição. Na pasta de saída, troca primeiro o índice, depois a página, e por fim apaga os demais arquivos de `data/` e o mapa detalhado. Se um arquivo a apagar estiver preso, os demais saem, e o comando acusa quais ficaram. Se o preso for o próprio índice ou a página, o comando falha antes da limpeza, e os dados continuam na pasta. Nos dois casos, solte o arquivo e repita o comando antes de publicar.
3. Publique a pasta, com `data/releases.json`. Apague do endereço o que não estiver mais nela.
4. Abra o endereço e um link antigo com edição e confira que os dois mostram o aviso, que `data/releases.json` responde só com identificadores e datas, e que os demais arquivos de dados não respondem mais. Mantenha o índice no endereço enquanto o aviso estiver no ar.

O texto está em `src/withdrawal-notice.mjs`, e a gravação, em `publishNotice`, de `scripts/publish-web.mjs`. Quando uma edição volta ou outra é gerada, o mesmo build refaz o atlas.

**Qual comando usar.** `npm run build:web` só usa o piloto fictício, que não tem retirada. Para os dados reais, use [`npm run edition -- build`](HOSPEDAGEM.md#montar-a-página), que grava em `dist/edicao/` a edição ativa autorizada ou, quando ela foi retirada e nenhuma outra está ativa, o aviso. Ele só tem os textos das edições `eletricidade-2025` e `eletricidade-2025-algodao-2025-26`.

### DOI e remoção dos arquivos

**Decisão do responsável, 23/12/2026, mantida em 30/12/2026 para o repositório público.** Os arquivos da edição retirada ficam no repositório. A linha em `dois.json` também fica, e o registro da retirada guarda o DOI e o resumo do índice.

A exceção é o direito revogado. Nesse caso, **a remoção dos arquivos é obrigatória** (decisão do responsável, 23/12/2026, #119, comentário 8011831367). Em `packages/`, o validador recusa todo pacote com direito fechado, retirado ou não ([decisão 15](DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15)). A remoção é feita à mão, no mesmo PR da retirada ou logo depois:

1. Liste as edições que usam os pacotes atingidos, pelo `index.json` de cada uma. Retire todas com `withdraw` antes de remover qualquer arquivo.
2. Apague a pasta de cada edição retirada, em `releases/`.
3. Apague as versões de pacote atingidas e também as que só as edições retiradas usavam. Uma versão usada por edição que continua não pode sair. O validador recusa os dois erros. Se um pacote sair por inteiro, apague o registro dele na agenda da pasta, `maintenance/<pacote>.json` ou `maintenance/scientific/<pacote>.json`. A declaração da fonte das coordenadas sai com a pasta da edição. Se uma versão que fica depender dela, o validador recusa a coordenada com `RIGHTS_CLOSED`. Gere antes outra edição que mostre a instalação como ponto, por exemplo com `latest`, desde que a fonte das coordenadas continue liberada.
4. Não edite `registry.json`, `revisions.json`, `dois.json` nem `withdrawals.json`. Eles registram o que existiu.
5. Rode `npm run validate:packages`. O validador aceita só as ausências previstas em `withdrawals.json`: a edição, os pacotes dela, as séries que ela tinha, a versão anterior citada por uma versão que ficou e o DOI.

Uma edição sem pasta não pode voltar, e uma versão removida não reaparece com outro conteúdo. **O histórico do Git preserva o que já entrou.** Tratar essa cópia exige outra providência ([LIC-03](licensing/LICENSING.md)).

Em `fixtures/packages/`, a trava de imutabilidade recusa a remoção, porque os dados são fictícios.

## Agenda

| Campo | Regra |
|---|---|
| `primary`, `backup` | Equipes titular e substituta, diferentes entre si. |
| `state` | `active` ou `retired`. Pacote encerrado não gera aviso. |
| `last_check`, `result`, `evidence` | Os três ficam nulos até a primeira verificação. Depois, `result` é `new_release`, `no_change` ou `blocked`, e `evidence` é o link da issue ou do PR. |
| `next_review` | Posterior à última verificação. |

Quando não houver novidade, mude só esses campos. O pacote continua igual.

Para simular a verificação em uma data, use:

```sh
npm run maintenance:check -- --today=2027-01-15
```

O workflow [maintenance.yml](../.github/workflows/maintenance.yml) roda às segundas-feiras. Ele **só abre issues quando a variável de repositório `MAINTENANCE_ISSUES` vale `true`**. Sem ela, apenas mostra o que faria.

- Cada pacote vencido, sem registro ou com registro inválido tem uma única issue aberta.
- Após sete dias sem resposta, a issue passa à equipe substituta. Após mais sete, à curadoria transversal. Um comentário de quem mantém o projeto (dono, membro ou colaborador do repositório) reinicia o prazo. O de outra pessoa, não.
- Quando a nova data chega à `main`, a issue é encerrada.
- A automação nunca aprova, integra ou altera pacotes.

## Mensagens

| Código | O que fazer |
|---|---|
| DRAFT / VERSION / REASON / DATE / RELEASE | Corrija o rascunho ou os argumentos do comando. |
| SELECTION | Informe a seleção com `--selection`. A edição ativa já registra a sua. |
| CONFLICT | A versão ou edição já existe com outro conteúdo. Use um novo número ou nome. |
| CONCURRENT | A pasta mudou durante a geração. Atualize a branch e repita. |
| INVALID | Leia os códigos listados acima da mensagem no [manual de validação](DATA-VALIDATION.md). |
| ACTIVE | O índice ativo foi alterado ou não existe. Recupere-o pelo Git. Se a edição foi retirada e removida, escolha outra com `restore`. |
| REVOKED | Encaminhe à revisão de direitos. Não force a troca. |
| CONVERTER | A edição pede outra versão do conversor. Recupere o código correspondente. |
| WITHDRAWN | A edição foi retirada, ou a nova repete o conteúdo dela. Corrija o conteúdo ou use `reinstate` quando a causa acabar. |
| WITHDRAWALS | `withdrawals.json` está ilegível ou inválido. Recupere-o pelo Git. Enquanto isso, nenhuma edição é considerada ativa. |
| DECIDED_BY / REFERENCE | Informe o responsável em `--by`. A referência é o link de uma issue ou de um PR. |
| DOI | `dois.json` está ilegível. Recupere-o pelo Git antes de retirar. No validador, o DOI de edição retirada mudou, sumiu ou foi incluído depois. |
| MAINTENANCE_* | Corrija o registro em `maintenance/`. |

## Limites

- Em `withdrawals.json`, a única mudança permitida numa linha é `reinstated` passar de nulo para a decisão, uma vez. O comando respeita isso. O validador não compara com a versão anterior do arquivo.
- A recusa do mesmo conteúdo com outro nome compara bytes. Mudar a ordem dos campos da seleção passa, com o aviso de que a base foi retirada.
- O índice só é comparado com o original quando a edição é a ativa. Em outra edição, um índice alterado entra no registro, e o validador acusa `WITHDRAWAL` depois de recuperado. Nesse caso, recupere também `withdrawals.json` pelo Git e repita a retirada antes de incorporar.
- Se a última edição foi removida e a que resta pede outro conversor, `restore` e `generate` recusam. Recupere o código daquele conversor para restaurá-la antes de gerar.
- O registro da retirada guarda o ID das séries, e não a definição. Uma troca de definição de série removida em `registry.json` não é percebida. Confira isso no PR.
- Depois de uma remoção, as decisões de `revisions.json` sobre a versão removida não têm como ser conferidas, e as da versão seguinte são conferidas só contra ela.
- O registro global, o de revisões e o de retiradas não têm trava de imutabilidade. O validador recusa entradas que não correspondam às versões, mas não percebe a troca do texto do motivo. Confira isso no PR.
- O relatório compara duas edições. Um registro retirado que volte depois aparece como adicionado.
- A automação foi testada com uma API simulada. A primeira execução real depende da variável acima.
- Reproduzir uma edição antiga com outro conversor exige voltar ao código daquela época.

Para repetir os testes, use `node --test tests/package-store.test.mjs tests/maintenance.test.mjs tests/withdrawal.test.mjs`.

Preparado com assistência de IA para revisão humana.
