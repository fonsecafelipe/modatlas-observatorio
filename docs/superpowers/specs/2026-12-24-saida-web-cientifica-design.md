# Saída web para edição científica autorizada (#74)

24/12/2026. Desenho aprovado pelo responsável. Escrito com assistência do Claude.

## Objetivo

A barreira web já conferia uma edição científica, mas `buildArtifacts` recusava todo pacote que não fosse fictício, e `publishSite` não recebia as autorizações. Esta mudança liga as três partes e grava no catálogo o estado da edição.

## Desenho

- **Pedido expresso.** `buildArtifacts` só aceita pacote científico com `scientific: true`. `publishSite` faz o pedido quando a página não é a da demonstração.
- **Nada misturado.** É recusada a edição com pacotes dos dois estados e a saída com edições dos dois estados. Edição retirada não conta, porque dela só sai a data.
- **Estado no catálogo.** `data.state` é `synthetic` ou `scientific`, como no manifesto. O leitor já devolve `data` inteiro.
- **Barreira.** `STATE` recusa a edição cujo estado contradiz `demo_only` da página.
- **Leitura.** A página informa o próprio estado ao leitor, que recusa edição do outro estado com `INTEGRITY`. Sem isso, uma gravação interrompida ou uma aba antiga mostraria dado sob o aviso errado. Achado da revisão cega.
- **Autorização.** `publishSite` repassa a política à barreira. `prepareWebAuthorization` devolve, sem gravar, os resumos e os direitos empregados que o responsável confere antes de autorizar.
- **Retirada.** A página de aviso não pede autorização nem política, porque pode ser urgente e não leva dados.
- **Fonte coerente.** Edição científica com endereço `.invalid`, reservado a exemplos, é recusada na barreira, por sugestão da frente A.
- **Crédito.** O dos componentes compartilhados já é montado por `publishSite`, desde o #158.

## Limites

- Não há comando que gere a página de uma edição real. Ele depende dos títulos e textos dela, da frente D.
- A ligação da citação de dados no painel fica com as frentes C e D.
- Nenhuma edição foi autorizada. Desde o #158, os componentes compartilhados estão liberados, e a autorização do responsável passa a ser o que falta na barreira para uma edição com fontes abertas.
- A frente E alterou `src/publication-gate.mjs`, com conferência da frente A antes do merge.
