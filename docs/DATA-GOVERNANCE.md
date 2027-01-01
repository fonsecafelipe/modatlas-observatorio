# Governança dos dados

A demonstração usa exclusivamente dados sintéticos e não constitui evidência científica. O acervo histórico permanece separado e não deve ser mesclado na main.

## Onde ficam os dados reais · decisão 15

Felipe Fonseca da Silva decidiu em 23/12/2026 que os dados reais liberados ficam neste repositório, junto do código, para que qualquer pessoa possa conferir, reproduzir e corrigir o ModAtlas quando o projeto abrir.

| Conteúdo | Lugar |
|---|---|
| Dados com direitos abertos | Pasta `packages/`, no formato do [contrato 0.2.0](DATA-PACKAGE-CONTRACT.md#decisão-14--versão-020), com a edição no [0.3.0](DATA-PACKAGE-CONTRACT.md#versão-030--seleção-de-camadas) ou, nas novas, no [0.4.0](DATA-PACKAGE-CONTRACT.md#versão-040--nota-do-indicador) |
| Dados condicionais, em revisão ou restritos | Fora deste repositório, inclusive de issues, PRs e logs, salvo os não comerciais da [decisão 30](#pacotes-não-comerciais--decisão-30) |
| Endereço, método e motivo do bloqueio das fontes não liberadas | [Alternativas](licensing/ALTERNATIVES.md) e [inventário](licensing/SOURCE-RIGHTS.md), sem os valores |
| Exemplos fictícios | `fixtures/packages/` |

Regras de `packages/`, conferidas por `npm run validate:packages` e pelo CI:

- só pacotes científicos, com todos os componentes abertos e a edição identificada no inventário oficial;
- JSON e Markdown, até 5 MB por versão de pacote, sem os arquivos originais das fontes;
- versão incorporada não muda. Se a fonte mudar de condição, a versão pode ser retirada por inteiro.

O Git preserva o que entra, mesmo depois de uma retirada. Cada pacote entra por PR, com aprovação expressa do responsável, e a publicação da edição continua sendo outra decisão. O primeiro pacote na pasta foi o `ember-eletricidade` (#74). Ele e o `usda-algodao` estão na edição autorizada em 31/12/2026, para a web privada (#7).

Os pacotes seguem a licença de cada fonte, declarada no próprio pacote, e não a licença do código.

### Pacotes não comerciais · decisão 30

Felipe Fonseca da Silva decidiu em 23/12/2026 que os pacotes da [categoria não comercial](licensing/CURATION.md#19-restrição-de-uso-comercial) ficam neste repositório, em pasta própria fora de `packages/`, com aviso de uso não comercial. A `packages/` continua só com dados abertos. Nenhum arquivo entra antes de os termos da fonte permitirem redistribuí-lo.

A pasta é `packages-nao-comercial/` e só será criada com o primeiro pacote (#8). O validador já a reconhece, com as regras de `packages/` e mais estas:

- um `README.md` na raiz traz o aviso de uso;
- uma edição pode juntar dados abertos e não comerciais. O pacote aberto entra como cópia idêntica do que está em `packages/`;
- o pacote não comercial tem nome e séries que não existem em `packages/`;
- versão incorporada não muda e pode ser retirada por inteiro.

## Direitos e proveniência
Registrar fonte, dataset, versão, período, unidade, cobertura, granularidade, método, evidência e direitos por componente. Acesso público não implica licença de redistribuição. Estados: verified_open, verified_noncommercial, verified_conditional, reference_only, pending_review, restricted, incompatible. Campos de direitos: license_id, license_url, verified_at, redistribution_allowed, commercial_use_allowed, derivatives_allowed, attribution_required, evidence_url, notes. Desconhecido é null, não autorização.

Bloquear distribuição de componentes sem direitos demonstrados. Preservar avisos e atribuições. Auditar histórico e HTML autônomo, inclusive ativos incorporados. Substituições exigem equivalência de objeto, unidade, período, cobertura, método e direitos; comércio não substitui produção.

## Qualidade
Distinguir reported, reported_zero, below_reporting_threshold, not_separately_reported, not_available e not_applicable. Não inferir zero de lacuna. Explicitar estimativas, comparabilidade, denominadores e limites de concentração.

## Barreira de publicação
O build recusa a edição inteira quando um componente não tem fonte, edição, direito aberto demonstrado, crédito e autorização para o destino. Regras, códigos e limites na [curadoria por componente](licensing/CURATION.md).

## Pendências
Auditoria individual das 57 fontes do registro histórico e das acrescentadas depois, 75 no [inventário vigente](licensing/SOURCE-RIGHTS.md); matriz de direitos e evidências; validação de alternativas abertas; avisos de terceiros. Nenhuma licença de fonte é declarada verificada neste documento.
