# Desempenho do mapa Natural Earth 1:50 milhões

23/12/2026 · Frente E · #84, #47, #86 · Base `fe864fa` com tipografia do #94. Ensaio local assistido pelo Codex, feito antes da substituição do mapa. A integração está descrita na [última seção](#integração-sobre-1066f8e).

O responsável aprovou a migração para 1:50 milhões com a Palestina e os demais territórios. Recomendo validar a versão simplificada para a vista mundial e testar a geometria integral sob demanda para ampliação. Na rede limitada, o HTML integral custa 7,21 s a mais que o atual. A simplificação reduz a diferença para 1,33 s. O carregamento progressivo e o uso offline ainda não foram medidos.

## Resultados

Medianas de três navegações por versão e perfil, em ordem rotativa. HTML com gzip, os mesmos valores fictícios de `loadDemoData` e o mesmo renderizador com a barreira de demonstração. O ensaio usa nomes provisórios por código nos novos territórios e o rótulo Palestina nas duas escalas. Uma camada de algodão. Não inclui #99, #101 ou #102.

| Medida | 110m atual | 50m integral | 50m simplificada |
|---|---:|---:|---:|
| IDs distintos | 177 | 242 | 242 |
| Pontos no SVG | 10.654 | 99.613 | 24.896 |
| SVG bruto (B) | 170.360 | 1.486.335 | 387.914 |
| SVG gzip (B) | 59.666 | 505.533 | 142.129 |
| HTML bruto (B) | 671.870 | 1.988.625 | 890.204 |
| HTML gzip (B) | 244.972 | 690.904 | 327.637 |
| Desktop local · load (ms) | 123,5 | 144,8 | 117,4 |
| Desktop · abertura da ficha até dois quadros (ms) | 18,9 | 15,8 | 19,9 |
| Celular simulado · primeira pintura de conteúdo (ms) | 2.588 | 2.588 | 2.592 |
| Celular · fim da resposta (ms) | 4.345 | 11.481,5 | 5.662,6 |
| Celular · load (ms) | 4.490,4 | 11.702 | 5.816 |
| Celular · abertura da ficha até dois quadros (ms) | 67,6 | 76,3 | 66,4 |

Windows x64, Chrome headless 159.0.8154.113, Node 26.15.0, Puppeteer Core 26.3.0. Desktop 1440×900, rede local. Celular 390×844, DPR 2, toque, CPU 4× mais lenta, 400 ms de latência, 62.500 B/s de download e 31.250 B/s de upload. Cache desativado. A primeira pintura pode ser o aviso de carregamento. O evento load não mede o instante exato de disponibilidade do mapa. A interação mede o intervalo entre o disparo programático do clique e o segundo requestAnimationFrame, após estabilização. Não é INP nem teste físico de toque. Três repetições não bastam para concluir que pequenas diferenças de interação sejam significativas.

## Integridade e inclusão

- Os 177 IDs atuais permanecem. Há 65 novos. O ensaio preserva o enquadramento anterior para isolar o efeito da escala. Continuam pendentes a revisão dos recortes nas bordas e os nomes em português, inclusive os 65 além do #99.
- O teste de simplificação uniforme a 18% preservou dois polígonos palestinos mas excluiu o ponto de controle da Cidade de Gaza. Descartado. Na alternativa medida, os arcos da Palestina são preservados durante a simplificação topológica, inclusive nas fronteiras compartilhadas. O código administrativo de origem é PSX e o identificador do atlas é PSE.
- As duas versões 50m contêm 1.620 polígonos e 1.632 anéis. A comparação verifica os segmentos de PSE após a projeção e arredondamento, independentemente do sentido ou do início do anel. O Chrome confirmou a inclusão dos pontos de teste da Cidade de Gaza e de Ramala pelo método isPointInFill. O perfil aberto foi Palestina. Isso não certifica todas as fronteiras ou a exatidão de cada ilha.
- A largura conjunta de PSE no celular foi 1,44 pixel CSS. C deve oferecer busca, lista e foco por teclado, com acesso à ficha mesmo sem observação. Antes da integração, testar toque em dispositivo físico, ampliação, outras unidades pequenas, contornos compartilhados, duas camadas e carregamento lento com #102. A deve revisar o novo artefato e a atribuição. Nenhuma autorização científica decorre do ensaio.

## Reprodução

Em pasta separada, instalar `puppeteer-core@26.3.0` e `mapshaper@0.6.113` sem alterar dependências do atlas. Usar o [GeoJSON Admin 0 – Countries 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) do [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/). O script confere o SHA-256 antes de montar a página. No PowerShell, executar na pasta separada com `$atlas` apontando para a raiz da cópia de trabalho e `$chrome` para o executável.

```powershell
node node_modules/mapshaper/bin/mapshaper ne_50m_admin_0_countries.geojson -filter-fields ADM0_A3 -explode -simplify variable "percentage=ADM0_A3=='PSX'?1:0.18" keep-shapes -o format=geojson exploded.geojson
node "$atlas/scripts/measure-map.mjs" ne_50m_admin_0_countries.geojson node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js $chrome 3 exploded.geojson
node --test "$atlas/tests/measure-map.test.mjs"
```

O mapa é preparado em diretório temporário. As páginas são servidas apenas em loopback. Os arquivos de trabalho e dependências do ensaio não integram o build.

## Integração sobre 1066f8e

A medição anterior é histórica. Para reproduzir as três colunas, copie os scripts `measure-map.mjs`, `verify-map-50m.mjs` e `verify-map.mjs` em uma cópia local de `fe864fa`. Na árvore atual, o ensaio compara somente as duas variantes de 50m. Ele não mede a transferência adicional da primeira ampliação.

Na integração, `npm run build` produziu uma página inicial de 335.716 B gzip e um JSON de 500.625 B gzip solicitado uma vez na primeira ampliação. Na rede simulada de 62.500 B/s, o detalhe sozinho equivale a cerca de 8 s de transferência, antes da latência e do processamento. Durante a espera o mapa amplia os contornos simplificados. O JSON carrega todos os territórios para permitir deslocamentos sem novas requisições. A página verifica o SHA-256 antes da troca e reutiliza o resultado em memória. A validação requer HTTPS ou servidor em localhost. A versão portátil de `npm run build:portable` ocupa 2.384.748 B sem compressão e inclui os dois mapas. Esses tamanhos são os da integração inicial. Depois das correções e da entrada do #112 e do #115, o build de 23/12/2026 deu 338.727 B gzip na página inicial e 2.394.358 B no portátil, com o mesmo JSON de detalhe. A rede não foi medida de novo.

O pedido sob demanda vale só para a demonstração sintética. O renderizador embute o detalhe no HTML quando `demo_only` é falso, e uma edição com dados reais fica cerca de 1,47 MB maior sem compressão. Os tempos acima não descrevem essa edição.

### Conferência no Chrome

1. Abra a demonstração em `/?layers=algodao:producao:absolute`. Antes da ampliação, confira em Rede que não houve pedido do detalhe. No seletor Localizar território, escolha Palestina. A vista deve enquadrar as duas áreas. Na ampliação, o botão com o fator retorna ao mundo. Os botões de mais e menos ajustam o nível. Arraste o mapa ou use as setas com foco nos controles.
2. Em telas de 1440 e 390 px, os pontos da Cidade de Gaza e de Ramala na tela abriram a ficha Palestina por clique e toque emulado, respectivamente. Ao comparar etapas, a segunda vista recebeu os mesmos contornos. Testados também o retorno à visão mundial, a seleção de Malta, Singapura e Antártida e a busca por Palestina na tabela. A vista mundial mantém o enquadramento anterior, e os extremos de latitude são alcançados com ampliação e deslocamento, sem mudar a projeção usada pelos marcadores.
3. A 1024 px, uma resposta substituída por JSON de hash incorreto manteve o contorno simplificado. Tentar novamente recuperou o integral. A 390 px, ao retornar ao mundo antes da resposta, a página não aplicou o detalhe atrasado. A ampliação seguinte aproveitou o arquivo já validado.
4. A 320 px, `dist/portable/index.html` aberto via `file:` ampliou sem requisição externa. Sem transbordamento horizontal nas quatro larguras. Estes testes não substituem a verificação em celular físico, com leitor de tela e com a nova DDR-023.

A revisão do responsável consta do [roteiro](REVISAO-PRIMEIRO-PACOTE.md#2-mapa). A ampliação não modifica as medidas nem libera dados científicos.
