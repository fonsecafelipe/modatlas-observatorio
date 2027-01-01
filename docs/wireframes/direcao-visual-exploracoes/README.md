# Estudos de direção visual — rodada autoral

Histórico: três hipóteses para a antiga decisão pendente nº 13, encerrada pela aprovação do [Atlas vivo](../direcao-visual-autoral/README.md) (DDR-021), sem efeito no build de produção. A arquitetura DDR-020, os 14 quadros da UX-01 e os dados fictícios são mantidos. A rodada anterior B/C permanece intacta.

| | Atlas editorial | Arquivo de investigação | Laboratório cartográfico |
|---|---|---|---|
| Linguagem | Atlas impresso e publicação científica | Acervo digital e instrumento de pesquisa | Instrumento de leitura espacial e comparação |
| Tipografia | Georgia + Segoe UI | Segoe UI, sem serifa | Trebuchet MS + Consolas para números |
| Palco | Papel marfim e mar sálvia | Branco mineral e mar cinza azulado | Mar cinza esverdeado, superfícies de campo |
| Valores | Verde-azulado, claro → escuro | Azul, claro → escuro | Oliva, claro → escuro |
| Cruzamento | Hachura em terra queimada | Hachura castanha | Hachura ameixa |
| Controles | Linhas e cantos retos, hierarquia por título | Cabeçalho escuro, superfícies agrupadas | Contorno sóbrio, faixas de camada e leitura numérica |
| Movimento | Sem entrada animada | Sem entrada animada | Sem entrada animada |

As opções não são temas finais, mas proposições de identidade para comparação. A cor de ação é separada semanticamente da escala cartográfica. A cor distingue valores ordenados e a hachura identifica a segunda camada; sem dado e zero permanecem diferentes. Modo monocromático está disponível na prancha. Os ícones reutilizam a família de símbolos do projeto. Não há fontes externas, imagens geradas ou bibliotecas adicionais. Fontes são de sistema para o estudo; distribuição e escolha de fontes definitivas são posteriores à aprovação.

## Como abrir

Na raiz do repositório:

```
python -m http.server 8799 --bind 127.0.0.1
```

Abra http://127.0.0.1:8799/docs/wireframes/direcao-visual-exploracoes/index.html. Alterne proposta, quadro e tamanho independentemente. Comece por Um tema, Cruzamento, Aprender e Mapa neutro.

## Revisão antes de consolidar

- Selecionar direção e ajustar tipografia, componentes e espaçamento.
- Validar contraste, distinção de tons, leitor de tela, celular real e pessoas com deficiência de visão cromática; simulação não é validação humana.
- Revisar as opções de acessibilidade, movimentos e iconografia antes da implementação. O painel da rodada B/C não foi reintroduzido nesta exploração; nenhum requisito aprovado foi removido da implementação.
- Sincronizar a branch com a main antes do PR. Não mesclar antes de aprovação.

## Verificação desta rodada

- Sintaxe JavaScript conferida com `node --check`.
- Checagem estática da interface: sem erros ou avisos; as sugestões de cores fixas correspondem aos tokens experimentais.
- As três paletas padrão passam pelo critério experimental da rodada anterior, nas cinco condições simuladas: menor distância entre tons adjacentes ≥ 11,3; menor distância de linha ou halo ao fundo ≥ 28,6 (OKLab × 100). Isso não equivale a conformidade WCAG nem teste humano.
- O servidor local respondeu HTTP 200. A captura em navegador não foi obtida neste ambiente; a conferência visual dos 14 quadros nos quatro tamanhos permanece pendente.
