// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dom } from '../src/ui/dom.mjs';
import { bindAccessibility } from '../src/ui/main.mjs';

test('Acessibilidade reúne os controles uma vez e identifica o diálogo', async () => {
  const template = await readFile(new URL('../src/index.template.html', import.meta.url), 'utf8');
  assert.match(template, /id="accessButton"[^>]+aria-controls="accessDialog">Acessibilidade/);
  const panel = template.match(/<dialog[^>]+id="accessDialog"[^]*?<\/dialog>/)[0];
  assert.match(panel, /aria-labelledby="accessTitle"/);
  assert.match(panel, /id="accessTitle">Acessibilidade/);
  assert.match(panel, /data-close-dialog="accessDialog"/);
  for (const [name, count] of [['contrast', 1], ['focusMode', 1], ['overlayPattern', 2]]) {
    const input = new RegExp('<input[^>]+name="' + name + '"', 'g');
    assert.equal(template.match(input).length, count);
    assert.equal(panel.match(input).length, count);
  }
});

test('contraste, foco e orientação são independentes e reversíveis', t => {
  const attrs = new Set();
  const events = {};
  const listen = (name, handler) => { events[name] = handler; };
  const before = { ...dom };
  t.after(() => {
    delete globalThis.document;
    for (const key of Object.keys(dom)) delete dom[key];
    Object.assign(dom, before);
  });
  globalThis.document = { documentElement: {
    toggleAttribute: (name, enabled) => enabled ? attrs.add(name) : attrs.delete(name)
  } };
  dom.workspace = { dataset: {} };
  dom.svg = { querySelector: () => null };
  dom.accessButton = { addEventListener: listen };
  dom.accessDialog = { addEventListener: listen, showModal() { this.open = true; } };
  bindAccessibility();
  events.click({ currentTarget: dom.accessButton });
  assert.equal(dom.accessDialog.open, true);
  const change = (name, checked, value) => events.change({ target: { name, checked, value } });
  change('focusMode', true);
  change('contrast', true);
  change('overlayPattern', true, 'horizontal');
  assert.deepEqual([...attrs], ['data-focus-mode', 'data-contrast']);
  change('focusMode', false);
  assert.deepEqual([...attrs], ['data-contrast']);
  assert.equal(dom.workspace.dataset.pattern, 'horizontal');
  change('contrast', false);
  change('overlayPattern', true, 'diagonal');
  assert.equal(attrs.size, 0);
  assert.equal(dom.workspace.dataset.pattern, 'diagonal');
});

test('o CSS mantém selecionado, desativado e foco distinguíveis', async () => {
  const css = await readFile(new URL('../src/app.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-contrast\] :is\(#workspace\) \[aria-pressed=true\] \{[^}]*background: var\(--accent\)/);
  assert.match(css, /\[data-contrast\][^{]*button:disabled \{[^}]*dashed/);
  assert.match(css, /\[data-focus-mode\][^{]*:focus-within \{[^}]*outline: 3px solid/);
  assert.match(css, /\[data-focus-mode\] \*[^{]*\{[^}]*animation: none/);
});
