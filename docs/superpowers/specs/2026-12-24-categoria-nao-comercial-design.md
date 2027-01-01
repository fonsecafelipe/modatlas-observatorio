# Categoria não comercial na barreira e no validador (#8)

24/12/2026. **Aprovado pelo responsável em 25/12/2026, com as seis recomendações da seção 7.** A implementação espera o aceite do M1. Só desenho: não muda código, registro de direitos, página ou barreira, e não libera fonte. Escrito com assistência do Claude.

## Objetivo

Aplicar as decisões 19 (categoria própria), 24 (EPE) e 30 (pasta própria) sem afrouxar a regra das fontes abertas nem a exceção da decisão 40, que vale só para os textos do ModAtlas.

## Situação atual, conferida no código e nos registros

- `usable`, em `src/package-release.mjs`, exige `verified_open` e as três permissões `true`. O validador, a montagem e a barreira dependem dela. Por isso, toda fonte não comercial está bloqueada.
- Dos 66 registros de `component-rights.json`, 10 passam em `usable`. O 11º `verified_open` é o dos textos do ModAtlas, liberado pela decisão 40.
- Deduzir a categoria dos campos seria perigoso. A regra "redistribuição e adaptação permitidas, comercial não" alcançaria hoje dois registros: o da EPE, ainda condicional, e o dos textos do ModAtlas.
- A saída web só mostra camadas do mapa. Os sete valores da EPE são detalhes nacionais, que ela ainda não exibe.

## 1. Registro da fonte

A categoria é um estado novo e explícito, **`verified_noncommercial`**, no campo `estado` do registro por componente.

| Campo | Exigência |
|---|---|
| `redistribution_allowed` e `derivatives_allowed` | `true` |
| `commercial_use_allowed` | `false`, e não nulo ou condicional |
| `license_id` e `license_url` | A licença ou o termo aplicado, com o endereço |
| `evidence_url`, `verified_at` e `attribution_required` | Preenchidos. A atribuição é `true` ou `false` |

- **Não se confunde com fonte aberta.** `usable` não muda. Quem não tratar a categoria continua recusando o estado novo.
- **Não se confunde com a decisão 40.** Os textos do ModAtlas seguem `verified_open`, pela comparação exata que já existe. Registro de `modatlas` com o estado novo é recusado, e `verified_open` com uso comercial negado continua recusado em qualquer outra fonte.
- **Só dados.** O estado vale para componentes de uma fonte de dados, como valores e coordenadas. Mapa, ícones, código e fontes tipográficas, comuns a todas as edições, não o aceitam.
- **Adaptação é obrigatória.** A IRENA, que não a permite, continua bloqueada mesmo com a categoria.

### EPE

A EPE ainda **não** cumpre a regra. O registro diz CC BY 4.0 e adaptação permitida, mas isso vem do rodapé do site. A decisão 24 escolheu a leitura mais restritiva, a do PDF completo: ele autoriza a reprodução com citação e proíbe o uso comercial, sem que o registro confirme a adaptação. O texto em inglês da mesma página pede consentimento prévio.

Antes de mudar o estado, é preciso confirmar a adaptação e a dispensa de consentimento, trocar `license_id` e `license_url` pelo termo do PDF e conferir se os valores usados são da própria EPE. A frente A registra, com decisão do responsável. O registro só muda depois que a categoria existir.

## 2. Pasta e edições

Pasta: **`packages-nao-comercial/`**, ao lado de `packages/`, com `README.md` que traz o aviso e a lista de fontes e termos. Vale o mesmo que em `packages/`: só JSON e Markdown, até 5 MB por versão, versão que não muda, PR próprio com aprovação expressa. O validador hoje recusa `README.md` na raiz e passa a exigi-lo só nessa pasta.

**Como combinar com dados abertos.** O leitor abre uma edição por vez, e uma edição só usa pacotes da própria pasta. Há três caminhos:

| Caminho | Resultado | Custo |
|---|---|---|
| **A. Edição mista na pasta não comercial, com cópia idêntica dos pacotes abertos (recomendado)** | A EPE aparece com as camadas da Ember. A edição aberta continua existindo, sem restrição | Baixo. O validador compara a cópia com o original |
| B. Edição só com fontes não comerciais | A EPE fica isolada, sem camada mundial | O menor, com pouco uso para quem lê |
| C. Edição que aponta para as duas pastas | O mesmo que A, sem cópia | Alto. Muda o contrato, o gerador, a leitura e a retirada |

No caminho A:

- `packages/` nunca recebe nem cita pacote não comercial. A dependência tem um só sentido.
- A cópia precisa existir em `packages/`, com os mesmos arquivos e resumos. Se o original for removido, a edição mista é recusada até ser retirada ou refeita.
- A cópia segue a agenda de manutenção do original. A pasta nova tem edição ativa e agenda próprias, só para os seus pacotes. A regra atual, que recusa o mesmo pacote em duas edições ativas, passa a aceitar só a cópia conferida.
- A edição aberta continua sendo a que o site abre. A mista é aberta por escolha ou por link.

## 3. O que cada etapa recusa

O uso da edição, `open` ou `noncommercial`, é **calculado** dos direitos vigentes, nunca aceito como declarado. Basta uma fonte não comercial para a edição inteira ser `noncommercial`.

| Etapa | Recusa |
|---|---|
| Validador, `packages/` | Qualquer componente não comercial, como hoje (`RIGHTS_CLOSED`) |
| Validador, pasta nova | Componente que não seja aberto nem não comercial. Pacote só com fontes abertas que não seja cópia idêntica de `packages/`. Dado fictício. Falta do `README.md` |
| Validador, as duas pastas | O mesmo pacote ou a mesma série com conteúdo diferente |
| `buildArtifacts` | Fonte não comercial sem o pedido expresso `noncommercial: true`, como já ocorre com `scientific` |
| Barreira, web e portátil | Uso gravado diferente do calculado, nos dois sentidos (código novo `USE`). Crédito ou termo ausente. Componente comum da página com o estado novo |
| Barreira, autorização | Autorização de edição não comercial sem `use: "noncommercial"`, ou com esse campo em edição aberta. O responsável autoriza sabendo da restrição |

O uso é gravado em `data.use` e em cada item de `data.selections` do catálogo. No portátil, fica em `catalog.use` e em cada entrada de `sourceRegistry`. Os metadados da série já levam a decisão de direitos completa.

`blockedComponents` continua recusando a categoria por padrão. Só quem a trata passa a opção expressa.

**Compartilhar pela mesma licença.** Termos como CC BY-NC-SA exigem que o resultado saia sob a mesma licença, o que pode conflitar com outras fontes da edição. A primeira versão os recusa. Cada caso pede decisão própria.

## 4. Aviso e crédito

O aviso acompanha o dado, e não só a página inicial. O crédito obrigatório segue a regra atual: sem ele, nada sai.

| Saída | Onde aparece | Quem faz |
|---|---|---|
| Página web | Linha da edição, ficha da camada (uso, licença e crédito) e seção Sobre. Vem do catálogo da edição aberta, então trocar de edição troca o aviso | C, com texto aprovado |
| HTML portátil (#92) | Os mesmos três lugares, já escritos no arquivo na montagem. O destino `html` pede autorização própria. Cópias baixadas não recebem retirada | E e C |
| Imagem (#121) | Rodapé, com crédito, licença e aviso, e `<desc>` do SVG. Só quando uma camada visível for não comercial. Sem uso ou crédito informado, a exportação é recusada | D e C |

Textos aprovados:

- **Linha da edição:** "Esta edição inclui dados de uso não comercial."
- **Ficha da camada:** "Uso não comercial. A fonte não permite usar estes dados com fim comercial."
- **Sobre:** "Parte dos dados desta edição só pode ser usada sem fim comercial. A ficha de cada camada indica quais são e traz os termos da fonte. Os demais dados seguem a própria licença."
- **Imagem:** "Contém dados de uso não comercial."

A barreira confere que o uso, a licença e o crédito estão nos arquivos. Ela não vê a tela: a exibição do aviso é conferida por testes da interface e no navegador.

## 5. Testes que provam que nada é liberado por engano

Todos com fontes fictícias, em pastas temporárias.

1. **Registros reais.** A lista de componentes liberados é a mesma antes e depois da mudança, e nenhum usa a categoria.
2. **Estado por estado.** Cada estado é combinado com cada valor dos três campos de permissão. Só a combinação exata da seção 1 entra na categoria, e só `verified_open` com três `true` entra na aberta.
3. **Sem pedido, sem saída.** Montagem, validador e barreira recusam a categoria quando ninguém a pede.
4. **Pastas.** Pacote não comercial em `packages/`, cópia aberta alterada em um byte, original removido e série repetida são recusados.
5. **Uso trocado.** Mista gravada como aberta, aberta gravada como não comercial e campo ausente são recusados, nos dois destinos.
6. **Autorização.** A de edição aberta não serve para a mista, nem a de um destino para o outro.
7. **Decisão 40.** Os textos do ModAtlas continuam aceitos, e nenhum pacote passa por se declarar `modatlas`.
8. **Fontes parecidas.** Registros como os da IRENA (sem adaptação), da EPE de hoje (comercial condicional) e com licença NC-SA são recusados.
9. **Mudança de termo.** Fonte que passa a restrita bloqueia a edição mista, e a aberta, que não a usa, continua válida.
10. **Aviso.** A troca entre edições muda a linha, a ficha e o Sobre. A imagem sem aviso não é gerada.

Cada recusa é conferida também retirando a regra em uma cópia: algum teste precisa falhar.

## 6. Ordem da implementação

1. **Regras e testes** (E, com A na barreira): estado novo em versão nova do esquema de direitos, validador, gerador, montagem e barreira. Nenhum esquema ou pacote já incorporado muda.
2. **CI, imutabilidade e fim de linha**, no mesmo PR: `ci.yml`, `src/package-immutability.mjs` e `.gitattributes` só conhecem `packages/` e os exemplos. Mudar o `ci.yml` pede autorização do responsável. O PR precisa entrar **antes** do primeiro pacote, porque o CI confere os pacotes com as regras da base.
3. **Aviso na página** (C), com os textos aprovados. Antes de qualquer edição mista sair.
4. **Imagem e portátil**, na #121 e na #92.
5. **Primeiro pacote**, em PR próprio, com direitos confirmados e aprovação expressa.

Mostrar a EPE pede ainda uma entrega à parte: a página web precisa ler detalhes nacionais.

## 7. Decisões do responsável

Aprovadas em 25/12/2026, como recomendadas.

| Nº | Pergunta | Decisão |
|---|---|---|
| 1 | Como combinar dados não comerciais e abertos? | Caminho A: edição mista na pasta nova, com cópia conferida. A edição aberta continua a principal |
| 2 | Qual o nome da pasta? | `packages-nao-comercial/` |
| 3 | O que fazer com a EPE até lá? | Manter bloqueada e pedir à EPE, por escrito, confirmação de que a adaptação com citação e sem fim comercial é permitida |
| 4 | Aceitar licenças que exigem a mesma licença no resultado (NC-SA)? | Não na primeira versão |
| 5 | Os quatro textos do aviso servem? | Sim, como na seção 4 |
| 6 | O site pode ter anúncio, patrocínio ou acesso pago enquanto oferecer edição mista? | Não. Registrar como condição da autorização, porque o uso pelo próprio site também precisa ser não comercial |

A aprovação deste desenho não libera a EPE nem outra fonte, não cria a pasta e não autoriza edição.
