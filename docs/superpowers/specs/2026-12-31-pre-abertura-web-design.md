# Preparar a página para a abertura (#47)

31/12/2026 · Frente C. **O responsável decidiu os pontos da [tabela](#decisões-do-responsável) em 31/12/2026. Nada foi aplicado à `main`, e a edição que está em autorização não muda.** Escrito com assistência do Claude.

## Segurança

Leitura do código da página, da montagem web, dos fluxos do GitHub e de [HOSPEDAGEM.md](../../HOSPEDAGEM.md), só no computador. A skill citada na #47 (`cloudflare/security-audit-skill`) não está instalada, e a revisão foi feita sem ela. O servidor no ar não foi testado.

**Não encontrei falha que permita rodar código de terceiros na página.**

| Ponto | Situação |
|---|---|
| Textos dos dados | Passam por `src/html.mjs`, que os escreve só como texto. Uma função concentra a escrita de HTML e recusa texto comum |
| Links vindos dos dados | Só `http` e `https`, com `rel="noopener"` |
| Endereço da página | Tema, etapa, país e edição são conferidos contra listas ou formato. O nome da edição só aparece com até 64 letras minúsculas, números, hífen ou sublinhado |
| Armazenamento no navegador | Nenhum: sem cookie, `localStorage` ou similar. Os dados ficam na memória e no cache do navegador, por até um dia |
| Dependências externas | Nenhuma na página nem no npm. A página só busca `data/` e o mapa detalhado, ao lado dela |
| Integridade dos dados | O índice traz o resumo do catálogo, e o catálogo, o de cada arquivo. Diferença é recusada |
| Segredos no repositório | Não encontrei chave ou senha na busca por padrões conhecidos na `main` |

### Correções sem decisão

1. **Política de conteúdo (CSP) na própria página.** Pronta na branch. A montagem calcula o resumo dos três scripts, e o navegador recusa qualquer outro. Também recusa conexão e imagem de outro endereço. Vale só para a página web, e não para o arquivo único. No Chrome, com dados fictícios, o uso normal não teve bloqueio (dados, fontes, ampliação e imagem em PNG e SVG), e os quatro ataques simulados foram barrados. `'unsafe-inline'` continua nos estilos, porque o mapa é pintado por estilo em cada país.
2. **Cabeçalhos no servidor.** Entram no bloco do Caddyfile, em mudança com autorização própria. Falta validar com `caddy validate`.

   ```caddyfile
   header {
       X-Content-Type-Options "nosniff"
       Referrer-Policy "no-referrer"
       Permissions-Policy "camera=(), microphone=(), geolocation=()"
       Cross-Origin-Opener-Policy "same-origin"
       Content-Security-Policy "frame-ancestors 'none'"
   }
   ```

   - `frame-ancestors` [não funciona dentro da página](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors), só no servidor. A decisão 2, abaixo, define o valor.
   - `Strict-Transport-Security` só depois do endereço próprio, porque vale para o domínio inteiro.

### Risco que depende do endereço

Hoje `/modatlas/` divide o domínio com outros serviços. Para o navegador, tudo no mesmo domínio é a mesma origem: uma falha em um serviço alcança os outros. Um subdomínio só para o ModAtlas resolve.

## Prévia de link e descrição para buscadores

**Open Graph**, no `<head>` da edição web, com textos já aprovados, menos o da imagem. Pronto na branch. O que segue abaixo da tabela é a proposta inicial, já cumprida, com a imagem em JPEG:

| Campo | Texto |
|---|---|
| `og:title` | ModAtlas · Observatório para ensino e pesquisa em Moda |
| `og:description` | No mapa, cada pessoa monta a própria vista para investigar relações materiais, energéticas, territoriais e comerciais da produção têxtil. |
| `og:type`, `og:locale`, `og:site_name` | `website`, `pt_BR`, ModAtlas |
| `og:url`, `og:image` e `canonical` | Incluídos em 31/12/2026, só na versão da abertura, com a imagem A e o texto alternativo aprovados pelo responsável |
| `og:image:alt` | Nome do ModAtlas ao lado de um desenho de linhas curvas, em azul. Aprovado em 31/12/2026 |

A imagem é obrigatória no [protocolo](https://ogp.me/). Seria um PNG de 1200 × 630, sem valores nem cores de dados, em arquivo ao lado da página. A montagem só grava `index.html`, `data/` e `map-detail-*.json`, a barreira só confere esses arquivos, e o servidor local só serve esses. Os três precisam mudar. O Caddy já serviria a imagem, com `no-store`.

A `description` da página continua como está. Há um rascunho da imagem em `local/`, com o logotipo e o subtítulo sobre o mapa, à espera de aceite.

**Schema (JSON-LD)**, um bloco `WebApplication`, sem texto novo. Pronto na branch, sem `url`:

- `name`, `description` e `inLanguage`: os mesmos de cima e `pt-BR`.
- `applicationCategory`: `EducationalApplication`. `isAccessibleForFree`: verdadeiro.
- `author`: Felipe Fonseca, com o ORCID que já está em Sobre.
- `license`: AGPL-3.0-only e CC BY-NC-SA 4.0, com os endereços de Sobre.
- `url`: depende do endereço.

`Dataset` fica para depois: os valores são da Ember e do USDA, e a descrição combina com o DOI da edição.

## Sobre e seletores

- **Links em Licenças e privacidade (#9), sem mudar palavras.** "AGPL-3.0-only" e "CC BY-NC-SA 4.0" levam às licenças. "código" fica sem link enquanto o repositório for privado e passa a levar a ele na abertura. Feito em 01/01/2027.
- **Seletores da comparação no celular, prontos na branch.** Dividem a largura toda, com a fonte condensada dos botões, e o nome do tema desce para a linha do aviso. Os nomes do algodão cabem inteiros em 320 e 390 px. Dos três da eletricidade, só "Geração de eletricidade" cabe em 390 px, e nenhum em 320. Os outros mostram mais letras que antes e terminam em reticências, mas o título de cada mapa, logo abaixo, traz o nome inteiro. Mostrar tudo no seletor pediria um embaixo do outro, com menos altura para os mapas. Com o algodão, a barra cresce cerca de 3 px em 390 px e 24 px em 320 px.

## CDN ou GitHub Pages

**Recomendação: abrir com o Caddy atual, em subdomínio próprio, sem CDN.**

| | Caddy, como hoje | GitHub Pages | CDN na frente do Caddy (Cloudflare) |
|---|---|---|---|
| Compressão | gzip. Brotli só com arquivos prontos | Não confirmada na documentação lida | [Zstandard no plano gratuito](https://developers.cloudflare.com/speed/optimization/content/compression/). Ganho não medido |
| Cabeçalhos | Todos sob controle | Não achei como definir os próprios. Sem eles, não há `no-store` nem `frame-ancestors` | Os do Caddy seguem valendo |
| Retirada de edição | Troca no servidor, imediata para quem abre de novo | Pede nova publicação. O tempo de cache não está sob controle | [HTML e JSON não ficam no CDN por padrão](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/), mas a limpeza vira mais um passo |
| Outros | Um servidor só | O site é [público mesmo com repositório privado](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https), conforme o plano. Limite de [100 GB por mês](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) | O acesso dos leitores passa por terceiro |

Como HTML e JSON não ficam guardados no CDN, ele ajudaria pouco nesta página. Vale rever se o servidor não der conta do acesso.

## Caixas da #47

| Caixa | Quando | Motivo |
|---|---|---|
| Endereço próprio e cabeçalhos | **Obrigatória** | Separa o ModAtlas dos outros serviços e define quem pode exibir a página |
| Auditoria de segurança | **Obrigatória, feita aqui em parte** | Falta conferir os cabeçalhos no servidor. Trocar o texto da caixa, que cita a skill |
| Revisão de textos provisórios | **Obrigatória no mínimo** | Tirar "Edição privada para conferência, ainda não publicada". O Guia de Escrita pode ir ao M3 |
| Avaliar CDN ou GitHub Pages | Encerrar com a decisão 3 | A avaliação está acima |
| Open Graph e Schema | Recomendada, não obrigatória | A página funciona sem eles. Só afetam a prévia do link e os buscadores |
| Decisões de arquitetura | M3 | A meta de 7 s foi cumprida. A prévia do algodão ficou pronta em 6,8 s em 31/12/2026, medida registrada na #47 do repositório anterior |
| Link das instalações de MMCF | M3 | A edição não traz essa camada |

## Decisões do responsável

Tomadas em 31/12/2026, com registro na #47 (comentário 8254670622).

| Nº | Pergunta | Decisão |
|---|---|---|
| 1 | Qual endereço público? | Um subdomínio só para o ModAtlas. Falta o nome |
| 2 | Outros sites podem exibir o ModAtlas dentro de uma página, como no Moodle? | Não na abertura. Dá para liberar depois um endereço específico |
| 3 | Abrir sem CDN e sem GitHub Pages? | Sim |
| 4 | Aprovar o título, a descrição e o texto da imagem de prévia? | Título e descrição, sim. A imagem e o texto dela voltam para aceite |
| 5 | Aprovar as telas dos seletores no celular? | Sim, com conferência visual na prévia da abertura |
| 6 | Pôr os links de Sobre só na página da abertura? | **Pendente.** Recomendação: sim, junto com o repositório público |

## Pode esperar

- Fixar as ações do GitHub pelo resumo do commit, e não pela versão (`@v4`).
- Rever, com a #122, se `HOSPEDAGEM.md` deve abrir com os caminhos do servidor. O domínio não aparece nele.

## Limites

Sem teste no servidor, no Safari, no Firefox e em celular físico. A busca por segredos usou padrões conhecidos e não releu o histórico inteiro. As mudanças da branch passaram por revisão cega, mas ainda não pelo CI local. Com todas elas, a prévia do algodão ficou pronta em 6,84 s, e a comparação, em 6,85 s (31/12/2026, mediana de três).
