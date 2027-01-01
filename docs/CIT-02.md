# Compartilhar, citar e exportar a vista · CIT-02

23/12/2026 · Issue #16 do repositório anterior · [Política de citação](CITATION-POLICY.md) · [Componentes](UX-COMPONENTS.md) · [Fluxos](UX-FLOWS.md) · Coordenação (#84)

**Situação:** especificação da frente D, com as [decisões do responsável](#decisões-do-responsável--23122026) de 23/12/2026. O endereço da vista traz a edição, e a página abre a edição pedida ([desenho](superpowers/specs/2026-12-24-endereco-edicao-design.md)). As citações saem de `src/citation.mjs` e aparecem no painel "Compartilhar e citar" ([desenho](superpowers/specs/2026-12-24-painel-citar-design.md)). A demonstração só cita o software. A edição científica cita também os dados, a vista e as fontes. Preparada com assistência do Claude.

## Resposta ao contrato de leitura · #87

A frente E pediu a posição de D sobre a proposta do PR #96 (`docs/DATA-READ-CONTRACT.md`, commit em revisão). As três operações, `catalog`, `metadata` e `read`, atendem à citação e ao piloto, com os ajustes abaixo.

| # | Ajuste | Motivo |
|---|---|---|
| 1 | Registrar na edição a seleção de camadas que ela oferece | O [índice da edição](DATA-PACKAGE-CONTRACT.md#edição-e-autoria) fixa pacotes, conversor, registro e direitos. A seleção entregue a `convertEdition` (série, fonte, edição da fonte, dimensões e período de cada camada) não fica guardada em nenhum arquivo. Dois usos da mesma edição podem gerar mapas diferentes com o mesmo `release_id`, e a [política](CITATION-POLICY.md#o-que-recebe-versão) prevê edição nova quando a seleção muda |
| 2 | Ligar cada camada à sua tabela, com o `id` da seleção em `stage` | A camada só traz o período como texto. As datas de início e fim estão nas linhas da tabela, e a citação precisa das duas |
| 3 | Devolver em `metadata` o crédito pronto da fonte, com licença e aviso de transformação | A citação da fonte sai da atribuição aprovada, sem texto montado pela interface |
| 4 | Aplicar `RELEASE_UNKNOWN` e `UNAVAILABLE` também ao abrir um link | A interface precisa distinguir edição inexistente, edição retirada e falha de rede. Uma edição retirada por direitos pede código próprio, porque a política manda informar a retirada e a data. Nome sugerido: `WITHDRAWN` |

O ajuste 1 muda o contrato de pacotes, aprovado na decisão 14, e foi [aprovado pelo responsável](#decisões-do-responsável--23122026) em 23/12/2026. Os ajustes 2 a 4 podem entrar na #87. A leitura (#111) foi feita com a seleção declarada nos testes. O contrato 0.3.0 (#118) registra a seleção, a data e o crédito na edição, e o DOI à parte. O leitor informa todos, além da edição ativa ([contrato de leitura](DATA-READ-CONTRACT.md)).

**Seletores suficientes.** Com a seleção registrada, `release_id`, tema e etapa bastam para chegar a série, fonte, edição da fonte, dimensões e período. A URL não repete esses campos.

**Períodos de `latest`.** A citação informa o menor início e o maior fim entre os valores exibidos e avisa que há períodos diferentes por país. A tabela mostra o de cada um.

## Compartilhar

### Endereço da vista

| Parâmetro | Situação | Conteúdo |
|---|---|---|
| `release` | Novo | `release_id` da edição |
| `layers` | Atual | Até duas camadas, `tema:etapa:escala`, com a principal primeiro |
| `mode`, `compare` | Atual | Comparação de duas etapas do tema principal |
| `country` | Atual | País selecionado, em ISO 3166-1 alfa-3 |
| `period` | Reservado para a #18 | Só entra quando uma edição oferecer mais de um período por camada |

Exemplo com a edição fictícia: `?release=demo-b&layers=celulose-dissolvente:producao:absolute`.

A tabela aberta, o painel ativo, a altura da gaveta e a busca ficam fora do endereço, porque não mudam o que a vista mede. A versão do software também fica fora, porque a política só admite quebrar links antigos em versão maior, com aviso no changelog antes da 1.0.0. Ela aparece na citação e na imagem.

### Abrir um link

| Situação | Comportamento |
|---|---|
| Edição disponível e camadas válidas | Abre a vista |
| Sem `release` | Abre a edição ativa e completa o endereço com ela. Os cards de Aprender abrem na edição que já estiver na tela |
| Edição desconhecida ou retirada | Não abre outra no lugar. Mostra a edição pedida, o motivo e um botão para abrir a edição ativa por escolha de quem lê |
| Falha de rede | Oferece só nova tentativa, porque a edição pedida pode estar disponível ([decisão de 24/12/2026](superpowers/specs/2026-12-24-endereco-edicao-design.md)) |
| Camada ausente na edição | Recupera o restante com o aviso que já existe (DDR-018) e nomeia a camada que faltou |
| Endereço malformado | Mapa neutro com aviso, como hoje |

Depois de uma recuperação parcial, a página não oferece a citação da vista original. Quem quiser citar cita a vista que está na tela, com o endereço dela.

## Citar

Três citações separadas, cada uma com botão próprio de copiar. A [política](CITATION-POLICY.md#o-que-cada-citação-contém) define os modelos.

| Citação | Tipo CSL | De onde vêm os campos |
|---|---|---|
| Software | `software` | Título, autoria e versão do `CITATION.cff`, gravados na página durante o build |
| Edição dos dados | `dataset` | `release_id`, data e DOI da edição |
| Vista | `map` | Tema, etapa, período, país, escala, edição, versão, crédito das fontes e URL |

**Regras**

1. A demonstração mostra o aviso de dados fictícios no lugar das citações da vista e dos dados.
2. Vista com duas camadas ou em comparação cita as duas, cada uma com período e crédito próprios.
3. A escala relativa e o país selecionado aparecem na citação da vista.
4. Junto da citação da vista vem a das fontes, com a edição de cada uma, porque a citação do atlas não substitui a da fonte.
5. Campo obrigatório ausente impede a citação e informa qual é. DOI ausente antes do depósito é situação prevista e só omite o campo.
6. A data de acesso é a do dia em que a citação foi copiada.

As citações saem de um módulo próprio, só em ABNT nesta etapa ([decisão 12](CITATION-POLICY.md#formatação-das-citações--decisão-12), alterada em 24/12/2026). Os modelos foram conferidos na ABNT NBR 6023:2025 e aprovados pelo responsável em 24/12/2026.

**A cumprir na ligação à página**

- **Edição científica.** O módulo só cita dados, vista e fontes quando recebe `scientific: true`. O painel o passa quando a página é científica, e o leitor recusa a edição de estado diferente do da página. O crédito das camadas na tela é lido dos metadados da edição quando o painel abre (`facts`, em `src/ui/web-view.mjs`).
- **Endereço da vista.** Vem de `serializeAtlasState` sobre o mesmo estado das camadas citadas. Na comparação, as camadas são as duas etapas comparadas, sem a segunda camada suspensa.
- **Dimensões.** `citationLayer` não as recebe. Uma série com dimensões precisa declarar o recorte no rótulo da seleção.
- **Rótulos.** No meio do título, o rótulo perde a maiúscula inicial, menos em siglas. Ele não deve começar por nome próprio nem símbolo químico.
- **Software.** Feito. Versão, ano e DOI vêm do `CITATION.cff` durante o build. O endereço é o da página publicada em `https`. No arquivo portátil e no servidor de teste, a citação fica indisponível.

## Exportar PNG e SVG

Esta parte passou para a CIT-03 (#121), no marco da abertura pública. A composição está em `src/view-image.mjs`, que recebe a vista já pronta e não acessa a página. Quem lê a página é `src/ui/image.mjs`, e os botões estão no painel "Compartilhar e citar", entre o link e as citações, com textos e telas aprovados pelo responsável em 30/12/2026.

A imagem traz só a vista, sem botões ou painéis.

| Elemento | Conteúdo |
|---|---|
| Título | Tema e etapa. Na comparação, um título por mapa |
| Mapa | O recorte da tela, com cores e hachuras. Na vista ampliada, tudo o que o quadro do mapa mostra, inclusive atrás dos cartões e do painel do celular. O mapa inteiro sai sempre no mesmo enquadramento, sem a Antártida |
| Legenda | Uma por camada, com unidade, nome da escala, classes e a marca de ausência de dado. Quando a fonte publica "Outros", a frase da tela sobre ele, que está fora do mapa |
| Período | O de cada camada, com aviso quando varia por país |
| Rodapé | Crédito aprovado das fontes, como está, uma vez, com a nota só do indicador que está na vista. Sem crédito, entram nome, edição e licença. `release_id`, versão do software, URL da vista e data |
| Base cartográfica | Natural Earth 5.1.2, escala 1:50 milhões |
| Aviso | "DADOS FICTÍCIOS" sobre o mapa e no rodapé, enquanto a edição for sintética |
| Uso não comercial | "Contém dados de uso não comercial." no rodapé e no `<desc>`, quando uma camada visível for dessa categoria ([#8](superpowers/specs/2026-12-24-categoria-nao-comercial-design.md)). Camada sem uso informado impede a exportação |

- **SVG:** texto como texto, com `<title>` e `<desc>` que descrevem a vista. As fontes precisam ir no arquivo ou ser convertidas em curvas, conforme as licenças do PR #94.
- **Limite:** a ampliação não entra no endereço. O link de uma imagem ampliada abre o mapa inteiro.
- **Arquivo aberto do computador:** a imagem não leva o caminho, que mostraria o nome do usuário e das pastas. Traz só a consulta (`?release=...`).
- **PNG:** gerado do mesmo SVG, com 2.400 px de largura e fundo opaco.
- **Nome do arquivo:** `modatlas_<release>_<tema>-<etapa>.svg`. A comparação leva as duas etapas e termina em `_comparacao`. O cruzamento leva os dois temas.
- **Direitos:** a imagem só usa componentes que já passaram pela barreira na edição aberta. Fonte com atribuição obrigatória sem crédito preenchido impede a exportação.
- **Falha:** nenhum arquivo parcial. A página informa o erro e mantém a vista.

## Divisão do trabalho

| Parte | Frente |
|---|---|
| Endereço, montagem das citações e composição da imagem, em módulos sem acesso à página | D |
| Botões, janelas, mensagens, foco e teste com leitor de tela | C |
| Leitura por edição, seleção registrada, datas e códigos de erro | E |
| Texto de atribuição por fonte | A e B |

Ordem sugerida: endereço com `release` depois da #87 e da #118, e em seguida as citações. As imagens ficam para a #121.

## Critérios de aceite

- [ ] A mesma URL aberta duas vezes produz o mesmo estado, as mesmas tabelas e a mesma citação.
- [ ] Duas vistas que diferem só em edição, escala ou país geram citações diferentes.
- [x] Nenhum link abre uma edição diferente da pedida sem ação de quem lê.
- [x] Endereço sem `release` abre a edição ativa e passa a trazê-la.
- [ ] O `release` entra no endereço antes da abertura do ModAtlas ao público.
- [ ] Numa edição científica, cada um dos cinco percursos de [Aprender](LEARN-CARDS.md) abre uma vista citável ou informa a camada que falta. O piloto da Ember não traz algodão, minerais nem carvão.
- [ ] A demonstração não gera citação científica nem imagem sem aviso.
- [ ] Na #121, PNG e SVG trazem legenda, período, unidade, fontes, edição e versão, conferidos nas vistas de uma camada, duas camadas, comparação e instalações em pontos.
- [x] Os três modelos foram conferidos na NBR 6023:2025.

## Decisões do responsável · 23/12/2026

1. **Cada edição guarda a sua seleção de camadas.** Arquivo próprio na pasta da edição, com o resumo no índice, como já ocorre com `registry.json` e `rights.json`. Pede uma versão nova do contrato de pacotes, a cargo da frente E, com revisão de A. Os exemplos 0.1.0 e 0.2.0 continuam válidos. A decisão não libera dado, edição ou publicação.
2. **Compartilhar, citar e exportar ficam em um só botão (DDR-015).** Rótulo "Compartilhar e citar", encurtado para "Compartilhar" onde faltar espaço. O painel traz copiar link, baixar imagem e citar, nessa ordem desde a #121. A frente C cuida do desenho.

O tratamento de links antigos deixou de ser uma decisão, porque o ModAtlas ainda não tem uso e não há links em circulação.
