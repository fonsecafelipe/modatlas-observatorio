# Refinamentos da direção B — Arquivo de investigação

Decisão do mantenedor: B foi preferida por ser moderna, tecnológica e dinâmica. Esta rodada explora **três refinamentos**, que serviram de base ao [Atlas vivo](../direcao-visual-autoral/README.md), aprovado em 22/12/2026 (DDR-021). Nenhuma mudança na arquitetura DDR-020, nos fluxos, dados fictícios, escala ou modo de cruzamento dos 14 quadros UX-01.

| | B1 · Acervo | B2 · Conexões | B3 · Instrumento |
| --- | --- | --- | --- |
| Conceito | Observatório contemporâneo, institucional | Cultura da dataficação, editorial digital | Estação de investigação e leitura de dados |
| Cabeçalho | Azul-noite, navegação com sublinhado | Azul ultramarino, navegação ativa em bloco claro | Azul-noite, navegação e ações em petróleo |
| Tipografia | Segoe UI, títulos equilibrados | Arial pesada nos títulos, Segoe UI no texto | Bahnschrift nos títulos, Segoe UI no texto, Consolas nos números |
| Hierarquia | Superfícies brancas e agrupamentos leves | Acento institucional mais presente, maior contraste hierárquico, seleção preenchida | Painéis planos, divisórias, tabela com faixas e números alinhados |
| Ícones | Família de traços comuns com rótulos | Mesma família | Mesma família |
| Movimento | 140 ms, 3 px | 210 ms, 7 px | 110 ms, somente opacidade |

O mapa conserva os mesmos quatro tons azuis, hachuras castanhas, símbolos de zero, sem dado e pontos industriais em todas as direções, de modo que a comparação avalie o design da interface, não diferenças de dados. Nos quadros de 1440 × 810, o mapa recebe uma faixa superior para que os controles não cubram países. A composição aprovada permanece; esse ajuste de espaçamento é experimental. A prancha permite desligar a cor do mapa e reduzir o movimento; respeita a preferência do sistema. As transições são restritas a superfícies recém-abertas e contornos dos controles; texto e fundo mudam simultaneamente, nunca interpolam valores ou redesenham o mapa com animação. Ícones funcionais complementam rótulos; reutilizam os símbolos de temas existentes e se recolhem quando o espaço é crítico. Fontes locais de sistema para o estudo, sem recursos externos.

## Ver

Na raiz do repositório, abra o servidor habitual:

```powershell
python -m http.server 8799 --bind 127.0.0.1
```

Acesse http://127.0.0.1:8799/docs/wireframes/direcao-b-refinamentos/index.html.

Alterne B1–B3 sem alterar camada, quadro ou tamanho. Para abrir diretamente um refinamento, use a query da prancha: `?refino=institucional`, `?refino=expressivo` ou `?refino=analitico`. É possível combinar com `&tela=pc-compacto&quadro=cruzar` para revisão reproduzível. Use os seletores de quadro e tela para percorrer os 14 estados em 1440×810, 1024×768, 390×844 e 320×700. Comece em Um tema, Cruzamento, Comparação, Ficha do país e Aprender. Depois compare o mapa neutro, instalação e avisos.

## Verificação

```powershell
node docs/wireframes/direcao-b-refinamentos/tokens.test.mjs
```

O teste verifica pares principais de contraste textual (4,5:1), contornos/foco (3:1), duração/deslocamento das transições, diferenciação estrutural dos tons e regra de movimento para superfícies novas. Não demonstra conformidade integral de acessibilidade nem substitui a inspeção do navegador.

Antes da aprovação: conferência visual dos quadros no Chrome, teclado e leitor de tela, celular real, simulação e teste humano para visão cromática; validar a família tipográfica distribuível, painel completo de acessibilidade e iconografia definitiva. A branch é de estudo, deriva da direção anterior e deve ser sincronizada com a main antes de qualquer PR. Não mesclar antes de escolher o refinamento.

### Verificado nesta rodada

- Sintaxe dos módulos com `node --check`; teste de tokens aprovado nas três direções (menor razão dos pares textuais avaliados ≥ 6,43:1; contornos e foco ≥ 3:1).
- Checagem estática dos arquivos HTML/CSS: sem erros ou avisos; três sugestões relativas a constantes de cor experimentais.
- O servidor local retornou HTTP 200, e o Edge carregou a prancha com 177 caminhos nacionais. Inspeção de capturas: Um tema em 1440 × 810 nas três versões; B2 em Cruzamento (1024 × 768), Aprender (390 × 844) e Um tema (320 × 700). Correções: símbolos dos temas dentro de SVG, faixa de ferramentas sem cobrir países, contraste do cabeçalho sem interpolação de texto/fundo, espaçamento interno de Aprender. Revistas as três capturas desktop e Aprender após as correções.
- Ainda não foi executada a matriz completa de 14 quadros × 4 resoluções × 3 direções, nem testes de interação completos e acessibilidade humana. O refinamento final continua à escolha do mantenedor.
