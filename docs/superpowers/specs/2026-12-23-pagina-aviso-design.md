# Página de aviso sem edição (#87)

> **Alterado pela #148, em 24/12/2026.** O índice `data/releases.json`, só com identificadores e datas, continua ao lado da página de aviso. Ele entra antes da página: se a troca falhar entre os dois, a página e os dados continuam na pasta, mas o índice já é o das retiradas. Ver [Página sem edição](../../DATA-MAINTENANCE.md#página-sem-edição).

**Situação:** desenho e texto aprovados pelo responsável em 23/12/2026. Implementado, à espera de revisão e merge.

## Objetivo

Quando todas as edições forem retiradas, o endereço mostra um aviso no lugar do atlas, e os dados saem da pasta de saída.

## Decisões

- O build web decide sozinho. Grava o aviso só quando há retirada registrada e nenhuma edição disponível. Sem retirada registrada, falha como antes. Um comando próprio foi descartado, porque esquecê-lo deixaria a página antiga no ar.
- Um arquivo só, sem mapa, dados, scripts, fontes embutidas ou links. O texto está em [DATA-MAINTENANCE.md](../../DATA-MAINTENANCE.md#página-sem-edição).
- Identificador, data e DOI. O motivo e o responsável pela retirada não chegam ao módulo que escreve a página.
- Várias edições saem em lista, da retirada mais recente para a mais antiga.
- O aviso entra antes, e os dados saem depois. Uma falha na troca preserva tudo. Um arquivo preso não impede a saída dos demais: o aviso fica no lugar, o comando acusa o erro, e repetir o build conclui.
- Valem a trava e as recusas da saída web: arquivo desconhecido ou link em `data/` impede a gravação.
- A barreira não muda e continua a recusar um atlas sem edição. O aviso não passa por ela, porque não leva componente com direitos a conferir. O módulo valida identificador, data e DOI.

## Fora desta entrega

- Ligar o build às edições de `packages/`. Os DOIs precisam vir de `dois.json`, que guarda também os de edições sem pasta.
- Publicar. O build só grava em `dist/web/`.
