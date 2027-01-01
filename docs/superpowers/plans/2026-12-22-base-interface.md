# Base da nova interface: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Proteger a saída da interface, dividir `src/app.js` em módulos e aplicar o Atlas vivo, sem mudar dados, escalas nem funções.

**Architecture:** `src/html.mjs` é o único arquivo que escreve HTML na página e escapa todo texto por padrão. Um empacotador próprio reúne os módulos de `src/ui/` no arquivo único atual. O estado fica em `src/ui/store.mjs`, e `src/ui/main.mjs` liga eventos e desenho.

**Tech Stack:** Node.js 22, `node:test`, HTML, CSS e JavaScript sem dependências.

**Especificação:** [2026-12-22-base-interface-design.md](../specs/2026-12-22-base-interface-design.md)

---

## Andamento em 22/12/2026

| PR do plano | Situação |
|---|---|
| 0. Restauração | No `main` pelo PR #66 do repositório anterior |
| 1. Proteção da saída | No `main` pelo PR #71 |
| 2. Divisão do `app.js` | No `main` pelo PR #72 |
| 3. Atlas vivo | Não iniciado. Depende de autorização do responsável, que verá imagens de antes e depois antes do merge |

As tarefas 1 a 9 ficam como registro. Onde o código delas diferir do `main`, vale o `main`. Diferenças principais:

- `html` transforma `false` em texto vazio. Atributos como `aria-pressed` usam `String(valor)`.
- `tests/html-output.test.mjs` exige `safeUrl` nos links e proíbe outras formas de escrever HTML. `tests/undeclared-names.test.mjs` acusa nome não declarado em `src/ui/`. Um recurso novo do navegador precisa entrar na lista `GLOBALS`.
- `scripts/bundle.mjs` ficou mais rígido que o da tarefa 6: recusa `var`, importação fora do início e saída com erro de sintaxe.
- `tests/url-rules.test.mjs`, previsto para depois dos PRs, já está no `main`.
- O botão oculto de tema é lido em `src/ui/main.mjs` e sai no PR 3.

Para retomar: crie a branch `feat/atlas-vivo-base` do `main` e siga as tarefas 10 a 12. Confira antes os trechos citados, porque o `main` avançou. Na comparação de páginas, rode os percursos em sequência e com o navegador visível: em paralelo, o foco varia, e oculto, o tempo cresce muito.

## Antes de começar

- Repositório: `fonsecafelipe/modatlas`. Cada PR tem worktree e branch próprios, criados do `origin/main` atualizado. Cada PR espera o merge do anterior.
- Não edite `CHANGELOG.md`, `docs/ROADMAP.md`, `docs/PENDING-DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/licensing/` nem `docs/curation/`. O coordenador cuida desses arquivos. `docs/BACKLOG.md` e `README.md` só mudam na tarefa 1.
- Arquivos dos anexos A e B ficam na pasta de rascunho da sessão, nunca no repositório.
- Os testes de esquema são pulados sem PowerShell 7. O CI os executa.
- Não envie branch nem abra PR. O coordenador faz isso depois da revisão.

| PR | Tarefas | Branch |
|---|---|---|
| 0. Restauração | 1 | `fix/restaura-link-malformado` |
| 1. Proteção da saída | 2 a 5 | `feat/protecao-saida` |
| 2. Divisão do `app.js` | 6 a 9 | `refactor/modulos-interface` |
| 3. Atlas vivo | 10 a 12 | `feat/atlas-vivo-base` |

---

## PR 0: restauração

O merge do PR #51 desfez a correção do link malformado, o teste dela, um link do README e três linhas do backlog, todos do PR #48. Hoje `?layers=%25` impede a página de abrir.

### Task 1: Restaurar o que o PR 51 desfez

**Files:**
- Modify: `src/state.mjs`, `tests/state.test.mjs`, `README.md`, `docs/BACKLOG.md`

- [ ] **Step 1: Trazer de volta só o teste**

```bash
git checkout 78beca9 -- tests/state.test.mjs
git diff --cached --stat
```

Esperado: só `tests/state.test.mjs`, com 13 linhas novas.

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/state.test.mjs`
Expected: FAIL em "link malformado não interrompe a leitura e preserva a parte válida", com `URIError: URI malformed`.

- [ ] **Step 3: Trazer de volta a correção**

```bash
git checkout 78beca9 -- src/state.mjs
git diff --cached -- src/state.mjs
```

Esperado: a única diferença é a leitura com `decodeURIComponent` passar para dentro dos dois blocos `try`.

- [ ] **Step 4: Ver o teste passar**

Run: `node --test tests/state.test.mjs`
Expected: PASS, nenhuma falha.

- [ ] **Step 5: Restaurar as linhas de documentação**

Mostre as linhas perdidas e recoloque cada uma na posição que tinha em `1d14b62`, sem mexer no resto dos arquivos:

```bash
git diff 3cc4037 1d14b62 -- README.md docs/BACKLOG.md
```

Entram a linha "Recomendações de desempenho e segurança" no README e as linhas `WEB-01`, `WEB-02` e `WEB-03` na tabela do backlog.

- [ ] **Step 6: Conferir e fazer o commit**

```bash
npm test
git add src/state.mjs tests/state.test.mjs README.md docs/BACKLOG.md
git commit -m "fix(estado): restaura a correção do link malformado desfeita no merge do PR 51 (#47)"
```

---

## PR 1: proteção da saída

### Task 2: Criar `src/html.mjs`

**Files:**
- Create: `src/html.mjs`
- Test: `tests/html.test.mjs`

- [ ] **Step 1: Escrever o teste**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { html, raw, joinHtml, setHtml, safeUrl } from '../src/html.mjs';

test('html trata texto como texto e preserva marcação própria', () => {
  assert.equal(String(html`<p title="${`"'`}">${'<b>&'}</p>`), '<p title="&quot;&#39;">&lt;b&gt;&amp;</p>');
  assert.equal(String(html`<ul>${['<', 'b'].map(x => html`<li>${x}</li>`)}</ul>`), '<ul><li>&lt;</li><li>b</li></ul>');
  assert.equal(String(html`${null}${undefined}${false}${0}${''}`), '0');
  assert.equal(String(html`${html`<i>${'>'}</i>`}`), '<i>&gt;</i>');
  assert.equal(String(html`${raw('<br>')}`), '<br>');
  assert.equal(String(html`x`), 'x');
});
test('join esquecido aparece como texto, sem virar marcação', () => {
  assert.equal(String(html`${[html`<b>a</b>`].join('')}`), '&lt;b&gt;a&lt;/b&gt;');
});
test('joinHtml trata itens e separador', () => {
  assert.equal(String(joinHtml(['<a', html`<b>b</b>`], ' · ')), '&lt;a · <b>b</b>');
});
test('setHtml recusa texto comum', () => {
  const node = {};
  setHtml(node, html`<p>${'a'}</p>`);
  assert.equal(node.innerHTML, '<p>a</p>');
  assert.throws(() => setHtml(node, '<p>a</p>'), TypeError);
});
test('safeUrl aceita só http e https', () => {
  for (const url of ['http://a.invalid', 'https://a.invalid/x?y=1&z=2#t']) assert.equal(safeUrl(url), url);
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'JaVaScRiPt:x', '//a.invalid', '/a', 'a.json', 'https://a b', ' https://a.invalid', 'https://', '', null, undefined, 3])
    assert.equal(safeUrl(url), null, String(url));
});
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/html.test.mjs`
Expected: FAIL com `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Escrever o módulo**

```js
// Montagem de HTML com texto tratado como texto por padrão.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class SafeHtml {
  #text;
  constructor(text) { this.#text = text; }
  toString() { return this.#text; }
}

function toHtml(value) {
  if (value instanceof SafeHtml) return value.toString();
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (value === null || value === undefined || value === false) return '';
  return String(value).replace(/[&<>"']/g, char => ESCAPES[char]);
}

export function html(strings, ...values) {
  return new SafeHtml(strings.reduce((out, part, index) => out + toHtml(values[index - 1]) + part));
}

// Só para marcação constante escrita no código. Nunca recebe texto dos dados.
export function raw(constant) { return new SafeHtml(String(constant)); }

// Lista com separador, sem perder a marcação dos itens.
export function joinHtml(items, separator) {
  return new SafeHtml(items.map(toHtml).join(toHtml(separator)));
}

// Único ponto que escreve HTML na página. Texto comum é recusado.
export function setHtml(node, content) {
  if (!(content instanceof SafeHtml)) throw new TypeError('setHtml só aceita o resultado de html.');
  node.innerHTML = content.toString();
}

export function safeUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value) || /[\s|]/.test(value)) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname ? value : null;
  } catch { return null; }
}
```

- [ ] **Step 4: Ver o teste passar**

Run: `node --test tests/html.test.mjs`
Expected: 5 testes aprovados.

- [ ] **Step 5: Commit**

```bash
git add src/html.mjs tests/html.test.mjs
git commit -m "feat(interface): cria a montagem de HTML com texto escapado por padrão (#47)"
```

### Task 3: Incluir o módulo no build e converter `src/app.js`

**Files:**
- Modify: `scripts/render.mjs`, `src/app.js`
- Test: `tests/html-output.test.mjs`

- [ ] **Step 1: Escrever o teste das regras de saída**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const src = new URL('../src/', import.meta.url);
const files = readdirSync(src, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => /\.m?js$/.test(f));
const read = f => readFileSync(new URL(f, src), 'utf8');

test('só html.mjs escreve HTML na página', () => {
  for (const f of files.filter(f => f !== 'html.mjs')) {
    assert.doesNotMatch(read(f), /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b|document\.write/, f);
    assert.doesNotMatch(read(f), /\bescapeAttr\b/, f);
  }
});
test('raw só recebe texto constante', () => {
  for (const f of files.filter(f => f !== 'html.mjs'))
    for (const [call] of read(f).matchAll(/\braw\([^)]*\)/g)) assert.match(call, /^raw\('[^'$]*'\)$/, `${f}: ${call}`);
});
test('atributo com valor inserido fica entre aspas', () => {
  for (const f of files) assert.doesNotMatch(read(f), /\s[a-z][a-z-]*=\$\{/, f);
});
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/html-output.test.mjs`
Expected: FAIL no primeiro teste, por causa de `src/app.js`.

- [ ] **Step 3: Incluir `html.mjs` no build**

Em `scripts/render.mjs`, depois da linha de `industrialPointsModule`:

```js
  const htmlModule = await readAsset('html.mjs');
```

Depois da linha de `industrialPointsLogic`:

```js
  const htmlLogic = htmlModule.replace(/^export\s+/gm, '');
```

Na chave `'{{LOGIC}}'`, acrescente `\n${htmlLogic}` depois de `${industrialPointsLogic}`.

- [ ] **Step 4: Converter `src/app.js`**

Aplique estas regras a todo o arquivo:

| Hoje | Depois |
|---|---|
| Crase que produz marcação | A mesma crase, precedida de `html` |
| Texto entre aspas simples com marcação, como `'<li>…</li>'` | `html` com crase |
| `lista.map(…).join('')` dentro de marcação | `lista.map(…)` |
| `lista.map(…).join('; ')` com itens de marcação | `joinHtml(lista.map(…), '; ')` |
| `cards + unavailable`, em `stageButtons` | `[cards, unavailable]`, com as duas listas sem `join` |
| `no.innerHTML = X` | `setHtml(no, X)` |
| `no.innerHTML = ''` | `no.replaceChildren()` |
| `escapeAttr(x)` | `x`, dentro de `html` |

Não mude textos que vão para `textContent`, `setAttribute`, `aria-label` montado fora de marcação ou nomes de classe. Não use `raw`: nenhum trecho do arquivo precisa dele.

Uma lista vazia é verdadeira em JavaScript. Onde o código testa um texto montado com `join('')`, teste o tamanho da lista: `audits`, `assessments`, `sections` e `rows` em `renderLayerInfo`, `comparabilityHtml`, `renderCountryProfile` e `renderNationalDetails`. Em `renderCountryProfile`, `sections` precisa descartar famílias vazias antes do teste:

```js
    }).filter(Boolean);
    setHtml(countryContent, html`<div class="country-head"><p>Os valores cartografados mantêm as fontes globais comparáveis. Detalhes nacionais aparecem separadamente quando a definição não é demonstravelmente equivalente.</p></div>${sections.length ? sections : html`<div class="country-family"><p class="status-text">Nenhum valor reportado nas camadas incorporadas.</p></div>`}${renderNationalDetails(iso)}`);
```

Trechos que fogem da regra simples:

```js
  function sourceAccessMeta(source) {
    const registered = registrySource(source) || source;
    const parts = [];
    if (registered?.access_model) parts.push(accessModelLabel(registered.access_model));
    if (registered?.statistical_origin) parts.push(`origem estatística: ${registered.statistical_origin}`);
    const constraints = (registered?.visibility_constraints || []).map(visibilityConstraintLabel);
    if (constraints.length) parts.push(`limites: ${constraints.join(', ')}`);
    return parts.length ? html`<span class="source-access-meta">${parts.join(' · ')}</span>` : '';
  }
  function sourceLink(source, withAccess = false) {
    if (!source) return '—';
    const label = `${source.publisher || source.id || 'Fonte'}${source.title ? ` — ${source.title}` : ''}`;
    const url = safeUrl(source.url);
    const link = url ? html`<a href="${url}" target="_blank" rel="noopener">${label}</a>` : label;
    return html`${link}${withAccess ? sourceAccessMeta(source) : ''}`;
  }
  function coverageText(stage) {
    const coverage = stage?.coverage || {};
    if (coverage.complete) return `Cobertura global · ${coverage.reported_country_count} países reportados`;
    const suffix = coverage.has_other_aggregate ? html` · inclui ${glossaryTerm('agregado', 'agregado')} “Outros”` : '';
    return html`Cobertura parcial · ${coverage.reported_country_count ?? reportedEntries(stage).length} países reportados individualmente${suffix}`;
  }
  function setButtonLabel(button, symbolId, label) {
    setHtml(button, html`<svg class="ico" aria-hidden="true" focusable="false"><use href="#${symbolId}"></use></svg>${label}`);
  }
```

Em `renderToolbarState`:

```js
    setHtml(addLayerLabel, addingSecondary ? html`Cancelar<br>cruzamento` : isPointLayer ? html`Pontos sem<br>sobreposição` : html`Cruzar<br>camadas<br>${hasSecondary ? 2 : 1}/2`);
```

Em `statusLegendHtml`, `offMap` também usa `html`, porque contém `glossaryTerm`.

- [ ] **Step 5: Rodar os testes**

Run: `npm test` e `npm run build`
Expected: PASS, nenhuma falha.

- [ ] **Step 6: Comparar a página antes e depois**

Gere `antes/index.html` do `origin/main` e `depois/index.html` desta branch, na pasta de rascunho, com o comparador do anexo A. Abra `comparar.html` no navegador.
Expected: `FIM 52/52`, sem linha `DIFERENTE`. Os dados fictícios não têm marcação; qualquer `&lt;` na página é um `join` esquecido.

- [ ] **Step 7: Commit**

```bash
git add scripts/render.mjs src/app.js tests/html-output.test.mjs
git commit -m "feat(interface): trata os textos dos dados como texto e valida links (#47)"
```

### Task 4: Descrição da página e aviso de falha

**Files:**
- Modify: `src/index.template.html`, `src/app.css`, `src/app.js`
- Test: `tests/demo.test.mjs`

- [ ] **Step 1: Escrever o teste, no fim de `tests/demo.test.mjs`**

```js
test('página tem descrição e aviso de falha que a inicialização oculta por último',async()=>{
 const html=await readFile(new URL('../src/index.template.html',import.meta.url),'utf8');
 assert.match(html,/<meta name="description" content="Observatório para ensino e pesquisa em Moda\. Demonstração com dados fictícios\.">/);
 assert.match(html,/<p class="load-failure" id="loadFailure">O mapa não carregou\. Recarregue a página ou use um navegador atualizado\.<\/p>/);
 const app=await readFile(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,/document\.getElementById\('loadFailure'\)\.hidden = true;\s*\}\)\(\);\s*$/);
});
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/demo.test.mjs`
Expected: FAIL no teste novo.

- [ ] **Step 3: Implementar**

Em `src/index.template.html`, depois da linha do `viewport`:

```html
<meta name="description" content="Observatório para ensino e pesquisa em Moda. Demonstração com dados fictícios.">
```

Imediatamente antes de `<div class="demo-notice"`:

```html
<p class="load-failure" id="loadFailure">O mapa não carregou. Recarregue a página ou use um navegador atualizado.</p>
```

No fim de `src/app.css`:

```css
/* visível até a última linha da inicialização: cobre JavaScript desligado e erro na carga */
.load-failure { padding: 10px 14px; background: var(--white); color: var(--ink); font-size: var(--fs-corpo); text-align: center; }
```

Em `src/app.js`, como última instrução antes de `})();`:

```js
  document.getElementById('loadFailure').hidden = true;
```

- [ ] **Step 4: Ver o teste passar**

Run: `npm test`
Expected: PASS, nenhuma falha.

- [ ] **Step 5: Commit**

```bash
git add src/index.template.html src/app.css src/app.js tests/demo.test.mjs
git commit -m "feat(interface): inclui descrição da página e aviso de falha na carga (#47)"
```

### Task 5: Prova com dados maliciosos

**Files:** nenhum no repositório.

- [ ] **Step 1: Gerar a página**

Salve o anexo B como `hostil.mjs`, na pasta de rascunho, e rode:

```bash
npm run build
node <rascunho>/hostil.mjs dist/index.html <rascunho>/site/hostil/index.html
```

- [ ] **Step 2: Percorrer os estados no navegador**

Abra `hostil/index.html` pelo servidor local. Passe por estado inicial, ficha do Brasil, ficha do indicador, duas camadas, comparação, instalações em pontos, ficha da instalação e dica de um país. Em cada um, avalie:

```js
({ execucoes: window.__xss || 0, imagens: document.querySelectorAll('img[src=x]').length,
   links: document.querySelectorAll('a[href^="javascript"]').length })
```

Expected: `{ execucoes: 0, imagens: 0, links: 0 }` em todos. A marcação aparece como texto. Em 22/12/2026, antes da mudança, o percurso curto deu 178 execuções e 3 links.

- [ ] **Step 3: Registrar os números no texto do PR**

---

## PR 2: divisão do `app.js`

### Task 6: Empacotador

**Files:**
- Create: `scripts/bundle.mjs`
- Test: `tests/bundle.test.mjs`

- [ ] **Step 1: Escrever o teste**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bundleModules } from '../scripts/bundle.mjs';

const m = (name, code) => ({ name, code });

test('reúne módulos e mantém viva a variável exportada', () => {
  const code = bundleModules([m('a.mjs', 'export let n = 0;\nexport function up() { n++; }'),
    m('ui/b.mjs', "import {\n  n,\n  up\n} from '../a.mjs';\nup();\nsaida.n = n;")]);
  const saida = {};
  vm.runInNewContext(code, { saida });
  assert.equal(saida.n, 1);
});
test('não deixa nomes no objeto global', () => {
  const contexto = {};
  vm.runInNewContext(bundleModules([m('a.mjs', 'export function status() {}')]), contexto);
  assert.equal('status' in contexto, false);
});
for (const [caso, modulos, erro] of [
  ['importação de módulo posterior', [m('a.mjs', "import { x } from './b.mjs';"), m('b.mjs', 'export const x = 1;')], /a\.mjs: importa b\.mjs/],
  ['nome repetido', [m('a.mjs', 'const x = 1;'), m('b.mjs', 'function x() {}')], /b\.mjs: x já existe em a\.mjs/],
  ['importação com outro nome', [m('a.mjs', 'export const x = 1;'), m('b.mjs', "import { x as y } from './a.mjs';")], /outro nome/],
  ['importação de pacote', [m('a.mjs', "import fs from 'node:fs';")], /não aceita/],
  ['importação dinâmica', [m('a.mjs', "const f = () => import('./x.mjs');")], /não aceita/],
  ['exportação em lista', [m('a.mjs', 'const x = 1;\nexport { x };')], /exportação não aceita/],
  ['exportação padrão', [m('a.mjs', 'export default 1;')], /exportação não aceita/],
  ['nome não exportado', [m('a.mjs', 'const x = 1;'), m('b.mjs', "import { x } from './a.mjs';")], /não exporta x/],
  ['módulo repetido', [m('a.mjs', ''), m('a.mjs', '')], /repetido/],
  ['fechamento de script', [m('a.mjs', "const x = '</script>';")], /fechamento de script/],
  ['desestruturação', [m('a.mjs', 'const { x } = {};')], /desestruturação/],
]) test(`recusa ${caso}`, () => assert.throws(() => bundleModules(modulos), erro));
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/bundle.test.mjs`
Expected: FAIL com `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Escrever `scripts/bundle.mjs`**

```js
// Reúne módulos ES em um único script, sem dependências externas.
// Aceita só importação nomeada e relativa: import { a, b } from './arquivo.mjs';
import path from 'node:path';

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*'(\.[^']+)';?[ \t]*$/gm;
const DECLARATION = /^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORTED = /^export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;

export function bundleModules(modules) {
  const seen = new Map(), owner = new Map(), parts = [];
  for (const { name, code } of modules) {
    const fail = reason => { throw new Error(`[BUNDLE] ${name}: ${reason}`); };
    const source = code.replaceAll('\r\n', '\n');
    if (seen.has(name)) fail('módulo repetido na lista.');
    if (/<\/script/i.test(source)) fail('contém fechamento de script.');
    if (/^(?:export\s+)?(?:const|let|var)\s*[[{]/m.test(source)) fail('desestruturação no nível principal.');
    const body = source.replace(IMPORT, (_, names, from) => {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(name), from));
      if (!seen.has(target)) fail(`importa ${target}, que está fora da lista ou vem depois.`);
      for (const item of names.split(',').map(x => x.trim()).filter(Boolean)) {
        if (!/^[A-Za-z_$][\w$]*$/.test(item)) fail(`importação com outro nome: ${item}.`);
        if (!seen.get(target).has(item)) fail(`${target} não exporta ${item}.`);
      }
      return '';
    });
    if (/^\s*import\b|\bimport\s*\(/m.test(body)) fail('forma de importação não aceita.');
    for (const [, item] of source.matchAll(DECLARATION)) {
      if (owner.has(item)) fail(`${item} já existe em ${owner.get(item)}.`);
      owner.set(item, name);
    }
    seen.set(name, new Set([...source.matchAll(EXPORTED)].map(match => match[1])));
    const plain = body.replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, '');
    if (/^\s*export\b/m.test(plain)) fail('forma de exportação não aceita.');
    parts.push(`// ${name}\n${plain.trim()}`);
  }
  return `(() => {\n'use strict';\n${parts.join('\n\n')}\n})();`;
}
```

- [ ] **Step 4: Ver o teste passar**

Run: `node --test tests/bundle.test.mjs`
Expected: 13 testes aprovados.

- [ ] **Step 5: Commit**

```bash
git add scripts/bundle.mjs tests/bundle.test.mjs
git commit -m "feat(build): cria o empacotador de módulos sem dependências"
```

### Task 7: Estado e referências da página

**Files:**
- Create: `src/ui/store.mjs`, `src/ui/dom.mjs`
- Test: `tests/ui-store.test.mjs`

- [ ] **Step 1: Escrever o teste**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { setPrimaryResource, setSelectedCountry } from '../src/state.mjs';
import { initStore, resources, getState, commitState, replaceState, subscribe, primaryContext, secondaryContext,
  visibleContexts } from '../src/ui/store.mjs';

const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
const start = search => { const urls = []; initStore(data, search, url => urls.push(url)); return urls; };

test('estado inicial e link com parte inválida abrem o tema padrão', () => {
  for (const search of ['', '?layers=%25']) {
    start(search);
    assert.equal(primaryContext().resource.id, 'algodao');
    assert.equal(secondaryContext(), null);
    assert.equal(visibleContexts().length, 1);
  }
});
test('commitState avisa uma vez e grava o endereço; replaceState não avisa', () => {
  const urls = start('');
  let calls = 0;
  const stop = subscribe(() => { calls++; assert.equal(primaryContext().resource.id, 'litio'); });
  commitState(setPrimaryResource(getState(), resources, 'litio'));
  assert.equal(calls, 1);
  assert.match(urls[0], /layers=litio/);
  replaceState(setSelectedCountry(getState(), 'BRA'));
  assert.equal(calls, 1);
  assert.equal(getState().selectedCountry, 'BRA');
  stop();
});
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/ui-store.test.mjs`
Expected: FAIL com `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Escrever `src/ui/store.mjs`**

```js
// Estado compartilhado da interface. Não desenha nada e não acessa a página ao ser importado.
import { findResource, findStage, parseAtlasState, serializeAtlasState } from '../state.mjs';

export let atlas = {};
export let resources = [];
export let countries = {};
export let sourceById = {};
export let nationalDetails = {};
export let photoIds = new Set();
let atlasState = null;
let writeUrl = () => {};
const listeners = new Set();

export function initStore(data, search, onUrl) {
  atlas = data;
  resources = data.resources || [];
  countries = data.countries || {};
  sourceById = Object.fromEntries((data.sourceRegistry || []).map(source => [source.id, source]));
  nationalDetails = data.nationalDetails || {};
  photoIds = new Set(data.photos || []);
  writeUrl = onUrl;
  atlasState = parseAtlasState(search, data.catalog, resources);
}

export function getState() { return atlasState; }
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function syncUrl() { writeUrl(serializeAtlasState(atlasState)); }
// Troca o estado sem redesenhar tudo: quem chama atualiza só o que mudou.
export function replaceState(nextState) { atlasState = nextState; }
export function commitState(nextState) {
  atlasState = nextState;
  listeners.forEach(listener => listener());
  syncUrl();
}
```

Mova para o mesmo arquivo, com `export`: `primaryLayerState`, `secondaryLayerState`, `contextForLayerState`, `primaryContext`, `secondaryContext`, `compareContexts`, `visibleContexts`, `isPointStage` e `comparableStages`.

- [ ] **Step 4: Escrever `src/ui/dom.mjs`**

```js
// Referências da página, preenchidas uma vez por initDom.
export const dom = {};
const IDS = ['resourceGroups', 'resourceHint', 'activeLayersBar', 'layerAnnouncer', 'primaryStageTabs', 'secondaryStageTabs',
  'secondaryStageGroup', 'primaryStageLabel', 'secondaryStageLabel', 'addLayerButton', 'addLayerLabel', 'compareStagesButton',
  'shareButton', 'mapCanvas', 'primaryMapCaption', 'comparisonMapMount', 'legend', 'tooltip', 'analysisGrid', 'countryPanel',
  'countryDrawerTitle', 'countryContent', 'countryCloseButton', 'activeCountrySummary', 'drawerBackdrop', 'layerInfoButton',
  'layerInfoDialog', 'layerInfoSwitch', 'metaPanel', 'helpButton', 'helpDialog', 'industrialSiteDialog', 'industrialSiteTitle',
  'industrialSiteContent', 'resourceRail', 'mobileDock', 'loadFailure'];

export function initDom() {
  for (const id of IDS) {
    dom[id] = document.getElementById(id);
    if (!dom[id]) throw new Error(`Elemento ausente na página: ${id}`);
  }
  dom.svg = document.getElementById('worldmap');
  dom.explorePresets = document.querySelector('.explore-presets');
  dom.panels = document.querySelector('.principal > .paineis');
  dom.mapIsoList = [...dom.svg.querySelectorAll('path.country')].map(path => path.id);
}

export function refocus(selector) { document.querySelector(selector)?.focus({ preventScroll: true }); }
```

- [ ] **Step 5: Ver o teste passar e fazer o commit**

Run: `node --test tests/ui-store.test.mjs`
Expected: 2 testes aprovados.

```bash
git add src/ui/store.mjs src/ui/dom.mjs tests/ui-store.test.mjs
git commit -m "refactor(interface): isola o estado e as referências da página"
```

### Task 8: Mover o desenho e os eventos para os módulos

**Files:**
- Create: `src/ui/format.mjs`, `sources.mjs`, `legend.mjs`, `map.mjs`, `catalog.mjs`, `analysis.mjs`, `tooltip.mjs`, `inspect.mjs` e `main.mjs`, todos em `src/ui/`
- Modify: `scripts/render.mjs`, `src/index.template.html`, `tests/national-details.test.mjs`, `tests/demo.test.mjs`
- Delete: `src/app.js`, `src/runtime-refinements.js`
- Test: `tests/ui-render.test.mjs`

- [ ] **Step 1: Escrever o teste de desenho com texto malicioso**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { initStore, primaryContext } from '../src/ui/store.mjs';
import { sourceLink } from '../src/ui/sources.mjs';
import { analysisCard } from '../src/ui/analysis.mjs';
import { rampBlock } from '../src/ui/legend.mjs';
import { stageCard } from '../src/ui/catalog.mjs';
import { tooltipBlock } from '../src/ui/tooltip.mjs';

const mal = `"'><img src=x onerror="x">`;
const data = await loadDemoData(fileURLToPath(new URL('../', import.meta.url)));
for (const resource of data.resources) {
  resource.label += mal;
  for (const stage of resource.stages) { stage.label += mal; stage.unit += mal; stage.reference_period += mal; stage.source.publisher += mal; }
}
for (const iso of Object.keys(data.countries)) data.countries[iso] += mal;
initStore(data, '', () => {});

test('cartões, legenda, etapas e dica mostram o texto sem criar marcação', () => {
  const context = primaryContext();
  const iso = Object.keys(context.stage.values)[0];
  for (const part of [analysisCard(context), rampBlock(context), tooltipBlock(context, iso, false),
    stageCard(context.resource, context.stage, true, 'primary', 1, false)]) {
    assert.doesNotMatch(String(part), /<img/);
    assert.match(String(part), /&lt;img/);
  }
});
test('fonte sem endereço válido aparece sem link', () => {
  assert.doesNotMatch(String(sourceLink({ publisher: 'P', url: 'javascript:x' })), /<a /);
  assert.match(String(sourceLink({ publisher: 'P', url: 'https://a.invalid' })), /<a href="https:\/\/a\.invalid"/);
});
test('todo módulo da interface pode ser importado sem página', async () => {
  const dir = new URL('../src/ui/', import.meta.url);
  for (const file of readdirSync(dir)) await import(new URL(file, dir));
});
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/ui-render.test.mjs`
Expected: FAIL com `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Mover as funções**

Mova cada função com o corpo e os comentários atuais, sem reescrever a lógica. Constantes e variáveis acompanham a função que as usa. `STATUS_LABELS` fica em `format.mjs` e `INDUSTRIAL_MEASURE_LABELS`, em `sources.mjs`, ambas com `export`, porque outros módulos as importam.

| Módulo | Funções |
|---|---|
| `format.mjs` | `fmtNumber`, `displayValue`, `stageStats`, `relativePosition`, `rankPosition`, `unitValue`, `nameFor`, `safeOriginLabel`, `isoForPath`, `resourceIcon`, `normalizedValue`, `industrialValue`, `industrialMetricLabel`, `measureGlyph`, `badgeIcon` |
| `sources.mjs` | `registrySource`, `sourceAccessMeta`, `sourceLink`, `glossaryTerm`, `coverageText`, `auditSourcesHtml`, `renderContext`, `visibilitySummaryHtml`, `industrialEvidenceHtml`, `comparabilityHtml` |
| `legend.mjs` | `scaleSwitch`, `rampBlock`, `patternBlock`, `statusLegendHtml`, `statusBlocks`, `pointLegendHtml`, `renderLegend`, `thinRampMarks` |
| `map.mjs` | `ensureOverlayInfrastructure`, `ariaLabelForIso`, `clearIndustrialPoints`, `svgNode`, `renderIndustrialPoints`, `paintMapInstance`, `clearOverlay`, `paintOverlay`, `cloneWorldmap`, `buildWorldmapTemplate`, `buildComparisonMap`, `ensureHighlightLayer`, `ensureOceanLabels`, `markFillTransition`, `renderMaps`, `fitMapAbovePanels` |
| `catalog.mjs` | `unavailableResourceBadge`, `setHint`, `renderResources`, `stageTypeTag`, `renderActiveLayers`, `announceLayer`, `stageCard`, `stageButtons`, `thumbnailFor`, `paintThumbnails`, `fillStageList`, `renderStages`, `setButtonLabel`, `renderToolbarState` |
| `analysis.mjs` | `rankingName`, `rankingShortLabel`, `rankRow`, `pointAnalysisCard`, `analysisCard`, `renderAnalysis` |
| `tooltip.mjs` | `tooltipBlock`, `placeTooltip`, `showTooltip`, `hideTooltip`, `linkHighlight` |
| `inspect.mjs` | `resourceLead`, `renderLayerInfo`, `detailSource`, `renderNationalDetails`, `renderCountryProfile`, `setDrawerOpen`, `openCountry`, `closeCountry`, `openDialog`, `closeDialog`, `openLayerInfo`, `openAuditInfo`, `industrialSiteByKey`, `industrialCoordinateSource`, `industrialMeasureSource`, `industrialPrecisionLabel`, `formatCoordinate`, `renderIndustrialSiteInspector`, `openIndustrialSite` |

`main.mjs` é o último módulo e recebe `activateExplorePreset`, `renderAll`, `dismissGlossaryTip` e todos os `addEventListener` do arquivo atual.

Troque as referências compartilhadas:

| Em `app.js` | Nos módulos |
|---|---|
| `atlasState`, na leitura | `getState()` |
| `commitState(x)` | igual, importada de `store.mjs` |
| `atlasState = x`, em `openCountry` e `closeCountry` | `replaceState(x)` |
| `legend`, `tooltip`, `svg` e demais elementos | `dom.legend`, `dom.tooltip`, `dom.svg` etc. |
| `el('id')` | `dom.id` |
| `mapIsoList`, `paineis` | `dom.mapIsoList`, `dom.panels` |

Variáveis que mais de um módulo usa passam a ter funções:

| Variável | Dono | Funções exportadas |
|---|---|---|
| `addingSecondary` | `catalog.mjs` | `isAddingSecondary()`, `setAddingSecondary(value)` |
| `openFamilies` | `catalog.mjs` | `openFamily(id)`, `toggleFamily(id)`, que devolve o novo estado, e `initCatalog()`, que abre as famílias das camadas iniciais |
| `infoTarget`, `pendingAuditResource` | `inspect.mjs` | `switchLayerInfo(target)`, com o corpo do ouvinte de `layerInfoSwitch` |
| `drawerTrigger` | `inspect.mjs` | `openCountryDrawer(trigger)`, com o que o dock do celular faz hoje |
| `lastTooltipIso` | `tooltip.mjs` | `resetTooltip()`, com a primeira linha de `renderAll` |

As funções de `runtime-refinements.js` ficam assim: `normalizeOverlayClones` e o observador do mapa em `map.mjs`, dentro de `watchOverlayClones()`; `updateLayerLimitHint` e o observador do botão em `catalog.mjs`, dentro de `watchLayerLimit()`.

- [ ] **Step 4: Montar `main.mjs`**

O corpo dos ouvintes não muda, fora as trocas acima. A ordem de partida é esta:

```js
function renderAll() {
  resetTooltip();
  renderResources();
  renderActiveLayers();
  renderStages();
  renderToolbarState();
  renderMaps();
  renderAnalysis();
  renderCountryProfile();
}

function start() {
  initDom();
  initStore(window.__ATLAS_DATA__, location.search,
    query => history.replaceState(null, '', `${location.pathname}${query}${location.hash || ''}`));
  initCatalog();
  subscribe(() => {
    // a instalação inspecionada é efêmera: trocar recurso ou etapa fecha o inspetor sem devolver o foco a um marcador que vai ser redesenhado
    if (dom.industrialSiteDialog.open) closeDialog(dom.industrialSiteDialog, { restoreFocus: false });
    renderAll();
  });
  bindEvents();
  watchPanelSize();
  dom.svg.classList.add('mapa-svg');
  dom.svg.setAttribute('preserveAspectRatio', 'xMaxYMid meet');
  ensureHighlightLayer();
  ensureOceanLabels();
  if (isPointStage(primaryContext()?.stage)) setHint('Camadas pontuais industriais não entram no cruzamento nem na comparação de etapas.');
  renderAll();
  if (getState().selectedCountry) setDrawerOpen(true);
  watchOverlayClones();
  watchLayerLimit();
  dom.loadFailure.hidden = true;
}

if (typeof document !== 'undefined') start();
```

`bindEvents()` reúne os ouvintes. `watchPanelSize()` cria os três `ResizeObserver` de hoje, com a mesma verificação de suporte. O código do botão oculto de tema continua aqui e sai no PR 3.

- [ ] **Step 5: Trocar a montagem em `scripts/render.mjs`**

Importe `bundleModules` de `./bundle.mjs`. Acrescente, antes de `assembleAtlas`:

```js
// Ordem de montagem: cada módulo só importa os que vêm antes.
export const APP_MODULES = ['logic.mjs', 'legend-scale.mjs', 'state.mjs', 'provenance.mjs', 'visibility.mjs', 'comparability.mjs',
  'industrial-points.mjs', 'html.mjs', 'ui/store.mjs', 'ui/dom.mjs', 'ui/format.mjs', 'ui/sources.mjs', 'ui/legend.mjs', 'ui/map.mjs',
  'ui/catalog.mjs', 'ui/analysis.mjs', 'ui/tooltip.mjs', 'ui/inspect.mjs', 'ui/main.mjs'];
```

Apague as leituras de `app.js`, `runtime-refinements.js` e dos módulos, e todas as constantes `…Logic`, `logic`, `stateLogic` e `withoutImports`. No lugar:

```js
  const modules = [];
  for (const name of APP_MODULES) modules.push({ name, code: await readAsset(name) });
```

Em `replacements`, apague a chave `'{{LOGIC}}'` e use `'{{APP}}': bundleModules(modules)`. No modelo, apague a linha `<script>{{LOGIC}}</script>`.

- [ ] **Step 6: Atualizar os testes que liam `src/app.js`**

Em `tests/national-details.test.mjs`, a verificação passa a percorrer `src/ui/`:

```js
  for (const f of readdirSync(new URL('../src/ui/', import.meta.url)))
    assert.doesNotMatch(read('src/ui/' + f), /Detalhes nacionais oficiais|Estatísticas oficiais de maior/, f);
```

Inclua `readdirSync` na importação de `node:fs`. Em `tests/demo.test.mjs`, o teste do aviso de falha lê `src/ui/main.mjs` e procura:

```js
 assert.match(app,/dom\.loadFailure\.hidden = true;\s*\}\s*if \(typeof document !== 'undefined'\) start\(\);\s*$/);
```

- [ ] **Step 7: Rodar os testes**

Run: `npm test`, `npm run validate` e `npm run build`
Expected: PASS, nenhuma falha. Se o empacotador acusar ordem ou nome repetido, corrija a posição da função ou o nome, sem afrouxar a regra.

- [ ] **Step 8: Commit**

```bash
git add -A src scripts tests
git commit -m "refactor(interface): divide o app.js em módulos com estado isolado"
```

### Task 9: Provar que nada mudou

**Files:** nenhum no repositório.

- [ ] **Step 1: Comparar as páginas**

`antes/index.html` vem do `origin/main` e `depois/index.html`, desta branch. Use o anexo A.
Expected: `FIM 52/52`, sem `DIFERENTE`.

- [ ] **Step 2: Provar que o comparador acusa diferença**

Troque uma palavra visível em uma cópia de `depois/index.html` e rode de novo.
Expected: linhas `DIFERENTE` com o trecho trocado. Depois, restaure a cópia.

- [ ] **Step 3: Repetir a tarefa 5 e conferir o console**

Expected: zero execuções, zero imagens, zero links e nenhum erro. Registre os resultados no texto do PR.

---

## PR 3: Atlas vivo

### Task 10: Escala azul e hachuras castanhas

**Files:**
- Modify: `src/legend-scale.mjs`, `src/ui/map.mjs`, `src/app.css`, `src/styles.css`, `design-systems/atlas-ds/styles.css`
- Test: `tests/theme.test.mjs`

`src/styles.css` é cópia da primeira parte de `design-systems/atlas-ds/styles.css`. Toda mudança em um é repetida no outro.

- [ ] **Step 1: Escrever o teste**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAMP_STOPS, rampColor } from '../src/legend-scale.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const rootBlock = css => css.match(/^:root \{[\s\S]*?^\}/m)[0];
const styles = read('src/styles.css'), app = read('src/app.css');
const token = name => (rootBlock(styles) + rootBlock(app)).match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`))?.[1];

const linear = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const luminance = hex => { const [r, g, b] = linear(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const VISIONS = {
  tipica: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  cinza: [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]],
};
function oklab(hex, vision) {
  const [r, g, b] = VISIONS[vision].map(row => Math.min(1, Math.max(0, row.reduce((sum, k, i) => sum + k * linear(hex)[i], 0))));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const deltaE = (a, b, vision) => { const x = oklab(a, vision), y = oklab(b, vision); return 100 * Math.hypot(...x.map((v, i) => v - y[i])); };

test('a escala tem os quatro tons aprovados, iguais no mapa e na legenda', () => {
  assert.deepEqual(RAMP_STOPS, [[0, '#c2d2ec'], [1 / 3, '#86a6d6'], [2 / 3, '#426eb0'], [1, '#193e78']]);
  const ramp = rootBlock(styles).match(/--ramp:\s*linear-gradient\(([^;]*)\);/)[1];
  assert.deepEqual([...ramp.matchAll(/#[0-9a-f]{6}/g)].map(x => x[0]), RAMP_STOPS.map(x => x[1]));
  assert.deepEqual([...ramp.matchAll(/([\d.]+)%/g)].map(x => Number(x[1]).toFixed(2)), RAMP_STOPS.map(x => (x[0] * 100).toFixed(2)));
});
test('linha com contorno se distingue de toda a escala em cada visão', () => {
  const line = token('--overlay'), halo = token('--overlay-halo');
  assert.deepEqual([line, halo], ['#63341b', '#ffffff']);
  for (const vision of Object.keys(VISIONS))
    for (let t = 0; t <= 100; t++) {
      const base = rampColor(t / 100);
      assert.ok(Math.max(deltaE(base, line, vision), deltaE(base, halo, vision)) >= 14.5, `${vision} ${t}`);
    }
});
test('cópia do design system tem as mesmas variáveis', () =>
  assert.equal(rootBlock(styles), rootBlock(read('design-systems/atlas-ds/styles.css'))));
```

- [ ] **Step 2: Ver o teste falhar**

Run: `node --test tests/theme.test.mjs`
Expected: FAIL nos dois primeiros testes.

- [ ] **Step 3: Trocar as cores**

Em `src/legend-scale.mjs`:

```js
export const RAMP_STOPS = [[0, '#c2d2ec'], [1 / 3, '#86a6d6'], [2 / 3, '#426eb0'], [1, '#193e78']];
```

Em `:root` de `src/styles.css` e da cópia do design system:

```css
  --ramp: linear-gradient(90deg, #c2d2ec 0%, #86a6d6 33.3333%, #426eb0 66.6667%, #193e78 100%);
```

Em `:root` de `src/app.css`, no lugar de `--overlay` e do comentário dela:

```css
  /* segunda camada: linha castanha com contorno claro. Sem o contorno, a linha some no tom mais escuro em escala de cinza
     (ΔE OKLab 0,09); com ele, a menor diferença é 31,6 (tests/theme.test.mjs) */
  --overlay: #63341b;
  --overlay-halo: #ffffff;
```

- [ ] **Step 4: Desenhar o contorno em `src/ui/map.mjs`**

Em `ensureOverlayInfrastructure`, troque a criação das linhas do padrão. O contorno vem antes da linha, nas larguras do estudo aprovado:

```js
        const diagonal = `M-${size / 2},${size / 2} L${size / 2},-${size / 2} M0,${size} L${size},0 M${size / 2},${size * 1.5} L${size * 1.5},${size / 2}`;
        const crossed = `M-${size / 2},${size / 2} L${size / 2},${size * 1.5} M0,0 L${size},${size} M${size / 2},-${size / 2} L${size * 1.5},${size / 2}`;
        const shapes = bin === 4 ? [diagonal, crossed] : [diagonal];
        const stroke = (d, className, width) => pattern.appendChild(svgNode('path', { d, fill: 'none', class: className, 'stroke-width': width }));
        shapes.forEach(d => stroke(d, 'overlay-pattern-halo', bin >= 3 ? '2.1' : '2.6'));
        shapes.forEach(d => stroke(d, 'overlay-pattern-stroke', '1.05'));
        defs.appendChild(pattern);
```

O valor zero da segunda camada só tem a linha da fronteira, que também precisa de contorno. Na criação dos clones, antes de `group.appendChild(clone)`:

```js
        const halo = clone.cloneNode(false);
        halo.classList.replace('overlay-country', 'overlay-halo');
        halo.style.fill = 'none';
        halo.style.stroke = 'none';
        group.appendChild(halo);
```

Em `clearOverlay`, inclua os contornos: o seletor passa a `'.overlay-country, .overlay-halo'`. Em `paintOverlay`, depois de zerar `fill` e `stroke`:

```js
      const halo = path.previousElementSibling;
      halo.style.stroke = 'none';
```

No caso `bin === 0`, antes do `return`:

```js
        halo.style.stroke = 'var(--overlay-halo)';
        halo.style.strokeWidth = '3';
```

Junto da cor das linhas:

```js
    defs.querySelectorAll('.overlay-pattern-halo').forEach(node => { node.style.stroke = 'var(--overlay-halo)'; });
```

- [ ] **Step 5: Rodar os testes**

Run: `npm test` e `npm run build`
Expected: PASS, nenhuma falha.

- [ ] **Step 6: Conferir na tela**

Com Algodão e Eletricidade cruzados, em 1440 × 810 e 390 × 844, confira: os quatro padrões se distinguem; o tom de baixo continua legível no padrão 4; o zero aparece; países pequenos mostram a segunda camada. Repita com escala de cinza. Se algum ponto falhar, pare e entregue as imagens e as medidas ao coordenador, sem trocar cor.

- [ ] **Step 7: Commit**

```bash
git add src/legend-scale.mjs src/ui/map.mjs src/app.css src/styles.css design-systems/atlas-ds/styles.css tests/theme.test.mjs
git commit -m "feat(mapa): aplica a escala azul e as hachuras castanhas com contorno (DDR-021)"
```

### Task 11: Cores da interface e cabeçalho

**Files:**
- Modify: `src/styles.css`, `design-systems/atlas-ds/styles.css`, `src/app.css`, `src/index.template.html`, `src/ui/main.mjs`
- Test: `tests/theme.test.mjs`

- [ ] **Step 1: Acrescentar os testes a `tests/theme.test.mjs`**

```js
test('textos, contornos e foco cumprem o contraste mínimo', () => {
  for (const [front, back, min] of [['--ink', '--paper', 4.5], ['--ink-2', '--paper-2', 4.5], ['--ink-3', '--paper-2', 4.5],
    ['--ink-3', '--ocean', 4.5], ['--ink-3', '--accent-soft', 4.5], ['--ink-4', '--ocean', 4.5], ['--accent-ink', '--accent-soft', 4.5],
    ['--accent', '--paper', 4.5], ['--header-ink', '--header', 4.5], ['--header-active', '--header', 4.5], ['--header-focus', '--header', 3],
    ['--line-strong', '--paper', 3], ['--line-strong', '--paper-2', 3], ['--line-strong', '--ocean', 3], ['--data-bar', '--paper', 3]])
    assert.ok(contrast(token(front), token(back)) >= min, `${front} sobre ${back}`);
});
test('o botão de tema sem função não existe mais', () => {
  assert.doesNotMatch(read('src/index.template.html'), /themeToggle|theme-icon|data-theme/);
  assert.doesNotMatch(read('src/ui/main.mjs'), /themeToggle|syncThemeToggle|dataset\.theme/);
});
```

- [ ] **Step 2: Ver os testes falharem**

Run: `node --test tests/theme.test.mjs`
Expected: FAIL nos dois testes novos.

- [ ] **Step 3: Trocar os valores de `:root`**

Em `src/styles.css` e na cópia do design system, mude só estes valores. Atualize os comentários que falam em papel, rosa ou luminância da escala antiga.

```css
  --paper: #ffffff;
  --paper-2: #eef2f5;
  --ocean: #e9edf3;
  --ocean-fade: #eef2f5;
  --panel: #ffffff;
  --panel-2: #ffffff;
  --line-soft: #e1e7ee;
  --line: #bcc9d6;
  --line-strong: #718398;
  --surface-muted: #eef2f5;
  --segment-active: #101f32;
  --ink: #172635;
  --ink-2: #3e5065;
  --ink-3: #43566a;
  --ink-4: #43566a;
  --accent: #185762;
  --accent-ink: #185762;
  --accent-soft: #deeff0;
  --accent-line: #718398;
  --data-reported: #426eb0;
  --data-bar: #426eb0;
  --no-data: #fdfdfd;
  --stack-1: #193e78;
  --stack-3: #86a6d6;
  --stack-rest: #e1e7ee;
  --radius-md: 9px;
  --radius-lg: 14px;
```

As duas ocorrências de `#ebf0f3` passam a `var(--ocean-fade)`. As cores das famílias, os padrões de estado e a tipografia não mudam.

- [ ] **Step 4: Escrever o cabeçalho em `src/app.css`**

Em `:root`:

```css
  --header: #101f32;
  --header-ink: #ffffff;
  --header-active: #a8d5d7;
  --header-focus: #d1f3f2;
  --shadow-panel: 0 2px 6px #101f320d, 0 12px 32px #101f3212;
```

Depois da regra `.nav-acoes`:

```css
.nav { background: var(--header); border-bottom-color: var(--header); color: var(--header-ink); }
.nav .marca-sub .t1 { color: var(--header-active); }
.nav-links { gap: 3px; height: auto; padding: 4px; border: 1px solid #ffffff26; border-radius: 12px; background: #ffffff13; }
.nav-links a { display: inline-flex; align-items: center; min-height: 34px; padding: 0 13px; border-radius: 8px; color: var(--header-ink); }
.nav .btn { align-self: auto; background: var(--accent-soft); color: var(--accent-ink); font-weight: 700; box-shadow: none; }
.nav-acoes .btn3 { min-height: 38px; padding: 0 10px; border-radius: 8px; color: var(--header-ink); transition: background-color 140ms; }
@media (hover: hover) and (pointer: fine) { .nav-links a:not([aria-current]):hover, .nav-acoes .btn3:hover { background: #ffffff13; } }
.nav :where(a, button):focus-visible { outline-color: var(--header-focus); }
```

No bloco `@media (max-width: 820px)` que já trata `.nav-acoes`:

```css
  .nav-acoes .btn3 { min-width: 44px; min-height: 44px; justify-content: center; }
```

No bloco `@media (prefers-reduced-motion: reduce)`:

```css
  .nav-acoes .btn3 { transition: none; }
```

Logo depois das regras do cabeçalho, para a dica, os controles do mapa e os painéis de baixo:

```css
.card2, .card3, .card4 { box-shadow: var(--shadow-panel); }
```

A regra atual `.card3[aria-pressed="true"]`, de `src/app.css`, precisa continuar depois desta.

- [ ] **Step 5: Remover o botão de tema**

Apague de `src/index.template.html` o botão `themeToggle` inteiro e o atributo `data-theme="light"`. Apague de `src/ui/main.mjs` o código de `themeToggleButton` e `syncThemeToggle`.

- [ ] **Step 6: Rodar os testes e fazer o commit**

Run: `npm test` e `npm run build`
Expected: PASS, nenhuma falha.

```bash
git add src design-systems tests/theme.test.mjs
git commit -m "feat(interface): aplica as cores e o cabeçalho do Atlas vivo (DDR-021)"
```

### Task 12: Conferência visual

**Files:** nenhum no repositório.

- [ ] **Step 1: Percorrer os estados**

Use os estados do anexo A em 1440 × 810, 1024 × 768, 390 × 844 e 320 × 700. Em cada um, confira corte, rolagem lateral (`document.documentElement.scrollWidth <= innerWidth`), console sem erro, foco visível no cabeçalho, contraste dos textos sobre fundo colorido e áreas de toque do cabeçalho.

- [ ] **Step 2: Separar defeito novo de antigo**

Compare com a página do `origin/main` no mesmo tamanho. Corrija o que esta branch causou. Liste no PR o que já existia e consta da `docs/FND-03-BASELINE.md`.

- [ ] **Step 3: Comparar com o estudo aprovado**

Abra `docs/wireframes/direcao-visual-autoral/index.html?tela=pc&quadro=tema` ao lado. Cabeçalho, cores de ação, mar, tons e hachuras devem corresponder. Entregue ao coordenador imagens de Um tema, Cruzamento e Aprender, no computador e no celular.

---

## Depois dos PRs

O coordenador, com os PRs 1 e 4 no `main`, cria `tests/url-rules.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl } from '../src/html.mjs';
import { httpUrl } from '../src/package-identity.mjs';

test('interface e validador aceitam os mesmos endereços', () => {
  for (const url of ['http://a.invalid', 'https://a.invalid/x?y=1#t', 'javascript:x', 'data:text/html,x', '//a.invalid', '/a', 'https://a b', 'https://a|b', 'https://', '', null, 3])
    assert.equal(safeUrl(url) !== null, httpUrl(url), String(url));
});
```

Também atualiza changelog, roadmap, arquitetura e as issues #11, #12 e #47.

## Anexo A: comparador de páginas

Na pasta de rascunho, crie `site/antes/index.html`, `site/depois/index.html` e `site/comparar.html`, com o conteúdo abaixo. Sirva com `python -I -m http.server 4181 --bind 127.0.0.1 --directory <rascunho>/site` e abra `http://127.0.0.1:4181/comparar.html`. Leva cerca de um minuto. São 13 percursos, os doze da especificação e um de teclado, em quatro tamanhos.

```html
<!doctype html><meta charset="utf-8"><title>Comparador</title><pre id="saida">rodando</pre>
<script type="module">
const telas = [[1440, 810], [1024, 768], [390, 844], [320, 700]];
const espera = ms => new Promise(r => setTimeout(r, ms));
const preset = id => d => d.querySelector(`[data-preset-resource="${id}"]`).click();
const estados = {
  inicial: [], outroTema: [preset('litio')],
  escalaRelativa: [d => d.querySelector('[data-scale="relative"]').click()],
  duasCamadas: [preset('algodao'), d => d.querySelector('#addLayerButton').click(), d => d.querySelector('[data-resource="eletricidade"]').click()],
  comparacao: [preset('algodao'), d => d.querySelector('#compareStagesButton').click()],
  pontos: [preset('fibras-celulosicas-manufaturadas')],
  pais: [d => d.querySelector('#BRA').dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true }))],
  indicador: [d => d.querySelector('#layerInfoButton').click()],
  instalacao: [preset('fibras-celulosicas-manufaturadas'), d => d.querySelector('[data-industrial-site-key]').dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true }))],
  semCamada: [d => d.querySelector('[data-available="false"]').click()],
  ajuda: [d => d.querySelector('#helpButton').click()],
  linkInvalido: [],
  tecladoEnterEsc: [d => { const p = d.querySelector('#BRA'); p.focus(); p.dispatchEvent(new d.defaultView.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); },
    d => d.dispatchEvent(new d.defaultView.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))],
};
async function retrato(versao, nome, [w, h]) {
  const f = document.createElement('iframe');
  f.style.cssText = `position:absolute;left:0;top:200px;width:${w}px;height:${h}px;border:0`;
  f.src = `${versao}/index.html${nome === 'linkInvalido' ? '?layers=%25' : ''}`;
  document.body.append(f);
  await new Promise(r => { f.onload = r; });
  const d = f.contentDocument, erros = [];
  if (!d.querySelector('[data-resource]')) erros.push('a página não iniciou');
  f.contentWindow.addEventListener('error', e => erros.push(e.message));
  for (const acao of estados[nome]) { try { acao(d); } catch (e) { erros.push(`${nome}: ${e.message}`); } await espera(30); }
  await espera(400);
  const foco = d.activeElement, copia = d.body.cloneNode(true);
  copia.querySelectorAll('script, #loadFailure').forEach(n => n.remove());
  const r = { html: copia.innerHTML.replace(/\s+/g, ' '), foco: foco ? `${foco.tagName}#${foco.id}.${foco.getAttribute('class') ?? ''}` : '',
    busca: f.contentWindow.location.search, dialogos: [...d.querySelectorAll('dialog[open]')].map(x => x.id).join(), erros };
  f.remove();
  return r;
}
const linhas = [];
for (const tela of telas) for (const nome of Object.keys(estados)) {
  const a = await retrato('antes', nome, tela), b = await retrato('depois', nome, tela), dif = [];
  if (a.html !== b.html) { let i = 0; while (a.html[i] === b.html[i]) i++; dif.push(`conteúdo: "${a.html.slice(Math.max(0, i - 40), i + 60)}" × "${b.html.slice(Math.max(0, i - 40), i + 60)}"`); }
  for (const k of ['foco', 'busca', 'dialogos']) if (a[k] !== b[k]) dif.push(`${k}: ${a[k]} × ${b[k]}`);
  if (a.erros.length || b.erros.length) dif.push(`erros: ${a.erros} × ${b.erros}`);
  linhas.push(`${dif.length ? 'DIFERENTE' : 'igual'} ${tela.join('x')} ${nome} (${a.html.length}, ${a.foco}, ${a.dialogos}, ${a.busca}) ${dif.join(' | ')}`);
  document.getElementById('saida').textContent = linhas.join('\n');
}
document.getElementById('saida').textContent += `\nFIM ${linhas.filter(l => l.startsWith('igual')).length}/${linhas.length}`;
</script>
```

## Anexo B: página com dados maliciosos

```js
// Uso: node hostil.mjs <dist/index.html> <saida.html>. Injeta marcação em todos os textos exibidos.
import { readFileSync, writeFileSync } from 'node:fs';
const [, , entrada, saida] = process.argv;
const pagina = readFileSync(entrada, 'utf8');
const [antes, resto] = pagina.split('window.__ATLAS_DATA__=');
const fim = resto.indexOf(';</script>');
const dados = JSON.parse(resto.slice(0, fim));
const mal = `"'><img src=x onerror="window.__xss=(window.__xss||0)+1">`;
const TEXTOS = new Set(['label', 'description', 'notes', 'publisher', 'title', 'unit', 'reference_period', 'site', 'producer',
  'subnational_location', 'reason', 'availability_note', 'source_note', 'license', 'via', 'conversion', 'original_unit', 'proxy_for', 'universe']);
const contexto = { label: 'Contexto', value: 'valor', reference_period: '2020', source: 'fonte' };
dados.resources[0].context = [contexto];
dados.resources[0].unavailable_stages = [{ id: 'x', label: 'Etapa', reason: 'motivo' }];
dados.resources[0].stages[0].audit_sources = [dados.sourceRegistry[0].id];
dados.nationalDetails.BRA = [{ family: dados.catalog.families[0].id, label: 'Detalhe', value: 1, unit: 'u', reference_period: '2020',
  value_origin: 'reported', source_id: dados.sourceRegistry[0].id, universe: 'universo', notes: 'nota' }];
(function visita(no) {
  for (const [chave, valor] of Object.entries(no)) {
    if (typeof valor === 'string') {
      if (TEXTOS.has(chave)) no[chave] = `T-${chave}${mal}`;
      else if (chave === 'url') no[chave] = 'javascript:window.__xss=99';
    } else if (valor && typeof valor === 'object') visita(valor);
  }
})(dados);
contexto.value += mal; contexto.source += mal;
for (const iso of Object.keys(dados.countries)) dados.countries[iso] += mal;
for (const fonte of dados.sourceRegistry) if (!fonte.url) fonte.url = 'javascript:window.__xss=99';
writeFileSync(saida, antes + 'window.__ATLAS_DATA__=' + JSON.stringify(dados).replaceAll('<', '\\u003c') + resto.slice(fim));
```
