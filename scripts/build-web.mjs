// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Saída web da demonstração (#87): só o piloto fictício, com os dados em arquivos separados da página.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { buildPayload } from './render.mjs';
import { publishSite } from './publish-web.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { notice, files, page, data } = await publishSite({ root, out: path.join(root, 'dist/web'), payload: buildPayload(await loadDemoData(root)), input: await loadWebPilot() });
console.log(notice ? 'Todas as edições foram retiradas: dist/web/index.html é a página de aviso, e dist/web/data só tem o índice das retiradas.'
  : `Demo synthetic-only: dist/web/index.html (${Math.round(page / 1024)} KiB) e dist/web/data (${files} arquivos, ${Math.round(data / 1024)} KiB).`);
