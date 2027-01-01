# ModAtlas · Revisão da estrutura de dados

**22 de dezembro de 2026 · Parecer técnico para revisão** · As fontes citadas sem link estão no acervo de pesquisa, que é privado

Complementa o [diagnóstico de cobertura](DATA-GAPS.md). Trata da confiabilidade da estrutura. A priorização de entregas, a escolha de tecnologia e a implementação ficam para o plano de trabalho.

## Parecer

O catálogo atual serve bem à leitura de um recorte cartográfico por vez. O risco está em usá-lo como arquivo científico principal. Hoje, guardar duas observações da mesma medida para o mesmo país exige escolher uma, criar outra camada ou deslocar a segunda para um arquivo complementar. Isso dificulta preservar revisões, distinguir fontes e reproduzir uma comparação.

Dois resultados pesam mais nessa avaliação. Na simulação de perda do arquivo de minerais, o validador aceitou 18 das 27 camadas sem erro. Com todos os arquivos presentes, o processamento alterou a classificação de 13 observações sem método documentado. O primeiro resultado mostra uma falha de controle em cenário simulado. O segundo foi reproduzido no acervo examinado.

**Recomendação.** Conservar a aplicação estática e as chaves atuais de navegação. Tratar o JSON de cada camada como uma saída produzida a partir de observações versionadas. A pesquisa de fontes pode continuar durante essa definição. A incorporação científica precisa de controles que detectem a perda de arquivos, a mudança de significado de uma medida e a falta de evidência de uso.

| Decisão | Avaliação |
|---|---|
| Continuar o redesign e os testes com dados fictícios | Adequado. A separação do acervo funciona no build examinado. |
| Pesquisar novas fontes para poliéster e silício | Adequado. Registrar desde a coleta o produto, o universo, o período e a edição. |
| Importar diretamente os JSON históricos para o build | Desaconselhado. Há lacunas de proveniência, de integridade e de direitos por componente. |
| Trocar agora de banco de dados ou introduzir um servidor | A análise não encontrou justificativa de escala para essa decisão. O problema demonstrado é a representação dos dados. |

## 1. O que existe e o que vale preservar

Foram comparados o catálogo científico anterior em `f58c3bf` e o esquema do redesign (`fixtures/resource-schema.json`, no commit `ffaf011` do repositório anterior) em `ffaf011`. A análise de código começou em `ec88bf3`. O PR 36 do repositório anterior incorporou documentação durante a revisão, sem alterar o código examinado.

| Componente | Evidência | Leitura correta |
|---|---|---|
| Identidade | 20 temas e 27 combinações de tema, etapa, métrica e tipo de etapa coincidem | Manter os identificadores. O refino de lítio e o de terras-raras já estão alinhados no esquema e na [taxonomia](INFORMATION-ARCHITECTURE.md). |
| Valores nacionais | 26 camadas, 840 observações, 170 códigos territoriais | Contagem de registros. Um país pode aparecer em várias camadas. |
| Instalações | Uma camada pontual, cinco medidas em quatro locais | Produção efetiva e capacidade nominal permanecem distintas. |
| Evidência complementar | 50 detalhes nacionais, 12 registros globais e quatro arquivos de comparabilidade | A separação evita somar evidências de universos diferentes. |
| Fontes | Os 57 IDs do registro de fontes e os 57 IDs da matriz de direitos coincidem | Isso não cobre todas as fontes canônicas usadas nas camadas. |
| Demonstração | Build (`scripts/build.mjs`, linhas 21 a 25, no commit `ffaf011`) usa gerador sintético (`fixtures/demo-data.mjs`, no commit `ffaf011`). O carregador científico é separado. | Os testes do redesign protegem a demonstração e exercitam casos científicos fictícios. Não certificam o acervo histórico. |

Há uma base metodológica útil. O código preserva o estado do valor, diferencia a origem estatística, registra auditorias e separa pontos industriais de totais por país. A ingestão de celulose documenta a conversão e conserva os sinalizadores originais das 21 observações mapeadas. Esse é um bom caso de referência para verificar outras transformações.

## 2. Integridade, proveniência e direitos

### 2.1 Um arquivo obrigatório pode desaparecer sem erro

O carregador (`scripts/load-data.mjs`, linhas 40 a 54, no commit `ffaf011`) usa coleções vazias quando ocorre `ENOENT`, inclusive em caminhos declarados pelo catálogo. O validador histórico examina o que chegou ao fim da leitura. Um arquivo ausente pode não deixar vínculos que acionem um erro.

Simulei em memória a falta de um arquivo por vez, sem apagar arquivos. A tabela mostra os resultados das regras do validador histórico, antes de qualquer outra suíte ou build.

| Condição | Temas | Camadas | Erros de validação |
|---|---:|---:|---:|
| Conjunto de referência | 20 | 27 | 0 |
| Sem `minerals.json` | 14 | 18 | 0 |
| Sem `energy.json` | 16 | 18 | 15 |
| Sem `industrial-evidence.json` | 20 | 27 | 0 |
| Sem a auditoria asiática de comparabilidade | 20 | 27 | 0 |

A ausência de energia gera erros porque os detalhes nacionais ainda referenciam temas desse eixo. A ausência de minerais passa despercebida. A camada industrial pode continuar declarada mesmo sem as medidas. Em ensaios separados, também passaram IDs duplicados de tema, etapa no mesmo tema e fonte. A remoção do publicador de uma camada gerou erro, como esperado.

**Critério de integridade.** Diferenciar entradas obrigatórias, opcionais e ausências científicas. Conferir o inventário declarado por edição e a unicidade antes da leitura analítica. Um arquivo obrigatório ausente deve interromper a montagem científica com identificação do caminho. O modo permissivo continua útil em testes com conjuntos mínimos (`tests/data-integrity.test.mjs`, no commit `ffaf011`).

### 2.2 A normalização pode ocultar uma transformação sem método

Após aplicar as regras de proveniência (`src/provenance.mjs`, linhas 32 a 60, no commit `ffaf011`), as 840 observações nacionais se distribuem da seguinte forma.

| Origem após processamento | Observações |
|---|---:|
| Reportada | 417 |
| Origem estatística não recuperada | 227 |
| Estimada pela fonte | 136 |
| Convertida pelo atlas | 41 |
| Modelada pela fonte | 19 |
| **Total** | **840** |

As **227 observações (27,0%)** pertencem a nove camadas. São lã, linho, cânhamo, borracha natural, refino de cobalto, petróleo, gás natural, carvão e geração de eletricidade. Todas têm referência bibliográfica. O campo desconhecido diz respeito a como o valor foi produzido. No refino de cobalto, por exemplo, a nota descreve uma conversão de participação em tonelagem, mas a transformação não está estruturada.

Há ainda **13 observações fora desse grupo** em que a falta de método muda o rótulo de origem.

| Camada | Regra declarada | Resultado | Consequência |
|---|---|---|---|
| Participação renovável, 6 registros | `atlas_derived` sem `methodology.derivation` | `modeled_by_source` | Atribui modelagem à fonte sem evidência suficiente. Os outros 13 registros modelados são de intensidade de carbono e já tinham essa classificação. |
| Exportação de algodão, 7 registros | `atlas_converted` sem `methodology.conversion` | `estimated_by_source` | Resta a estimativa de origem. A declaração de conversão desaparece do resultado. |

As duas regras indicam `provenance_complete: true`. Como a validação acontece depois da mudança de rótulo, a exigência de fórmula deixa de incidir. O teste de derivação (`tests/provenance.test.mjs`, linhas 70 a 78, no commit `ffaf011`) verifica que o rótulo original foi removido, mas permite a atribuição indevida. O ensaio comprova alteração de classificação. Não demonstra erro nas magnitudes.

**Critério de integridade.** Validar a declaração antes de normalizar. Distinguir origem na fonte, transformação pelo atlas e condição editorial da observação, como provisória ou revisada. Sem método suficiente, manter a declaração original e marcar a pendência. Verificar na fonte se a operação realmente ocorreu antes de registrar uma fórmula ou corrigir a regra.

### 2.3 Faltam identificadores de fonte e de edição nas camadas

Todas as 26 camadas nacionais trazem publicador, título, URL e data de consulta. Nenhuma traz `source.id` ou `source.source_id`. O resolvedor da interface (`src/app.js`, linhas 176 a 183, no commit `ffaf011`) tenta `id`, URL ou o par publicador e título. O gerador (`fixtures/demo-data.mjs`, linhas 25 a 28, no commit `ffaf011`) e o teste de integridade (`tests/data-integrity.test.mjs`, linhas 32 a 39, no commit `ffaf011`) usam `source_id`. A coincidência dos textos na demonstração mascara essa diferença.

| Correspondência com o registro | Camadas nacionais | Observações |
|---|---:|---:|
| Por URL ou publicador e título | 5 | 446 |
| Sem correspondência | 21 | 394 |

O [inventário de direitos](licensing/SOURCE-RIGHTS.md) identifica os sete produtos adicionais. A diferença entre as 390 entradas ali registradas e as 394 atuais é reproduzida ao comparar o pai da correção de refino (commit `41a061d` do acervo) com a versão corrigida. Lítio passa de 3 para 6 registros e terras-raras de 3 para 4. As métricas também mudaram de participação para volume. A diferença é compatível com a mudança de edição, sem demonstrar qual cópia exata serviu à primeira auditoria.

O build histórico inclui blocos complementares no HTML. Cruzando os IDs diretamente com a matriz do projeto (`docs/licensing/source-rights.json`, no commit `ffaf011`), aparecem fontes marcadas como `restricted` e `redistribution_allowed: false` em 12 de 12 contextos globais, 19 de 50 detalhes nacionais, 4 de 5 medidas industriais e 3 de 5 referências de coordenadas. Uma instalação pode ter mais de uma medida. As contagens não são aditivas.

A ficha da camada (`src/app.js`, linhas 1047 a 1062, no commit `ffaf011`) também admite o texto de licença do próprio objeto. Nas três capacidades da IRENA, o texto histórico sugere reuso livre e a matriz mantém a revisão pendente. Este é um conflito de metadados. A revisão não fez uma nova análise jurídica nem inferiu publicação externa.

**Critério de integridade.** Referenciar fonte e edição explicitamente, inclusive em cada componente derivado. Separar fonte principal, validação e evidência de direitos. Exigir decisão de uso específica para o artefato antes de serializá-lo. A string `conditional` precisa de avaliação de condições. Uma verificação booleana simples a aceitaria como verdadeira. Ocultar uma seção da interface não remove seu conteúdo do HTML.

## 3. Onde a estrutura limita a investigação

### 3.1 Da pergunta ao recorte

A navegação aprovada é **eixo → tema → indicador → recorte → visualização**. O modelo atual usa uma família por tema e guarda o valor como `resource.stages[].values[código]`. Essa forma atende à leitura de uma camada pronta. A tabela resume os pontos em que o recorte precisa existir por conta própria.

| Nível | Limitação observada | Consequência para a pesquisa |
|---|---|---|
| Eixo e tema | `family` é singular. A associação a vários eixos já foi aprovada. | Duplicar silício em Energia e Infraestrutura digital duplicaria sua identidade. Usar associações explícitas quando a segunda classificação for aprovada. |
| Indicador | `stage` reúne etapa, medida e representação. Os 50 detalhes nacionais não têm `id` nem `metric` próprios. | Identificar um detalhe pelo rótulo ou pela posição dificulta ligar revisões e traduções à mesma definição. |
| Recorte | Uma chave territorial acomoda uma entrada por camada. Períodos e escopos aparecem também em textos. | Duas séries indianas de poliéster para o mesmo exercício fiscal têm universos diferentes. As duas precisam coexistir sem soma ou substituição. |
| Visualização | O tipo `industrial_points` está no catálogo de etapas. A disponibilidade de coroplético deriva da existência de valores. | Uma evidência pode ser adequada para tabela, inadequada para ranking e insuficiente para um mapa comparativo. A permissão deve depender da operação. |
| Citação | Estado da vista (`src/state.mjs`, linhas 129 a 180, no commit `ffaf011`) registra tema, etapa, escala, comparação e país, sem edição nem período. | As mesmas chaves de refino já representaram grandezas diferentes. Um link sem edição não fixa a evidência consultada. |

**Teste de restauração.** Em um catálogo sintético com algodão como padrão e poliéster sem etapas, `?layers=poliester:producao:absolute` restaurou algodão. O analisador também aceitou uma camada repetida e manteve `ZZZ` como país. O teste atual (`tests/state.test.mjs`, linhas 82 a 86, no commit `ffaf011`) prevê o retorno ao padrão para um ID inválido. O [fluxo F07](UX-FLOWS.md) exige aviso e recuperação apenas do trecho inequívoco. É uma divergência entre a implementação anterior e o requisito recém-aprovado.

### 3.2 Território, instalação e cobertura

- Os 170 códigos com observações têm polígono no mapa. **55 deles, ligados a 137 registros**, não têm nome no dicionário (`fixtures/countries.json`, no commit `ffaf011`). Há títulos no SVG. O gerador (`fixtures/demo-data.mjs`, linhas 10 a 16, no commit `ffaf011`) preenche nomes ausentes com o próprio código, que tem precedência sobre o título em nameFor (`src/app.js`, linha 84, no commit `ffaf011`). Isso afeta identificação e localização. A contagem de 137 pertence ao acervo, independentemente da amostragem fictícia.
- A ingestão de celulose consulta o SVG para aceitar territórios e seleciona apenas produção positiva. Hong Kong fica preservado no relatório e fora da camada. É um exemplo concreto de evidência que poderia continuar disponível em tabela sem polígono próprio.
- A identidade das instalações (`src/industrial-points.mjs`, linhas 22 a 46, no commit `ffaf011`) é composta por tema, país, nome, produtor e coordenadas. Uma mudança de operador ou o refinamento de um centroide pode separar artificialmente a mesma planta em dois locais. Manter identificador estável, vigência dos atributos e precisão espacial.
- As 840 entradas nacionais usam `status: reported`. Isso registra disponibilidade, inclusive quando a origem é estimada. Os demais estados têm suporte no código. Uma chave ausente (`src/logic.mjs`, linhas 57 a 61, no commit `ffaf011`) vira `not_available` por padrão. A ausência só deve ganhar um motivo específico quando houver evidência, inclusive para agregação, confidencialidade e zero arredondado.

Os 50 detalhes nacionais também misturam fontes estatais e setoriais. O cabeçalho genérico “Detalhes nacionais oficiais” (`src/app.js`, linhas 1067 a 1080, no commit `ffaf011`) precisa distinguir quem publicou cada série e qual população ela representa.

O território estatístico precisa de identidade e nome independentes do desenho. A associação às geometrias deve considerar versão, equivalência e ausência de correspondência. O universo de polígonos não define o universo de produtores.

### 3.3 Comparabilidade, concentração e evidências qualitativas

A ordenação (`src/logic.mjs`, linhas 10 a 28, no commit `ffaf011`) reúne observações numéricas reportadas. A geração elétrica inclui Arábia Saudita e Indonésia de 2024 e a intensidade inclui Vietnã de 2024 em camadas de referência 2025. O perfil mostra a exceção individual, mas a ordenação não filtra o período. Um ranking de último dado disponível e um ranking de ano comum respondem a perguntas diferentes.

Em nove camadas nacionais há denominador mundial. Em três delas, o agregado residual excede o terceiro valor individualizado. Isso não prova que o terceiro lugar esteja errado. Mostra que o total residual, isoladamente, não garante a posição. A fonte pode garantir a ordenação por outro critério. A função de concentração (`src/logic.mjs`, linhas 20 a 28, no commit `ffaf011`) aceita um total positivo e qualquer quantidade de registros. Em teste fictício com uma única observação igual ao dobro do total, retornou 200% tanto para o primeiro quanto para os três primeiros. Esse resultado não foi observado nas séries reais.

**Critério de integridade.** Definir separadamente se um recorte admite exibição, ordenação, soma, participação e comparação. Conferir a aditividade, a base de medida, o período, o universo, a quantidade de registros e as tolerâncias de arredondamento. Quando só os países individualizados puderem ser ordenados, tornar esse limite visível.

A função de comparabilidade (`src/comparability.mjs`, linhas 83 a 143, no commit `ffaf011`) encontra métricas por prefixo e lê `matrix[].metrics`. Para poliéster, as auditorias da Ásia e da Índia geram linhas. A auditoria sobre reciclados usa `metric_ids`, e a da origem coreana não tem `matrix`. Isoladas, as duas últimas não geram linhas, decisões ou avaliações nesse perfil. Parte das ressalvas está repetida na auditoria asiática. Há risco de divergência quando uma nota for corrigida em um arquivo e a outra cópia permanecer antiga.

Também há duas representações de contexto global. Para o agregado de fibras químicas, a projeção (`scripts/load-data.mjs`, linhas 18 a 36, no commit `ffaf011`) substitui o item local de 2024 por outro de 2025 sobre uma medida diferente. A fonte original continua no arquivo. A manutenção precisa distinguir uma substituição deliberada de uma perda durante a exibição.

### 3.4 Ingestão e futuras séries de comércio

A ingestão da FAO escreve sucessivamente dados, proveniência, registro de fontes, achados e relatório. Datas fixas de consulta convivem com a data dinâmica de geração. Uma falha intermediária poderia deixar versões diferentes nesses arquivos. Não encontrei evidência de que essa falha tenha ocorrido. O catálogo e a proveniência têm datas de atualização anteriores à revisão do refino de dezembro. Por isso, a data do arquivo não é suficiente para identificar a edição científica.

O processamento BACI anterior lê pares de exportador e importador e gera totais separados por país e produto. Serve à auditoria desses totais. Não é possível reconstruir os pares a partir das duas listas. Para fluxos (#17), preservar origem, destino, período, revisão da classificação, produto, quantidade, valor, unidades e edição da fonte.

Em ensaios isolados dos auxiliares BACI (`src/baci.mjs`, linhas 17 a 48, no commit `ffaf011`), quantidade vazia produziu soma zero com zero linhas válidas. Somente espaços produziram zero com uma linha válida, igual a um zero explícito. O contador protege parcialmente o primeiro caso. A leitura deve identificar campos ausentes antes da conversão numérica e manter a cobertura de cada medida na agregação. Esses auxiliares ficam fora do build atual.

## 4. Estrutura de referência para discutir no plano

Esta é uma recomendação conceitual. Mantém o navegador simples e permite adiar a escolha de armazenamento.

| Objeto | O que identifica | O que precisa preservar |
|---|---|---|
| Catálogo | Tema, associação a eixos e definição versionada do indicador | Etapa, produto, unidade, base de medida, sinônimos, definição e limites de uso |
| Série | Indicador em um universo estatístico, método e frequência definidos | Cobertura de empresas, inclusão de reciclados, tipo de ano e geografia aplicável |
| Observação | Série, entidade estatística ou par de territórios, período e edição | Valor e unidade originais, estado, origem estatística, evidência e eventual revisão |
| Fonte e edição | Produto, publicador, edição e localizador da evidência | Data de consulta, versão, tabela ou página, condições de uso e decisão de reutilização |
| Transformação | Operação e versão que vinculam entradas e saídas | Conversão, derivação, fórmula, precisão e tratamento de ausências |
| Recorte e vista | Seleção explícita de observações e operação solicitada | Abrangência, restrições, versão do conjunto, período, escala e avisos de comparabilidade |

**Dois casos para avaliar a proposta**

- **Poliéster.** A série setorial da ASFI e a série de entidades registradas do Textile Commissioner podem coexistir para a Índia no mesmo exercício. A tabela identifica as duas fontes. Construir um valor nacional único depende de comprovar a equivalência dos universos e resolver a sobreposição.
- **Silício.** Um registro combinado de ferrossilício e silício metálico serve como contexto da indústria. Não constitui observação isolada de silício metálico nem de grau eletrônico. Capacidade de processamento de lâminas em uma fábrica exige outro indicador e outra unidade. A sede da empresa é um atributo distinto do local de fabricação. A associação com o colonialismo digital é uma pergunta de investigação, sem inferência automática de controle tecnológico a partir da tonelagem.

A consequência prática é que uma fonte nova pode melhorar a evidência disponível mesmo sem produzir uma camada. A vista cartográfica continua derivada e a tabela pode conservar recortes que o mapa não admite.

## 5. Como verificar o diagnóstico

A revisão usou leitura dos arquivos e execução em memória da lógica de carregamento, proveniência, comparabilidade, agregação e validação. Para os ensaios de ausência, o leitor simulou `ENOENT` em um caminho por vez. As regras do validador histórico foram executadas sobre o resultado, capturando a lista de erros no lugar da saída do processo. A restauração de URLs foi exercitada em Node.js com catálogo sintético. Os resultados de integração da demonstração devem ser lidos separadamente.

### Conferência reproduzível das contagens

Em uma cópia autorizada do atlas anterior na revisão indicada, o trecho abaixo pode ser executado como módulo Node.js na raiz do atlas. Ele lê os arquivos locais e imprime apenas contagens. Não exige colocar o acervo na pasta do redesign.

```js
import { loadAtlasData } from './scripts/load-data.mjs'
const a = await loadAtlasData(process.cwd())
const layers = a.resources.flatMap(r => r.stages)
const national = layers.filter(s => s.stage_type !== 'industrial_points')
const obs = national.flatMap(s => Object.entries(s.values))
const byOrigin = Object.create(null)
for (const [, row] of obs) {
  byOrigin[row.value_origin] = (byOrigin[row.value_origin] ?? 0) + 1
}
const unmatched = national.filter(({ source: s }) =>
  !a.sourceRegistry.some(x => (s.id && x.id === s.id) ||
    (s.url && x.url === s.url) ||
    (s.publisher === x.publisher && s.title === x.title)))
const missingName = obs.filter(([code]) => !a.countries[code])
const changes = { conversion: 0, derivation: 0 }
for (const r of a.resources) {
  for (const s of r.stages) {
    const rule = a.provenance.layers[r.id + '/' + s.id]
    for (const row of Object.values(s.values)) {
      if (rule?.default_value_origin === 'atlas_converted' &&
          !s.methodology.conversion && row.value_origin !== 'atlas_converted')
        changes.conversion++
      if (rule?.default_value_origin === 'atlas_derived' &&
          !s.methodology.derivation && row.value_origin === 'modeled_by_source')
        changes.derivation++
    }
  }
}
console.log({
  themes: a.resources.length, layers: layers.length, national: national.length,
  observations: obs.length, territories: new Set(obs.map(([k]) => k)).size,
  territoriesWithoutName: new Set(missingName.map(([k]) => k)).size,
  observationsWithoutName: missingName.length,
  unmatchedLayers: unmatched.length,
  unmatchedObservations: unmatched.reduce((n,s) => n + Object.keys(s.values).length, 0),
  byOrigin, changes
})
```

### Evidência e limites

- **Fontes internas.** Materiais, minerais, energia, regras de proveniência, registro de fontes, achados, detalhes nacionais, contexto global e instalações.
- **Revisão independente.** Um segundo agente, sem acesso à conversa, recebeu os commits e hipóteses a testar. Refez as contagens e comparou as classificações com o HTML histórico. A conferência diferenciou as seis reclassificações das 19 observações finais rotuladas como modeladas. É uma verificação técnica assistida por IA, sujeita à revisão humana.
- **Limites.** Não houve nova coleta, revisão integral das publicações primárias, parecer jurídico, teste visual ou avaliação de desempenho. Os exemplos inválidos são ensaios controlados. O documento não reproduz séries, não modifica o carregador e não libera componentes para publicação.
