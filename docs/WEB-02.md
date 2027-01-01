# Carregamento da demonstração em rede lenta

Frente C · #47 e #84 · 23/12/2026. Comparação local entre a main fe864fa (com #94) e a correção de carregamento sobre essa base. Apenas dados fictícios. As medições de desempenho não incluem #99 e #101.

## O problema observado

Em rede lenta, a página exibia “O mapa não carregou” aos 5 e 9 segundos, embora a inicialização terminasse com sucesso. Agora o aviso nessa fase é “Carregando o mapa do ModAtlas…”. Na repetição, ele estava visível aos 5,01 e 9,01 s e oculto após o sucesso aos 11,28 s. O mapa tinha 177 botões.

A 320×700, com JavaScript desativado, a página orientou a ativá-lo. Com o script da aplicação omitido, o aviso de falha apareceu ao terminar a análise do HTML. Em ambos os casos não havia controles visíveis para ações indisponíveis. Na carga normal o aviso foi ocultado. A inicialização atual é síncrona. Ao integrar #87 e #88, C e E devem rever o uso de DOMContentLoaded antes de introduzir espera assíncrona e separar o carregamento de cada seleção do carregamento da página.

## Resultados

Medianas de três execuções por versão, Chrome headless 159.0.8154.113, Node 26.15.0, servidor local sem compressão. Os dois cenários têm rotas e perfis diferentes.

| Lighthouse 13.9.1 móvel na raiz | Antes | Depois |
|---|---:|---:|
| Desempenho | 78 | 78 |
| Acessibilidade automática | 100 | 100 |
| Boas práticas | 96 | 100 |
| SEO | 100 | 100 |
| FCP | 3,982 s | 3,944 s |
| LCP | 3,982 s | 4,003 s |
| TBT | 0 ms | 35 ms |
| CLS | 0 | 0,000279 |

O ícone vazio embutido evita a consulta automática a /favicon.ico, antes o único 404 do console. Nenhum erro no console nas três repetições. HTML de 671.864 para 672.672 bytes. O Lighthouse estima economia de cerca de 440 KiB com compressão neste servidor. O resultado local não mede a hospedagem pública.

| Rede limitada com a camada de algodão | Antes | Depois |
|---|---:|---:|
| Primeira pintura de conteúdo (FCP) | 4,128 s | 4,060 s |
| Maior pintura de conteúdo (LCP) | 4,208 s | 11,420 s |
| Fim da resposta HTML | 11,187 s | 11,194 s |
| Fim da inicialização | 11,447 s | 11,275 s |

**O LCP piorou na rede limitada.** A interface permanece oculta até estar operacional. A pintura maior passou a ocorrer na apresentação da interface final. A espera pela resposta completa continua dominante. A pequena diferença no tempo de inicialização não comprova ganho de velocidade. Priorizar com E uma entrada leve e medir novamente com a leitura por recorte. Preservar o HTML portátil e testar compressão na web antes de decidir sobre cache ou divisão do código.

## Reprodução

1. Executar `node scripts/build.mjs` e `node scripts/serve.mjs`, com PORT=48973. Instalar Lighthouse 13.9.1 fora do projeto. Repetir três vezes, com saídas distintas:

```sh
lighthouse http://127.0.0.1:48973/ --quiet --chrome-flags="--headless --disable-background-networking --disable-component-update --disable-sync --no-first-run" --only-categories=performance,accessibility,best-practices,seo --no-enable-error-reporting --output=json --output-path=./mobile1.json
```

2. Perfil móvel simulado do Lighthouse de 412×823, DPR 1,75, RTT 150 ms, 1638,4 kbit/s, CPU 4×.
3. Para a rede limitada, usar Puppeteer Core 26.3.0 em três páginas novas com `/?layers=algodao:producao:absolute`. Emular 390×844, DPR 2, toque, CPU 4×, cache desligado, download 62.500 bytes/s, upload 31.250 bytes/s e latência 400 ms. Antes da navegação, observar largest-contentful-paint até 1,2 s após load e a mudança de hidden em #loadFailure. Ler first-contentful-paint e responseEnd pela API de desempenho. A ocultação do aviso indica fim de start, sem medir o tempo até interatividade. Na checagem adicional observar o texto e a visibilidade aos 5 e 9 s.

O ensaio não cobre celular físico, leitor de tela ou conformidade WCAG. A montagem combinada local de #99, #101 e desta correção passou em 337 testes com concorrência 3. A simulação de protanopia, deuteranopia, tritanopia e acromatopsia manteve 28 territórios com hachura na camada de lã e o nome acessível da Albânia com as duas camadas. Isso verifica a presença das marcas e dos textos, sem avaliar a percepção humana.
