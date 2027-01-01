# Hospedagem

Como montar a página de uma edição autorizada e servi-la em um endereço próprio. Vale para qualquer servidor de arquivos estáticos. A configuração do endereço oficial não fica neste repositório.

## Montar a página

| Comando | O que faz | Onde grava |
|---|---|---|
| `npm run edition -- draft` | Monta a página para conferência e o rascunho da autorização. Não autoriza | `local/edicao/` |
| `npm run edition -- build` | Monta a saída que pode ir ao endereço. Sem a autorização registrada, nada é gravado | `dist/edicao/` |

O Git ignora as duas pastas, e nenhum comando envia arquivos. Os dois conferem os pacotes antes de montar, o que pede PowerShell 7.4 ou superior. `npm run build:web` e `npm run build:portable` montam só a demonstração fictícia.

1. Rode `draft` e confira a página com `node scripts/serve.mjs --web local/edicao/pagina`. Para repetir, mova a pasta anterior ou informe outra dentro de `local/`.
2. Registre a [autorização](#autorização).
3. Rode `build`. A saída é igual, byte a byte, à página conferida.

**Só envie `dist/edicao/` depois de um `build` que terminou sem erro.** Uma recusa não apaga a saída anterior, que pode ter deixado de valer. **Nunca envie `local/edicao/pagina`**, que não passou pela conferência da autorização.

## Autorização

Quem decide é o responsável pelo ModAtlas. O `draft` grava os itens em `local/edicao/autorizacao.json`. Depois da decisão, eles entram por PR em [release-authorizations.json](licensing/release-authorizations.json), com `decided_by` e `decided_at`. O registro vale só para aqueles arquivos exatos e para a saída web.

Qualquer mudança na página, nos textos, no mapa, nos ícones ou nos dados altera os resumos, e o `build` recusa até haver nova autorização. Se nada mudou e a recusa ocorre no Windows, use um clone novo: um antigo, com `core.autocrlf=true`, pode ter guardado arquivos com outra quebra de linha.

Anote o commit usado e guarde uma cópia de `dist/edicao/` fora do repositório. A mesma saída se refaz a partir daquele commit, e não de uma `main` que já mudou.

## Servir os arquivos

- Use `https` e mantenha a estrutura de pastas da saída: `index.html`, `data/`, um arquivo `map-detail-*.json` e, na versão da abertura, a imagem do link, `imagem-de-link-<resumo>.jpg`.
- Siga a [tabela de cache](DATA-READ-CONTRACT.md#cache). O índice, `data/releases.json`, nunca pode ficar guardado. Os prazos longos valem só para resposta com êxito: um arquivo ausente ou uma recusa de acesso não podem ficar guardados.
- Ligue a compressão. A página e o mapa são grandes.
- Envie `data/`, `map-detail-*.json` e a imagem do link antes de `index.html`. Sem o mapa detalhado, a página abre, mas a ampliação avisa que o detalhe está indisponível.
- Compare as somas SHA-256 dos arquivos no computador e no servidor.

Depois, confira os cabeçalhos, escolha as camadas, amplie o mapa até aparecer "Detalhe integral" e teste um link copiado.

## Trocar ou retirar

- **Trocar.** Envie a saída inteira para uma pasta à parte, confira as somas e só então ponha a nova no lugar da anterior. Não volte a uma versão com dados retirados ou direito revogado.
- **Retirar.** Siga [Retirar uma edição](DATA-MAINTENANCE.md#retirar-uma-edição) e rode `build`. Sem edição ativa, ele grava a [página de aviso](DATA-MAINTENANCE.md#página-sem-edição), sem pedir autorização. Se houver cópias `.br` ou `.gz`, apague-as antes. Envie primeiro `data/releases.json`, depois `index.html`, e apague o restante da pasta do endereço, com as cópias guardadas que tenham os dados retirados.
- **Se o comando de retirada ou o `build` recusar,** a edição ou a saída anterior continua com os dados. Tire o endereço do ar antes de procurar a causa.

O navegador de quem já abriu a página pode guardar os dados por até um dia.

Preparado com assistência de IA para revisão humana.
