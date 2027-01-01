# Desempenho da vista e leitura por seleção

Frente C · #47, #87 e #88 · Coordenação na #84. Demonstração fictícia, exceto a prévia da edição Ember na [última seção](#página-web-com-os-dados-em-arquivos-separados).

## Transferência da página atual

A compressão reduziu o tempo até a interface pronta nas duas páginas testadas. Para E, a recomendação é manter gzip e testar Brotli pré-comprimido na saída web quando houver suporte. No protótipo de 242 territórios, Brotli economizou mais 62.578 bytes e 988 ms de LCP frente a gzip. A página com gzip ainda levou cerca de 6 s para mostrar o conteúdo principal. A #47 permanece aberta.

Medianas de três navegações por combinação. Tempos em ms desde o início da navegação. FCP é a primeira pintura de conteúdo, que pode ser o aviso. Fim indica o término da resposta HTML. Pronta marca a ocultação de #loadFailure e não mede interatividade. LCP é a maior pintura de conteúdo observada até 1,2 s após load.

| Mapa | Compressão | Bytes do corpo | FCP | Fim | Pronta | LCP |
|---|---|---:|---:|---:|---:|---:|
| 177 territórios | Nenhuma | 684210 | 4100 | 11384 | 11589 | 11668 |
| 177 territórios | gzip | 249072 | 2632 | 4424 | 4563 | 4592 |
| 177 territórios | Brotli | 218419 | 2584 | 3924 | 4151 | 4184 |
| 242 territórios | Nenhuma | 912481 | 4144 | 15027 | 15334 | 15372 |
| 242 territórios | gzip | 335597 | 2660 | 5785 | 5955 | 5992 |
| 242 territórios | Brotli | 273019 | 2644 | 4803 | 4975 | 5004 |

A primeira página é a main 1066f8e. A segunda é uma captura em memória do build em desenvolvimento de E na branch codex/e-mapa-progressivo, antes do commit. O arquivo de E mudou durante o trabalho. As 18 navegações usaram os mesmos bytes capturados no início. Repetir sobre a versão incorporada. A diferença entre as páginas inclui outras mudanças além da geometria. Nenhuma navegação pediu o detalhe do mapa na abertura. A ampliação não foi exercitada.

O ensaio local de transferência usa o mesmo HTML para cada codificação, sem contabilizar a geração do arquivo comprimido. A página ainda traz observações embutidas. O ensaio não mede implantação, cache, aparelho físico ou o ganho futuro da separação dos dados. O código de leitura descrito abaixo não participa desses tempos.

### Reprodução

Em cada worktree de demonstração, executar `node scripts/build.mjs`. Usar Node 26.15.0, Puppeteer Core 26.3.0 instalado à parte e Chrome 159.0.8154.113. O último HTML é opcional. O índice na saída começa em zero na ordem dos arquivos.

```sh
node scripts/measure-view.mjs <caminho-do-puppeteer-core.js> <executável-do-Chrome> dist/index.html ../ModAtlas-84-E/dist/index.html
```

O servidor escuta somente em 127.0.0.1. Cada rodada alterna a ordem inicial. O perfil da [WEB-02](WEB-02.md) abre a camada de produção de algodão em 390×844, DPR 2, toque, CPU 4× mais lenta, latência de 400 ms, 62.500 B/s de download e 31.250 B/s de upload. O navegador usa uma página nova por navegação, sem cache. O script recusa recursos adicionais e mede só a abertura do HTML autônomo.

## Pedidos e cache por edição

Frente E · #88 · 23/12/2026. Página web do piloto fictício no Chrome 159.0.8154.113, com perfil limpo e servidor local com gzip. Bytes transferidos, com cabeçalhos.

| Situação | Índice | Catálogo | Valores |
|---|---:|---:|---:|
| Entrada neutra, primeira visita | 2 pedidos, 950 | 1.163 | nenhum |
| Duas camadas, sem valores guardados | 3 pedidos, 1.425 | 0, do navegador | 2 pedidos, 2.183 |
| Duas camadas, visita seguinte | 3 pedidos, 1.425 | 0, do navegador | 0, do navegador |

Com a página aberta, voltar a um tema já visto pede só o índice (475 bytes). Escolher de novo o último tema logo depois de Limpar não pede nada, porque os valores dele continuam na página para Desfazer.

O piloto tem poucos territórios. Uma projeção com valores inventados nos 242 do mapa se compara assim aos [limites da ARCH-01](ARCH-01.md):

| Vista de duas camadas | Projeção | Limite |
|---|---:|---:|
| Pedidos de valores | 2 | 8 |
| Bytes com gzip | 11.119 | 131.072 |
| Leitura, mediana de 21 no Node 26.15.0 | 17 ms | 50 ms |

**Proposta ao responsável:** manter os arquivos por série, sem dividir por período, e manter #89 a #91 adiadas. Faltam a memória usada (limite de 8 MiB), um celular real e o cenário de fluxos, que ainda não existe na página.

```sh
npm run build:web
node scripts/measure-cache.mjs <executável-do-Chrome>
```

## Página web, com os dados em arquivos separados

Frente C · #47 · 29/12/2026, sobre `c04be66`. Medianas de três aberturas em ms, com gzip, no perfil da [WEB-02](WEB-02.md) e a camada de geração elétrica aberta. "Dados" é a chegada do último arquivo de dados.

| Página | HTML com gzip, em bytes | FCP | Pronta | Dados | LCP |
|---|---:|---:|---:|---:|---:|
| Demonstração (`npm run build:web`) | 366.516 | 2.624 | 6.456 | 8.639 | 6.708 |
| Prévia da edição Ember, como aprovada | 867.886 | 2.612 | 14.496 | 16.685 | 14.716 |
| A mesma prévia, com o mapa detalhado em arquivo separado (ensaio) | 366.983 | 2.616 | 6.432 | 8.648 | 6.700 |

- **O que pesava na edição Ember era o mapa detalhado.** Ele ia dentro do HTML, com 500.786 bytes com gzip, mesmo que ninguém ampliasse o mapa.
- **A separação foi implementada depois do ensaio**, e a edição montada com ela ficou pronta em 6.459 ms. A primeira ampliação passa a buscar o arquivo, em cerca de 8,5 s nesta rede. Ver o [resultado](superpowers/specs/2026-12-29-abertura-rede-lenta-design.md#resultado-da-etapa-1).
- **Do que resta na abertura**, com gzip e cada parte isolada: mapa mundial 138.554, fontes 112.169, scripts 78.166 e estilos 18.878.
- **Em 30/12/2026, com a escala por indicador**, os tempos se mantiveram: pronta em 14.505 ms como autorizada e em 6.499 ms com o mapa separado.
- As medidas são locais. Não valem para a hospedagem nem para um celular físico.
- As alternativas e a ordem proposta estão no [desenho da rodada 6](superpowers/specs/2026-12-29-abertura-rede-lenta-design.md).

```sh
npm run build:web
node scripts/measure-web.mjs <executável-do-Chrome> dist/web <outra pasta, se houver>
```

## Contrato de C com E

O [controlador da vista](../src/ui/view-read.mjs) usa o leitor de #111. Criar uma instância por vista com `createViewRead(reader, present)`. O chamador resolve a edição e as seleções explícitas. A função `present` substitui o estado inteiro da vista. Em loading, error e idle, retirar dados anteriores e comunicar a mensagem sem mover o foco. Em catalog ou ready, aplicar a resposta completa, incluindo a edição e a proveniência.

- `load(release_id)` traz o catálogo. Com uma ou duas seleções, `load(release_id, selection)` chama read uma vez. O leitor já verifica o catálogo. Evitar buscá-lo à parte quando o link já está resolvido.
- Chamadas feitas no mesmo turno iniciam apenas a última leitura. Quando a solicitação anterior já saiu, descartar o resultado ou a falha tardia, inclusive em A → B → A. `clear()` também invalida a consulta. Nos dois casos, a transferência em curso é interrompida (#88).
- O teste HTTP local com o piloto sintético de D registrou dois pedidos na entrada neutra (índice e catálogo), três com geração (mais um arquivo de observações) e os mesmos três na repetição sem cache. Para edição desconhecida, apenas o índice. No teste em memória, a comparação pediu quatro arquivos, incluindo os dois recortes na mesma chamada. Não houve substituição de edição nem apresentação parcial quando um artefato falhou.

Executar `node --test tests/ui-view-read.test.mjs`. Esses testes não emitem uma edição web. A integração em main e store exige acordo com E na #87 e a barreira de saída de A na #50. A passagem a uma inicialização assíncrona deve rever o aviso de DOMContentLoaded de #102. E mantém transporte, cancelamento e cache por edição na #88. Repetir as medições na página integrada, com cache frio e quente e troca de edição.
