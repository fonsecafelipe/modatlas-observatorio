// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #47: a página web só roda os próprios scripts e só busca dados no próprio endereço.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific } from '../fixtures/scientific-copy.mjs';
import { assembleAtlas, buildPayload } from '../scripts/render.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const payload = buildPayload(await loadDemoData(root));
const edition = asScientific(structuredClone(payload));
edition.catalog.notice = 'Edição privada para conferência, ainda não publicada.';
const opening = structuredClone(edition);
opening.catalog.opening = true;
const [web, portable, open, openPortable] = await Promise.all([assembleAtlas(root, payload, true), assembleAtlas(root, payload), assembleAtlas(root, edition, true), assembleAtlas(root, edition)]);
const policyOf = html => /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html)?.[1];

test('a página web leva a política antes dos estilos e dos scripts', () => {
  const at = web.html.indexOf('http-equiv="Content-Security-Policy"');
  assert.ok(at > 0 && at < web.html.indexOf('<style>') && at < web.html.indexOf('<script'));
  // A lista inteira: uma diretiva a mais também pode anular a proteção.
  const [scripts, rest] = [true, false].map(own => policyOf(web.html).split('; ').filter(rule => rule.startsWith('script-src') === own));
  assert.deepEqual(rest, ["default-src 'none'", "style-src 'unsafe-inline'", 'font-src data:', 'img-src data: blob:', "connect-src 'self'", "base-uri 'none'", "form-action 'none'"]);
  assert.equal(scripts.length, 1);
  assert.match(scripts[0], /^script-src( 'sha256-[A-Za-z0-9+/]{43}=')+$/);
});
test('cada script da página está na política, e nenhum outro', () => {
  // Na edição, o bloco de dados do Schema não é script e fica fora da política.
  assert.equal(policyOf(open.html).match(/sha256-/g).length, 3);
  const scripts = [...web.html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  assert.equal(scripts.length, 3);
  assert.deepEqual(policyOf(web.html).split('; ').find(rule => rule.startsWith('script-src')).split(' ').slice(1), scripts);
});
test('o arquivo único segue sem política, e nenhuma saída leva a marca do modelo', () => {
  assert.equal(policyOf(portable.html), undefined);
  for (const { html } of [web, portable]) assert.doesNotMatch(html, /politica-de-conteudo|previa-de-link/);
});
test('no celular, os seletores da comparação dividem a largura da barra', () => {
  const css = readFileSync(root + 'src/app.css', 'utf8').replaceAll('\r\n', '\n');
  // Só dentro do bloco de até 820 px: fora dele, a barra não muda.
  const blocks = css.split(/^(?=@media)/m).map(part => part.slice(0, part.search(/^\}/m)));
  for (const rule of ['#compareBar label { order: -1; flex: 1 0 calc(50% - 4px);', '#compareBar select { flex: 1; width: 0; max-width: none;']) {
    assert.equal(css.split(rule).length, 2, rule);
    assert.ok(blocks.some(block => block.startsWith('@media (max-width:820px) {') && block.includes('\n  ' + rule)), rule);
  }
});
test('só a edição na web leva a prévia de link, com textos já em Sobre', () => {
  for (const { html } of [web, portable, openPortable]) assert.doesNotMatch(html, /property="og:|ld\+json/);
  const field = name => new RegExp(`<meta property="og:${name}" content="([^"]*)">`).exec(open.html)?.[1];
  const about = open.html.slice(open.html.indexOf('id="about"'));
  assert.ok(about.includes(field('title')) && about.includes(field('description')));
  assert.deepEqual([field('type'), field('locale'), field('site_name')], ['website', 'pt_BR', 'ModAtlas']);
  const app = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(open.html)[1]);
  assert.deepEqual(app, { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'ModAtlas', description: field('description'), inLanguage: 'pt-BR',
    applicationCategory: 'EducationalApplication', isAccessibleForFree: true,
    author: { '@type': 'Person', name: 'Felipe Fonseca', sameAs: 'https://orcid.org/0000-0003-2130-9739' },
    license: ['https://www.gnu.org/licenses/agpl-3.0.html', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'] });
  assert.ok(about.includes(app.author.sameAs) && about.includes(app.author.name));
  // A edição privada não anuncia endereço nem imagem.
  assert.doesNotMatch(open.html, /og:url|og:image|rel="canonical"|modatlas\.duckdns/);
  assert.deepEqual([app.url, app.image, open.image], [undefined, undefined, null]);
});
test('só a versão da abertura, marcada nos textos da edição, leva o endereço público e a imagem do link', async () => {
  const site = 'https://modatlas.duckdns.org/', { html, image, hashes } = await assembleAtlas(root, opening, true);
  const field = name => new RegExp(`<meta property="og:${name}" content="([^"]*)">`).exec(html)?.[1];
  assert.match(image.name, /^imagem-de-link-[a-f0-9]{64}\.jpg$/);
  assert.equal(image.name.slice(15, 79), createHash('sha256').update(image.bytes).digest('hex'));
  assert.deepEqual([field('url'), field('image'), field('image:type'), field('image:width'), field('image:height')], [site, site + image.name, 'image/jpeg', '1200', '630']);
  assert.ok(field('image:alt'));
  assert.equal(html.split(`<link rel="canonical" href="${site}">`).length, 2);
  const app = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.deepEqual([app.url, app.image], [site, site + image.name]);
  assert.notEqual(hashes.assets_sha256, open.hashes.assets_sha256, 'a autorização cobre a imagem');
  // Largura e altura reais, no bloco SOF do JPEG.
  const at = image.bytes.findIndex((byte, i) => byte === 0xff && [0xc0, 0xc2].includes(image.bytes[i + 1]));
  assert.deepEqual([image.bytes.readUInt16BE(at + 7), image.bytes.readUInt16BE(at + 5)], [1200, 630]);
  assert.equal((await assembleAtlas(root, opening)).image, null, 'o arquivo único não leva');
  assert.ok(html.includes(opening.catalog.notice), 'o aviso no topo pode continuar');
  const demo = structuredClone(payload), off = structuredClone(edition);
  Object.assign(demo.catalog, { opening: true });
  Object.assign(off.catalog, { opening: false });
  for (const other of [demo, off]) assert.equal((await assembleAtlas(root, other, true)).image, null, 'nem a demonstração, nem a marca desligada');
});
test('Licenças e privacidade leva ao código e às licenças, com o texto aprovado', () => {
  const about = /<section class="about-section" id="licencas-codigo"[\s\S]*?<\/section>/.exec(web.html)[0];
  assert.ok(about.replace(/<\/?a\b[^>]*>/g, '').includes('<p>O código é distribuído sob a licença AGPL-3.0-only, e os textos'));
  for (const [url, text] of [['https://github.com/fonsecafelipe/modatlas-observatorio', 'código'], ['https://www.gnu.org/licenses/agpl-3.0.html', 'AGPL-3.0-only'],
    ['https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0']]) assert.ok(about.includes(`<a href="${url}" target="_blank" rel="noopener">${text}</a>`), text);
});
