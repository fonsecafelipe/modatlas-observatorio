# Reduzir o tempo de abertura em rede lenta (#47)

29/12/2026 · Frente C · rodada 6 da #84. **Etapa 1 aprovada pelo responsável em 29/12/2026, para o começo do M2.** As demais seguem como proposta. A etapa 1 está implementada em branch, com o [resultado](#resultado-da-etapa-1) abaixo. O M1 foi aceito em 30/12/2026, e ela entra na preparação do M2, com nova autorização da edição, porque altera o HTML aprovado. Escrito com assistência do Claude.

## Problema

A interface só aparece depois que o HTML inteiro chega. Na rede lenta simulada, a edição Ember fica pronta em 14,5 s, e a demonstração, em 6,5 s ([medições](../../WEB-LEITURA.md#página-web-com-os-dados-em-arquivos-separados)). Os dados chegam cerca de 2 s depois.

| Situação | HTML com gzip | Com Brotli | Pronta | Dados |
|---|---:|---:|---:|---:|
| Edição Ember, como aprovada | 867.886 | 561.877 | 14,5 s | 16,7 s |
| Mapa detalhado separado | 366.983 | 300.171 | 6,4 s | 8,6 s |
| Mapa e fontes fora do HTML | 254.706 | 187.300 | 4,7 s | 6,9 s |

Tempos com gzip, medianas de três aberturas em cópias da prévia, no ensaio anterior à implementação. Na terceira linha as fontes foram **retiradas**, e não baixadas à parte: o tempo é o melhor caso, porque depois elas disputam a rede com os dados. Os tamanhos em Brotli foram calculados, e os tempos com ele não foram medidos.

## Resultado da etapa 1

Medido em 29/12/2026 na edição real, montada em `local/` com `npm run edition -- draft`, sobre `b563349`. O PR 174, que entrou depois, não muda código. Medianas de três aberturas em ms, no mesmo perfil, em rodada nova: por isso a página aprovada difere em alguns ms da tabela de `WEB-LEITURA.md`.

| Página | HTML com gzip | Pronta | Dados | LCP |
|---|---:|---:|---:|---:|
| Edição Ember, como aprovada | 867.886 | 14.466 | 16.662 | 14.716 |
| Com o mapa detalhado separado | 366.983 | 6.459 | 8.648 | 6.716 |

Em 30/12/2026, com a escala por indicador já na página (`276e0f2`), a medida foi refeita do mesmo modo:

| Página | HTML com gzip | Pronta | Dados | LCP |
|---|---:|---:|---:|---:|
| Edição Ember, como autorizada | 868.919 | 14.505 | 16.732 | 14.772 |
| Com o mapa detalhado separado | 368.056 | 6.499 | 8.687 | 6.744 |

A primeira ampliação levou de 8.462 a 9.006 ms, em seis medidas. A legenda com a escala nova, a ampliação e a comparação funcionam com o mapa separado.

- **O que mudou na página:** só o conteúdo do mapa detalhado saiu do HTML. O restante é idêntico, byte a byte.
- **O LCP não serve de meta aqui.** Em outra rodada, com a mesma página, a mediana foi de 2.628 ms, e não de 6.716. A página ficou pronta em 6.442 ms, quase igual. A causa da variação não foi apurada.
- **O custo:** a primeira ampliação busca o arquivo e leva cerca de 8,5 s nesta rede (três medidas, de 8.445 a 8.460 ms). Até lá, o mapa simplificado já aparece ampliado, com o aviso "Carregando detalhe…", que já existia. As ampliações seguintes não pedem o arquivo de novo.
- **Conferido no Chrome:** a abertura não pede o arquivo; ampliar, localizar um território e comparar dois mapas mostram o contorno integral; com o arquivo ausente ou alterado, a página avisa, mantém o mapa mundial, e "Tentar novamente" funciona quando ele volta.
- **Sem teste:** celular físico, Safari, Firefox e hospedagem.

## Etapas, em ordem

### 1. Mapa detalhado em arquivo próprio na edição científica (aprovada)

- Em `scripts/render.mjs`, a saída web passa a separar o mapa sempre. Antes, a condição exigia também `demo_only`. O HTML portátil (`npm run build:portable` e #92) continua com tudo embutido.
- A página já sabe buscar o arquivo na primeira ampliação, confere o resumo e oferece nova tentativa. A gravação e a troca de versão já tratam o arquivo.
- O resumo dos ativos já cobre `src/map-detail.json`, e o HTML leva o resumo dele. O HTML muda, então a edição pede nova autorização.
- **Frente A:** a saída científica passa a ter um arquivo ao lado da página. Conferir a barreira e os testes dela.
- **Testes:** a saída científica grava o arquivo e não o embute. Arquivo ausente ou alterado mostra o erro e mantém o mapa mundial. A retirada da edição também apaga o arquivo. No navegador: ampliar, localizar um território e tentar de novo após falha.

### 2. Fontes em arquivos próprios

- São 112.169 bytes com gzip, que quase não comprimem. Em arquivos próprios, o texto aparece antes com a fonte do sistema, e as visitas seguintes não as baixam de novo.
- **Custo:** a troca de fonte pode deslocar o texto. `font-display` passa de `block` para `swap`, e o deslocamento precisa ser medido. A pasta de saída, o servidor local e a hospedagem passam a tratar mais arquivos. As licenças das fontes continuam no HTML.
- O aspecto da abertura muda, então pede conferência visual do responsável. Fazer só se a etapa 1 não bastar.

### 3. Pedir os dados mais cedo

O índice, o catálogo e os valores são pedidos em sequência, e só depois da página pronta. Pedir o índice enquanto o HTML ainda chega pode poupar uma ida ao servidor, cerca de 0,4 s neste perfil. Não foi medido. Depende do leitor, da frente E.

### 4. Brotli na hospedagem

Se o servidor não gerar Brotli, a [documentação do `file_server`](https://caddyserver.com/docs/caddyfile/directives/file_server) prevê servir arquivos `.br` já prontos, com `precompressed`. Isso não muda a página.

- **Risco:** um `.br` antigo seria servido no lugar da página nova, inclusive depois de uma retirada. Os arquivos teriam de ser gerados, trocados e apagados junto com a edição, em `scripts/publish-web.mjs`.
- Por isso, não recomendo antes da etapa 1. Falta conferir no servidor.

### Fora desta entrega

- **Simplificar mais o mapa mundial** (138.554 bytes): mudaria a geometria conferida no bloco 2.
- **Remover comentários do código** (25.603 de 243.431 caracteres, antes da compressão): ganho pequeno.
- **CDN:** depende do destino da abertura.

## Ressalvas do passo 6 do M1: propostas

A ressalva A foi aprovada pelo responsável em 30/12/2026 e está implementada em branch. A B foi aprovada na mesma data e fica para a próxima edição dos dados. A C segue como proposta. Texto novo na página depende do responsável.

### A. Aba aberta antes da retirada

- **O que acontece:** o mapa continua na tela até a próxima leitura de dados. O painel "Compartilhar e citar" já consulta o índice ao abrir e recebe a retirada, mas a trata só como falha das citações. Por isso ainda mostra o link e diz "Abre a mesma edição e a mesma vista".
- **Recomendação:** usar no painel o mesmo caminho das outras leituras, em `src/ui/web-view.mjs`. Ele fecha a edição, limpa a tela (`onWithdrawn`) e mostra o aviso de retirada. Chamar só `onWithdrawn` deixaria a edição retirada aberta, sem o aviso. Consultar também o índice quando a pessoa volta à aba, no máximo uma vez a cada cinco minutos. Falha de rede nessa consulta não muda nada na tela.
- **Alternativa menor:** só esconder a frase e o link no painel. O mapa retirado continuaria visível.
- **Texto novo:** nenhum. **Custo:** um pedido pequeno a cada volta à aba. **Depende de:** E, se o leitor precisar mudar.
- **Implementado em 30/12/2026:** o leitor não mudou. O painel se fecha quando descobre a retirada, porque cobriria o aviso. Qualquer outra falha na volta à aba não muda a tela. Se outra edição já estiver sendo aberta, a retirada só limpa a tela, e a abertura segue. Se a pessoa cancelar essa abertura, o aviso da retirada aparece.
- **Limite:** quem deixa a aba sempre à vista, sem abrir o painel nem pedir outra camada, só recebe a retirada na próxima dessas ações. Com Ajuda ou Acessibilidade aberta, a tela é limpa, e o aviso fica visível ao fechar.

### B. Nota sobre renováveis na citação da geração

- **O que acontece:** o crédito aprovado é um só para a fonte inteira, em `packages/releases/eletricidade-2025/selection.json`, e as três camadas o repetem. A frase sobre Etiópia e Islândia só interessa à participação renovável.
- **Recomendação:** crédito por camada, com a frase só na participação renovável. Pede campo novo no contrato de leitura (E), parecer sobre a indicação de mudanças da CC BY 4.0 (A) e edição nova dos dados (D), porque a atual não se altera.
- **Alternativa menor:** tirar a frase do crédito e deixá-la só na ficha da camada. Não muda o contrato, mas a citação da participação renovável perde a indicação da mudança, e A precisa dizer se isso basta.
- **Sem pressa:** a frase é correta e já diz a que camada se refere. Pode esperar a próxima edição dos dados.

### C. Tabela em 320 × 568

- **O que acontece:** com a gaveta já no tamanho baixo, sobram 180 px para a tabela. Busca, legenda e cabeçalho ocupam 162 px com uma camada e 178 px com duas, e a primeira linha não cabe. Em 375 × 667 cabem duas linhas.
- **Recomendação:** em celular com até 600 px de altura, reduzir o respiro da legenda, das células e do topo da tabela. No ensaio, a primeira linha passa a caber com uma camada. Com duas, ainda faltam 13 px: pôr a contagem de territórios na mesma linha da busca resolve.
- **Alternativa:** esconder a gaveta enquanto a tabela está aberta. Libera 92 px, mas tira Temas e Leitura da tela.
- **Texto novo:** nenhum. **Pede:** conferência visual do responsável.

## Decisões para o responsável

| Nº | Pergunta | Recomendação |
|---|---|---|
| 1 | Aplicar a etapa 1 logo depois do aceite do M1? | **Sim, decidido em 29/12/2026.** É a maior redução, com a menor mudança |
| 2 | Qual a meta? | Página pronta em até 7 s neste perfil. A etapa 1 chega a 6,5 s |
| 3 | Fazer a etapa 2 na rodada 6? | Só se a meta for menor que 6 s |
| 4 | Aceitar que a primeira ampliação espere cerca de 8,5 s em rede lenta? | **Sim, decidido em 30/12/2026.** O mapa simplificado aparece na hora, e quem não amplia não baixa o arquivo |
| 5 | Limpar a tela da aba aberta antes da retirada (ressalva A)? | **Sim, decidido em 30/12/2026.** Implementado em branch |
| 6 | Crédito por camada (ressalva B)? | **Sim, decidido em 30/12/2026.** Na próxima edição dos dados |
| 7 | Reduzir os espaços da tabela no celular pequeno (ressalva C)? | Sim, com conferência visual |

## O que muda em arquivos de outras frentes

Feito em 30/12/2026, a pedido da coordenação, na mesma entrega da etapa 1:

- `docs/HOSPEDAGEM.md` (D): enviar `map-detail-*.json` antes de `index.html`, conferir o `Cache-Control` dele e ampliar o mapa na conferência.
- `docs/DATA-READ-CONTRACT.md` (E): o mapa ao lado da página deixa de ser só da demonstração.
- `docs/licensing/CURATION.md` (A): `prepareAtlasAuthorization` vale só para a versão portátil.

Pendente:

- Registro de autorização (D e responsável): resumo novo do HTML e nova autorização. Até lá, `npm run edition -- build` recusa.

## Aviso do Unicode CLDR

Entra na mesma entrega (#9). Em 30/12/2026, o responsável aprovou o bloco de Sobre e o crédito dos nomes. A aprovação não autoriza a edição.

- **Título:** Nomes de países e licença.
- **Texto:** Parte dos nomes de países e territórios em português vem do Unicode CLDR, versão 48. O aviso de direitos e a licença, em inglês, estão a seguir.
- **Crédito:** Unicode CLDR 48, 55 nomes de países e territórios em português.

## Como conferir

`scripts/measure-web.mjs` antes e depois, no mesmo computador, com três aberturas por página. Falta medir em celular físico e na hospedagem.
