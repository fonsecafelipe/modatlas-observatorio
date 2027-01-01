# Categoria não comercial (#8) · plano de implementação

> **Para quem executar:** use superpowers:executing-plans, tarefa por tarefa. Marque as caixas ao concluir.

**Objetivo:** fazer a barreira, o validador e a montagem web reconhecerem a categoria não comercial, sem liberar fonte alguma.

**Arquitetura:** um predicado único, `noncommercial`, em `src/package-release.mjs`. `usable` não muda, e a categoria só passa onde houver pedido expresso. O uso (`open` ou `noncommercial`) é calculado na montagem e refeito na barreira.

**Tecnologia:** Node 22, `node --test`, JSON Schema pelo PowerShell 7. Sem dependência nova.

**Desenho:** [2026-12-24-categoria-nao-comercial-design.md](../specs/2026-12-24-categoria-nao-comercial-design.md), aprovado em 25/12/2026.

**Situação em 30/12/2026:** plano escrito pela leitura da `main` em `c04be66`. A frente A leu as tarefas 1, 2 e 4 no mesmo dia, e as correções dela estão incluídas. As tarefas 1 a 6 foram implementadas na branch em 29/12/2026. As linhas de autorização da D (`lineErrors` e `isAuthorized`) foram ajustadas depois do PR 173. O responsável autorizou a mudança do `ci.yml` em 29/12/2026, só na branch, e ela foi feita com um teste que executa o trecho. O M1 foi aceito em 30/12/2026, e a `main` em `276e0f2` foi juntada. Falta o PR, com o sim do responsável. As correções da revisão cega estão só no código: remoção da edição mista, coordenada não comercial com valores abertos, registro não usado, nomes repetidos e edição ativa.

**Diferença em relação ao código abaixo:** na montagem, o uso é calculado dos direitos que saem nos metadados. A versão deste plano dava `open` a uma oferta sem ponto visível que declara a mesma fonte de coordenadas de outra, e a barreira recusava a edição. Escrito com assistência do Claude.

---

## Condições

- Nada entra na `main` antes do aceite do M1 (#74): as tarefas 3 e 4 mudam a barreira e o catálogo.
- Mudar `.github/workflows/ci.yml` (tarefa 5) pede autorização do responsável.
- A frente A confere as tarefas 1, 2 e 4 antes do PR.
- `npm run validate` e `npm test` rodam em sequência, nunca juntos na mesma pasta.

## O que a leitura do código acrescenta ao desenho

1. **A edição da Ember precisará de nova autorização.** `data.use` muda o `catalog.json`, e a autorização do M1 fixa o resumo dele. A página publicada no M1 continua no ar, mas `npm run edition -- build` recusará a edição até a nova autorização. O mesmo ocorre com qualquer mudança de página do M2. Convém autorizar uma vez só, com as mudanças da rodada 6 juntas. A página de aviso de retirada não depende de autorização e continua disponível.
2. **`revokedSince` não olharia a categoria.** Hoje ela só compara direitos `verified_open`. Sem ajuste, a perda da adaptação em fonte não comercial não apareceria como revogação ao restaurar. A tarefa 1 corrige.
3. **Cópia de pacote com versão anterior.** O validador recusa versão sem edição que a cite (`UNREFERENCED`) e exige a versão anterior quando o manifesto a declara (`HISTORY`). Uma cópia do `ember-eletricidade` 1.0.0 passa, porque ela não tem anterior. A partir da segunda versão, a pasta não comercial precisará de uma exceção para as anteriores copiadas. Fica na segunda entrega.

## Recorte proposto

Não há fonte pronta para a categoria: a EPE espera confirmação por escrito, e a página web ainda não lê detalhes nacionais.

| Entrega | Conteúdo | Quando |
|---|---|---|
| Primeira, este plano | Estado novo, esquema, validador da pasta, montagem, barreira, autorização, imutabilidade e CI | Rodada 6 |
| Segunda | Comando `--noncommercial`, cópia de pacotes com versões anteriores, agenda `maintenance/nao-comercial/`, `scripts/edition.mjs` lendo as duas pastas e aviso na página (C) | Quando uma fonte cumprir a regra, antes do primeiro pacote |
| Portátil e imagem | `catalog.use` e aviso no arquivo e no rodapé | Na #92 e na #121. Até lá, o portátil recusa a categoria |

A pasta `packages-nao-comercial/` não é criada na primeira entrega.

**Limite conhecido, a resolver antes do primeiro pacote (achado da frente A em `ba0c7c8`):** o CI e `validate:packages` procuram a pasta pelo nome exato. Uma ligação quebrada com esse nome ou uma pasta com outra combinação de maiúsculas, como `Packages-Nao-Comercial`, não é conferida no Linux. A correção é listar a raiz e recusar toda entrada que, em minúsculas, tenha esse nome sem ser uma pasta comum com o nome exato. No `ci.yml`, pede nova autorização do responsável.

## Arquivos

| Arquivo | Mudança |
|---|---|
| `src/package-release.mjs` | `noncommercial`, `useOf`, opção em `blockedComponents` |
| `src/package-store.mjs` | `revokedSince` |
| `schemas/packages/0.4.0/rights.schema.json` | Novo. Cópia do 0.1.0 com o estado novo |
| `src/package-validation.mjs` | Opção `allowNoncommercial` |
| `src/scientific-packages.mjs` | `checkNoncommercialPackages` |
| `scripts/validate-packages.mjs` | Confere a pasta nova, se existir |
| `scripts/edition.mjs`, `tests/publication-gate.test.mjs` | Campo `use` na linha de autorização, com a D |
| `src/data-artifacts.mjs` | Pedido expresso e `use` |
| `src/publication-gate.mjs` | Regra `USE` e autorização |
| `src/package-immutability.mjs`, `.gitattributes`, `.github/workflows/ci.yml` | Pasta nova |
| `tests/noncommercial.test.mjs` | Novo |
| `docs/licensing/CURATION.md`, `docs/DATA-GOVERNANCE.md`, `docs/DATA-VALIDATION.md`, `docs/DATA-READ-CONTRACT.md`, `CHANGELOG.md` | Regra e código `USE` |

---

### Tarefa 1: predicado e uso

- [ ] **Teste que falha.** Criar `tests/noncommercial.test.mjs`:

```js
// #8: categoria não comercial. Fontes, licenças e valores são fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openRights } from '../fixtures/pilot-ember.mjs';
import { blockedComponents, noncommercial, usable, useOf } from '../src/package-release.mjs';
import { revokedSince } from '../src/package-store.mjs';

const [OPEN] = openRights();
const NC = { ...OPEN, estado: 'verified_noncommercial', commercial_use_allowed: false };
const source = { source_id: NC.source_id, edition_id: NC.edition_id, rights: [{ component: 'values', rights_id: NC.id }] };
const STATES = ['verified_open', 'verified_noncommercial', 'verified_conditional', 'reference_only', 'pending_review', 'restricted', 'incompatible'];
const FLAGS = [true, false, 'conditional', null];

test('só a combinação exata entra em cada categoria', () => {
  for (const estado of STATES) for (const r of FLAGS) for (const c of FLAGS) for (const d of FLAGS) {
    const x = { ...OPEN, estado, redistribution_allowed: r, commercial_use_allowed: c, derivatives_allowed: d }, at = JSON.stringify([estado, r, c, d]);
    assert.equal(usable(x), estado === 'verified_open' && r === true && c === true && d === true, at);
    assert.equal(noncommercial(x), estado === 'verified_noncommercial' && r === true && c === false && d === true, at);
  }
});

test('evidência incompleta, NC-SA, NC-ND, componente da página e textos do ModAtlas ficam fora', () => {
  for (const change of [{ license_id: null }, { license_url: null }, { evidence_url: ' ' }, { verified_at: null }, { attribution_required: null },
    ...['CC-BY-NC-SA-4.0', 'Attribution-NonCommercial-ShareAlike 4.0', 'Atribuição-NãoComercial-CompartilhaIgual', 'CC-BY-NC-ND-4.0',
      'Attribution-NonCommercial-NoDerivatives 4.0', 'Atribuição-SemDerivações'].map(license_id => ({ license_id })),
    { license_url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/' }, { license_url: 'endereço inválido' },
    { license_url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' },
    { component: 'geometry' }, { component: 'icons' }, { component: 'code' }, { component: 'font' }, { component: 'editorial' }, { source_id: 'modatlas' }])
    assert.equal(noncommercial({ ...NC, ...change }), false, JSON.stringify(change));
});

test('sem pedido expresso, a categoria continua bloqueada', () => {
  for (const options of [undefined, {}, { allowNoncommercial: false }, { allowNoncommercial: 1 }]) assert.equal(blockedComponents([source], [NC], options).length, 1);
  assert.deepEqual(blockedComponents([source], [NC], { allowNoncommercial: true }), []);
  assert.deepEqual([useOf([OPEN]), useOf([OPEN, NC])], ['open', 'noncommercial']);
});

test('perda de permissão depois do corte é revogação nas duas categorias', () => {
  const id = `${NC.source_id}/${NC.edition_id}/values`;
  assert.deepEqual(revokedSince([NC], [NC]), []);
  assert.deepEqual(revokedSince([NC], [OPEN]), []);
  assert.deepEqual(revokedSince([OPEN], [NC]), [id]);
  assert.deepEqual(revokedSince([NC], [{ ...NC, derivatives_allowed: false }]), [id]);
  assert.deepEqual(revokedSince([NC], [{ ...NC, estado: 'restricted' }]), [id]);
});

test('nenhum registro oficial usa a categoria', () => {
  const official = JSON.parse(readFileSync(new URL('../docs/licensing/component-rights.json', import.meta.url), 'utf8'));
  assert.deepEqual(official.filter(r => noncommercial(r) || r.estado === 'verified_noncommercial'), []);
  // A regra das fontes abertas, escrita de novo aqui: abrir ou revogar uma fonte não pede conserto do teste.
  const open = r => r.estado === 'verified_open' && r.redistribution_allowed === true && r.commercial_use_allowed === true && r.derivatives_allowed === true;
  assert.deepEqual(official.filter(usable), official.filter(open));
});
```

- [ ] **Conferir a falha:** `node --test tests/noncommercial.test.mjs`. Esperado: `noncommercial` não exportado.
- [ ] **Implementar** em `src/package-release.mjs`, logo depois de `usable`, e trocar `blockedComponents`:

```js
// #8: uso não comercial com adaptação permitida. Só dados de terceiros, e nunca licença que obrigue o resultado à mesma licença.
const DATA_COMPONENTS = ['values', 'coordinates'];
// Nem licença que proíba adaptação: ela contradiz o próprio registro.
const CLOSED_TERMS = /(^|[^a-z])(sa|nd)([^a-z]|$)|share.?alike|compartilha.?igual|no.?deriv|sem.?deriva/i;
const present = x => typeof x === 'string' && x.trim() !== '';
// Só o caminho do endereço: o domínio pode terminar em .sa ou .nd sem dizer nada da licença.
const pathOf = url => { try { return new URL(url).pathname; } catch { return 'sa'; } };
export const noncommercial = record => record?.estado === 'verified_noncommercial' && record.source_id !== 'modatlas' &&
  DATA_COMPONENTS.includes(record.component) && record.redistribution_allowed === true && record.derivatives_allowed === true &&
  record.commercial_use_allowed === false && typeof record.attribution_required === 'boolean' &&
  ['license_id', 'license_url', 'evidence_url', 'verified_at'].every(k => present(record[k])) &&
  !CLOSED_TERMS.test(record.license_id) && !CLOSED_TERMS.test(pathOf(record.license_url));
export const useOf = records => (records.some(noncommercial) ? 'noncommercial' : 'open');

// Componentes sem permissão atual. Ausência, condição e incerteza também bloqueiam.
// allowNoncommercial: só quem trata a categoria, com aviso e autorização próprios.
export function blockedComponents(sources, currentRights, { allowNoncommercial = false } = {}) {
  return sources.flatMap(source => source.rights.filter(link => {
    // Um ID reutilizado ou duas decisões para o mesmo componente tornam o vínculo ambíguo.
    const matches = x => x.component === link.component && x.source_id === source.source_id &&
      x.edition_id === source.edition_id;
    const found = currentRights.filter(x => x.id === link.rights_id || matches(x));
    if (found.length !== 1) return true;
    const [record] = found;
    return record.id !== link.rights_id || !matches(record) || !(usable(record) || allowNoncommercial === true && noncommercial(record));
  }).map(link => `${source.source_id}/${source.edition_id}/${link.component}`));
}
```

- [ ] **Trocar `revokedSince`** em `src/package-store.mjs`:

```js
const RELEASED = ['verified_open', 'verified_noncommercial'];
export function revokedSince(snapshot, current) {
  return snapshot.filter(old => {
    if (!RELEASED.includes(old.estado)) return false;
    const now = current.find(r => r.id === old.id);
    const kept = RELEASED.includes(now?.estado) && ['source_id', 'edition_id', 'component'].every(k => now[k] === old[k]);
    return USE_FLAGS.some(k => old[k] === true && !(kept && now[k] === true));
  }).map(r => `${r.source_id}/${r.edition_id}/${r.component}`);
}
```

- [ ] **Conferir:** `node --test tests/noncommercial.test.mjs tests/packages.test.mjs tests/package-store.test.mjs`. Esperado: tudo passa.
- [ ] **Commit:** `feat(dados): reconhece a categoria não comercial sem liberar fonte (#8)`

### Tarefa 2: esquema e validador da pasta

- [ ] **Esquema.** Copiar `schemas/packages/0.1.0/rights.schema.json` para `schemas/packages/0.4.0/rights.schema.json`, trocar o título para `ModAtlas 0.4.0 · rights` e acrescentar `"verified_noncommercial"` ao `enum` de `estado`. O 0.1.0 não muda, então `packages/` continua recusando o estado pelo esquema. `RELEASE_CONTRACT` continua `0.3.0`.
- [ ] **Testes que falham**, em `tests/noncommercial.test.mjs`. A pasta é montada com o gerador atual e dois rascunhos: um aberto, idêntico ao de `packages/`, e um não comercial, com nomes próprios.

```js
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { selectionFile, writeDraft } from '../fixtures/pilot-ember.mjs';
import { generateRelease } from '../src/package-store.mjs';
import { checkNoncommercialPackages, checkScientificPackages } from '../src/scientific-packages.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const put = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const rename = text => text.replaceAll('demo-rede', 'demo-restrita').replaceAll('demo-intensidade', 'restrita-intensidade')
  .replaceAll('demo-renovaveis', 'restrita-renovaveis').replaceAll('demo-eletricidade', 'demo-restrita-eletricidade');
const NC_SOURCE = { ...NC, id: 'demo-restrita', source_id: 'demo-restrita' };
const RIGHTS = [OPEN, NC_SOURCE], EDITIONS = RIGHTS.map(({ source_id, edition_id }) => ({ source_id, edition_id, edition_identified: true }));
const STAGES = ['intensidade-carbono', 'renovaveis'];

function mixed(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'modatlas-8-')), open = path.join(base, 'packages'), restricted = path.join(base, 'packages-nao-comercial');
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const draft = (name, change = x => x) => {
    const dir = writeDraft(path.join(base, name), 'piloto-a');
    for (const file of ['draft.json', 'series.json', 'sources.json', 'observations.json', 'evidence.json'])
      writeFileSync(path.join(dir, file), change(readFileSync(path.join(dir, file), 'utf8')).replace(/https:\/\/[\w.-]+\.invalid/g, 'https://dados.example.org'));
    const control = path.join(dir, 'draft.json');
    put(control, { ...read(control), state: 'scientific' });
    return dir;
  };
  const options = { rights: RIGHTS, editions: EDITIONS, checkSchemas: () => [] };
  const checkOpen = root => checkScientificPackages(root, options), checkMixed = root => checkNoncommercialPackages(root, { ...options, original: open });
  const common = { reason: 'Ensaio fictício', date: '2027-01-10', rights: () => RIGHTS };
  generateRelease({ ...common, root: open, activeFile: path.join(base, 'm/open.json'), release_id: 'aberta', drafts: [draft('a')], selection: selectionFile(STAGES), check: checkOpen });
  mkdirSync(restricted);
  writeFileSync(path.join(restricted, 'README.md'), '# Uso não comercial\n');
  // A camada de intensidade vem da fonte aberta, e a de renováveis, da restrita.
  const [first] = selectionFile(STAGES).selections, other = JSON.parse(rename(JSON.stringify(selectionFile(STAGES))));
  const selection = { ...selectionFile(STAGES), selections: [first, other.selections[1]], credits: [...selectionFile(STAGES).credits, ...other.credits] };
  generateRelease({ ...common, root: restricted, activeFile: path.join(base, 'm/nc.json'), release_id: 'mista', drafts: [draft('b'), draft('c', rename)], selection, check: checkMixed });
  return { base, open, restricted, checkOpen, checkMixed, rules: result => [...new Set(result.errors.map(e => e.rule))] };
}

test('edição mista passa com cópia idêntica, e packages/ continua recusando a categoria', t => {
  const w = mixed(t);
  assert.deepEqual(w.checkMixed(w.restricted).errors, []);
  rmSync(path.join(w.restricted, 'README.md'));
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['REQUIRED']);
  assert.ok(w.rules(w.checkOpen(w.restricted)).includes('RIGHTS_CLOSED'));
});

test('cópia alterada, original removido e série repetida são recusados', t => {
  const w = mixed(t), dir = 'demo-eletricidade/1.0.0', original = path.join(w.open, dir), kept = path.join(w.base, 'guardado');
  cpSync(original, kept, { recursive: true });
  writeFileSync(path.join(original, 'README.md'), 'Outro texto\n');
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['COPY']);
  rmSync(original, { recursive: true });
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['COPY']);
  cpSync(kept, original, { recursive: true });
  const registry = path.join(w.open, 'registry.json');
  put(registry, [...read(registry), { series_id: 'restrita-renovaveis', package_id: 'outro', indicator_id: 'x', definition_version: '1.0.0' }]);
  assert.deepEqual(w.rules(w.checkMixed(w.restricted)), ['SERIES_DUPLICATE']);
});
```

- [ ] **Validador.** Em `src/package-validation.mjs`:
  - assinatura: `{ checkSchemas = runSchemas, allowScientific = false, allowNoncommercial = false } = {}`;
  - raiz: `const rootNames=allowNoncommercial?[...rootFiles,'README.md']:rootFiles;`, usada no lugar de `rootFiles.includes(e.name)`, e, depois do laço da raiz, `if(allowNoncommercial&&!existsSync(join(root,'README.md')))fail('README.md','REQUIRED');`;
  - esquema: antes do cálculo atual de `job.schema`, `if(allowNoncommercial&&job.name==='rights'){job.schema=schemaFile('0.4.0','rights');continue;}`;
  - `rights()`: a lista de `RIGHTS_CONFLICT` passa a `['verified_open','verified_conditional','verified_noncommercial']`, e `RIGHTS_EVIDENCE` vale para `['verified_open','verified_noncommercial'].includes(x.estado)`;
  - as duas chamadas de `blockedComponents` recebem `{allowNoncommercial}`.
- [ ] **Pasta.** Em `src/scientific-packages.mjs`, `checkScientificPackages` recebe `allowNoncommercial = false`, repassa a opção a `validatePackages` e às duas chamadas de `blockedComponents`, e ganha ao fim do arquivo:

```js
export const NONCOMMERCIAL_ROOT = 'packages-nao-comercial';

// #8: pasta própria, que pode levar cópia idêntica de pacotes abertos. original: a pasta packages/ do mesmo repositório.
export function checkNoncommercialPackages(root, { original, ...options }) {
  const result = checkScientificPackages(root, { ...options, allowNoncommercial: true });
  if (!existsSync(root) || result.errors.length) return result;
  const fail = (file, rule, row = null) => result.errors.push({ file, row, rule });
  const read = file => JSON.parse(readFileSync(file, 'utf8')), copies = new Set();
  for (const id of readdirSync(root).filter(n => n !== 'releases' && lstatSync(path.join(root, n)).isDirectory())) {
    for (const version of readdirSync(path.join(root, id))) {
      const dir = path.join(root, id, version), twin = path.join(original, id, version);
      const records = read(path.join(dir, 'sources.json')).flatMap(s => s.rights.map(link => options.rights.find(r => r.id === link.rights_id)));
      if (useOf(records) === 'noncommercial') { if (existsSync(path.join(original, id))) fail(`${id}/${version}`, 'COPY'); continue; }
      copies.add(id);
      // O manifesto traz o resumo de todos os outros arquivos, já conferido em cada pasta.
      const same = existsSync(twin) && readdirSync(twin).sort().join() === readdirSync(dir).sort().join() &&
        readdirSync(dir).every(name => readFileSync(path.join(dir, name)).equals(readFileSync(path.join(twin, name))));
      if (!same) fail(`${id}/${version}`, 'COPY');
    }
  }
  const registry = path.join(original, 'registry.json'), taken = new Set(existsSync(registry) ? read(registry).map(s => s.series_id) : []);
  read(path.join(root, 'registry.json')).forEach((s, i) => { if (!copies.has(s.package_id) && taken.has(s.series_id)) fail('registry.json', 'SERIES_DUPLICATE', i + 1); });
  return result;
}
```

  O import passa a `import { blockedComponents, useOf } from './package-release.mjs';`.
- [ ] **Comando de validação.** Em `scripts/validate-packages.mjs`, depois do bloco de dados reais. `licensing` lê os dois inventários como em `package-folders.mjs`, que passa a exportá-la:

```js
const restrictedRoot=fileURLToPath(new URL('../'+NONCOMMERCIAL_ROOT+'/',import.meta.url));
const restricted=existsSync(restrictedRoot)?checkNoncommercialPackages(restrictedRoot,{original:folder.root,rights:licensing(repository,'component-rights'),editions:licensing(repository,'source-editions')}):{errors:[],checked:0};
result.errors.push(...restricted.errors.map(e=>({...e,file:NONCOMMERCIAL_ROOT+'/'+e.file})));
```

  Incluir `NONCOMMERCIAL_ROOT` no laço de `offerErrors`.
- [ ] **Conferir:** `node --test tests/noncommercial.test.mjs tests/package-validation.test.mjs tests/package-folders.test.mjs` e `npm run validate:packages`. Esperado: tudo passa, com as mesmas contagens de documentos de antes.
- [ ] **Commit:** `feat(dados): valida a pasta de pacotes não comerciais (#8)`

### Tarefa 3: montagem web

- [ ] **Teste que falha**, em `tests/noncommercial.test.mjs`:

```js
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { readRelease } from '../scripts/read-release.mjs';

const catalogOf = (files, id) => JSON.parse(files.get(`${id}/catalog.json`));

test('a montagem recusa a categoria sem pedido e grava o uso calculado', async t => {
  const w = mixed(t), releases = [await readRelease(w.open, 'aberta'), await readRelease(w.restricted, 'mista')];
  const input = { releases, rights: RIGHTS, active: 'aberta', scientific: true };
  for (const noncommercial of [undefined, false, 1]) assert.throws(() => buildArtifacts({ ...input, noncommercial }), { code: 'BLOCKED' });
  const files = buildArtifacts({ ...input, noncommercial: true });
  assert.equal(catalogOf(files, 'aberta').data.use, 'open');
  assert.equal(catalogOf(files, 'mista').data.use, 'noncommercial');
  assert.deepEqual(catalogOf(files, 'mista').data.selections.map(s => s.use), ['open', 'noncommercial']);
});
```

- [ ] **Implementar** em `src/data-artifacts.mjs`:
  - importar `useOf`;
  - `buildArtifacts` recebe `noncommercial = false` e repassa `noncommercial: noncommercial === true` a `artifactsOf`;
  - em `artifactsOf`, `const allow = { allowNoncommercial: options.scientific && options.noncommercial };`, passado às chamadas de `blockedComponents`, inclusive por um terceiro parâmetro de `coordinatesAllowed`;
  - antes de `selections.push`:

```js
    // O uso é calculado dos direitos vigentes, com o das coordenadas que a oferta mostra.
    const used = [...source.rights.map(link => rights.find(r => r.id === link.rights_id)),
      ...(pointed.has(item) ? rights.filter(r => r.component === 'coordinates' && sameSource(r, item.coordinate_source)) : [])];
```

  - no item de `selections`, `use: useOf(used)`. No catálogo, `data: { state, use: selections.some(s => s.use === 'noncommercial') ? 'noncommercial' : 'open', date: …, doi, selections }`.
- [ ] **Conferir:** `node --test tests/noncommercial.test.mjs tests/data-reader.test.mjs tests/build-web.test.mjs`. A barreira ainda recusa o campo novo, então os testes da saída web só voltam a passar na tarefa 4. As duas tarefas vão no mesmo commit.

### Tarefa 4: barreira e autorização

- [ ] **Testes que falham**, em `tests/publication-gate-web.test.mjs`, com os auxiliares do arquivo:

```js
const restricted = () => openRights({ estado: 'verified_noncommercial', commercial_use_allowed: false });
const asNoncommercial = files => [...files.keys()].filter(n => n.endsWith('/catalog.json')).reduce((all, name) => {
  let out = all;
  for (const part of Object.keys(JSON.parse(all.get(name)).artifacts).filter(p => p.startsWith('metadata/')))
    out = tamper(out, name.replace('catalog.json', part), v => { v.rights = restricted().map(({ notes, ...r }) => r); });
  return tamper(out, name, v => { v.data.use = 'noncommercial'; v.data.selections.forEach(s => { s.use = 'noncommercial'; }); });
}, files);

test('#8: uso trocado ou ausente é recusado nos dois sentidos', t => {
  const open = real(pilot(t, ['piloto-a'])), nc = asNoncommercial(open), shell = shellFor(undefined, true), name = 'piloto-a/catalog.json';
  assert.deepEqual(rules(shell, open, policyFor(shell, open)), []);
  assert.deepEqual(rules(shell, nc, policyFor(shell, nc, restricted())), []);
  for (const [files, own, use] of [[open, openRights(), 'noncommercial'], [nc, restricted(), 'open']]) {
    const swapped = tamper(files, name, v => { v.data.use = use; });
    assert.ok(rules(shell, swapped, policyFor(shell, swapped, own)).includes('USE'));
    const item = tamper(files, name, v => { v.data.selections[0].use = use; });
    assert.ok(rules(shell, item, policyFor(shell, item, own)).includes('USE'));
  }
  const missing = tamper(open, name, v => { delete v.data.use; });
  assert.deepEqual(rules(shell, missing, policyFor(shell, open)), ['UNDECLARED']);
});

test('#8: a autorização diz o uso, e a de uma edição aberta não serve para a não comercial', t => {
  const shell = shellFor(undefined, true), open = real(pilot(t, ['piloto-a'])), nc = asNoncommercial(open);
  const without = policyFor(shell, nc, restricted());
  assert.equal(without.authorizations[0].use, 'noncommercial');
  delete without.authorizations[0].use;
  assert.deepEqual(rules(shell, nc, without), ['AUTHORIZATION']);
  const extra = policyFor(shell, open);
  extra.authorizations[0].use = 'noncommercial';
  assert.deepEqual(rules(shell, open, extra), ['AUTHORIZATION']);
  extra.authorizations[0].use = 'qualquer';
  assert.deepEqual(rules(shell, open, extra), ['POLICY']);
});

test('#8: componente comum da página não aceita a categoria', t => {
  const shell = shellFor(undefined, true), files = real(pilot(t, ['piloto-a'])), policy = policyFor(shell, files);
  Object.assign(policy.decisions.find(d => d.component === 'geometry'), { estado: 'verified_noncommercial', commercial_use_allowed: false });
  assert.deepEqual(rules(shell, files, policy), ['RIGHTS']);
});
```

- [ ] **Implementar** em `src/publication-gate.mjs`:
  - importar `useOf`;
  - `state`: acrescentar `'verified_noncommercial'`. Em `validPolicy`, a lista de estados que admitem redistribuição passa a `['verified_open','verified_conditional','verified_noncommercial']`, e cada autorização exige `(a.use === undefined || target === WEB_TARGET && a.use === 'noncommercial')`;
  - `ARTIFACT.catalog.data` e cada item de `selections` ganham `use: T`. Em `readArtifacts`, `'use'` entra na lista de campos exigidos de `value.data`;
  - `linkArtifacts` devolve também `use` em cada edição ativa;
  - `checkComponents` recebe um último parâmetro `options = {}`, repassado a `blockedComponents`. Mapa, ícones, fontes, textos e código continuam sem a opção;
  - função nova, junto de `sliceComponents`:

```js
// O uso é refeito dos direitos que acompanham os arquivos, já comparados com a decisão vigente.
function checkUse(edition, fail) {
  const uses = edition.slices.flatMap(({ selections, metadata }) => selections.map(s => {
    const { source, rights } = metadata.value, linked = source.rights.map(link => link.rights_id);
    const expected = useOf(rights.filter(r => linked.includes(r.id) ||
      r.component === 'coordinates' && s.coordinate_source && pair(r) === pair(s.coordinate_source)));
    if (s.use !== expected) fail(edition.at, 'USE');
    return expected;
  }));
  const expected = uses.includes('noncommercial') ? 'noncommercial' : 'open';
  if (edition.use !== expected) fail(edition.at, 'USE');
  return expected;
}
```

  - em `checkWebOutput`, na demonstração e na edição científica, chamar `checkUse` em cada edição. Na demonstração, `usable` continua obrigatório, então o único uso possível é `open`;
  - na edição científica, `const use = checkUse(edition, fail), allow = { allowNoncommercial: use === 'noncommercial' };`, com `allow` nas chamadas de `blockedComponents([value.source], decisions, allow)` e de `checkComponents(edition.found, …, allow)`. A aprovação passa a exigir `(a.use === 'noncommercial') === (use === 'noncommercial')`;
  - `webDigests` devolve `...(JSON.parse(text).data?.use === 'noncommercial' ? { use: 'noncommercial' } : {})`. `prepareWebAuthorization` já repassa os campos.
- [ ] **Registro e comando da D**, depois de o PR dela entrar na `main`:
  - em `tests/publication-gate.test.mjs`, a conferência das linhas de `release-authorizations.json` aceita `use` só com o valor `noncommercial` e só no destino `web`, com um caso para cada recusa;
  - em `scripts/edition.mjs`, a verificação de "já autorizada" também compara `use`, com um teste em que a linha sem o campo não vale para edição não comercial. Combinar com a D antes de editar.
- [ ] **Portátil:** nenhum código. Acrescentar a `tests/publication-gate.test.mjs` um caso em que uma fonte `verified_noncommercial` é recusada com `RIGHTS` em `checkPayload`, com o auxiliar `policy` do arquivo.
- [ ] **Prova de desligar:** em uma cópia, retirar uma por vez a regra `USE`, a exigência de `a.use`, o pedido expresso em `buildArtifacts`, a comparação `COPY` e a recusa de NC-SA e de NC-ND. Cada retirada precisa fazer um teste falhar. Registrar o resultado no PR.
- [ ] **Conferir:** `npm test`. Esperado: nenhuma falha. Testes que comparam o catálogo inteiro recebem `use: 'open'`.
- [ ] **Commit:** `feat(dados): exige o uso calculado na montagem, na barreira e na autorização (#8)`

### Tarefa 5: imutabilidade, fim de linha e CI

- [ ] **Teste que falha:** repetir em `packages-nao-comercial/` o caso de `IMMUTABLE` que os testes atuais fazem em `packages/`: versão alterada é recusada, e pasta de versão retirada por inteiro é aceita.
- [ ] **Implementar** em `src/package-immutability.mjs`:

```js
  const scope = ['--', 'fixtures/packages/', 'packages/', 'packages-nao-comercial/'];
  const withdrawn = p => /^packages(-nao-comercial)?\//.test(p) && !existsSync(join(repository, prefix(p)));
  const prior = new Set(names(tree).filter(p => /^((fixtures\/)?packages|packages-nao-comercial)\/[^/]+\/[^/]+\//.test(p)).map(prefix));
```

- [ ] **`.gitattributes`:** acrescentar `packages-nao-comercial/** text eol=lf`.
- [ ] **`ci.yml`, com autorização do responsável.** Na etapa com as regras da base, trocar a leitura do módulo:

```js
                const {checkScientificPackages,checkNoncommercialPackages}=await import(pathToFileURL(gate));
```

  e, depois da conferência de `packages/`:

```js
                const restricted=process.cwd()+"/packages-nao-comercial";
                const inventory={rights:licensing("component-rights"),editions:licensing("source-editions")};
                if(existsSync(restricted)) r.errors.push(...(checkNoncommercialPackages?checkNoncommercialPackages(restricted,{...inventory,original:process.cwd()+"/packages"}):{errors:[{file:"packages-nao-comercial",rule:"BASE"}]}).errors);
```

  Enquanto a base não conhecer a pasta, ela é recusada. Por isso este PR precisa entrar antes do primeiro pacote.
- [ ] **Commit:** `ci(dados): protege as versões da pasta não comercial (#8)`

### Tarefa 6: documentação e entrega

- [ ] Registrar em `CURATION.md` a decisão 6 do desenho como condição da autorização: "Enquanto o site oferecer edição com dados de uso não comercial, não pode ter anúncio, patrocínio nem acesso pago." O código não confere essa condição.
- [ ] Descrever em `CURATION.md` a regra do estado e, em `DATA-GOVERNANCE.md`, a pasta. Registrar `USE`, `COPY` e `SERIES_DUPLICATE` em `DATA-VALIDATION.md`, `data.use` em `DATA-READ-CONTRACT.md` e a mudança no `CHANGELOG.md`.
- [ ] Atualizar o comentário da decisão 40 em `publication-gate.mjs`, que ainda diz "até a categoria da decisão 19 (#8)".
- [ ] Juntar a `main`, rodar `npm run validate`, depois `npm run validate:packages` com `PACKAGES_BASE_SHA`, `npm test`, `npm run build` e `npm run build:web`.
- [ ] Conferência da frente A, revisão cega e um só envio, com um PR. O merge é do responsável.
- [ ] Depois do merge, avisar na #84 que a edição da Ember precisa de nova autorização antes do próximo build.

## Cobertura do desenho

| Seção | Tarefa |
|---|---|
| 1 · registro da fonte | 1 e 2. A EPE não muda |
| 2 · pasta e edições | 2 e 5. Agenda e comando ficam na segunda entrega |
| 3 · recusas por etapa | 1 a 4 |
| 4 · avisos | Segunda entrega (C), #92 e #121 |
| 5 · testes 1 a 9 | 1 a 5. O teste 10 acompanha os avisos |
| 6 · ordem | Passos 1 e 2 aqui |
