// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const plain = text => text.replace(/<[^>]+>/g, '').replace(/\*/g, '').trim();
const page = read('src/index.template.html');
const review = read('docs/EDU-01-REVISAO.md');
const part = id => page.match(new RegExp(`<section class="editorial page" id="${id}"[\\s\\S]*?\\n</section>\\n(?=\\n<section class="editorial|<script>window)`))[0];
const PAGES = [['sobre', part('about'), 'Sobre', 7], ['licencas', part('legal'), 'Licenças e privacidade', 6]]
  .map(([space, html, title, count]) => ({ space, html, title, count, approved: review.split(`## ${title} · texto aprovado\n`)[1].split(/^## /m)[0],
    sections: [...html.matchAll(/<section class="about-section" id="([a-z]+-[a-z]+)" tabindex="-1">\s*<h2>(.+?)<\/h2>([\s\S]*?)<\/section>/g)] }));

test('o índice de cada página leva a todas as seções, e elas podem receber foco', () => {
  for (const { space, html, sections, count } of PAGES) {
    assert.equal(sections.length, count, space);
    assert.ok(sections.every(m => m[1].startsWith(space + '-')), space);
    assert.deepEqual([...html.matchAll(/<li><a href="#([^"]+)">(.+?)<\/a>/g)].map(m => [m[1], m[2]]), sections.map(m => [m[1], m[2]]));
  }
});

test('as seções trazem o texto aprovado em EDU-01-REVISAO.md, no lugar certo', () => {
  for (const { title: name, approved, sections, count } of PAGES) {
    const parts = approved.split(/^### (.+)\n/m).slice(1);
    assert.equal(parts.length, 2 * count);
    sections.forEach(([, , title, body], i) => {
      assert.equal(title, parts[2 * i]);
      for (const paragraph of parts[2 * i + 1].trim().split('\n\n')) {
        if (/^A seção (termina com as referências|traz as licenças)/.test(paragraph)) continue; // nota do documento
        assert.ok(plain(body).includes(plain(paragraph)), `${name}, ${title}: ${paragraph.slice(0, 30)}`);
      }
    });
  }
});

test('Sobre e Licenças e privacidade levam uma à outra no alto e no rodapé, e os avisos ficam no arquivo', () => {
  const [about, legal] = PAGES.map(({ html }) => ({ html, foot: html.match(/<footer[\s\S]*?<\/footer>/)[0] }));
  const link = '<a href="#licencas">Licenças e privacidade</a>', back = '<a href="#sobre">';
  assert.equal(about.html.split(link).length, 3);
  assert.ok(about.foot.includes(link));
  assert.equal(legal.html.split(back).length, 3);
  assert.ok(legal.foot.includes(back));
  // Os textos longos vêm depois do programa, e cada um tem o seu quadro na página.
  const later = page.slice(page.indexOf('<script>{{APP}}</script>'));
  for (const [box, mark] of [['nomes-de-paises', '{{CLDR_LICENSE}}'], ['fontes-tipograficas', '{{FONT_LICENSES}}']]) {
    assert.ok(legal.html.includes(`<details class="font-credits" id="${box}">`), box);
    assert.match(later, new RegExp(`<div hidden data-license="${box}"><pre class="font-license"[^>]*>${mark}</pre></div>`));
    assert.equal(page.split(mark).length, 2, mark);
  }
  assert.equal(page.match(/<a href="#(explorar|aprender|sobre|licencas)">(?=<svg)/g).length, 3, 'três itens na navegação');
});
