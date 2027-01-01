# Endereço com a edição (#16)

**Situação:** desenho e textos aprovados pelo responsável em 24/12/2026. Implementado, com a ligação à página.

## Objetivo

Um link compartilhado abre a mesma edição que estava na tela. Nenhum link abre uma edição diferente da pedida sem ação de quem lê.

## Decisões

- **Com tema aberto,** o endereço traz `release`, antes de `layers`. No mapa neutro ele fica de fora, para quem salvar a página inicial abrir sempre a edição ativa.
- **Sem `release`,** a página abre a edição ativa e completa o endereço. Os cards de Aprender abrem na edição que já estiver na tela.
- **Edição desconhecida ou retirada:** nada abre no lugar. A página mostra o aviso e o botão "Abrir a edição atual".
- **Falha de rede:** só "Tentar novamente", porque a edição pedida pode estar disponível. Isso altera a [CIT-02](../../CIT-02.md#abrir-um-link), que previa também o botão da edição atual.
- **Camada ou etapa que falta na edição:** o resto abre, e o aviso diz qual faltou.
- **HTML portátil:** as mesmas regras, com a única edição que carrega, identificada por `catalog.version`.
- **Botão Voltar:** hoje ele pode mudar o endereço sem mudar a vista ou o espaço, conforme o passo do histórico. A correção entrou na ligação.

## Textos

| Situação | Texto |
|---|---|
| Desconhecida | A edição [nome] não foi encontrada. |
| Retirada | A edição [nome] foi retirada em [data]. |
| Botão | Abrir a edição atual |
| Camada ausente | Link aberto em parte. Não está nesta edição: [tema, etapa]. |

O nome só aparece quando tem a forma de um identificador de edição, com até 64 caracteres. Fora disso o aviso diz "A edição pedida no link". Isso impede marcação e texto com espaços, mas não palavras ligadas por hífen.

## Partes

| Parte | Arquivo | Situação |
|---|---|---|
| Escrita de `release` | `src/state.mjs` | Feita |
| Edição pedida, camadas ausentes e avisos, sem acesso à página | `src/view-address.mjs` | Feita |
| Abrir a edição pedida, completar o endereço, botão e Voltar | `src/ui/web-view.mjs`, `store.mjs`, `main.mjs`, `catalog.mjs`, `edition.mjs` e `APP_MODULES` | Feita |

## Como a ligação resolve

- **Comparação do tema certo.** `restoreView` só restaura a comparação quando o primeiro tema do link está na edição.
- **Data da retirada.** `web-view.mjs` monta o aviso com o erro original do leitor, que traz a data.
- **Lista completa de temas.** Vem de `known`, em `store.mjs`. No portátil só existe a lista da própria edição, e o aviso fica no texto genérico.
- **Nada recuperado.** Continua a mensagem "Não foi possível recuperar a vista. Escolha um tema."
- **Escolha de quem lê.** Depois do aviso, cancelar ou escolher um tema não abre outra edição, também no portátil. Só o botão abre. Voltar ou Avançar para um endereço sem edição abre a ativa, como qualquer endereço sem ela.
- **Troca de edição na mesma página.** A que está na tela só sai quando a outra chega. Nesse momento a vista, as fichas, Desfazer e a investigação guardada são limpos, como na retirada (#142).
- **Voltar e Avançar.** Quando a consulta do endereço muda, a página restaura a vista e o espaço dele, e o botão de retomar a investigação some, porque o histórico já leva até ela.
- **Testes.** `web-view.mjs`, `store.mjs`, `catalog.mjs` e `view-address.mjs` têm testes próprios. O que está em `main.mjs` depende do navegador e foi conferido nele, sem teste automático.

## Fora desta entrega

As citações e o painel "Compartilhar e citar". Nenhuma edição é autorizada.
