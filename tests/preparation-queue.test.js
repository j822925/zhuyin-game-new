import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
import {cacheName,publicMedia,TTL} from '../cache-policy.js';
function fixture(handler,match){let active=0,peak=0;const calls=[],saved=new Set();const sandbox={URL,AbortController,cacheName,publicMedia,TTL,setTimeout,clearTimeout,Date,caches:{open:async()=>({match:match||(async url=>saved.has(url)?new Response('',{headers:{'x-media-saved':String(Date.now())}}):null)})},fetch:async(url,opts)=>{active++;peak=Math.max(peak,active);calls.push(url);try{return await handler(url,opts,calls.filter(x=>x===url).length);}finally{active--;}}};let source=fs.readFileSync(new URL('../asset-cache.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/,'').replaceAll('import.meta.url',JSON.stringify('https://example.test/game/asset-cache.js')).replace('void startMediaCache();','').replaceAll('export ','');vm.runInNewContext(source+'\nglobalThis.prepare=prepareMedia;',sandbox);return {prepare:sandbox.prepare,calls,saved,peak:()=>peak};}
const pause=()=>new Promise(r=>setTimeout(r,8)),paths=Array.from({length:20},(_,i)=>'assets/'+i+'.webp');
test('manual preparation runs eight workers; ordinary warming stays at two',async()=>{for(const concurrency of [undefined,8,999]){const f=fixture(async()=>{await pause();return new Response('ok');});const result=await f.prepare(paths,concurrency===undefined?{}:{concurrency});assert.equal(f.peak(),concurrency===undefined?2:8);assert.equal(result.completed,20);assert.equal(result.failed,0);}});
test('temporary failures retry twice, without redownloading successful files',async()=>{const f=fixture(async(url,opts,attempt)=>new Response('body',{status:url.includes('/1.webp')&&attempt<3?503:200}));const r=await f.prepare(paths,{concurrency:8,retries:2,retryDelayMs:0});assert.equal(r.completed,20);assert.equal(r.failed,0);assert.equal(f.calls.filter(x=>x.endsWith('/1.webp')).length,3);assert.equal(f.calls.length,22);});
test('404 is not retried and persistent server error is bounded',async()=>{const f=fixture(async url=>new Response('',{status:url.endsWith('/1.webp')?404:503}));const r=await f.prepare(paths.slice(0,2),{concurrency:8,retries:2,retryDelayMs:0});assert.equal(r.failed,2);assert.equal(f.calls.length,4);});
test('cancel stops pending retry promptly and schedules no new requests',async()=>{const controller=new AbortController(),f=fixture(async()=>new Response('',{status:503}));const r=await f.prepare(paths,{signal:controller.signal,concurrency:8,retries:2,retryDelayMs:10000,onProgress:p=>{if(p.retrying)controller.abort();}});assert.equal(r.cancelled,true);assert(f.calls.length<=8);});
test('already-cached media skipped and late worker cache success reconciled',async()=>{let f;f=fixture(async url=>{f.saved.add(url);throw Error('late client timeout');});f.saved.add('https://example.test/game/assets/1.webp');const r=await f.prepare(paths.slice(0,2));assert.equal(f.calls.length,1);assert.equal(r.completed,1);assert.equal(r.failed,0);});

test('cancelling during an unresponsive cache read stops the scan and never starts network work',{timeout:1800},async()=>{
 const controller=new AbortController();
 let started=0;
 const f=fixture(()=>{throw Error('unexpected');},()=>{
  if(!started++)queueMicrotask(()=>controller.abort());
  return new Promise(()=>{});
 });
 const result=await f.prepare(paths,{signal:controller.signal});
 assert(result.cancelled);assert(started>0&&started<=6);assert.equal(f.calls.length,0);
});
test('duplicates are checked once, and cache checks use a small bounded pool',async()=>{
 let active=0,peak=0,total=0;
 const f=fixture(()=>new Response('ok'),async()=>{
  total++;peak=Math.max(++active,peak);await pause();active--;
  return new Response('cached',{headers:{'x-media-saved':String(Date.now())}});
 });
 const result=await f.prepare([...paths,...paths]);
 assert.equal(total,paths.length);assert(peak>1&&peak<=6);
 assert.equal(result.total,0);assert.equal(f.calls.length,0);
});
