# Ligação da página web aos dados (#87)

**Situação:** desenho aprovado pelo responsável em 23/12/2026. Implementado e incorporado no PR 135 do repositório anterior. Página aceita pelo responsável em 23/12/2026, com o ajuste dos cartões em janela baixa.

## Decisões

- A página abre no mapa neutro. O leitor busca a edição ativa, e Temas mostra só o que ela oferece, com nome, unidade e período do catálogo.
- Ao escolher um tema, a vista atual continua, com o próprio nome. A troca acontece quando tudo chega. Duas camadas, ou as duas etapas de uma comparação, vêm em uma única leitura.
- Na falha (V6), a vista anterior ou o mapa neutro fica. O aviso traz o motivo, **Tentar novamente** e **Cancelar**. O endereço só muda quando a leitura dá certo ou quando a pessoa cancela um link que não abriu.
- Edição retirada mostra a data. Nenhuma outra edição entra no lugar. Por decisão do responsável em 24/12/2026 (#142), ela também sai da tela: o mapa volta ao neutro, Temas fica sem camadas, os cards de Aprender ficam para leitura, e a página descarta os valores, inclusive os de Desfazer. O aviso traz só o motivo e a data, porque não há o que tentar de novo. Quando a retirada é descoberta na abertura da página, sem nada na tela, **Tentar novamente** continua. Quando a única edição é retirada pela publicação, o índice das retiradas continua ao lado da página de aviso, e a página aberta trata o caso do mesmo modo (#148).
- Um pedido novo substitui o anterior, e resposta atrasada não altera nada. País e escala mudados durante a espera valem para a vista que chega.
- Só as etapas da vista ficam com valores, para a ficha de um país não depender do que foi aberto antes. Limpar mantém os da última vista, e Desfazer funciona sem rede.
- O aviso de carregamento espera 250 ms, para não piscar. Carregamento, falha e conclusão são anunciados sem mover o foco. Se o botão focado sumir na troca, o foco vai para Explorar.
- O que a pessoa abriu durante a espera (Temas, Tabela, um diálogo) continua aberto.
- Um card de Aprender só abre o mapa quando a página tem todas as etapas dele. Fora disso, mostrava "Mapa indisponível nesta edição.". Desde 31/12/2026, mostra "Em preparação" ([#13](2026-12-30-cards-abertura-design.md)).
- A demonstração completa e o portátil seguem com os valores embutidos e sem espera.

## Peças

- `src/ui/web-view.mjs`: pedido vigente, nova tentativa e cancelamento, sem acesso à página.
- `src/ui/store.mjs`: oferta da edição e etapas lidas.
- `src/ui/main.mjs`: avisos e troca da vista.

## Fora desta entrega

- Escolher a edição pelo endereço e mostrar o crédito pronto da fonte na ficha dependem da #16.
- Detalhes nacionais, contexto global e instalações não são pedidos ao leitor. O piloto só oferece camadas.
- Com a ficha do país ou Temas aberto, o aviso de falha fica por baixo até a pessoa fechar.
- Cache fica na #88, e a página de aviso sem edição, com a frente E.
