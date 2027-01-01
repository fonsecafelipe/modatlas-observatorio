# Cache por edição na saída web (#88)

**Situação:** desenho aprovado pelo responsável em 23/12/2026. Implementado, à espera de revisão e merge.

## Decisões

- **Índice sempre consultado.** Cada leitura confere na rede se a edição ainda vale. Sem o índice não há leitura, mesmo com tudo guardado. O mapa aberto, Desfazer e a escolha do mesmo tema logo depois de Limpar não dependem disso, porque os valores da última vista continuam na página ([#87](2026-12-23-ligacao-web-design.md)). Se a edição for retirada nesse intervalo, eles aparecem até a próxima leitura. Quando ela responde que a edição foi retirada, a página mostra o aviso e tira os dados da tela e da memória (#142 do repositório anterior).
- **Memória por conteúdo.** Os arquivos conferidos ficam na memória enquanto a página está aberta. Edição, nome e resumo identificam cada um. Edição retirada ou fora do índice perde os seus na leitura seguinte. O limite é de 8 MiB, e sai primeiro o que está há mais tempo sem uso.
- **Entre visitas, o cache do navegador.** O endereço leva o resumo do arquivo, com validade de 1 dia. Uma cópia que não confere é baixada de novo uma vez, antes de `INTEGRITY`.
- **Cancelamento.** Cancelar ou trocar de tema interrompe a transferência dos valores. Cancelar interrompe também a abertura da edição, que um tema escolhido durante a espera aproveita.
- **Sem armazenamento próprio no navegador.** Guardaria dados no aparelho por mais tempo e exigiria código para apagá-los. O uso sem rede é do portátil (#92).
- Guardam-se os arquivos, e não o resultado de cada seleção. A conversão é refeita a cada leitura, e o contrato previa a seleção na chave só para guardar resultados.

## Peças

- `src/data-reader.mjs`: vigência, conferência, nova tentativa e cancelamento. O cache é opcional, em `store`.
- `src/web-entry.mjs`: a memória (`createStore`), os endereços e o uso do cache do navegador.
- `src/ui/view-read.mjs` e `src/ui/web-view.mjs`: o cancelamento da leitura e o da abertura.
- `scripts/serve.mjs`: validade de 1 dia só para o endereço com resumo.
- `scripts/measure-cache.mjs`: pedidos em duas visitas e projeção com todos os territórios.

## Limites

- Uma cópia de edição retirada pode ficar no cache do navegador da pessoa. A página não a mostra, mas a validade não garante que o arquivo seja apagado do aparelho.
- A hospedagem precisa repetir a configuração do servidor local ([contrato](../../DATA-READ-CONTRACT.md#cache)).
- Dividir os arquivos por período não foi preciso ([medição](../../WEB-LEITURA.md#pedidos-e-cache-por-edição)). O cenário de fluxos fica para quando existirem na página.
