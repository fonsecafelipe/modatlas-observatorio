# Marcos, frentes e issues: desenho

**Data:** 23/12/2026
**Situação:** aprovado pelo responsável em 23/12/2026 e aplicado às issues na mesma data.
**Coordenação:** #84 do repositório anterior, com a rodada atual e as regras.

## Objetivo

Ordenar o trabalho restante por marco, deixar claro o que pode correr em paralelo e fazer cada issue mostrar o próprio estado. Antes, o plano, o diário e as decisões estavam só na #84, e várias listas ficaram atrás dos merges.

## Marcos

A ordem é decisão do responsável: primeiro a edição Ember privada, depois a abertura pública.

| Marco | Resultado | Issues |
|---|---|---|
| M1 · Edição Ember privada | Página web privada com as três camadas de eletricidade da Ember | #12, #16, #50, #74, #87, #88, #117, #118, #119, #120 |
| M2 · Abertura pública | Repositório novo, licenças, citação e DOI, segurança e testes em aparelho real | #7, #8, #9, #10, #14, #47, #54, #63, #92, #121, #122 |
| M3 · Depois da abertura | Idiomas, fluxos, séries, manutenção delegada e avaliação de banco | #15, #17, #18, #41, #89, #90, #91, #123 |

Os marcos não substituem as sprints do [roadmap](../../ROADMAP.md). Eles dizem o que entra em cada resultado.

## Decisões

1. **Direitos exigidos no M1.** A #74 exige de #7 a #10 só o que diz respeito à Ember e aos componentes compartilhados. As demais fontes continuam bloqueadas e não impedem o piloto privado. A autorização expressa para a edição e o destino continua obrigatória ([decisão 18](../../licensing/CURATION.md)).
2. **Exportação em imagem.** PNG e SVG saem da #16 e passam para a #121, no M2. O M1 precisa só do endereço e das citações.
3. **#16 depois da #87.** Mantida a decisão anterior do responsável.
4. **Banco e API.** #89, #90 e #91 seguem adiadas, como registrado em [ARCH-01](../../ARCH-01.md).
5. **Milestones e etiquetas, sem Projects.** Um quadro visual seria mais uma lista para manter. Pode ser reavaliado.

**A decidir ao fim do M1:** o que Aprender mostra na abertura ([decisão pendente 33](../../PENDING-DECISIONS.md)).

**Acompanhamento da revisão de direitos.** Para não prender o M1 ao M2, a #50 fecha com a revisão da barreira, bloco 6 do roteiro. A revisão das fontes fora da Ember continua exigida e é acompanhada na #7, na #54 e na #63. Isso muda só a issue em que se registra, e não a regra da [decisão 22](../../licensing/CURATION.md#22-revisão-pelo-responsável).

## Caminho crítico

```mermaid
flowchart LR
    A["#117 · barreira web"] --> B["#87 · build e ligação na página"]
    C["#118 · contrato 0.3.0"] --> B
    C --> D["#119 · retirar edição"]
    K["#12 · aceite de Explorar"] --> B
    B --> E["#88 · carga e cache"]
    B --> F["#16 · endereço e citações"]
    C --> F
    B --> G["#120 · avisos por edição"]
    A --> H["#50 · revisão da barreira"]
    D --> I["#74 · edição Ember"]
    E --> I
    F --> I
    G --> I
    H --> I
    C --> I
```

O limite prático são os arquivos compartilhados (`src/index.template.html`, `src/ui/main.mjs` e `scripts/render.mjs`, que lista todo módulo da página) e as revisões que só o responsável pode fazer. Por isso são no máximo três agentes por vez. A divisão por rodada está na #84.

Os cabeçalhos de licença (#9) tocam todos os arquivos de código. Devem entrar sozinhos, sem outro PR aberto, no início do M2.

## Como as issues mostram o estado

- **Frente:** `frente:A` a `frente:E`.
- **Prioridade dentro do marco:** `P0` bloqueia, `P1` é necessária e `P2` pode esperar.
- **Situação:** `em andamento`, `aguarda responsável` ou `adiada`. Sem etiqueta de situação, a entrega não começou ou espera outra issue.
- **Bloqueio:** dependências do GitHub entre issues.
- **Andamento:** caixas e comentários na própria issue, com o número do PR.

## Correções feitas em 23/12/2026

- **Fechadas:** #86, entregue no #96; #11, com os testes em aparelho reunidos na #14; #13, com o teste dos percursos na #74 e o Guia de Escrita na #47.
- **Listas atualizadas contra a `main` 757ebee:** #7, #8, #12, #14, #41, #47, #50, #54, #63, #74 e #87.
- **Criadas para trabalho sem issue:** #117 a #123.

## Limites

Este desenho não autoriza dado real, edição, publicação, release ou DOI. Preparado com assistência do Claude.
