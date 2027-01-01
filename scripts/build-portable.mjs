// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Arquivo único para uso sem internet (#92): a página da saída web com os dados da edição ativa embutidos. Só o piloto fictício.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { buildPayload } from './render.mjs';
import { publishPortable } from './publish-web.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'dist/portable'), input = await loadWebPilot();
const { page } = await publishPortable({ root, out, payload: buildPayload(await loadDemoData(root)), input });
const kib = bytes => Math.round(bytes / 1024) + ' KiB';
console.log(`Demo synthetic-only: dist/portable/index.html, edição ${input.active} (${kib(page)}, ${kib(gzipSync(readFileSync(path.join(out, 'index.html'))).length)} com gzip).`);
