# Arquitetura — baseline

Aplicação web estática em JavaScript, SVG e CSS, com build local Node.js 22 no CI. package.json define validate, test, build e serve. scripts/build.mjs carrega as fixtures e chama scripts/render.mjs, que passa pela barreira de src/publication-gate.mjs e reúne o código de src/ em dist/index.html, e scripts/serve.mjs o serve localmente. Na versão web, também a científica, o contorno integral do mapa sai em um arquivo ao lado da página, map-detail-<sha256>.json, pedido na primeira ampliação. `npm run build:portable` usa scripts/publish-web.mjs para gravar dist/portable/index.html, a página da saída web com o mapa detalhado e os dados da edição ativa embutidos (#92). `npm run build:demo-portable` grava a demonstração completa em dist/demo-portable/index.html. src/slice.mjs, src/units.mjs e src/package-converter.mjs transformam pacotes no formato de leitura ([recortes e comparabilidade](DATA-COMPARABILITY.md)). `npm run build:web` usa scripts/publish-web.mjs para gravar em dist/web/ a página sem valores e os arquivos de dados, com o piloto fictício. Sem edição alguma, grava no lugar a página de aviso de src/withdrawal-notice.mjs. A página busca as etapas de cada vista por src/ui/web-view.mjs ([contrato de leitura](DATA-READ-CONTRACT.md)). src/package-store.mjs gera edições e guarda a escolha da edição ativa em maintenance/ ([manutenção de pacotes](DATA-MAINTENANCE.md)). scripts/load-data.mjs é o carregador científico original, mantido como contrato de integração e não usado no demo. fixtures/ contém esquema e gerador da demonstração sintética. src/ reúne interface, estado, lógica, proveniência, comparabilidade, visibilidade, processamento BACI, escalas e pontos industriais. design-systems/ contém estilos de referência.

A interface fica em `src/ui/`. `store.mjs` guarda o estado e `dom.mjs`, as referências da página. Cada parte da tela tem seu módulo: `catalog`, `map`, `legend`, `reading` (tabela e lista de instalações), `analysis`, `tooltip` e `inspect`, com apoio de `format` e `sources`. `main.mjs` liga os eventos e inicia a página. A ordem de montagem está em `APP_MODULES`, em scripts/render.mjs, e cada módulo só importa os que vêm antes. Módulo novo precisa entrar nessa lista.

`scripts/bundle.mjs` reúne os módulos em um único script. Aceita só importação nomeada e relativa, no início do arquivo, e interrompe o build diante de nome repetido, `var`, ordem errada ou qualquer forma que alteraria o código sem avisar. Os textos dos dados passam por `src/html.mjs`, o único arquivo que escreve HTML na página.

src/baci.mjs tem testes, mas não entra no build. src/styles.css é uma cópia dos estilos de design-systems/atlas-ds/styles.css, sem a parte de catálogo. O cabeçalho do arquivo cita o comando `npm run port:ds`, que não existe neste repositório, e por isso as duas cópias precisam ser mantidas iguais manualmente.

A interface atual ainda difere das direções registradas nas [decisões de design](DESIGN-DECISIONS.md):

- Combina no máximo duas camadas.
- Compartilha pelo endereço as camadas, as escalas, a comparação e o país, sem períodos nem versões.
- Não gera citação nem exporta imagem.

Direção: separar modelo de dados, lógica científica, estado serializável, renderização, componentes, tokens e localização. Preservar IDs estáveis. Estado compartilhável deve incluir indicadores, períodos, camadas, comparação, recorte geográfico e versões pertinentes. Evitar duplicação de fontes de verdade. Não introduzir dependências sem necessidade demonstrada.

A arquitetura futura e contratos detalhados serão especificados na Sprint 1. Este inventário não certifica a implementação de todas as capacidades propostas.
