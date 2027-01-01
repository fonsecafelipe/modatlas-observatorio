# Preparação da abertura · REL-01

> Registro da passagem, escrito antes da abertura. "Este repositório", no texto abaixo, é o anterior, que é privado. O guia de hospedagem que ele descreve não veio para cá, e a versão deste repositório é genérica.

30/12/2026 · Issue #122 do repositório anterior · [Licenciamento e histórico](LICENSING.md#decisão-2--repositório-novo-na-abertura) · [Avisos de terceiros](../../THIRD-PARTY-NOTICES.md)

Preparado com assistência do Claude sobre o commit `276e0f2`, depois do aceite do M1. É um roteiro de trabalho. **Não autoriza criar ou abrir repositório, nem publicar edição.** A conferência é refeita na árvore final, porque o M2 ainda muda arquivos.

## Conferência da árvore

Conferida a árvore de `c04be66` em 29/12/2026. Em 30/12/2026, sobre `276e0f2`, foram repetidas a busca de credenciais e a de números do acervo, e lido o que mudou entre as duas. No mesmo dia, as duas buscas foram repetidas depois da entrada do #177 e do #178. O histórico foi varrido em [22/12/2026](LICENSING.md#revisão-do-histórico) e não vai para o repositório novo.

| Verificação | Resultado |
|---|---|
| Credenciais (gitleaks, conteúdo mascarado) | Um alerta, falso: o nome de uma medida em `scripts/ember-draft.mjs` |
| E-mails | O de contato do ModAtlas, já exibido na página, o `noreply` do GitHub, o da fundição da Saira, exigido pela licença, e endereços de teste |
| Caminhos do computador e serviços pessoais | Nenhum |
| Servidor | [HOSPEDAGEM.md](../HOSPEDAGEM.md) descreve a configuração em uso e a existência de outros serviços no domínio. [WEB-RECOMMENDATIONS.md](../WEB-RECOMMENDATIONS.md) cita uma versão de reserva e um arquivo interno do acervo. Nenhum dos dois traz domínio, IP, usuário ou senha. O [script da passagem](#passagem-para-o-repositório-novo) troca o primeiro pela versão genérica e tira os detalhes do segundo |
| Metadados das quatro capturas em `docs/wireframes/tipografia-ddr-022/` | Sem Exif, XMP ou C2PA |
| Números do acervo com quatro algarismos ou mais, fora de `packages/` | Nenhum de fonte não liberada. As coincidências são tamanhos, tempos, códigos de tabela e contagens. As participações de teste acima de 100% são inventadas ou coincidem com a Ember, já em `packages/` |
| Pares de país e valor do acervo, fora de `packages/` | Só o limite de 100% de Etiópia e Islândia em um teste da Ember |
| Código com origem declarada em terceiros | Nenhum |
| `packages/`, à parte | Sem caminho local, e-mail ou link para issue. O manifesto traz `#74`, e a versão incorporada não muda. A única fonte é a Ember, com crédito e licença no próprio pacote |

**Limites.** A busca compara 14.030 números distintos de 45 arquivos JSON do acervo e as 28 séries por país. Não percebe valor arredondado, com até três algarismos sem o código do país, convertido para outra unidade ou presente só em planilha. Origem de código não declarada também passa. A leitura humana dos documentos não foi feita.

## O que quebra no repositório novo

As contagens não incluem este documento. O novo é `fonsecafelipe/modatlas-observatorio`, e este continua privado, com o mesmo nome ([decisão 11](#decisões-do-responsável)). Um link antigo segue apontando para este, que o público não abre. As issues e os PRs do novo recomeçam do 1, então **um número citado pode coincidir com outra issue de lá**.

| O que | Quantidade | O que fazer |
|---|---|---|
| Links para issues e PRs deste repositório, sobre `0026b07` | 162 em 51 arquivos de `docs/` e 2 em `maintenance/` | O script tira o link e mantém o número. A primeira issue citada em cada documento leva "do repositório anterior", e as demais seguem o aviso abaixo. As issues novas só ganham número depois do commit inicial, então os documentos não apontam para elas |
| Links para um commit deste repositório | 32, em `D07.md`, `DATA-GAPS.md`, `DATA-STRUCTURE-REVIEW.md`, `FND-03-BASELINE.md` e `LICENSING.md` | O script troca por texto com o arquivo, as linhas e o commit, porque ele não vai para o novo |
| Links para o acervo privado `caminhos-tecidos` | 38, em `DATA-GAPS.md`, `DATA-STRUCTURE-REVIEW.md` e `CURATION.md` | O script troca por texto. O leitor não consegue abrir, e o endereço mostra uma pasta de disciplina, que pode ser lida ao contrário da [decisão 31](LICENSING.md#disciplina-na-usp--decisão-31) |
| O acervo citado em texto simples | `D07.md`, `AUDITORIA-FONTES.md`, `POLYESTER-SOURCES.md`, `ALTERNATIVES.md` e `CURATION.md` | Manter, porque só dizem que o acervo é privado. A pasta que aparecia no `D07.md` saiu em 30/12/2026 |
| Links para a execução do CI e para os milestones | `FND-03-BASELINE.md`, `ROADMAP.md` e a especificação dos marcos | O script troca por texto |
| Números soltos, como `#74` | Na maioria dos documentos, em comentários do código e em `packages/`, que não muda | Manter, com o aviso abaixo no README e no CHANGELOG |
| Links para arquivos na `main`, `CITATION.cff` e créditos da página | 3 em `component-rights.json`, mais o endereço do repositório | O script leva ao nome novo os três links e os demais dos documentos. A página e a citação mudam na `main`, porque a autorização fixa os bytes da página |

**Aviso proposto para o README e o CHANGELOG:**

> Os números de issues e PRs citados nos documentos e no código até a abertura, como #74, são do repositório anterior, que é privado. Não correspondem às issues deste repositório. Os commits citados até a abertura também são de lá.

### Textos que deixam de valer

As trocas estão em `scripts/opening/texts.mjs`, uma a uma, com o texto antigo e o novo. O guia genérico está em `scripts/opening/HOSPEDAGEM.md`. O responsável aprovou os dois em 30/12/2026. Troca nova pede outro aceite. Em 31/12/2026, ele decidiu não levar a exceção do CI, o script ganhou três trocas para isso, e ele aprovou as três refeitas para a edição com algodão. No mesmo dia, aprovou a regra do CI, as duas trocas dos avisos de terceiros e a frase do guia genérico sobre cópias `.br` e `.gz`. Ficam fora do script:

- **Página da edição** (`scripts/edition-texts.mjs`). O aviso passa a "Primeira edição aberta do ModAtlas. Novos temas entram aos poucos.", aprovado em 30/12/2026. Muda na `main`, com a edição da abertura, porque pede nova autorização.
- **`THIRD-PARTY-NOTICES.md`.** O registro da nova edição, na `main`. As duas menções à página privada saíram do próprio arquivo com o registro de 01/01/2027.
- **`LICENSING.md` e `CURATION.md`.** A linha da Ember, que descreve a autorização de 29/12/2026, muda na mesma ocasião.
- **Registros de direitos em JSON.** Os três links para issues, em `component-rights.json`, `source-rights.json` e `source-editions.json`, foram trocados na `main` (#193).
- **`ci.yml`.** Saiu direto na `main` só a frase do comentário sobre a cota. A regra do repositório novo, com testes em todo PR, entra em `CONTRIBUTING.md` pelo script e substitui a seção inteira, inclusive a exceção de 31/12/2026.

## Passagem para o repositório novo

`scripts/opening.mjs` monta a árvore em uma pasta local, a partir de um commit. Não envia nada, não cria repositório no GitHub e não muda este. O script, os textos dele e o teste não vão para a árvore.

```sh
node scripts/opening.mjs <pasta nova> --check
node scripts/opening.mjs <pasta nova> --ref <commit> --redesign-end AAAA-MM-DD --approved AAAA-MM-DD --name "Nome Sobrenome" --check
```

O primeiro comando é o ensaio: usa o commit atual, deixa `[data]` na nota de origem e faz um commit fictício. O segundo é o do dia: preenche as datas, exige que não haja pendência e deixa os arquivos prontos, sem commit. O commit escolhido precisa ter o mesmo script e as mesmas trocas da pasta de trabalho.

1. Tira do Git só os arquivos versionados, sem o histórico.
2. Leva ao nome novo os links para a raiz, para os documentos na `main` e para o clone, troca por texto os de issues, PRs e commits, troca os textos, põe o guia genérico, a nota de origem no README e o aviso sobre os números no README e no CHANGELOG.
3. Para com erro se um texto a trocar mudou, se um link não tem regra, se sobrou link para `fonsecafelipe/modatlas`, inclusive no programa e na página, pasta do acervo ou configuração do servidor, se um link interno não abre, inclusive por maiúsculas, ou se mudou algum arquivo do programa ou da página. Procura também caminhos de computador, endereços IP e e-mails desconhecidos.
4. Com `--check`, roda os passos do CI na árvore, menos o que compara com a `main` anterior. Leva cerca de dois minutos. Espere se houver outro CI local em curso.

O script grava na pasta montada o nome e o e-mail do clone de origem, que precisa usar o noreply do GitHub. No dia, o nome precisa ter sobrenome: se o do clone não tiver, informe `--name "Nome Sobrenome"`.

**Limite.** A busca só acha o que está nas regras. Ela não substitui a [conferência da árvore](#conferência-da-árvore) nem a leitura do resultado.

## Issues a recriar

Só as abertas no dia. O texto é reescrito, sem copiar comentários, para tirar referências ao acervo privado e ao andamento interno. Etiquetas e milestones são recriados antes.

| Issue | Destino previsto |
|---|---|
| #15, #17, #18, #41, #89, #90, #91 e #123 (M3) | Recriar |
| #121 e #92 (P2 do M2) | Recriar só se ainda estiverem abertas |
| #7, #8, #54 e #63 | Recriar só o que restar: camadas sem fonte aberta e revisões pendentes, sem valores. A recusa dos pacotes não comerciais fora da pasta própria já está na `main` (#178) |
| #176 | A issue separa o que vem antes da abertura. Recriar só os itens que podem esperar |
| #10 | Recriar antes da abertura, porque `packages/dois.json` aponta para ela, e encerrar com os depósitos e a release |
| #9, #14 e #47 | Precisam estar concluídas antes |
| #84 e #122 | Encerrar no repositório antigo. A #74 já está fechada |

## Nota de origem

Para o README do repositório novo. Texto aprovado pelo responsável em 29/12/2026. Os campos entre colchetes são preenchidos no dia.

> **Origem deste repositório**
>
> O ModAtlas começou a ser desenvolvido em setembro de 2026, por Felipe Fonseca. O trabalho anterior a este repositório ficou em dois históricos privados: o da primeira versão, de 1º de setembro a 17 de dezembro de 2026, e o do redesenho, de 21 de dezembro de 2026 a [data]. Eles não foram publicados porque contêm dados de fontes que não permitem redistribuição ou cujos direitos ainda não foram conferidos.
>
> Este repositório começa com um único commit, que reúne a versão aprovada em [data]. As decisões e as mudanças anteriores estão no [histórico de alterações](CHANGELOG.md) e em `docs/`.
>
> O desenvolvimento teve assistência de agentes de IA, principalmente Claude e Codex, na programação, nos testes, na documentação e na conferência de fontes. As decisões de produto, autoria e publicação são do responsável. Detalhes em [transparência sobre IA](docs/AI-TRANSPARENCY.md).

As datas vêm do primeiro e do último commit do histórico guardado em bundle (`08c93db` e `1c5c8ce`) e do primeiro commit deste repositório (`02e96dd`).

## Pendências do dia · 31/12/2026

Ensaio sobre `3902ff2`: um commit, sem remoto, 6 passos do CI aprovados e 1 pulado, o que compara com a `main` anterior. O gitleaks deu só o alerta falso já conhecido. A busca de números do acervo, com quatro algarismos ou mais, trouxe só coincidências das classes já descritas. A leitura humana dos documentos continua sem fazer.

As linhas sobre a página valem para a versão da abertura. Parte do preparo já entrou na `main` com o PR 214: os links das licenças, os seletores do celular, a política de conteúdo e a prévia de link. A versão da abertura tem autorização própria ([decisão 7](#decisões-do-responsável)).

| Pendência | Quem | Já dá para resolver? |
|---|---|---|
| Aviso de topo da abertura, já trocado nesta versão na edição com algodão (`scripts/edition-texts.mjs`). `eletricidade-2025` guarda o aviso dela | B | Feito |
| Link para o código em Licenças e privacidade. Só abre para todos depois que o repositório for público, e a página abre em seguida | C | Feito |
| Nome do repositório público, decidido em 01/01/2027: link do código, citação, script e este roteiro | B e C | Feito |
| Frase de Sobre sobre os testes que faltavam. O responsável aprovou em 31/12/2026: "Relatos de dificuldade e sugestões são bem-vindos em modatlas.observatorio@gmail.com." | C | Feito |
| Conferência visual dos seletores da comparação no celular, já corrigidos na `main` (#47) | O responsável, na prévia da versão da abertura | Na versão da abertura |
| Imagem da prévia do link compartilhado e o texto alternativo dela (#47). O responsável escolheu a opção A em 31/12/2026 | C | Feito |
| Menção ao endereço privado em `THIRD-PARTY-NOTICES.md`. Retirada do próprio arquivo com o registro da versão da abertura | B | Feito |
| Autorização da versão da abertura e autorização expressa da abertura. A edição com algodão foi autorizada em 31/12/2026, e a versão da abertura, em 01/01/2027 | Responsável | Versão: feito. Abertura: no dia |
| Datas da nota de origem | Responsável | No dia |
| Regra do CI no repositório novo: testes em todo PR, sem a economia de cota. Aprovada em 31/12/2026 | B | Feito, pelo script |
| CI do GitHub aprovado na `main` | Responsável, quando houver créditos | Não |
| Endereço `https://modatlas.duckdns.org/`, escolhido e registrado em 31/12/2026. Falta aplicar no servidor o bloco preparado, na seção "Endereço da abertura" do guia de hospedagem real, com os cabeçalhos de proteção, e fazer a auditoria (#47) | Responsável autoriza, e D aplica | O bloco, depois do sim |
| `og:url`, `canonical` e o `url` dos dados estruturados (#47), ligados por `opening: true` nos textos da edição | C | Feito. Falta conferir a prévia do link com o endereço aberto |
| Versão 1.0.0, `url`, resumo e palavras-chave no `CITATION.cff`, já nesta versão (#10) | B | Feito. Resumo e palavras-chave aceitos em 31/12/2026 |
| DOIs reservados e registrados em 31/12/2026. Falta publicar os depósitos e a release (#10) | Responsável | No dia, com autorização própria |
| Dia da autorização em `THIRD-PARTY-NOTICES.md`, linhas 3, 46 e 50, que passa a ser o da versão da abertura, 01/01/2027 | B | Feito, junto do registro da autorização |
| Dia da abertura, 01/01/2027, e `date-released` no `CITATION.cff` | C | Feito |
| Repetir busca de números, gitleaks e ensaio na árvore final | B | No dia |

## O que depende do responsável até o dia

| Item | Recomendação |
|---|---|
| Resumo e palavras-chave da citação | Aceitos em 31/12/2026: o resumo repete o subtítulo e a frase de Sobre. Palavras: moda, produção têxtil, mapas, visualização de dados, ensino, pesquisa |
| Telas no celular | Ver na prévia da abertura, montada pela frente C. A imagem do link e a frase de Sobre foram aprovadas em 31/12/2026 |
| Regras do CI no repositório novo | Aprovadas em 31/12/2026: todo PR é testado. Em repositório público, o GitHub não cobra os testes nas máquinas padrão |
| Créditos do GitHub para o dia | O roteiro testa o repositório novo enquanto ele ainda é privado. Garantir créditos para essa execução |
| Autorização da versão da abertura | Dar depois de ver a prévia |
| Endereço novo no servidor | Autorizar junto com a versão, para conferir com senha antes de abrir |
| Datas da nota de origem | Nada a decidir agora: são a do último trabalho e a da aprovação, preenchidas no dia |
| CI do GitHub na `main`, antes de abrir | Garantir créditos para essa execução também (passo 2 do roteiro) |
| Abertura | Autorização expressa, com o commit único assinado |
| Tirar a senha do endereço novo no dia | Autorizar junto com a abertura, como passo separado no servidor |
| Conferir a página montada | Endereço (`og:url` e `canonical`) e imagem do link. Sem o campo da abertura, a página sai sem eles e a montagem não avisa |
| Momento da release | Decidido em 31/12/2026: no mesmo dia da abertura, com os depósitos: 01/01/2027 |
| Conta no Zenodo e DOI | A conta existe, e os dois DOIs estão reservados e na versão da abertura. Publicar os depósitos no mesmo dia em que a página abre, com autorização própria, porque antes disso os DOIs da citação não abrem |

## Roteiro do dia

A ordem segue a [decisão 2](LICENSING.md#decisão-2--repositório-novo-na-abertura).

1. Conferir que #9, #10, #14 e #47 estão concluídas, salvo o que na #10 depender dos depósitos e da release, que saem no mesmo dia, que a [decisão 6](#decisões-do-responsável) foi cumprida, que a página com os textos públicos tem a autorização da edição e que a abertura, do repositório e da página, foi autorizada de forma expressa.
2. Repetir a conferência acima na árvore final e revisar os [avisos de terceiros](../../THIRD-PARTY-NOTICES.md).
3. Guardar o guia de hospedagem real fora do repositório. Montar a árvore com o [script da passagem](#passagem-para-o-repositório-novo) e as duas datas, e ler o resultado. Refazer a página e a autorização da edição se algum arquivo dela mudar.
4. Rodar nela a suíte, a validação dos pacotes e os dois builds, com `--check`. O script configura na pasta nova o e-mail do clone de origem, que precisa ser o noreply do GitHub, e o nome completo de quem assina, dado em `--name` quando o do clone não tem sobrenome. O responsável faz o commit único, assinado.
5. Parar os agentes. Criar `fonsecafelipe/modatlas-observatorio`, **ainda privado**, a partir da pasta final dos passos 3 e 4, e não da pasta de um ensaio, sem remoto em comum com este repositório. Este não é renomeado, e os clones dele continuam como estão. Antes de enviar, conferir com `git log -1 --format="%ae %ce"` que o commit só tem o endereço noreply do GitHub. Enviar o commit, conferir que o novo só tem ele e um ramo, e recriar etiquetas, milestones, issues e a variável `MAINTENANCE_ISSUES`, se estiver em uso. Acertar os números no [backlog](../BACKLOG.md), pelo primeiro PR. No mesmo PR, trocar em `packages/dois.json` o link da #10 deste repositório pelo da issue equivalente do novo, porque o mesmo número pode ser de outra, e pôr em `registered_on` o dia da abertura. O link e a data desse arquivo não entram na página nem nos resumos da autorização (ensaio de 31/12/2026), então a troca não pede nova autorização. O DOI entra, e não pode mudar. Incorporar esse PR antes do passo 6. Nas configurações do repositório novo: exigir aprovação para rodar o CI em PR de qualquer pessoa de fora; manter a permissão padrão do CI só de leitura; aceitar apenas ações do próprio GitHub; ligar a detecção de segredos com bloqueio no envio e o relato reservado de falhas (Private vulnerability reporting). O que só aparecer em repositório público é ligado no passo 8. Um clone novo não herda essa configuração. Antes de qualquer commit ou tag em um clone do repositório novo, configurar nele o `user.email` noreply e conferir com `git config user.email`. Na conta do GitHub, ligar "Keep my email addresses private", para que o merge pelo site não use o e-mail pessoal.
6. Rodar o CI à mão, com `gh workflow run ci.yml --ref main`, porque ele não dispara com o envio do commit. Conferir os links e a página inicial.
7. Abrir. É o passo que não tem volta: o que ficar público pode ser copiado.
8. Logo depois, ligar a proteção da `main`, que o plano atual só oferece em repositório público ([decisão 17](../PENDING-DECISIONS.md#17-proteção-da-branch)), e conferir que ela recusa envio direto. Ligar também o que o passo 5 deixou para o repositório público.
9. No mesmo dia, abrir a página, depois do repositório, porque os créditos dela apontam para ele. O endereço é `https://modatlas.duckdns.org/`, e os cabeçalhos de proteção seguem a #47. A mudança no servidor pede o sim do responsável e retira a senha do bloco do endereço novo. Conferir sem senha a página, os dados, os links para o repositório e uma citação copiada.
10. Ainda no mesmo dia, publicar os dois depósitos no Zenodo e a release 1.0.0 no GitHub, com a tag no commit depositado, que é o da `main` depois do PR do passo 5, e autorização própria do responsável. Publicar um depósito não se desfaz. Até a publicação, os DOIs estão só reservados: a citação da página já os traz, mas o endereço deles em `doi.org` não abre. Depois, conferir que os dois abrem e que `registered_on`, em `packages/dois.json`, traz o dia da publicação. Se precisar mudar, vai por PR, sem nova autorização da edição, como no passo 5.
11. Depois da abertura, com autorização própria do responsável, desligar o agendamento semanal de manutenção do repositório anterior, o privado, e arquivá-lo, só para leitura. Ele continua privado.

## Decisões do responsável

1. **Aprender na abertura** (decisão 33). Decidido em 30/12/2026: o card do algodão abre completo, e os outros quatro aparecem esmaecidos e sem clique. É a [opção C](#opções-para-aprender), com essa forma no lugar do aviso. O PDF do USDA foi obtido, e o reúso dos valores, aprovado (#7, comentário 8233653668) no mesmo dia. O pacote e a edição foram autorizados em 31/12/2026.
2. **Documentos internos.** Decidido em 29/12/2026: todos vão para o repositório público, com os links corrigidos, salvo o guia de hospedagem (item 5). Inclui os registros de andamento, como `docs/superpowers/`, os roteiros de revisão e a leitura das [normas das universidades](LICENSING.md#normas-das-universidades), porque as decisões se apoiam neles.
3. **Nota de origem.** [Texto](#nota-de-origem) aprovado em 29/12/2026. Faltam só as datas do dia.
4. **Pacotes não comerciais.** Decidido em 29/12/2026: na abertura não há pacote não comercial no repositório, e a barreira recusa qualquer um fora da pasta própria da decisão 30. Substitui o critério da #122, que pedia a pasta já com os pacotes, porque nenhuma fonte cumpre a regra hoje. A barreira está na `main` desde 30/12/2026 (#178).
5. **Guia de hospedagem.** Decidido em 30/12/2026: o repositório público leva só uma versão genérica de `HOSPEDAGEM.md`, e a configuração real fica guardada fora do repositório. Exceção ao item 2. A troca é feita na preparação da árvore final. Decidido no mesmo dia, com as trocas de texto: sai também de `WEB-RECOMMENDATIONS.md` o que descreve o servidor.
6. **O que precisa estar pronto.** Decidido em 30/12/2026: da #7, a abertura exige só a conferência das fontes que entrarem na edição pública e, da #176, os dez itens de "Antes da abertura". O restante das duas continua no repositório novo. As outras condições do [roteiro](#roteiro-do-dia) não mudam.
7. **Repositório e página.** Decidido em 30/12/2026: a página abre no mesmo dia que o repositório. O aviso de edição privada muda na mesma rodada da #176 e do aviso da Unicode, com uma só conferência e uma nova autorização. A abertura em si continua pedindo autorização expressa. **Revisto em 31/12/2026** (#47): a versão da abertura, com o aviso novo e o preparo da #47, tem autorização própria e só entra na `main` depois de montada a edição com algodão. Parte do preparo entrou antes, com o PR 214. Na mesma data: subdomínio só para o ModAtlas (`modatlas.duckdns.org`, registrado no mesmo dia), no servidor atual, sem CDN nem GitHub Pages, e sem exibição dentro de outros sites.
8. **Edição retirada.** Decidido em 30/12/2026: no repositório público, os arquivos dela continuam no repositório, como na [regra de 23/12/2026](../DATA-MAINTENANCE.md#retirar-uma-edição). A remoção continua obrigatória quando o direito é revogado.
9. **Textos e cabeçalhos.** Aprovados em 30/12/2026: as [trocas de texto](#textos-que-deixam-de-valer), inclusive a da decisão 17, o guia genérico de hospedagem e a [proposta dos cabeçalhos](#cabeçalhos-de-licença).
10. **Um só dia.** Decidido em 31/12/2026: repositório, página, depósitos no Zenodo e release 1.0.0 saem no mesmo dia. O responsável escolheu 01/01/2027, o que não autoriza edição, servidor, repositório novo nem depósitos. Ele está em `date-released`, no `CITATION.cff`, como último commit antes da autorização da versão da abertura, em PR próprio, que também muda `tests/citation.test.mjs`. A data muda a página: a citação do ModAtlas troca "c2026" pelo ano da release, que é 2027, e, no formato CSL, perde a nota de versão não lançada. Se o dia mudar depois, a página pede nova autorização.
11. **Nome do repositório público.** Decidido em 01/01/2027: `fonsecafelipe/modatlas-observatorio`. O atual continua privado, com o mesmo nome, no lugar da renomeação que a [decisão 2](LICENSING.md#decisão-2--repositório-novo-na-abertura) previa.

## Opções para Aprender

**Decidida a opção C em 30/12/2026,** com os outros quatro cards esmaecidos e sem clique. O quadro fica como registro do que foi comparado.

Cada card abre uma vista com camadas definidas ([textos aprovados](../LEARN-CARDS.md)). Situação de direitos conforme [component-rights.json](component-rights.json) e [ALTERNATIVES.md](ALTERNATIVES.md). Os estados são os da barreira: aberta (`verified_open`), condicional, com exigência ainda por cumprir, e em revisão. Ela só aceita a aberta, então as condicionais ainda pedem conferência e decisão do responsável.

| Card | O que a vista usa | O que falta | Viável? |
|---|---|---|---|
| 1 · Algodão | Produção e consumo na fiação, USDA, aberta desde 30/12/2026 | Montar o pacote e a edição | Sim, com uma só fonte |
| 2 · Cobalto | Mineração, USGS, aberta desde 31/12/2026. Refino, USGS com valores da Darton, em revisão | A permissão da Darton para o refino | Não, sem mudar a vista ou a fonte |
| 3 · Poliéster e petróleo | Petróleo, EIA, condicional. Gás, Energy Institute, em revisão | Resolver a condição do petróleo, já trocado no acervo, e achar fonte aberta para o gás. Os termos da AIE (#8, comentário 8235069817), lidos em 30/12/2026, não cobrem a redistribuição | Não por enquanto |
| 4 · Terras-raras | Mineração, USGS, aberta desde 31/12/2026. Refino, AIE, condicional | Incluir o aviso de obra derivada da AIE, resolver as condições e montar dois pacotes | Sim, com duas fontes |
| 5 · Eletricidade | Intensidade de carbono, Ember, aberta. Carvão, Energy Institute, condicional, com permissão exigida para reprodução extensa | Fonte aberta para o carvão. Os termos da AIE não cobrem a redistribuição | Não por enquanto |

| Opção | O que o público vê | Custo |
|---|---|---|
| **A. Manter Aprender escondida** | Só Explorar e Sobre | Nenhum trabalho novo nesta seção. O ambiente de ensino, central no projeto, fica fora da estreia |
| **B. Mostrar os cinco cards e avisar quais não abrem** | Os textos, com o motivo da indisponibilidade. Só com a Ember, nenhuma das cinco vistas abre inteira | Mudança na página (C), texto do aviso e nova conferência |
| **C. Incluir o pacote do algodão e mostrar o card 1** | Um percurso completo e os outros quatro com aviso. Na forma decidida, esmaecidos e sem clique | O da B, mais um pacote com PR e autorização próprios |
| **D. Incluir algodão e terras-raras e mostrar os cards 1 e 4** | Dois percursos completos, um de cada encontro da aula, e três com aviso | O da C, mais dois pacotes |

**Recomendação que apoiou a decisão:** C, desde que o PDF do USDA seja obtido, com D como ampliação se a abertura não depender dela. É o menor custo que leva ao público um percurso inteiro, e a conferência do algodão já faz parte da #7. Toda opção com pacote novo pede outra edição, com autorização própria.

## Avisos de terceiros · o que falta na #9

Revisão de 01/01/2027 sobre `cafeb5a`, contra a prévia aprovada (`index.html` começado por `49f9f474`), `packages/` e `src/`:

- **Avisos.** Mapa, nomes de países (55 códigos, todos em `fixtures/countries.json`), ícones, fontes tipográficas, Ember e USDA batem com o repositório. A página traz os avisos e as licenças em Licenças e privacidade, e o crédito de cada fonte de dados.
- **Falta na página.** Só o link para o código, que a prévia aprovada não tem. Incluí-lo muda a página e pede nova autorização. Entrou no mesmo dia, na página final (`index.html` com SHA-256 começado por `7114f44d`), que espera a autorização da versão da abertura. O nome do repositório público, decidido depois, muda o endereço desse link e a página final.
- **Ensaio.** Com datas de teste, 926 testes na árvore montada. Uma primeira rodada teve 1 falha, que não se repetiu em duas. A busca de números do acervo deu o mesmo resultado de 30/12/2026, e o gitleaks, só o alerta falso conhecido.

Registro anterior:

- **Nomes dos países em português.** Origem conferida [abaixo](#nomes-dos-países) e aviso da Unicode incluído no repositório. Fica sem registro a origem dos 116 primeiros nomes.
- **Aviso da Unicode na página.** Incluído (#183). A prévia de 31/12/2026 traz o aviso e a licença em Sobre. Depois dela, os dois passaram para Licenças e privacidade.
- **Registro dos 55 nomes.** Aprovado pelo responsável em 30/12/2026, sob a Unicode-3.0, com a exceção na [licença do código](LICENSING.md#decisão-5--licenças). Está em `component-rights.json`, e a página passa a creditá-los.
- **Edição final.** Conferida a prévia de 31/12/2026: Ember, USDA, Natural Earth, Unicode CLDR, ícones e as cinco fontes tipográficas estão em Sobre e nos [avisos de terceiros](../../THIRD-PARTY-NOTICES.md), com os créditos dos pacotes. O USDA faltava nos avisos e entrou. Depois dela, mapa, Unicode CLDR e fontes tipográficas passaram para Licenças e privacidade. Repetir sobre a edição autorizada.
- **Aviso na página.** A prévia de 31/12/2026 não tinha link para o código nem para os textos das licenças. O PR 214 ligou as duas licenças, em Licenças e privacidade, e deixou "código" sem link. A versão da abertura acrescenta esse link (frente C).
- **Cabeçalhos de licença.** [Proposta](#cabeçalhos-de-licença) aprovada em 30/12/2026 e aplicada em 31/12/2026.

### Cabeçalhos de licença

Proposta aprovada pelo responsável em 30/12/2026, com a licença dupla em seis arquivos, e aplicada em 31/12/2026. Duas linhas no começo de cada arquivo, no comentário próprio da linguagem:

```js
// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
```

Os arquivos que reúnem programa e textos editoriais levam `SPDX-License-Identifier: AGPL-3.0-only AND CC-BY-NC-SA-4.0` na segunda linha, porque o quadro do README dá aos textos a própria licença. São sete:

- `src/index.template.html`, com mais uma linha: "Vale para este modelo. A página montada reúne partes com outras licenças, descritas em Licenças e privacidade.", porque o cabeçalho aparece na página pronta;
- `src/edition-notices.mjs` e `scripts/edition-texts.mjs`;
- em `docs/wireframes/`, `ux-01/vistas.mjs`, `ux-01/comum.mjs` e `direcao-visual-autoral/editorial.mjs`;
- `src/ui/lessons.mjs`, o sétimo, que entrou em 31/12/2026, depois da aprovação dos seis, pelo mesmo critério: tem uma frase de Aprender, e o [quadro do README](../../README.md#licenças) põe os textos de Aprender dentro de `src/` sob CC BY-NC-SA.

Arquivo criado depois leva o mesmo cabeçalho, e nada no CI confere isso ainda. A lista sai deste comando:

```sh
git ls-files -- '*.mjs' '*.css' '*.html' '*.yml' '*.ps1' '*.py' src/resource-icons.svg ':!:packages'
```

| Pasta | Arquivos com cabeçalho, sobre `776aee0` |
|---|---|
| `src/` | 60: 55 `.mjs`, 3 `.css`, o modelo da página e os ícones |
| `tests/` | 82, dos quais 1 da passagem não vai |
| `scripts/` | 33, dos quais 2 da passagem não vão para o repositório novo |
| `docs/wireframes/` | 23 |
| `fixtures/` | 6 |
| `.github/` | 3 |
| `design-systems/` | 1 |

- **Fora da lista:** JSON, que não aceita comentário, documentos em Markdown, `src/map.svg`, que é do Natural Earth, recortes de fontes, pacotes, capturas e textos de licença. O quadro do [README](../../README.md#licenças) cobre esses casos.
- **Posição:** nas primeiras linhas, e depois de `<!doctype html>` nos `.html`.
- **Efeito na página:** a página embute os comentários de `src/`. Na versão da abertura, só as linhas da licença seguem na página (#47). O cabeçalho muda o HTML, e a edição pede nova autorização. Por isso, entrou sozinho, sem outro PR aberto, **antes** de montar a edição da abertura para a autorização final.

### Nomes dos países

Conferência de 29/12/2026 sobre `fixtures/countries.json`, pelo histórico do Git, pelos registros locais das sessões do Codex e pela comparação com o Natural Earth 5.1.2 e o Unicode CLDR.

| Lote | Nomes | Origem |
|---|---|---|
| Atlas do acervo e linha de base, até 21/12/2026 | 116 | Sem registro. A maior parte coincide com o Natural Earth e com o CLDR, o que não prova cópia, porque são os nomes correntes. Formas como "Mianmar" e "Belarus" diferem das duas bases. O nome da República do Congo foi escrito por extenso no #99 |
| #99, 23/12/2026 | 62 | Escritos pelo Codex no comando que alterou o arquivo, sem base consultada nesse comando |
| Mapa de 1:50 milhões (`ad912b0`), 23/12/2026 | 64 | 55 tirados do CLDR 48 pelo Node.js 26.15.0 e 9 escritos pelo Codex no mesmo comando. A versão do Node.js aparece no registro da mesma sessão |

O SVG inicial do mapa não é a origem direta: os títulos dele estavam em inglês. Os códigos dos territórios acompanham o Natural Earth, que é domínio público.
