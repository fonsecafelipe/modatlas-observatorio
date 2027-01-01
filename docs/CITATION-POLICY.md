# Versões, citação e DOI · CIT-01

22/12/2026 · Issue #10 do repositório anterior · [Licenciamento](licensing/LICENSING.md) · [Plano de engenharia](DATA-ENGINEERING.md) · [Decisões pendentes](PENDING-DECISIONS.md)

Política aprovada pelo responsável em 23/12/2026 (decisão 27), preparada com assistência de IA. **A release 1.0.0 e os dois primeiros depósitos saíram em 01/01/2027.** Cada novo depósito ou release pede autorização expressa. A aplicação depende da #8 e da #9.

## Autoria

**Decisão 7, aprovada em 22/12/2026.** A forma de citação é "Felipe Fonseca", com ORCID [0000-0003-2130-9739](https://orcid.org/0000-0003-2130-9739). Vale para a página, `CITATION.cff` e Zenodo. Na ABNT, a entrada é `FONSECA, Felipe`. O nome completo, Felipe Fonseca da Silva, continua nos documentos de governança, para identificar o responsável pelas decisões. O subtítulo é "Observatório para ensino e pesquisa em Moda".

## O que recebe versão

São quatro identificadores independentes. Uma citação científica precisa dos três primeiros.

| Objeto | Identificador | Quando muda |
|---|---|---|
| Software | Versão semântica, com tag `v0.2.0` e commit | Código, interface ou textos |
| Edição do atlas | `release_id` do [índice de edição](DATA-PACKAGE-CONTRACT.md) | Qualquer mudança em pacote, conversor ou seleção de camadas |
| Edição da fonte | `edition_id` em [source-editions.json](licensing/source-editions.json) | Nova publicação pela fonte |
| Contrato de pacotes | `contract_version` | Formato dos arquivos |

### Software

| Mudança | Versão |
|---|---|
| Correção que não altera leitura, URL nem saída | Correção: 0.1.0 para 0.1.1 |
| Recurso novo, com URLs antigas funcionando | Menor: 0.1.1 para 0.2.0 |
| URL compartilhada deixa de abrir a mesma vista, ou formato de exportação muda | Maior, a partir da 1.0.0. Antes dela, menor, com aviso no changelog |

A 1.0.0 fica reservada para a primeira edição científica publicada. Em 31/12/2026, o responsável decidiu que a primeira edição aberta sai como 1.0.0, então o marco é a publicação aberta: a edição no endereço privado segue em 0.1.0. O `CITATION.cff` e o `package.json` só mudam na versão da abertura.

### Dados

- **Nova edição do pacote** a cada valor, unidade, cobertura, método ou crédito alterado. O relatório de diferenças acompanha a edição.
- **Nova série**, e não nova edição, quando muda o conceito, o universo ou a unidade de forma substantiva.
- **Edição publicada nunca é regravada.** Um erro gera edição corrigida, com o motivo, e a anterior fica marcada.
- **Retirada por direitos.** A edição deixa de ser servida, e a página dela informa a retirada e a data. O identificador não é reutilizado.

## O que cada citação contém

As formas entre colchetes são campos a preencher. O DOI só entra depois de reservado no depósito.

**Software**

> FONSECA, Felipe. ModAtlas: observatório para ensino e pesquisa em Moda. Versão [x.y.z]. São Paulo, [ano]. Software. DOI: [DOI da versão]. Disponível em: [URL]. Acesso em: [data].

**Edição dos dados**

> FONSECA, Felipe. ModAtlas: edição de dados [release_id]. São Paulo, [ano]. Conjunto de dados. DOI: [DOI da versão]. Disponível em: [URL]. Acesso em: [data].

**Vista do mapa**

> FONSECA, Felipe. [Tema]: [indicador] ([unidade]), [período]. São Paulo: ModAtlas, [ano da edição de dados]. 1 mapa, color. Edição de dados [release_id], versão [x.y.z]. Fonte dos dados: [crédito da fonte e edição]. Disponível em: [URL completa da vista]. Acesso em: [data].

Conforme a vista, o texto acrescenta:

- **Dois indicadores do mesmo tema:** separados por ponto e vírgula, cada um com unidade e período.
- **Dois temas:** os nomes juntos no título, e cada indicador precedido do seu, como em "Lítio e cobalto: lítio, mineração (t), 2025; cobalto, mineração (t), 2025".
- **Escala relativa:** depois do período da camada.
- **Comparação:** "2 mapas, color. Comparação de etapas."
- **País:** "País selecionado: [nome]", antes da edição de dados.
- **Nota do indicador:** o texto comum da fonte sai uma vez, seguido das notas dos indicadores na vista ([contrato](DATA-PACKAGE-CONTRACT.md#versão-040--nota-do-indicador)).
- **Mais de um crédito:** "Fontes dos dados", separados por ponto e vírgula.

O responsável aprovou os modelos em 24/12/2026, com base na ABNT NBR 6023:2025:

| Citação | Seções | O que decidem |
|---|---|---|
| Software e dados | 7.20 | Editora não é elemento essencial, por isso não há `[s. n.]`. A norma não traz modelo próprio para conjunto de dados |
| Software ainda não lançado | 8.6.1.1 | Ano do copyright, como `c2026`. Com o lançamento, só o ano |
| Vista | 7.17 e 7.18 | Documento cartográfico: autor, título, local, editora, data e descrição física. Escala só quando existe. A comparação tem 2 mapas |
| Todas | 6.7 e 8.2 | O destaque é só do título, sem o subtítulo |

**Regras**

1. A citação do atlas não substitui a da fonte. Quem usa um valor cita também a fonte e a edição dela.
2. A vista registra camadas, filtros, período, escala e país selecionado. Dois recortes diferentes não podem gerar a mesma citação.
3. A demonstração nunca gera citação científica. A página mostra o aviso de dados fictícios no lugar.
4. Se a edição citada não estiver disponível, a página informa isso e não abre outra no lugar.
5. A citação usa o DOI da versão. O DOI conceitual serve para mencionar o projeto como um todo.

## Formatação das citações · decisão 12

Felipe Fonseca da Silva decidiu em 24/12/2026 gerar as citações com um módulo próprio, só em ABNT nesta etapa. A decisão substitui a de 23/12/2026, que previa uma biblioteca CSL. O módulo é `src/citation.mjs` (#16).

- **Motivo.** A biblioteca candidata, [citeproc-js](https://github.com/Juris-M/citeproc-js), tem 972 KB, e a página web, 866 KB. Compactada, somaria 192 KB aos 352 KB atuais (medição de 24/12/2026). O estilo ABNT disponível declara seguir a NBR 6023:**2002** e precisaria de adaptação.
- **Outros estilos.** Os campos de software, dados e vista saem também com os nomes do CSL-JSON. Uma biblioteca pode entrar depois. A citeproc-js é oferecida sob CPAL ou AGPL 3.0 ou posterior, e os estilos do [repositório CSL](https://github.com/citation-style-language/styles), sob CC BY-SA 3.0, com menção ao projeto.
- **Unidade.** A citação da vista traz a unidade de cada indicador, como pede a #16.
- **Local.** São Paulo, por decisão do responsável em 24/12/2026.

## Metadados

[CITATION.cff](../CITATION.cff) descreve só o software. O arquivo é válido no esquema 1.2.0 (`cffconvert --validate`, 22/12/2026), e um teste exige que a versão coincida com a de `package.json`.

| Campo | Situação | Preencher |
|---|---|---|
| `authors` | Preenchido, com ORCID | Nada |
| `version` | 1.0.0, na versão da abertura | Na preparação de cada release |
| `date-released` | 01/01/2027, dia da abertura e da release | A cada release |
| `license` | AGPL-3.0-only | Nada |
| `doi` | Preenchido, com o DOI reservado em 31/12/2026 | Nada |

Cada edição de dados terá metadados próprios, com título, autoria, versão, data, descrição, licença por componente, fontes usadas e relação com a versão do software.

## Antes da release · 31/12/2026

> Registro anterior à abertura. Em 01/01/2027, o responsável publicou os depósitos do [software](https://doi.org/10.5281/zenodo.25842007) e dos [dados](https://doi.org/10.5281/zenodo.25842570) e autorizou a [release 1.0.0](https://github.com/fonsecafelipe/modatlas-observatorio/releases/tag/v1.0.0).

O responsável criou a conta no Zenodo e reservou os dois DOIs em 31/12/2026.

**Situação.** O `CITATION.cff` tem autoria com ORCID, versão igual à do `package.json` e licença. A última validação registrada contra o esquema é de 24/12/2026 (#159), e a frase de `message` mudou em 30/12/2026, então falta validar de novo. **Na versão da abertura** ele passa a 1.0.0, com `url`, `abstract` e `keywords`. Como o arquivo entra nos resumos da página, essa versão pede nova autorização. O `doi` já traz o número reservado, e `date-released`, o dia da abertura, 01/01/2027. O `url`, o `abstract` e as `keywords` não mudam nada visível na página. A versão muda a citação do software, a citação da vista e o rodapé da imagem exportada. O `package.json` acompanha a versão e não entra na página.

Na prévia local, a página ainda não gera a citação do ModAtlas nem a da edição, porque falta o endereço público.

| O que falta | Depende de |
|---|---|
| Endereço na citação e na página. O `url` já está no `CITATION.cff` | `https://modatlas.duckdns.org/`, escolhido pelo responsável em 31/12/2026 (#47). O nome aponta para o servidor, mas a página ainda não responde nele | 
| `version` 1.0.0, `url`, `abstract` e `keywords` | Preparados na branch da abertura em 31/12/2026. O responsável aceitou o resumo e as palavras-chave no mesmo dia |
| DOI do software e dos dados | Reservados e registrados em 31/12/2026. Publicar os depósitos pede autorização própria |

Como o arquivo entra nos resumos da página, preencher `date-released` ou o DOI depois de autorizada a versão da abertura pede outra autorização.

### Os dois DOIs

Reservados pelo responsável em 31/12/2026, em rascunho, sem publicação. O endereço deles em `doi.org` só abre depois que os depósitos forem publicados. Os números entram sem `https://doi.org/`.

| Registro | DOI | Lugar |
|---|---|---|
| Software | 10.5281/zenodo.25842007 | `doi`, no [CITATION.cff](../CITATION.cff). A montagem não lê `identifiers` |
| Edição `eletricidade-2025-algodao-2025-26` | 10.5281/zenodo.25842570 | [packages/dois.json](../packages/dois.json), fora da pasta da edição |

Os dois números entram na página, e trocá-los pede nova autorização. Em `packages/dois.json`, `reference` aponta até a abertura para a #10 deste repositório, e `registered_on` traz o dia da reserva. Os dois são conferidos no dia, pelo [roteiro da abertura](licensing/ABERTURA.md#roteiro-do-dia), e não entram na página nem nos resumos da autorização. `tests/citation.test.mjs` confere cada número no seu lugar. Em `localhost` a citação não aparece, porque depende do endereço público.

### Metadados da edição de dados (rascunho)

| Campo | Valor proposto |
|---|---|
| Título | ModAtlas: edição de dados eletricidade-2025-algodao-2025-26 |
| Autoria | Felipe Fonseca, ORCID 0000-0003-2130-9739 |
| Versão | `eletricidade-2025-algodao-2025-26` |
| Data | A da autorização da edição |
| Descrição | Indicadores nacionais de eletricidade em 2025, da Ember (geração, intensidade de carbono e participação de renováveis), e produção agrícola e consumo industrial de algodão na safra 2025/26, do USDA, associados à geometria do ModAtlas. Os valores de algodão são estimativas sujeitas a revisão |
| Licença dos valores | CC BY 4.0, nas duas fontes, com os créditos dos pacotes |
| Outros componentes | Os pacotes não levam nomes do Unicode CLDR nem geometria. Se o registro levar a página, entram os nomes (Unicode-3.0), a geometria do Natural Earth (domínio público), os textos próprios (CC BY-NC-SA 4.0), o código e os ícones (AGPL-3.0-only) e as fontes tipográficas (OFL 1.1 e Ubuntu Font Licence 1.0) |
| Fontes | Ember, Yearly Electricity Data, 01/12/2026. USDA, Cotton: World Markets and Trade, dezembro de 2026 |
| Software relacionado | Versão e commit com que a edição foi montada |

Falta decidir, no depósito, quais arquivos compõem o registro de dados.

## Depósito no Zenodo

**Usar depósito manual, em dois registros.** Um guarda o software, o outro guarda a edição de dados, ligados entre si por metadados. O depósito automático a partir do GitHub fica descartado nesta fase, porque só alcança repositório público e arquiva o repositório inteiro a cada release, sem a seleção por componente que a barreira de publicação exige.

1. Confirmar licença, avisos, autorização da edição e destino.
2. Criar o rascunho e [reservar o DOI](https://help.zenodo.org/docs/deposit/describe-records/reserve-doi/).
3. Gravar o DOI em `CITATION.cff` e na página, gerar os arquivos finais e registrar os hashes. O DOI altera o HTML, então a autorização precisa ser dada sobre esses hashes finais.
4. Enviar só os arquivos autorizados. Conferir na prévia o título, a autoria, a licença, os créditos e as relações.
5. Obter o aceite do responsável. Publicar é irreversível na prática, porque o registro permanece mesmo após a retirada dos arquivos.
6. Criar a tag no commit correspondente e conferir que os hashes do depósito coincidem.
7. Na edição seguinte, usar [nova versão](https://help.zenodo.org/docs/deposit/manage-versions/) do mesmo registro.

Se só o software puder ser depositado, a citação dos dados sai sem DOI e com `release_id`, URL e data. O DOI do software não identifica os dados.

## Aceite de uma release

- [ ] Licença decidida e avisos conferidos (#9).
- [ ] Nenhuma camada com direito pendente ou restrito (#7 e #8).
- [ ] Testes, build e validação dos pacotes aprovados no commit da tag.
- [ ] `CITATION.cff`, `package.json`, changelog e tag com a mesma versão.
- [ ] Citação de software, dados e vista testada na página.
- [ ] Reversão e retirada ensaiadas.
- [ ] Autorização expressa, com versão, destino e hashes.

## Escolhas aprovadas

| Escolha | Decisão |
|---|---|
| Dois registros ou um | Dois, com licenças e ritmos independentes |
| Marco da 1.0.0 | Primeira edição científica publicada |
| Formatação das citações (decisão 12) | [Módulo próprio, em ABNT](#formatação-das-citações--decisão-12) |
