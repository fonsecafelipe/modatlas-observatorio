# ARCH-01 · Custo dos dados e escolha da arquitetura

Frente E · #86 do repositório anterior · Coordenação #84

**Recomendação para a rodada 1.** Manter o HTML único para uso portátil. Ensaiar arquivos estáticos versionados por edição, indicador e período na web (#87–88), com recorte por origem para pares comerciais. A demonstração inteira já é pequena. A vantagem esperada está na reutilização entre vistas e no crescimento das consultas. O [contrato mínimo](DATA-READ-CONTRACT.md) já incorpora as respostas de C e D.

**Decisão do responsável, 23/12/2026.** O estudo de PostgreSQL e API (#89 a #91) fica em espera até que os arquivos estáticos, ensaiados na #88, excedam os [limites](#critérios-propostos-para-reavaliar) mesmo depois de reagrupados. As projeções sintéticas deste documento não disparam a revisão. Não há banco nem serviço adotado. A espera não bloqueia o piloto.

## Como repetir

Na raiz do repositório com as alterações deste PR, execute

```sh
node --expose-gc scripts/measure-data.mjs
node --test tests/measure-data.test.mjs
```

Base `92caffb`, já com a tipografia do #94, fontes locais com LF, Windows 10.0.26300 x64, Intel Core i7-13645HX, Node.js v26.15.0, zlib 1.4-02826db. O script usa apenas a demonstração gerada por `loadDemoData` e `renderAtlas` com a barreira normal e projeções sintéticas em memória. Não lê o acervo nem grava artefatos. A saída contém ambiente, tamanhos e estatísticas agregadas.

- Bytes UTF-8 e gzip nível 6 independente por linha. A compressão conjunta reutiliza sequências entre blocos, portanto os tamanhos gzip não são aditivos.
- Uma leitura de aquecimento e nove com coleta de lixo explícita antes de cada amostra. Medianas independentes de tempo e variação do heap JS. Leitura inclui descompressão em memória, decodificação UTF-8 e, nas linhas JSON, análise por `JSON.parse`.
- A variação de `heapUsed` imediatamente após a leitura inclui temporários e pode oscilar com a coleta. Não mede pico, memória externa dos buffers ou residência do processo. Para HTML, SVG e código, mede só a obtenção do texto. Não inclui disco, rede, DOM, execução do aplicativo ou renderização. Tempos das linhas não devem ser somados. Lighthouse, rede lenta e celular ficam com C (#47).

## Demonstração

| Componente | Bytes | Gzip (B) | Leitura (ms) | Δ heap (B) |
|---|---:|---:|---:|---:|
| HTML completo | 677.223 | 246.572 | 2,033 | 1.368.344 |
| Código, estilos, fontes, ícones e estrutura HTML | 387.812 | 176.393 | 1,301 | 784.000 |
| Mapa SVG | 170.360 | 59.666 | 0,491 | 175.760 |
| JSON embutido | 119.051 | 9.606 | 0,394 | 455.168 |
| Catálogo e metadados separados | 31.500 | 4.039 | 0,151 | 120.768 |
| Observações separadas | 88.826 | 5.513 | 0,260 | 341.248 |

As três linhas após o HTML particionam seus bytes originais. As duas últimas projetam uma divisão do JSON. Os valores de cada camada levam os IDs de recurso e etapa. Detalhes nacionais, contexto global e instalações acompanham as observações. Metadados de cobertura, inclusive totais de referência, permanecem no catálogo medido. Essa divisão serve apenas para dimensionar. A saída web de #87 deverá separar também os totais e aplicar #50 a cada arquivo auxiliar. O teste recompõe o JSON original.

Com código, mapa e catálogo separados, o primeiro acesso projetado soma 240.098 B gzip antes das observações e 245.611 B com todas elas, sem contar requisições, índice ou adaptador. A diferença para o HTML é pequena. Como referência histórica, a [página publicada em #47](WEB-RECOMMENDATIONS.md) tinha 919 KB e 372 KB com gzip no servidor. Os conteúdos e ambientes diferem, portanto essa comparação não mede ganho do redesign.

As fontes embutidas pelo #94 levaram o HTML de 129.510 para 244.969 B gzip. Na base `92caffb` são 246.572 B, menos de um quarto do limite de 1 MiB proposto abaixo. Os tempos de leitura variam bastante entre execuções na mesma máquina. Trate-os como ordem de grandeza.

Em rede lenta, a frente C mediu que a espera pelo HTML domina a primeira visita ([WEB-02](WEB-02.md)). A #87 e a #88 precisam prever uma entrada leve e um sinal de conclusão assíncrona antes de substituir a montagem atual.

## Crescimento sintético

O [inventário de #41](DATA-STRUCTURE-REVIEW.md) identifica 26 camadas nacionais e uma pontual. A [conciliação posterior](licensing/CURATION.md) contabiliza 1.054 registros nas camadas nacionais. Essas contagens contextualizam a escala. Para simular cobertura densa, adotamos 177 regiões fictícias, tantas quantos os códigos da demonstração nesta base. Cada linha contém indicador, período, região, valor determinístico, estado, unidade e fonte fictícia. Pares incluem destino. Uma única edição, sem lacunas, notas, geometrias ou anexos. A repetição favorece a compressão. O formato de simulação não estima o tamanho exato de pacotes científicos.

| Consulta | Linhas | Bytes | Gzip (B) | Leitura (ms) | Δ heap (B) |
|---|---:|---:|---:|---:|---:|
| #74 · 3 indicadores × 177 regiões × 1 período | 531 | 64.193 | 3.240 | 0,189 | 126.592 |
| #74 · geração em um período | 177 | 20.512 | 1.121 | 0,080 | 38.336 |
| #17 · 177 origens × 176 destinos | 31.152 | 4.357.841 | 180.180 | 10,254 | 4.090.344 |
| #17 · uma origem | 176 | 24.620 | 1.140 | 0,093 | 49.400 |
| #18 · 3 indicadores × 177 regiões × 20 períodos | 10.620 | 1.289.689 | 58.650 | 3,234 | 1.220.056 |
| #18 · geração em um período | 177 | 20.512 | 1.121 | 0,073 | 38.336 |

O piloto e as séries usam geração, intensidade de carbono e participação renovável. Os pares são dirigidos, sem comércio interno, para um produto e período. Cada origem isolada é barata, mas uma vista mundial pode exigir 177 solicitações. Testar uma alternativa agrupada em #88 antes de escolher a granularidade. Os 4.357.841 bytes de pares sozinhos já se aproximam do [limite de 5 MB por versão de pacote](DATA-GOVERNANCE.md). O limite abrange o pacote completo e independe do gzip e do particionamento da saída web.

## Critérios propostos para reavaliar

| Opção | Operação e uso offline | Quando rever |
|---|---|---|
| HTML único | Uma transferência e um arquivo para conferir e arquivar. Funciona offline. Cada edição substitui o conjunto. | Em #92 testar seleção explícita de recortes se a edição completa superar 1 MiB gzip ou 100 ms de leitura do JSON na mesma bancada. Registrar no arquivo as exclusões. |
| Arquivos estáticos | Hospedagem de arquivos, índice por edição, integridade, invalidação e retenção. Offline só com cópia completa ou recortes já disponíveis. | Em #88, reagrupar se uma vista de até duas camadas exigir mais de 8 solicitações de observações, 128 KiB gzip, 50 ms de leitura ou 8 MiB de variação de heap. Repetir o cenário e validar em celular com C. |
| PostgreSQL/PostGIS e API | Consultas por pares, tempo e geometria. Exige processo ativo, índices, migrações, controle de acesso, monitoramento, manutenção, cópias e restauração. Offline exige exportação estática. | Se o reagrupamento continuar excedendo algum limite, comparar em #90 o mesmo conjunto de consultas com #89. Só propor adoção se a API resolver o excesso e reduzir em pelo menos 30% a latência p95 de ponta a ponta em 100 consultas equivalentes, com paridade, reversão e custo operacional aceitos. |

Os limites são hipóteses para ensaio, sem compromisso de nível de serviço. A vista mundial densa de #17 passaria dos limites nas duas granularidades medidas, com 177 solicitações por origem ou 180.180 B agrupada. Uma única origem fica abaixo. Quando os fluxos forem implementados, o ensaio da #88 precisa testar um agrupamento intermediário. A API ainda não foi medida. #89, #90 e #91 estão em espera pela decisão acima. Nenhuma alternativa dispensa autorização por edição e destino, a barreira #50 ou a separação da demonstração. Não há contratação, implantação ou publicação prevista neste diagnóstico.

Preparado com assistência de IA.
