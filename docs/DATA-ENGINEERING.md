# Engenharia de dados do ModAtlas

**Proposta de 22/12/2026 · Issue #41 do repositório anterior · Em revisão**

O objetivo é que uma pessoa consiga manter uma série que não criou. A prova será uma atualização e uma reversão feitas por contribuidores diferentes, sem orientação privada, acesso ao computador do fundador ou aprovação pessoal dele nas operações de rotina, depois de formalizada a delegação.

Este plano complementa o [roadmap](ROADMAP.md), o [diagnóstico de cobertura](DATA-GAPS.md) e a [revisão técnica da estrutura dos dados](DATA-STRUCTURE-REVIEW.md). Consulte o [guia de contribuição](DATA-CONTRIBUTIONS.md) para os modelos de issue e PR.

**Limite vigente.** A [governança atual](GOVERNANCE.md) continua exigindo revisão do responsável. Este plano não incorpora o acervo, não concede acesso e não autoriza contribuições externas ou publicação. Pesquisa documental e avaliação de fontes podem avançar em paralelo. A [decisão 5](licensing/LICENSING.md#decisão-5--licenças), sobre as licenças, foi tomada em 23/12/2026.

## 1. Entregas e dependências

Os IDs abaixo identificam trabalho proposto, sem reservar números de issue. A ordem indica dependências técnicas. Cada entrega deve ter um PR revisável, testes, instruções de reprodução, evidência dos resultados e atualização da documentação correspondente. A pessoa que revisar deve conseguir conferir o resultado a partir do repositório.

| ID e responsável proposto | Depende de | Entrega, documentação e aceite verificável |
|---|---|---|
| D01 · Engenharia e curadoria | Revisão do contrato pela #41 | Esquemas versionados, dicionário de campos e exemplo sintético de duas edições. Duas fontes para o mesmo país e período coexistem. Uma duplicata dentro da edição falha. Preservar as 27 identidades legadas em um teste de compatibilidade. |
| D02 · Engenharia | D01 | Validador local e no CI, com manual de erros. Conferir inventário, tipos, chaves e referências antes e depois da transformação. Os casos negativos da seção 4 falham de modo identificável. Executar sem rede. |
| D03 · Curadoria e revisão de direitos | D01 e D02. Alinhar com #7 e #8 | Registro de produto, edição, evidência e direitos por componente. Reconciliar as 57 fontes com os sete produtos adicionais. Provar que conteúdo não liberado não chega a nenhuma saída, inclusive HTML. |
| D04 · Engenharia e curadoria científica | D02 | Modelo territorial, temporal e industrial, matriz de operações admissíveis e conversor para o formato de leitura. Testar cenários de poliéster, silício e celulose, inclusive tabela sem mapa. Articular com #11, #12, #14 e #15. |
| D05 · Manutenção de dados | D02. Pode avançar com D03 e D04 | Gerador de pacote, índice da edição, relatório de diferenças, instruções de atualização e recuperação, registro operacional e verificação periódica (seção 5). O pacote de teste é reproduzido a partir de uma cópia limpa. Uma falha no meio da atualização preserva a edição anterior. Um pacote vencido gera uma única issue. |
| D06 · Mantenedores e revisores | D03–D05 | Exercício interno com dados fictícios, guia revisado e registro dos obstáculos. Repetir com substituto. A simulação técnica não equivale à delegação formal. |
| D07 · Curadoria, direitos e manutenção | D03–D05, #7–#10 no que diz respeito à edição e aos componentes compartilhados ([decisão de 23/12/2026](superpowers/specs/2026-12-23-marcos-e-frentes-design.md#decisões)) e autorizações específicas da seção 5 | Primeiro pacote científico autorizado em destino aprovado. Verificar origem, direitos, comparação com edição anterior, atribuição, citação, reversão e arquivo da edição. Validar URLs e os cinco percursos de Aprender com #13 e #16. Publicação é uma decisão separada. |
| D08 · Engenharia e pesquisa | D04 para protótipos, D07 para uso científico. Respeitar #17 e #18 | Preservar pares comerciais, depois habilitar séries temporais comparáveis. Documentar nomenclaturas, revisões e rupturas. Testar que uma mudança de definição não se transforma em crescimento aparente. |

**Contrato 0.2.0.** [Aprovado pelo responsável](DATA-PACKAGE-CONTRACT.md#decisão-14--versão-020) em 22/12/2026 e implementado, com as verificações abaixo. O [0.3.0](DATA-PACKAGE-CONTRACT.md#versão-030--seleção-de-camadas) acrescenta à edição a seleção de camadas.

**Extensão do validador antes da D07.** Quando o contrato deixar de aceitar só os endereços fictícios `.invalid`, o validador deve recusar os que não forem `http` ou `https`, inclusive em `license_url`, e apontar marcação HTML nos textos, sem proibir aspas nem sinais legítimos. A extensão vem depois da D03, para não misturar direitos e segurança. A proteção na saída cabe à interface, conforme as [recomendações de desempenho e segurança](WEB-RECOMMENDATIONS.md).

**Situação da D03.** Registros por edição e componente e barreira de publicação propostos na [curadoria](licensing/CURATION.md), para revisão. As edições autorizadas ficam em [release-authorizations.json](licensing/release-authorizations.json).

**Situação da D04.** Recorte, matriz de operações, unidades e conversor propostos em [recortes e comparabilidade](DATA-COMPARABILITY.md), para revisão. O contrato 0.1.0 não mudou.

**Situação da D05.** Gerador, relatório de diferenças, restauração e agenda propostos em [manutenção de pacotes](DATA-MAINTENANCE.md), para revisão. O aviso automático fica desligado até a ativação pelo responsável.

**Encaixe no roadmap.** D01–D06 podem ser desenvolvidos durante a Sprint 0B e o redesign privado. D07 depende dos controles científicos e de publicação pertinentes, sob a governança vigente. D06 é condição para delegar a manutenção e pode ocorrer antes ou depois de D07, conforme houver pessoas disponíveis. D08 acompanha as Sprints 2 e 3. Registrar períodos e versões desde D01 evita reescrever os pacotes quando a seleção temporal chegar à interface.

## 2. Unidade de contribuição

Um pacote reúne uma ou mais séries que compartilham política de atualização, responsabilidade e procedência documentada. Uma nova edição preserva as anteriores. O pacote pode sustentar uma tabela, pontos ou contexto sem produzir coroplético. O mapa é uma saída derivada.

**Formato inicial proposto.** JSON UTF-8 para metadados e registros, com esquemas JSON Schema versionados e validações entre arquivos em Node.js. Começar por pequenos exemplos em `fixtures/packages/` a partir de D01. Dados reais ficam em `packages/`, em JSON e até 5 MB por versão ([decisão 15](DATA-GOVERNANCE.md#onde-ficam-os-dados-reais--decisão-15)). Não exigir banco de dados ou servidor para fazer a primeira contribuição.

| Arquivo proposto | Obrigação e função |
|---|---|
| `manifest.json` | Obrigatório. ID permanente, versão do contrato, versão imutável do pacote, versão anterior ou motivo de estreia, estado, equipes responsáveis na criação, periodicidade, data inicial de revisão, inventário de arquivos com tamanho, contagem e SHA-256. Excluir o próprio manifesto do inventário e registrar seu resumo no índice da edição. |
| `series.json` | Obrigatório. ID de série, tema e indicador versionado, produto, processo, unidade, base de medida, universo, frequência, período civil, fiscal ou safra, dimensões e operações admissíveis com justificativas. Os eixos se associam ao tema fora dos valores. |
| `sources.json` | Obrigatório. Fonte, produto, edição da fonte, papel, publicador, URL, data de consulta, localizador de tabela ou página, cobertura e evidência de direitos por componente. Registrar referência de origem mesmo quando o original não puder ser arquivado. |
| `observations.json` | Obrigatório para pacotes quantitativos. Série, edição da fonte, entidade ou par ordenado, período inicial e final, dimensões, valor e unidade de origem, estado, sinalizadores, origem estatística e revisão. Manter valor transformado separado do original. |
| `entities.json` | Obrigatório para pacotes com observações. Identificador, nome, existência de polígono e histórico de local e operador das instalações. |
| `methods.json` | Obrigatório se houver conversão, derivação ou reconciliação. ID e versão do método, entradas, expressão declarativa permitida, unidade de saída, precisão, tolerância e tratamento de ausências. Nenhum código executável fornecido pelo pacote. |
| `evidence.json` | Obrigatório para contexto qualitativo ou restrição de comparabilidade. Ligar evidência, série ou tema, decisão, justificativa e fonte. Um pacote apenas documental não cria observações vazias ou zeros. |
| `README.md` e `CHANGELOG.md` | Obrigatórios. Escopo, limites, instruções de reprodução, atualização e reversão, créditos, responsáveis por função e histórico das decisões. |

Usar versão do contrato para compatibilidade de leitura, versão do pacote para conteúdo e edição da fonte para publicação original. São identificadores distintos. Uma revisão da fonte pode corrigir um ano antigo. Uma edição do atlas fixa o conjunto exato de versões de pacotes e do conversor, além dos resumos de integridade.

**Chaves.** Dentro da versão do pacote, a observação é única por série, edição da fonte, tipo e ID da entidade, intervalo e dimensões declaradas. Em fluxos, incluir origem, destino, fluxo, classificação, revisão e código do produto. Para instalações, usar ID estável e histórico de localização e operador. As séries são registradas por ID global, independentemente do pacote. Impedir duplicação entre pacotes ativos e exigir uma regra explícita de escolha quando houver fontes concorrentes para a mesma vista.

**Compatibilidade.** Novo período compatível gera edição do pacote. Correção preserva a referência substituída e o motivo. Mudança de universo, unidade substantiva ou conceito exige nova série ou definição versionada e declaração de ruptura. Nunca reutilizar ID descontinuado com novo significado. Fixar versão em citações. Uma versão indisponível deve informar a limitação e permitir apenas restauração inequívoca com aviso, conforme [F07](UX-FLOWS.md).

**Contrato piloto D01.** O [dicionário da versão 0.1.0](DATA-PACKAGE-CONTRACT.md) especifica o índice de edição, o registro global, a referência de direitos, as origens e o uso de `source_id`. A decisão 14 foi aprovada, com a versão 0.2.0.

## 3. Casos de pesquisa e recuperação

| Frente | Pergunta que orienta a coleta | Resultado mínimo antes do mapa |
|---|---|---|
| Celulose dissolvente | A conversão preserva unidade, sinalizador e território sem geometria? | Primeiro exemplo fictício de D01. Candidata ao piloto real somente se os direitos forem confirmados. |
| Poliéster, poliamida e celulósicas | O total, filamento, fibra descontínua e fio representam o mesmo universo? Há reciclados? | Testar duas séries indianas de mesmo exercício e abrangência diferente. Manter separadas. Documentar China, Japão, Coreia do Sul e Taiwan. Preservar fibras químicas como agregado. |
| Silício | É possível distinguir metal, ferrossilício, grau eletrônico, grau solar, lâminas e capacidade industrial? | Impedir que um agregado alimente uma métrica específica. Separar capacidade, produção e localização da fábrica. Não inferir controle econômico de uma tonelagem. |
| Origem e cobertura | Qual é a evidência para os 227 casos de origem desconhecida e as 13 mudanças de classificação apontadas na revisão técnica? | Inventário por série com evidência recuperada ou pendência explícita. Reconciliar lã, cânhamo, linho, borracha, cobalto, combustíveis e geração. Verificar em separado as seis derivações de renováveis e sete conversões de algodão. |
| Ensino e comparação | Os países das atividades possuem dados individuais, anos e universos compatíveis? | Documentar ausências nos cinco cards. Priorizar fiação e exportação, refino, intensidade elétrica e renováveis. Para grafite, manganês e níquel, definir o produto industrial antes de buscar volumes. |

A revisão pode concluir que o recorte só admite contexto ou tabela. Registrar as buscas sem êxito e o motivo de bloqueio para evitar que outra pessoa repita o trabalho. Preferir alternativas reutilizáveis sem pedidos individuais de autorização.

## 4. Testes mínimos e resposta a falhas

O CI proposto roda as mesmas verificações locais em ambiente isolado, sem credenciais, chamadas a fontes externas, publicação ou execução de scripts do pacote. Usar o validador da base confiável. Mudanças no validador e nas regras de CI passam por revisão separada. Falhas devem indicar pacote, arquivo, chave, regra e correção sugerida, sem revelar conteúdo restrito. O CI atual continua verificando a demonstração.

| Caso de regressão | Resultado obrigatório |
|---|---|
| Arquivo declarado ausente, digest divergente, ID duplicado, fonte órfã ou período inválido | Recusar a edição antes da geração. Incluir o cenário de perda de todas as camadas minerais. |
| Método ausente na conversão ou derivação, origem desconhecida ou revisão provisória | Recusar transformação sem método antes de normalizar. Preservar origem desconhecida e revisão como dimensões independentes. Atribuição de modelagem exige evidência. |
| Vazio, espaços, zero explícito, valor agregado ou sigiloso | Manter os seis estados da [governança dos dados](DATA-GOVERNANCE.md). Validar código de motivo separado. Zero exige evidência. Valores ausentes ficam nulos e somas sem observações válidas permanecem nulas. |
| Território sem polígono, nome ausente, duas medidas da mesma planta | Preservar tabela sem geometria. Exigir identificação e nome de referência. Não usar coordenadas como identidade nem obter total nacional por soma de plantas. |
| Anos mistos, denominador menor que o numerador, três maiores sem cobertura comprovada | Bloquear operações inválidas. Permitir último dado disponível com período individual visível. Separar ordenação dos reportados de concentração mundial. |
| Direito ausente, restrito, condicional não satisfeito ou metadados conflitantes | Bloquear inclusão no artefato. Verificar também notas, contexto, coordenadas, arquivos auxiliares e HTML final por meio de marcadores fictícios proibidos. |
| Pacote repetido, atualização concorrente, corrupção parcial ou referência retirada | Repetição idêntica não duplica dados. Conteúdo diferente sob a mesma versão falha. Revalidar a base após conflito. Preservar última seleção válida e nunca substituir silenciosamente uma versão citada. |

**Outros achados da revisão técnica.** Três pontos ficam fora da tabela e têm destino próprio:

- A restauração de vista que cai no padrão sem aviso, aceita camada repetida ou mantém território inexistente diverge do [F07](UX-FLOWS.md) e é tratada na #16.
- As auditorias de comparabilidade que usam outra estrutura e hoje não geram linhas são lidas ou recusadas com mensagem desde a [D04](DATA-COMPARABILITY.md).
- A substituição do contexto local pelo global na exibição precisa ser declarada desde a [D04](DATA-COMPARABILITY.md).

**Rastreabilidade.** O relatório por PR separa registros adicionados, corrigidos, retirados e inalterados. Mostra mudanças de cobertura, unidades, estados, países e permissões. Remoção ou quebra metodológica exige justificativa e revisão ampliada. O build usa uma área temporária e só troca a seleção ativa após validação integral. Na reversão, restaurar o índice anterior e repetir os testes de integridade, direitos e vistas.

## 5. Governança para manutenção distribuída

A [governança atual](GOVERNANCE.md) concentra a revisão final no responsável. A matriz abaixo é uma proposta para deliberação. O aceite deste documento, isoladamente, não muda essa regra.

| Mudança | Quem propõe | Quem revisa e decide após delegação |
|---|---|---|
| Atualização de período da mesma fonte, método, cobertura prevista e direitos válidos | Contribuidor ou automação que abre PR | Mantenedor habilitado do domínio, independente do autor, pode aprovar e integrar após CI e conferência da diferença. |
| Novo pacote, fonte, método, queda de cobertura, revisão retroativa ou substituição de série | Contribuidor com nota metodológica | Curadoria do domínio e revisão técnica independentes do autor, por duas pessoas. Revisão de direitos quando houver nova evidência ou alteração de termos. |
| Reversão de rotina para edição já aprovada, ainda autorizada e compatível | Titular ou substituto registra incidente, versão alvo e impacto | Outro mantenedor habilitado e independente autoriza após os testes. Titular ou substituto executa e registra o resultado. Se a reversão exigir redistribuição, aplica-se também a alçada de publicação. Se os direitos forem incertos, bloquear a saída e encaminhar para revisão. |
| Contrato compartilhado, política científica, direitos, regras de revisão ou acesso | Mantenedores por proposta registrada | Instância de governança formalmente designada. Registrar decisão, impacto e transição. Sem delegação, prevalece o responsável atual. |
| Distribuição de edição aprovada | Responsável de edição | Somente após autorização específica. Para autonomia futura, delegar edições rotineiras a uma equipe de publicação com dupla conferência e política explícita. Mudanças de licença seguem decisão própria. |

**Condições para delegar.** Concluir o ensaio da D06. Configurar e conferir a proteção da `main`. Formalizar escopo e revogação em GOVERNANCE.md. Registrar por domínio titular e substituto com acesso verificado, grupo de revisão transversal e pessoas autorizadas a recuperar a administração e a publicação. Não exigir aprovação do fundador no fluxo delegado. Testar regras de revisão, proteção da branch e substituição com as permissões realmente disponíveis. Se a propriedade individual impedir continuidade administrativa, avaliar organização com administração redundante em decisão separada. Não transferir o repositório automaticamente.

**Rotina.** D05 prevê um registro operacional versionado em `maintenance/<pacote>.json`, separado das edições imutáveis. O manifesto inicializa a agenda. A automação consulta o registro vigente na branch principal para identificar equipe, substituto, última verificação, próxima revisão, estado e issue vinculada. Ausência de registro gera alerta. Uma verificação periódica abre ou atualiza uma única issue por pacote vencido. A pessoa de plantão registra na issue a nova edição, ausência de mudança ou impedimento e atualiza o registro por PR de rotina com evidência e próxima data. Sem novidade, só a agenda muda. Testar que a verificação seguinte respeita a nova data, sem alterar o pacote nem duplicar alertas. Após sete dias sem resposta, encaminhar ao substituto e, após mais sete, à curadoria transversal. Esses prazos são propostos. Se faltar revisor independente, sinalizar manutenção pendente e preservar a última edição válida, com aviso de defasagem. Nunca aprovar por silêncio.

**Antes de contribuições externas.** Resolver licença e termos de contribuição, e modelo de acesso. Confirmar onde o conteúdo pode ser armazenado antes de qualquer envio. O Git preserva o histórico, e o que entra neste repositório fica público. Dados sem direito de redistribuição ficam fora de commits, issues, PRs, logs e artefatos. Receber apenas referências e metadados próprios admissíveis.

## 6. Prova de autonomia e definição de pronto

1. Uma pessoa que não redigiu o guia recebe o link do repositório e uma edição sintética. Cria uma nova edição, corrige uma falha proposital e abre o PR sem instruções privadas.
2. Outra pessoa reproduz as verificações e identifica uma mudança de universo incluída no exercício. A revisão exige separação da série. Após correção, a equipe integra em ambiente de teste.
3. Na ausência do titular, o substituto recupera a versão anterior, confere os resumos e reabre uma vista da versão fixada. Um caso de licença revogada deve continuar bloqueado em qualquer reversão.
4. Registrar na issue os PRs, versões, resultados, duração, intervenções externas e pontos de dúvida. Corrigir o guia e repetir o trecho que exigiu ajuda.

**Aceite técnico de D06.** Duas edições reproduzíveis, uma atualização, uma rejeição justificada e uma reversão, sem ajuda privada do fundador. **Aceite de autonomia operacional.** Depois da delegação, completar dois ciclos de rotina com revisão alternada, sem ação obrigatória do fundador, e demonstrar recuperação de acesso e edição por substituto. Medir por domínio a existência de substituto ativo, pacotes vencidos e tempo até a primeira revisão. Se a publicação ainda depender do fundador, registrar autonomia apenas da manutenção.

**Decisões abertas.** Registradas nos itens 16 e 17 das [decisões pendentes](PENDING-DECISIONS.md). A equipe pode iniciar D01 sem nomes definitivos. Nenhum ensaio de autonomia foi executado neste PR.

Documento preparado com assistência de IA para revisão humana. Nenhum valor científico foi adicionado.
