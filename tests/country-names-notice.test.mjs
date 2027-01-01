// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #9: parte dos nomes de países vem do Unicode CLDR 48. A licença pede que o aviso de direitos e o texto dela
// acompanhem as cópias, e o HTML circula sem o repositório.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { asScientific } from '../fixtures/scientific-copy.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { assembleAtlas, buildPayload } from '../scripts/render.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { buildShell, offeredStages } from '../src/web-shell.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const stored = readFileSync(root + 'LICENSES/Unicode-3.0.txt', 'utf8').replaceAll('\r\n', '\n'), license = stored.trim();
const demo = buildPayload(await loadDemoData(root));
const shell = buildShell(demo, offeredStages(buildArtifacts(await loadWebPilot())));
const read = text => text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

test('o aviso e a licença dos nomes do CLDR acompanham a página, nas versões portátil, web e científica', async () => {
  for (const [name, payload, web] of [['portátil', demo, false], ['web', shell, true], ['científica', asScientific(structuredClone(shell)), true]]) {
    const { html } = await assembleAtlas(root, payload, web);
    const credits = html.match(/<section class="about-section" id="licencas-nomes"[\s\S]*?<\/section>/)[0];
    const [, credit] = credits.match(/<p>([^<]*)<\/p>\s*<details class="font-credits" id="nomes-de-paises">/) ?? [];
    const [, text = ''] = html.match(/<div hidden data-license="nomes-de-paises"><pre class="font-license" lang="en">([\s\S]*?)<\/pre><\/div>/) ?? [];
    assert.match(credit ?? '', /nomes de países[^.]*Unicode CLDR, versão 48/, name);
    assert.equal(read(text), license, name);
  }
});

test('a licença guardada é a da versão 48, na íntegra', () => {
  // Conferida em 30/12/2026 com https://github.com/unicode-org/cldr/blob/release-48/LICENSE.
  assert.equal(createHash('sha256').update(stored).digest('hex'), 'b4c0ae8ef04f7059f96ce5bbe0467f9fe6f6d81bbe13517701dfeb961fb4d0b6');
  assert.match(license, /^UNICODE LICENSE V3\n/);
  for (const phrase of ['Copyright © 2004-2025 Unicode, Inc.', 'Permission is hereby granted, free of charge', 'SPDX-License-Identifier: Unicode-3.0']) assert.ok(license.includes(phrase), phrase);
});
