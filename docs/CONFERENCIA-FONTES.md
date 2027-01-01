# Conferência das fontes na origem

22/12/2026 (Brasília) · Issues #50 do repositório anterior, #54 e #63 · [Revisão técnica anterior](REVISAO-DADOS.md)

Releitura dos termos de uso e de uma amostra das fichas, feita pelo Claude depois da revisão do PR #76. Na parte internacional, o parecer sobre cada termo foi escrito antes da leitura da decisão registrada. Na brasileira, parte das leituras ocorreu junto com a do documento. **É uma segunda conferência com assistência de IA. Não substitui a revisão por outra pessoa, que continua pendente nas três issues.** Nenhuma fonte foi liberada e nenhum valor das séries entrou no repositório.

## Direitos das fontes internacionais · #50

Das decisões conferidas, nenhuma libera uso que os termos lidos proíbam. As duas únicas abertas foram confirmadas nas páginas de licença: Ember (CC BY 4.0) e Wikidata (CC0).

| Resultado | Fontes |
|---|---|
| Confirmadas | Ember, Wikidata, FAOSTAT, FAO Forestry, OWID, USDA (NASS e FAS), Eurostat PRODCOM (produção total e vendida), NBS da China, Destatis, SFOE, Cobalt Institute, JCFA, ASFI, MATEXIL, Textile Commissioner, CNTAC, APR |
| A corrigir | UBA e Lenzing |
| Lidas em 23/12/2026, pelo navegador | USGS, IEA, Energy Institute (2026), Textile Exchange, METI |
| Sem leitura, por bloqueio do site | Energy Institute (2025), Mapcarta |
| Não consultadas, por restrição a acesso automatizado | IRENA |

Pontos para a curadoria decidir na #7:

- **UBA.** Os [termos](https://www.umweltbundesamt.de/en/disclaimer-privacy-policy-copyright) permitem copiar, adaptar e repassar dados, inclusive com fim comercial, com fonte e indicação de mudanças. O registro diz que falta autorização. Reclassificar como condicional depende de conferir a origem do indicador.
- **Lenzing.** Os termos restringem o uso ao pessoal. O campo de uso comercial está vazio e deveria ser negativo. O bloqueio não muda.
- **Energy Institute.** O registro por componente mantém a edição de 2025 em revisão. Decidir se o projeto pede permissão ou troca a fonte.
- **Cobalt Institute.** Os termos também vedam o acesso automatizado. A página de termos foi baixada uma vez antes dessa leitura. Não repetir.
- **ASFI.** O aviso de direitos reservados está no rodapé do site. O texto do boletim de novembro de 2026 não o traz.
- **FAO e Eurostat.** Faltam nas notas a vedação de uso para promover empresas ou produtos (FAO) e o aviso exigido quando os dados são modificados (Eurostat).

## Leitura pelo navegador · 23/12/2026

O responsável abriu as páginas que recusavam o acesso automatizado e baixou os documentos. O Claude leu os arquivos e comparou os valores com o acervo. A leitura não vale como revisão por outra pessoa.

| Fonte | O que o documento diz | Valores conferidos | Parecer |
|---|---|---|---|
| IEA, GCMO 2025 | CC BY 4.0 no relatório (p. 311), sujeita ao aviso da IEA. O anexo (p. 296 e 304) não ressalva terceiros | 10 de 10 | Pode avançar, com crédito e aviso de obra derivada |
| USGS, MCS 2026 | CC0 1.0 na página do conjunto de dados | 68 de 68 | Pode avançar, citando o conjunto (DOI 10.5066/P1WKQ63T) |
| METI | PDL 1.0, com crédito e aviso de edição. O anexo de exceções não cita as estatísticas | 24 de 24 observações mensais de 2025 | Pode avançar |
| Energy Institute | O relatório de 2026 (p. 85) exige permissão para reprodução extensa e veda redistribuir dados da S&P Global | 131 de 131 | Manter bloqueada |
| Textile Exchange | Os termos vedam copiar, distribuir e montar base de dados (4.10, 4.11 e 4.13) | Não comparados | Manter bloqueada |

- **IEA.** Passa de revisão pendente a condicional. O texto exato do aviso de obra derivada ainda não foi copiado da página da agência.
- **Energy Institute.** O guia de 2026 (p. 10) é mais permissivo do que o relatório. Prevalece a leitura mais restritiva, porque as três camadas usam colunas quase inteiras das tabelas. Nenhuma das tabelas credita a S&P Global. A de gás credita Cedigaz e FGE. O relatório de 2025 não foi obtido.
- **METI.** O texto da PDL 1.0 foi visto só em índice de busca. A planilha de 2024 não foi relida.
- **Textile Exchange.** Não foi encontrada exceção para ensino ou pesquisa. A saída é pedir autorização escrita.

## Barreira de publicação · #50

**Falha encontrada e corrigida.** A barreira aceitava como liberada uma decisão aberta que negasse uso comercial ou adaptação. Isso contrariava a decisão 19, que bloqueia fontes de uso não comercial, e a conferência de adaptação e finalidade pedida na decisão 18. [package-release.mjs](../src/package-release.mjs) passou a exigir permissão expressa para redistribuição, uso comercial e adaptação. Valor negativo, condicional ou vazio bloqueia. Os testes falham no código anterior e passam no atual. Nenhuma decisão registrada muda de resultado, porque Ember e Wikidata têm as três permissões.

Continua fora do alcance automático reconhecer valores reais apresentados como demonstração.

## Poliéster · #54

- **Coreia do Sul.** Localizada a fonte primária de 2024, com filamento e fibra descontínua separados e base declarada nas empresas associadas. A edição de 2025 não consta do quadro de estatísticas da KCFA. O bloqueio permanece.
- **Taiwan.** O MOEA recusou de novo o acesso, também para o texto da 18ª revisão da classificação. Edição, vigência e tratamento dos reciclados seguem sem prova.
- **Taiwan, atualização de 23/12/2026.** A consulta do MOEA abriu no navegador do responsável, com leitura assistida por IA, e mostra um aviso que autoriza reprodução e adaptação com indicação da fonte. Por decisão do responsável, a edição segue sem identificação e bloqueada. Vigência e reciclados continuam sem prova.
- **Termos setoriais.** Relidos na origem os da ASFI, da CNTAC, do Textile Commissioner, da JCFA, da ABRAFAS e da ABIPET. Nenhum traz permissão de reuso sem autorização prévia.
- **Conclusão mantida.** Tabela por fonte, sem mapa comparável.

## Brasil · #63

Todos os códigos de tabela e de produto conferidos no SIDRA estão corretos, assim como as unidades, os símbolos de sigilo e as páginas do Sumário Mineral. Os termos foram lidos na origem, exceto os do portal do IBGE, que recusou o acesso, e os exibidos dentro da aplicação do Comex Stat. As [fichas](BRAZIL-SOURCES.md) receberam estas correções:

- **Símbolo `-`.** O IBGE o define como zero. A ficha da celulose dissolvente o tratava como linha vazia.
- **Linho.** A série de semente tem valor nacional de 2021 a 2024. A indisponibilidade vale só para 2025. O bloqueio para fibra não muda.
- **PIA-Produto.** Registrada a quebra de série de 2024.
- **ANP.** Incluídos os termos do portal, que autorizam só a reprodução sem fins lucrativos.
- **IBÁ.** Incluída a permissão de reprodução com citação, presente nos três relatórios.
- **EPE.** A proibição de uso comercial está no relatório completo e não aparece no Síntese.
- **Decreto 8.777/2016.** O texto trata da administração direta, autárquica e fundacional e não menciona empresas públicas, como a Conab e a EPE. Vale a redação do Decreto 9.903/2019 para o art. 4º.

Os confrontos com FAOSTAT, USGS, USDA e Comex Stat ficaram fora desta amostra.

## Atualização de 23/12/2026 após o PR #83

A [auditoria da rodada 1](AUDITORIA-FONTES.md) registra a leitura do termo do IBGE pelo navegador, do aviso da IEA e da PDL 1.0 japonesa. Mantêm-se as condições e a revisão independente. As observações anteriores descrevem o acesso disponível em cada etapa.

## O que falta

1. Ler o Plano de Dados Abertos 2024-2025, e verificar se o plano inclui PIA-Produto, PAM, PEVS e PPM.
2. Aplicar o aviso oficial da IEA ao preparar a atribuição da obra derivada e conferir o crédito do METI.
3. Citar no acervo o conjunto de dados do USGS no lugar dos PDFs. Feito em 30/12/2026 (`521726a`).
4. Decidir se as lacunas de Coreia do Sul em 2025 e de Taiwan encerram a pesquisa da #54.
5. Decidir na #7 os pontos da curadoria listados acima.
6. Obter a revisão de outra pessoa nas #50, #54 e #63.

**Nota de 23/12/2026.** Temporariamente, o item 6 é atendido pela revisão do responsável ([decisão 22](licensing/CURATION.md#22-revisão-pelo-responsável)), que não é independente e segue pendente. A revisão por outra pessoa volta a ser exigida quando houver quem a faça.

**Transparência** · Conferência feita com assistência de IA, para revisão do responsável pelo ModAtlas. Análise documental, sem valor de parecer jurídico.
