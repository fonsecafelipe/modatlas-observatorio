# Painel "Compartilhar e citar" · #16

24/12/2026 · Issue #16 do repositório anterior · [CIT-02](../../CIT-02.md) · DDR-015

O responsável aprovou o desenho e os textos em 24/12/2026, e no mesmo dia ajustou três deles, que se contradiziam fora da versão publicada. Preparado com assistência do Claude.

## Decisões

- O botão "Compartilhar e citar" abre uma janela. Até 980 px de largura, o rótulo é "Compartilhar", e na comparação pelo celular fica só o ícone.
- A janela traz o link e, abaixo, as citações: esta vista, fontes dos dados, edição dos dados e ModAtlas. Cada item tem o próprio botão de copiar.
- O link sai do estado da vista na tela, com a edição, e não do endereço do navegador. Assim ele não leva a uma edição pedida que ainda não abriu.
- A citação é copiada como texto simples e como texto marcado, para o destaque do título chegar ao editor. Se o navegador recusar, a página seleciona o texto e avisa.
- A data de acesso é a do momento da cópia.
- O endereço na citação é o da própria página, só quando ela está publicada em `https`. No servidor de teste e no arquivo aberto do computador, a citação fica indisponível, e o link traz o aviso de que só abre ali.
- Versão, data de lançamento e DOI vêm do `CITATION.cff`, gravados na página durante o build. Sem `date-released`, vale o ano do copyright.
- Se a vista mudar com a janela aberta, o conteúdo acompanha, e o foco fica no mesmo botão. Voltar do navegador fecha a janela.

## Textos

| Situação | Texto |
|---|---|
| Link da vista | Abre a mesma edição e a mesma vista. |
| Citar, quando há citação para copiar | Formato ABNT, com a data de acesso de hoje. |
| Fontes dos dados | Cite também as fontes. A citação do ModAtlas não as substitui. |
| Dados fictícios | Os dados desta edição são fictícios e não devem ser citados. |
| Nenhum tema no mapa | Escolha um tema para citar a vista e as fontes. |
| Fora da versão publicada | A citação do ModAtlas só aparece na versão publicada. |
| Outro campo ausente | Citação indisponível. Falta: versão do software. |
| Depois de copiar | Copiado |
| Cópia recusada | Não foi possível copiar. Selecione o texto e copie. |
| Arquivo local ou servidor de teste | Este link só abre neste computador. |

## Fora desta entrega

- **Citações da vista, das fontes e da edição.** A janela já as desenha, mas a página só as pede quando a edição informar `state`, na #74. A mesma entrega busca o crédito das fontes no leitor e define os avisos dessa espera.
- **Imagem.** Fica para a #121. Até lá, a janela não a menciona.
