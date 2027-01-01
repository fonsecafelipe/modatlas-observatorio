// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { buildPayload, publishAtlas } from './render.mjs';

// Demo: no local scientific files are read.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = !process.argv.includes('--portable');
const dest = web ? 'dist' : 'dist/demo-portable';
const bytes = await publishAtlas({ root, web, out: path.join(root, dest), payload: buildPayload(await loadDemoData(root)) });
console.log('Demo synthetic-only: ' + dest + '/index.html (' + Math.round(bytes / 1024) + ' KiB).');
