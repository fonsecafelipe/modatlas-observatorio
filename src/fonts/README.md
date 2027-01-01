# Fontes da interface (DDR-022)

Recortes em WOFF2 que `scripts/render.mjs` embute no HTML. A página não busca fontes pela rede.

| Papel | Família no CSS | Original | Variável |
|---|---|---|---|
| Logo | ModAtlas Logo | WDXL Lubrifont SC | `--font-logo` |
| Títulos e subtítulos | ModAtlas Titulo | Saira Condensed 600 e 700 | `--font-title` |
| Parágrafos e apoio | ModAtlas Texto | Saira 400 a 700 | `--font-text` |
| Rótulos apertados | ModAtlas Rotulo | Saira Extra Condensed 500 e 600 | `--font-label` |
| Números e legendas | Ubuntu Mono derivative ModAtlas | Ubuntu Mono 400 e 700 | `--font-num` |

- **Fonte dos recortes:** [google/fonts](https://github.com/google/fonts), no commit fixado em `scripts/subset-fonts.py`. `fonts.json` registra o arquivo original, o SHA-256 dele e o de cada WOFF2, os caracteres incluídos, os que a original não tem e o componente de direitos. O gerador reabre cada WOFF2 para conferir nomes e caracteres, e o teste confere o SHA-256. As originais não são versionadas.
- **Barreira de publicação:** cada família é um componente `font`, aprovado como `verified_open` em 23/12/2026. A aprovação não autoriza nenhuma edição científica a ser publicada.
- **Licenças:** `licenses/` guarda os textos como vieram do repositório. `NOTICE.txt` e os textos da SIL OFL 1.1 e da Ubuntu Font Licence 1.0 aparecem na página, em Licenças e privacidade.
- **Nomes:** Saira Condensed e Saira Extra Condensed reservam o nome “Saira”, e a Ubuntu Font Licence pede “Ubuntu Mono derivative …”. Não devolva os nomes originais aos recortes.

## Regenerar

Rode quando entrar caractere novo na interface ou nos dados (`tests/fonts.test.mjs` avisa). Na raiz do repositório:

```sh
pip install fonttools brotli
npm run build
npm run build:web
python scripts/subset-fonts.py ../fontes-originais
npm run build
```

## Chinês

A I18N-01 (#15) acrescenta WDXL Lubrifont SC e Noto Sans SC à lista de `scripts/subset-fonts.py` e redefine as variáveis em `:root:lang(zh)`. Os caracteres chineses de outras famílias não estão incluídos.
