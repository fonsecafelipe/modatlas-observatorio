# Conferência na entrada: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o validador de pacotes recusar endereços de direitos inválidos e textos com marcação HTML.

**Architecture:** Duas funções em `src/package-identity.mjs`, arquivo que o CI já copia da versão base. O validador as aplica depois do esquema, e a barreira de publicação passa a usar a mesma regra de endereço.

**Tech Stack:** Node.js 22 e `node:test`, sem dependências.

**Especificação:** [2026-12-22-base-interface-design.md](../specs/2026-12-22-base-interface-design.md), seção 6

**Situação em 22/12/2026:** concluído, no `main` pelo PR #67 do repositório anterior, com testes a mais que os deste plano.

---

## Antes de começar

- Branch `feat/conferencia-entrada`, em worktree próprio, criada do `origin/main` atualizado.
- Não crie arquivo novo em `src/`: o CI copia uma lista fixa da versão base, e um arquivo ausente nela quebra a verificação.
- Não mude `schemas/`, `fixtures/packages/`, `docs/licensing/`, `docs/curation/`, `CHANGELOG.md` nem `docs/ROADMAP.md`.
- Os testes usam só campos aceitos pelo esquema: sem PowerShell 7, um campo inexistente passa aqui e falha no CI.
- Não envie a branch nem abra PR. O coordenador faz isso depois da revisão.

### Task 1: Regras `URL` e `MARKUP`

**Files:**
- Modify: `src/package-identity.mjs`, `src/package-validation.mjs`, `tests/package-store.test.mjs`
- Test: `tests/package-validation.test.mjs`

- [ ] **Step 1: Escrever os testes, no fim de `tests/package-validation.test.mjs`**

```js
test('URL recusa endereço de direitos que não seja http ou https, sem reproduzir o texto', t => {
  for (const file of ['rights.json', 'releases/demo-a/rights.json']) {
    for (const field of ['license_url', 'evidence_url']) {
      for (const url of ['javascript:segredo', 'data:text/html,segredo', '//segredo.invalid', 'segredo', 'https://', 'https://a segredo']) {
        const f = fixture(t), rows = f.get(file);
        rows[0][field] = url;
        f.put(file, rows);
        const x = validatePackages(f.root);
        assert.ok(x.errors.some(e => e.rule === 'URL' && e.file === file && e.row === 1), `${file} ${field} ${url}`);
        assert.ok(!JSON.stringify(x).includes('segredo'));
      }
    }
  }
});
test('URL aceita http, https e ausência', t => {
  for (const url of ['http://alfa.invalid/x', 'https://alfa.invalid/x?y=1', null]) {
    const f = fixture(t), rows = f.get('rights.json');
    rows[0].license_url = url;
    f.put('rights.json', rows);
    assert.ok(!validatePackages(f.root).errors.some(e => e.rule === 'URL'), String(url));
  }
});
test('MARKUP recusa marcação HTML nos textos, sem reproduzir o texto', t => {
  for (const text of ['<b>segredo</b>', '<img src=x onerror=segredo', '<!-- segredo -->', '<!DOCTYPE segredo>', '</p>segredo']) {
    const f = fixture(t);
    f.mutate('sources', rows => { rows[0].locator = text; });
    const x = validatePackages(f.root);
    assert.ok(x.errors.some(e => e.rule === 'MARKUP' && e.file === packagePath + 'sources.json' && e.row === 1), text);
    assert.ok(!JSON.stringify(x).includes('segredo'));
  }
});
test('MARKUP aceita aspas e sinais comuns', t => {
  const f = fixture(t);
  f.mutate('sources', rows => { rows[0].locator = `"A" & 'B' -> C, < 0,5, <0,5, a < b > c`; });
  assert.ok(!validatePackages(f.root).errors.some(e => e.rule === 'MARKUP'));
});
```

- [ ] **Step 2: Ver os testes falharem**

Run: `node --test tests/package-validation.test.mjs`
Expected: FAIL em "URL recusa endereço de direitos…" e "MARKUP recusa marcação HTML…". Os dois testes de aceitação já passam.

- [ ] **Step 3: Escrever as funções, no fim de `src/package-identity.mjs`**

```js
// Endereço http ou https completo, sem espaço nem barra vertical.
export function httpUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value) || /[\s|]/.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !!url.hostname;
  } catch { return false; }
}

// "<" seguido de letra, "/", "!" ou "?" abre marcação HTML. "->", "< 0,5" e "a < b" são texto comum.
export function hasMarkup(value) {
  if (typeof value === 'string') return /<[a-z/!?]/i.test(value);
  return value !== null && typeof value === 'object' && Object.values(value).some(hasMarkup);
}
```

- [ ] **Step 4: Aplicar no validador**

Em `src/package-validation.mjs`, a importação passa a:

```js
import { httpUrl, hasMarkup, observationKey, assertStableSeries, assertTracedCorrections,
  sameSourceEdition, sameEntity, legacyLayer } from './package-identity.mjs';
```

Antes de `const get = p => documents.get(p)?.value;`:

```js
  for (const [p,{value}] of documents) {
    if (value === null) continue;
    if (Array.isArray(value)) value.forEach((row,i)=>{if(hasMarkup(row))fail(p,'MARKUP',i+1);});
    else if (hasMarkup(value)) fail(p,'MARKUP');
  }

```

Na função `rights`, depois da linha que confere `verified_at`:

```js
      if([x.license_url,x.evidence_url].some(url=>url!==null&&!httpUrl(url)))fail(f,'URL',i+1);
```

- [ ] **Step 5: Ajustar o exemplo de um teste existente**

Em `tests/package-store.test.mjs`, no teste "relatório separa acréscimo de correção e não mostra valores", troque `'Outro motivo | <b>'` por `'Outro motivo | < 0,5'`. O pacote com `<b>` agora é recusado, como se espera, e o teste trata de outra coisa.

- [ ] **Step 6: Ver os testes passarem**

Run: `npm test`
Expected: PASS, nenhuma falha. Sem PowerShell 7, dois testes de esquema são pulados.

- [ ] **Step 7: Commit**

```bash
git add src/package-identity.mjs src/package-validation.mjs tests/package-validation.test.mjs tests/package-store.test.mjs
git commit -m "feat(dados): recusa endereço inválido e marcação HTML nos pacotes (#41, #47)"
```

### Task 2: Uma só regra de endereço e manual de erros

**Files:**
- Modify: `src/publication-gate.mjs`, `docs/DATA-VALIDATION.md`

- [ ] **Step 1: Conferir que a barreira passa antes da mudança**

Run: `node --test tests/publication-gate.test.mjs`
Expected: PASS, nenhuma falha.

- [ ] **Step 2: Usar a função compartilhada**

Em `src/publication-gate.mjs`, apague a constante `http` inteira e acrescente, depois da importação de `package-release.mjs`:

```js
import { httpUrl as http } from './package-identity.mjs';
```

- [ ] **Step 3: Conferir que o resultado não mudou**

Run: `npm test` e `npm run build`
Expected: PASS, nenhuma falha.

- [ ] **Step 4: Documentar os códigos**

Em `docs/DATA-VALIDATION.md`, depois da linha de `RIGHTS_REFERENCE`:

```markdown
| URL | Em `rights.json`, `license_url` e `evidence_url` são `null` ou um endereço completo, `http` ou `https`, sem espaço. |
| MARKUP | Retire a marcação HTML do registro indicado. O sinal `<` seguido de letra, `/`, `!` ou `?` é recusado. Aspas, `&`, `->`, `< 0,5` e `a < b` são aceitos. |
```

- [ ] **Step 5: Commit**

```bash
git add src/publication-gate.mjs docs/DATA-VALIDATION.md
git commit -m "refactor(dados): unifica a regra de endereço e documenta os novos erros"
```

### Task 3: Prova final

- [ ] **Step 1: Rodar tudo**

Run: `npm run validate`, `npm test` e `npm run build`
Expected: PASS. `npm run validate:packages` exige PowerShell 7; nesta máquina, a prova fica com o CI.

- [ ] **Step 2: Conferir o alcance**

Run: `git diff --name-only origin/main`
Expected: só `docs/DATA-VALIDATION.md`, `src/package-identity.mjs`, `src/package-validation.mjs`, `src/publication-gate.mjs`, `tests/package-store.test.mjs` e `tests/package-validation.test.mjs`.
