# Declaração única de origem (DCO)

> "Este repositório", no texto abaixo, é o anterior, que é privado. Os commits citados são de lá.

Eu, Felipe Fonseca da Silva, responsável pelo ModAtlas, declaro o [Developer Certificate of Origin 1.1](https://developercertificate.org/) para os commits deste repositório feitos sem a linha `Signed-off-by` a partir da adoção da regra ([decisão 6](../../CONTRIBUTING.md#declaração-de-origem-dco)).

**Alcance.** Do commit `c325a89` (23/12/2026), que criou a regra, até `fab6f9e` (24/12/2026), ambos incluídos. São 177 commits de conteúdo e 111 de mescla, todos feitos pela minha conta. A lista dos 177 sai deste comando, e a das mesclas, do mesmo comando com `--merges` no lugar de `--no-merges`:

```
git log --no-merges --invert-grep --grep='^Signed-off-by:' c325a89^..fab6f9e
```

**Assistência de IA.** Parte do material foi produzida com assistência de IA, sob minha direção, indicada nos commits como coautoria ou no texto da mensagem. A declaração é minha, e não da ferramenta.

**Material de terceiros.** O que não é meu segue a licença de origem, registrada em [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md) e em [docs/licensing/](.). Declaro que posso enviá-lo sob essas licenças.

**Limites.** Esta declaração não altera os commits, não autoriza a publicação de dados ou edições e não dispensa a assinatura nos commits seguintes.

Signed-off-by: Felipe Fonseca da Silva <83773876+fonsecafelipe@users.noreply.github.com>
