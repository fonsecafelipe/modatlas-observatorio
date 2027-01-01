// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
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
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'JaVaScRiPt:x', '//a.invalid', '/a', 'a.json', 'https://a b', ' https://a.invalid', 'https://', 'HTTP://a.b', 'https:a.b', '', null, undefined, 3])
    assert.equal(safeUrl(url), null, String(url));
});
