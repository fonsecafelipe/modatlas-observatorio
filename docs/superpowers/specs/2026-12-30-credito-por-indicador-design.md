# Crédito por indicador na citação

30/12/2026 · Frente E · #16 do repositório anterior e #84. **O responsável aprovou o ajuste e, no mesmo dia, este desenho, com as quatro recomendações. Implementado depois do merge da #8, sem alterar a edição atual.** Parte da ressalva B de `2026-12-29-abertura-rede-lenta-design.md`, da Frente C. Escrito com assistência do Claude.

## Problema

A edição guarda um crédito por fonte. Os três indicadores da Ember o repetem inteiro, e quem cita só a geração leva também a frase sobre Etiópia e Islândia, que trata da participação renovável.

## Proposta

O crédito se divide em duas partes: o **texto comum** da fonte, igual para todos os indicadores, e uma **nota** opcional de cada indicador. A citação junta o texto comum às notas dos indicadores que estão na tela.

Com os textos já aprovados, só divididos em dois:

| Parte | Texto |
|---|---|
| Comum | Ember, Yearly Electricity Data (https://ember-energy.org/data/yearly-electricity-data/), edição de 01/12/2026, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Recorte de 2025 e associação à geometria pelo ModAtlas. |
| Nota da participação renovável | Na participação renovável, Etiópia e Islândia, publicadas pouco acima de 100%, aparecem como 100% no mapa, e a tabela mantém o valor original. |

| Vista citada | "Fonte dos dados" traz |
|---|---|
| Geração, intensidade ou as duas | Texto comum, uma vez |
| Participação renovável | Texto comum e nota |
| Participação renovável com outro indicador da Ember | Texto comum, uma vez, e nota |
| Indicadores de fontes diferentes | O crédito de cada fonte com as próprias notas, separados por ponto e vírgula, como hoje |

A nota precisa dizer de que indicador trata, porque numa vista com dois ela vem depois do texto comum.

**Alternativa descartada:** um crédito inteiro para cada indicador. Numa vista com dois indicadores da mesma fonte, a citação traria dois textos quase iguais.

## Onde entra o campo

**Na seleção da edição** (`selection.json`), dentro do crédito da fonte:

```json
{ "source_id": "demo-rede", "edition_id": "ed-2026", "component": "values",
  "text": "Observatório elétrico fictício, edição 2026, licença fictícia. Recorte de 2025 pelo ModAtlas.",
  "notes": [{ "series_id": "demo-renovaveis", "text": "Na participação renovável fictícia, o valor do mapa é calculado pelo ModAtlas." }] }
```

**Nos metadados de cada indicador**, o crédito recebe `note` só quando há nota para aquela série. O leitor devolve o campo sem tratá-lo. O pacote e o conversor não mudam.

**Regras do validador**, com o código `CREDIT` que já existe:

- `notes` só vale no crédito dos valores (`component: "values"`), e a lista vazia é recusada.
- Cada `series_id` é oferecido pela edição com aquela fonte, e aparece uma vez só.
- O texto não fica em branco nem traz marcação.
- **Nota obrigatória:** o indicador precisa de nota quando algum valor que a edição oferece dele foi transformado pelo ModAtlas (`transformation` diferente de nulo), por razão ou por conversão de unidade. Hoje é o caso da participação renovável. A regra impede que a indicação da mudança se perca ao dividir o texto, e vale só no contrato novo. Olha os registros do recorte oferecido, e não o pacote inteiro. Uma correção entre versões do pacote (`correction`) não exige nota sozinha, porque a mudança pode ser da própria fonte.

**Limites da regra.** O validador vê se a nota existe, e não se está certa. Também não percebe mudança feita antes do pacote, como soma de linhas, preenchimento de lacuna ou arredondamento. Isso continua com a revisão humana do crédito, e `CURATION.md` deve dizê-lo.

**Versão do contrato.** Os esquemas não aceitam campo desconhecido, então um programa que só conhece o 0.3.0 recusaria a edição nova. Por isso, a edição com o campo segue o contrato **0.4.0**, com esquemas próprios de `index.json` e `selection.json`. Esse número já existe na branch da #8, só para o esquema de direitos, e ainda não saiu em edição alguma. As edições novas com seleção passam a sair em 0.4.0, com ou sem notas.

## Edições sem o campo

- **A edição atual, `eletricidade-2025`, não se altera.** Continua no contrato 0.3.0, válida e legível, com o crédito completo nos três indicadores. Os arquivos de dados dela não mudam por causa deste ajuste.
- Edição 0.3.0 com `notes` é recusada, assim como edição 0.4.0 sem crédito.
- Restaurar uma edição 0.3.0 continua possível.
- O ajuste só aparece para o leitor na próxima edição dos dados. Se ela for gerada só para trocar o crédito, usa o mesmo pacote 1.0.0, com outro identificador e a mesma lista de indicadores.

## Citação

Em `src/citation.mjs`, `creditTexts` passa a agrupar por texto comum e a acrescentar as notas, sem repetir e na ordem dos indicadores. A mudança vale para a citação da vista, para "Fontes dos dados" e para o formato CSL. Nota em branco conta como crédito ausente, e a citação fica indisponível, como hoje. A tela não ganha texto nem elemento novo.

O código da citação faz parte da página, então o HTML muda e pede nova autorização. Convém entrar com as outras mudanças do M2, para haver uma autorização só.

## CC BY 4.0

**Parecer da Frente A, 30/12/2026: favorável.** Leitura documental do [texto da licença](https://creativecommons.org/licenses/by/4.0/legalcode.txt), seções 1 a 4, sem valor de parecer jurídico. A licença pede que se indique se o material foi modificado (3(a)(1)(B)), sem exigir a lista das mudanças, e aceita qualquer maneira razoável (3(a)(2)).

- **Só geração ou intensidade:** o texto comum basta, porque já indica o recorte e a associação ao mapa. Os 92 valores de cada uma dessas séries não têm transformação.
- **Com a participação renovável:** texto comum e nota são, juntos, idênticos ao crédito aprovado. A nota acompanha toda citação que a inclua.
- **Edição inteira:** o README do pacote e um depósito com DOI levam o texto comum e todas as notas. No depósito, o crédito completo vai na própria descrição, porque a citação do conjunto de dados não traz crédito de fonte. `THIRD-PARTY-NOTICES.md` já remete ao README e resume as mudanças, o que basta.
- **Coordenadas:** o crédito delas continua inteiro, com a própria indicação de mudança.

**Toda saída com crédito segue a mesma regra,** inclusive a vista em PNG e SVG (#121). Como a imagem circula sozinha, o crédito vai nela.

## Testes

Escritos antes do código, com dados fictícios:

1. **Validador:** aceita edição com nota e sem nota; recusa nota de série não oferecida, de outra fonte, repetida, em branco, com marcação ou no crédito das coordenadas; recusa série com valor transformado sem nota, por razão e por conversão de unidade, e só quando o valor está no recorte oferecido; aceita série só com `correction` sem nota; recusa `notes` em edição 0.3.0.
2. **Compatibilidade:** a edição atual gera os mesmos arquivos de dados, byte a byte, antes e depois. Edição 0.3.0 é lida, restaurada e comparada.
3. **Montagem e leitor:** a nota só aparece nos metadados da própria série.
4. **Barreira:** recusa nota em branco, com tipo errado, em crédito de coordenadas ou em edição 0.3.0, e a falta dela no 0.4.0 quando há valor transformado. Nota reescrita com os resumos refeitos só é percebida pela autorização e pela revisão humana.
5. **Citação:** as quatro linhas da tabela de vistas, na comparação e no CSL, e a de "Fontes dos dados".
6. **Texto da Ember:** as partes juntas dão o texto aprovado, no README do pacote e na seleção.
7. **Diferença entre edições:** `diff` acusa a mudança de crédito.

## O que muda para cada frente

| Frente | O que muda |
|---|---|
| **A** | Parecer sobre a CC BY 4.0, já dado. Conferência da barreira: `note` na lista de campos aceitos dos metadados e o contrato 0.4.0 ao lado do 0.3.0. Regra da nota e os limites dela em `CURATION.md` |
| **C** | Nada na tela. Conferir no navegador o painel "Compartilhar e citar", com um e com dois indicadores |
| **D** | `scripts/ember-draft.mjs` passa a gerar o texto comum e a nota. Gerar a próxima edição, com textos de página e autorização do responsável |
| **E** | Esquemas, validador, montagem, `creditTexts` e documentos do contrato |

Arquivos da E: `schemas/packages/0.4.0/`, `src/package-validation.mjs`, `src/package-store.mjs`, `src/data-artifacts.mjs`, `src/publication-gate.mjs`, `scripts/read-release.mjs`, `src/citation.mjs`, os testes, `DATA-PACKAGE-CONTRACT.md`, `DATA-READ-CONTRACT.md`, `DATA-VALIDATION.md` e `CHANGELOG.md`.

**Ordem:** depois do merge da #8, porque os dois mexem nos mesmos arquivos. O código entra antes da edição que o usa, porque o CI confere os pacotes também com as regras da base.

## Decisões do responsável · 30/12/2026

As quatro recomendações foram aprovadas.

| Nº | Pergunta | Decisão |
|---|---|---|
| 1 | Dividir o crédito em texto comum e nota por indicador? | Sim. Evita repetir a fonte numa vista com dois indicadores |
| 2 | Aprovar a divisão do texto da Ember, sem mudar nenhuma palavra? | Sim, com o parecer favorável da A |
| 3 | Exigir nota quando o ModAtlas transforma algum valor do indicador, por cálculo ou conversão de unidade? | Sim. Impede que a indicação da mudança se perca |
| 4 | Gerar uma edição só para isso? | Não. Esperar a próxima edição dos dados |
