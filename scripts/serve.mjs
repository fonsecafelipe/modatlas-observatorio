// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WEB_FILE } from '../src/publication-gate.mjs';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';

const compress = promisify(gzip);
const port = /^\d+$/.test(process.env.PORT) ? Number(process.env.PORT) : 4173;
// --web [pasta]: página e dados de npm run build:web.
const web = process.argv.indexOf('--web');
const root = web < 0 ? new URL('../dist/', import.meta.url)
  : process.argv[web + 1] ? pathToFileURL(path.resolve(process.argv[web + 1]) + path.sep) : new URL('../dist/web/', import.meta.url);
createServer(async (req,res)=>{
  const [asked, query] = req.url.split('?');
  const detail = /^\/map-detail-[a-f0-9]{64}\.json$/.test(asked);
  const image = web >= 0 && /^\/imagem-de-link-[a-f0-9]{64}\.jpg$/.test(asked);
  const data = web >= 0 && asked.startsWith('/data/') && (asked === '/data/releases.json' || WEB_FILE.test(asked.slice('/data/'.length)));
  // O endereço com o resumo muda quando o conteúdo muda (#88). O índice nunca fica guardado.
  const versioned = data && asked !== '/data/releases.json' && /^v=[a-f0-9]{64}$/.test(query);
  if (!detail && !data && !image && asked !== '/' && asked !== '/index.html') return res.writeHead(404).end();
  try {
    const file = fileURLToPath(new URL(detail || data || image ? asked.slice(1) : 'index.html',root));
    const bytes = await readFile(file);
    const acceptsGzip = /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '');
    const body = acceptsGzip ? await compress(bytes) : bytes;
    res.writeHead(200,{
      'Content-Type': image ? 'image/jpeg' : (detail || data ? 'application/json' : 'text/html')+'; charset=utf-8',
      'Cache-Control': detail ? 'private, max-age=31536000, immutable' : versioned ? 'private, max-age=86400' : 'no-store',
      'Vary':'Accept-Encoding',
      'Content-Length':body.length,
      ...(acceptsGzip ? {'Content-Encoding':'gzip'} : {})
    });
    res.end(body);
  } catch {
    if (detail || data || image) return res.writeHead(404).end();
    res.writeHead(503).end(`Execute npm run ${web < 0 ? 'build' : 'build:web'} primeiro.`);
  }
}).listen(port,'127.0.0.1',function () { console.log('Demo local: http://127.0.0.1:'+this.address().port); });
