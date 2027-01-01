// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
async function freePort(){
 const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');
 const {port}=s.address();s.close();await once(s,'close');return port;
}
test('servidor local aceita a vista nos parâmetros e recusa outros caminhos',{timeout:20000},async t=>{
 const port=await freePort();
 const child=spawn(process.execPath,[fileURLToPath(new URL('../scripts/serve.mjs',import.meta.url))],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 t.after(()=>child.kill());
 await once(child.stdout,'data');
 const status=async p=>{const r=await fetch(`http://127.0.0.1:${port}${p}`);await r.text();return r.status;};
 assert.equal(await status('/'),200);
 assert.equal(await status('/?layers=algodao%3Aproducao%3Aabsolute&country=ARG'),200);
 assert.equal(await status('/index.html?country=BRA'),200);
 assert.equal(await status('/package.json'),404);
 assert.equal(await status('/package.json?x=/'),404);
});
