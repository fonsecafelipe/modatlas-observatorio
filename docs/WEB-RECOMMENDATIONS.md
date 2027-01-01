# Recomendações de desempenho e segurança

**22 de dezembro de 2026** · Issue #47 do repositório anterior

O responsável reuniu 41 recomendações de três vídeos sobre desempenho e segurança de aplicações web. Este documento registra o parecer sobre cada uma no contexto do ModAtlas e o momento em que ela entra no [roadmap](ROADMAP.md). O ModAtlas é um arquivo HTML único, sem banco de dados, API, login próprio ou scripts de terceiros, e por isso 19 recomendações não se aplicam.

## Como foi avaliado

- Leitura do código, da configuração do servidor e da versão publicada, aberta localmente.
- Suíte de 108 testes da baseline, aprovada em cópia temporária.
- Medidas no navegador embutido do aplicativo do Claude, neste computador e sem limite de rede. Não houve teste com Lighthouse nem em celular real.

| Medida da versão publicada | Resultado |
|---|---|
| Tamanho do HTML | 919 KB; 371 KB com gzip; 333 KB com Brotli |
| Fotos | 16 arquivos, 58 KB ao todo |
| Deslocamento do layout ao carregar | Zero em quatro cargas (1440, 1024 e 375 px). Uma medição anterior foi descartada porque a janela mudava de tamanho |
| Troca de tema | 32 a 62 ms |
| Download a 1,6 Mbps (estimativa) | Cerca de 4,7 s sem compressão e 1,9 s com gzip |

## Correções imediatas (WEB-01)

| Tarefa | Origem | Situação |
|---|---|---|
| Link malformado, como `?layers=%25`, interrompia a página. Recuperar a parte válida, conforme a DDR-018 | Achado da análise | Corrigido, com teste, e publicado em 22/12/2026 com autorização do responsável. O aviso ao leitor, também previsto na DDR-018, fica para a UX-02 |
| Ativar a compressão na versão publicada | Vídeo 2 | Feito em 22/12/2026, com gzip: de 919 para 372 KB, medidos no servidor. |
| Tirar os backups da pasta publicada | Achado da análise | Feito em 22/12/2026: quatro arquivos movidos, com integridade conferida. |

## Sprint 1 (WEB-02)

| Recomendação | Origem | O que fazer |
|---|---|---|
| Responsividade | Vídeo 1 | Resolver os cortes registrados na [FND-03](FND-03-BASELINE.md), com #11, #12 e #14 |
| Meta tags | Vídeo 1 | Incluir a descrição da página; hoje só existe o título |
| PageSpeed | Vídeo 1 | Usar o Lighthouse do Chrome, pois o site do PageSpeed não passa pela senha |
| Celular e rede lenta | Vídeo 2 | Testar em aparelho real e com rede limitada |
| Imagens em WebP e lazy loading | Vídeo 1 | Definir quando as fotos voltarem, com direitos verificados |
| Lazy loading fora da tela | Vídeo 2 | Mesmo caso |
| WebP ou AVIF | Vídeo 2 | Mesmo caso |
| Debounce na busca | Vídeo 2 | Avaliar quando a busca existir. Ela será local; a espera serve sobretudo aos anúncios para leitores de tela |
| Dividir o JavaScript por página | Vídeo 2 | Reavaliar com Aprender e Sobre prontos. Fontes, dados e mapa pesam mais que o código |
| Evitar redesenho desnecessário | Vídeo 2 | Medir em celular antes de otimizar `renderAll` |
| Cache dos estáticos | Vídeo 2 | Decidir entre arquivo único, que abre sem rede, e arquivos separados, que aproveitam melhor o cache. Recomendação: manter o arquivo único por ora. Em 23/12/2026, o contorno integral do mapa passou a ser um arquivo separado na demonstração web, com versão portátil em arquivo único |
| Proteger a saída: mostrar os textos dos dados só como texto | Achado da análise | Escapar os textos e criar link só para endereços `http` e `https`. Feito em `src/html.mjs`, usado por toda a interface em `src/ui/` |

## Frente de dados (DATA-01)

O tratamento dos textos dos dados foi dividido em 22/12/2026. A proteção na saída fica na Sprint 1 e continua necessária mesmo com dados auditados. A conferência na entrada fica na frente de dados.

| Tarefa | Quando | O que fazer |
|---|---|---|
| Conferir textos e endereços na entrada | Extensão do validador da D02, depois da D03 e antes da D07 | Recusar endereço que não seja `http` ou `https`, inclusive em `license_url`, que hoje aceita qualquer texto. Apontar marcação HTML em títulos, notas e unidades. Aceitar aspas e sinais como `->`, comuns nos nomes de países da Eurostat |
| Link da fonte das instalações de MMCF | Auditoria dos dados | No acervo, a fonte aponta para um arquivo interno, que não está na versão publicada. Decidir entre um endereço público e nenhum link |

Na verificação de 22/12/2026, os arquivos de dados do acervo não continham marcação HTML, e esse era o único dos 114 endereços fora do padrão.

## Antes da publicação (WEB-03)

| Recomendação | Origem | O que fazer |
|---|---|---|
| Open Graph | Vídeo 1 | Incluir quando o endereço for público; com senha, a prévia não funciona |
| Schema | Vídeo 1 | Descrever a obra e a autoria. Descrever os dados depende da auditoria de direitos |
| Rastros de IA e textos provisórios | Vídeo 1 | Revisar os textos. Manter os avisos de dados fictícios enquanto valerem e a [declaração de uso de IA](AI-TRANSPARENCY.md) |
| CDN | Vídeo 2 | Avaliar junto com o destino da publicação |
| `cloudflare/security-audit-skill` | Vídeo 3 | Rodar depois do redesign, em ambiente isolado e com custo aprovado. Ela não examina a configuração do servidor |
| Endereço próprio | Achado da análise | Não dividir o endereço com outros serviços |
| Cabeçalhos de proteção | Achado da análise | Definir, entre outros, quais scripts podem rodar |

## Já atendidas

| Recomendação | Origem | Como |
|---|---|---|
| Nada pulando na tela (CLS) | Vídeo 1 | Deslocamento zero nas cargas medidas. Conferir de novo no redesign |
| Atualizar a tela sem esperar o servidor | Vídeo 2 | A interação acontece toda no navegador |
| Remover dependências não usadas | Vídeo 2 | O projeto não tem dependências npm |
| Hospedar as fontes e limitar os pesos | Vídeo 2 | Fontes embutidas na versão publicada. Repetir o cuidado na escolha tipográfica nova |
| Renderizar no servidor ou no build | Vídeo 2 | Mapa e dados entram no build. Falta uma aparência neutra se o JavaScript falhar, a tratar na Sprint 1 |

## Não se aplicam

Reavaliar se o projeto passar a ter servidor próprio, banco de dados, API ou scripts de terceiros.

| Recomendação | Origem | Motivo |
|---|---|---|
| Pixel após a primeira interação | Vídeo 1 | Não há pixel, e a recomendação é continuar sem rastreamento |
| Skeleton de carregamento | Vídeo 2 | Os dados já vêm na página |
| Scripts de terceiros depois da página | Vídeo 2 | Não há nenhum |
| Virtualizar listas longas | Vídeo 2 | As listas são curtas. Em uma tabela de países, prejudicaria a busca do navegador e os leitores de tela |
| Evitar chamadas duplicadas na API | Vídeo 2 | Não há API |
| Paginar os resultados da API | Vídeo 2 | Não há API |
| Requisições independentes em paralelo | Vídeo 2 | Não há requisições |
| Timeout nas APIs externas | Vídeo 2 | A página não chama APIs. Considerar nos scripts de coleta quando forem integrados |
| Transmitir a resposta da IA aos poucos | Vídeo 2 | Não há IA na aplicação |
| Fila para tarefas lentas | Vídeo 2 | Não há processamento no servidor |
| Cache no Redis | Vídeo 2 | Não há consultas a guardar |
| Servidor perto do banco | Vídeo 2 | Não há banco |
| Várias instâncias | Vídeo 2 | O público não justifica o custo |
| Consultas N+1 | Vídeo 2 | Não há banco |
| Índices | Vídeo 2 | Não há banco |
| Só as colunas necessárias | Vídeo 2 | Não há banco. O princípio equivalente, embutir só o que pode ser publicado, está na D03 da [engenharia de dados](DATA-ENGINEERING.md) |
| Pool de conexões | Vídeo 2 | Não há banco |
| OpenTelemetry | Vídeo 2 | Não há requisições internas a rastrear |
| Monitorar usuários reais | Vídeo 2 | O público é pequeno, e a coleta teria custo de privacidade |

Avaliação feita com assistência do Claude e revisão do responsável. Nenhum item autoriza publicação ou integração de dados.
