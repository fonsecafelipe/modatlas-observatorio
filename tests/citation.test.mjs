// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { projectCredits } from '../src/web-shell.mjs';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('CIT-01: CITATION.cff e package.json trazem a mesma versão', async () => {
  const cff = await read('../CITATION.cff');
  const version = cff.match(/^version: "?([^"\r\n]+)"?\r?$/m)?.[1];
  assert.match(version ?? '', /^\d+\.\d+\.\d+$/);
  assert.equal(version, JSON.parse(await read('../package.json')).version);
});

test('o repositório é o mesmo na citação, no link da página e nos créditos do projeto', async () => {
  const url = (await read('../CITATION.cff')).match(/^repository-code: "([^"\r\n]+)"\r?$/m)?.[1];
  assert.equal(url, 'https://github.com/fonsecafelipe/modatlas-observatorio');
  assert.ok((await read('../src/index.template.html')).includes(`<a href="${url}" target="_blank" rel="noopener">código</a>`));
  const rights = JSON.parse(await read('../docs/licensing/component-rights.json'));
  const own = projectCredits(rights.decisions ?? rights).filter(c => c.publisher === 'Felipe Fonseca');
  assert.deepEqual(own.map(c => c.url), [url, url, url]);
});

test('CIT-01: o autor tem a mesma forma na citação e na página', async () => {
  assert.match(await read('../CITATION.cff'), /family-names: "Fonseca"\r?\n\s+given-names: "Felipe"\r?\n\s+orcid: "https:\/\/orcid\.org\/0000-0003-2130-9739"/);
  const page = await read('../src/index.template.html');
  assert.match(page, />Felipe Fonseca<\/a>/);
  assert.match(page, /orcid\.org\/0000-0003-2130-9739/);
});

test('CIT-01: o CFF pede a fonte dos dados, traz o dia da release, e cada DOI está no seu lugar', async () => {
  const cff = await read('../CITATION.cff');
  assert.match(cff, /identifique separadamente a configuração consultada e as fontes dos dados/);
  assert.doesNotMatch(cff, /^identifiers:/m);
  assert.match(cff, /^date-released: \d{4}-\d{2}-\d{2}$/m);
  assert.deepEqual(cff.match(/^doi:.*$/gm)?.map(l => l.trim()), ['doi: 10.5281/zenodo.25842007']);
  assert.deepEqual(JSON.parse(await read('../packages/dois.json')).map(x => [x.release_id, x.doi]), [['eletricidade-2025-algodao-2025-26', '10.5281/zenodo.25842570']]);
});
