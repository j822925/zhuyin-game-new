import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
import {cacheName,publicMedia,orderedCards,MAX_ITEMS,MAX_BYTES,MAX_FILE,TTL} from '../cache-policy.js';
import {ADVENTURE_PRELOAD,ADVENTURE_PRELOAD_BYTES} from '../data/adventure-preload.js';
test('adventure preload includes existing room art and thirteen cacheable music tracks',()=>{assert.equal(new Set(ADVENTURE_PRELOAD).size,ADVENTURE_PRELOAD.length);assert.equal(ADVENTURE_PRELOAD.filter(p=>p.endsWith('.m4a')).length,13);let bytes=0;for(const p of ADVENTURE_PRELOAD){assert(publicMedia(p,'https://test.example/trial/'),p);const n=fs.statSync(new URL('../'+p,import.meta.url)).size;assert(n<MAX_FILE,p);bytes+=n;}assert.equal(bytes,ADVENTURE_PRELOAD_BYTES);assert(bytes<MAX_BYTES);for(const p of ['assets/wardrobes/original-v1.webp','assets/door-signs/bedroom-v1.webp'])assert(ADVENTURE_PRELOAD.includes(p));});
test('preparation stores m4a music before completion and serves offline byte ranges',async()=>{const f=fixture();await f.get('/trial/assets/music/test.m4a',{headers:{'X-Zhuyin-Prepare':'1'}});assert.equal(f.entries.size,1);f.offline(true);const r=await f.get('/trial/assets/music/test.m4a',{headers:{Range:'bytes=0-3'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,4);assert.equal(f.calls.length,1);});
function fixture(){let puts=0;const events={},entries=new Map(),pending=[],calls=[];let offline=false,denied=false;
const key=r=>typeof r==='string'?r:r.url,cache={match:async r=>entries.get(key(r))?.clone(),put:async(k,r)=>{puts++;if(denied)throw Error('quota');entries.set(key(k),r.clone());},keys:async()=>[...entries.keys()].map(p=>new Request(p)),delete:async r=>entries.delete(key(r))};
const sandbox={URL,Request,Response,Headers,AbortController,setTimeout,clearTimeout,Date,cacheName,publicMedia,MAX_ITEMS,MAX_BYTES,MAX_FILE,TTL,caches:{open:async()=>cache,delete:async()=>true},self:{location:{href:'https://test.example/trial/media-worker.js'},addEventListener:(k,f)=>events[k]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}},fetch:async r=>{calls.push(r.url);if(offline)throw Error('offline');return new Response(Uint8Array.from([0,1,2,3,4,5,6,7]),{headers:{'content-type':'audio/mpeg'}});}};
vm.runInNewContext(fs.readFileSync(new URL('../media-worker.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/,''),sandbox);
return {get puts(){return puts;},entries,calls,offline(v){offline=v;},denied(v){denied=v;},async get(path,options){let p;events.fetch({request:new Request('https://test.example'+path,options),respondWith:x=>p=x,waitUntil:x=>pending.push(x)});const r=await p;await Promise.all(pending.splice(0));return r;}};}
test('public-only allowlist excludes APIs, names, tokens, foreign origins and path traversal',()=>{for(const p of ['api','admin/api','data/answers.json','audio/../api','https://else.example/trial/audio/a.mp3','../audio/a.mp3'])assert.equal(publicMedia(p,'https://test.example/trial/'),false);assert(publicMedia('assets/a.webp?v=2','https://test.example/trial/'));});
test('cache hit, same-file deduplication, iPad range request and offline replay',async()=>{const f=fixture();await Promise.all([f.get('/trial/audio/a.mp3'),f.get('/trial/audio/a.mp3')]);assert.equal(f.calls.length,1);f.offline(true);const r=await f.get('/trial/audio/a.mp3',{headers:{Range:'bytes=2-4'}});assert.equal(r.status,206);assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[2,3,4]);assert.equal(f.calls.length,1);assert.equal((await f.get('/trial/audio/a.mp3',{headers:{Range:'bytes=99-'}})).status,416);});
test('bounded cache, per-version isolation, and denied storage never block successful network response',async()=>{const f=fixture();for(let i=0;i<MAX_ITEMS+3;i++)await f.get('/trial/audio/'+i+'.mp3');assert.equal(f.entries.size,MAX_ITEMS);assert(!f.entries.has('https://test.example/trial/audio/0.mp3'));await f.get('/trial/audio/new.mp3?v=1');await f.get('/trial/audio/new.mp3?v=2');assert(f.entries.has('https://test.example/trial/audio/new.mp3?v=1'));f.denied(true);assert.equal((await f.get('/trial/audio/quota.mp3')).status,200);});
test('private/API/code requests are not intercepted',async()=>{const f=fixture();for(const p of ['/trial/api','/trial/exam.html','/trial/exam.js','/audio/a.mp3'])assert.equal(await f.get(p),undefined);assert.equal(await f.get('/trial/audio/a.mp3',{method:'POST',body:'secret'}),undefined);assert.equal(f.calls.length,0);});
test('card order follows zhuyin and skips unpublished symbols without mutating input',()=>{const cards=[{symbol:'ㄖ'},{symbol:'ㄆ'},{symbol:'ㄅ'},{symbol:'未知'}],copy=structuredClone(cards);assert.deepEqual(orderedCards(cards).map(c=>c.symbol),['ㄅ','ㄆ','ㄖ']);assert.deepEqual(cards,copy);});

test('parallel classroom preparation and iPad ranges share exactly one body and one write',async()=>{
 const f=fixture(),path='/trial/audio/first.mp3',prepared={'X-Zhuyin-Prepare':'1'};
 const [done,a,b,full]=await Promise.all([
  f.get(path,{headers:prepared}),f.get(path,{headers:{Range:'bytes=-3'}}),
  f.get(path,{headers:{Range:'bytes=3-'}}),f.get(path)
 ]);
 assert.equal(done.status,204);assert.equal(done.headers.get('X-Zhuyin-Saved'),'1');
 assert.deepEqual([...new Uint8Array(await a.arrayBuffer())],[5,6,7]);
 assert.deepEqual([...new Uint8Array(await b.arrayBuffer())],[3,4,5,6,7]);
 assert.equal((await full.arrayBuffer()).byteLength,8);
 assert.equal(f.calls.length,1);assert.equal(f.puts,1);
 assert.equal((await f.get(path,{headers:prepared})).status,204);assert.equal(f.puts,1);
});
test('no false preparation receipt on denied storage or expired offline media',async()=>{
 const f=fixture(),path='/trial/audio/old.mp3',headers={'X-Zhuyin-Prepare':'1'};
 f.denied(true);
 const direct=await f.get(path,{headers});
 assert(!direct.headers.has('X-Zhuyin-Saved'));assert.equal(direct.status,200);
 f.denied(false);await f.get(path);f.offline(true);
 const cached=f.entries.get('https://test.example'+path);
 cached.headers.set('x-media-saved','1');
 assert.equal((await f.get(path,{headers})).status,200);
 assert.equal((await f.get('/trial/audio/never.mp3')).status,503);
});
test('the media route ignores authenticated requests, even for a public media extension',async()=>{
 const f=fixture();
 assert.equal(await f.get('/trial/audio/a.mp3?token=example'),undefined);
 assert.equal(await f.get('/trial/audio/a.mp3',{headers:{Authorization:'example'}}),undefined);
 assert.equal(f.entries.size,0);assert.equal(f.calls.length,0);
});
