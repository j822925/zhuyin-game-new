import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeSceneImage} from '../adventure-image.js';
import {ensureTerrain} from '../adventure-terrain.js';

test('scene decode is bounded, only coalesces the same request, and can be retried',async()=>{
 let attempts=0;
 const image={src:'farm',decode(){if(++attempts===1)return new Promise(()=>{});},removeAttribute(){this.src='';}};
 const first=decodeSceneImage(image,10);
 assert.equal(first,decodeSceneImage(image));
 await assert.rejects(first,/image_timeout/);
 assert.equal(image.src,'');
 image.src='farm';
 await decodeSceneImage(image);
 assert.equal(attempts,2);
});

test('timeout on an old scene cannot cancel a new source on the same element',async()=>{
 const image={src:'a',decode:()=>new Promise(()=>{}),removeAttribute(){this.src='';}};
 const first=decodeSceneImage(image,8);
 await Promise.resolve();
 image.src='b';image.decode=()=>Promise.resolve();
 await decodeSceneImage(image);
 await assert.rejects(first,/image_timeout/);
 assert.equal(image.src,'b');
});

test('image events work without decode(), including already completed requests',async()=>{
 const image=Object.assign(new EventTarget(),{src:'village'});
 const job=decodeSceneImage(image,100);
 image.dispatchEvent(new Event('load'));
 await job;
 image.complete=true;image.naturalWidth=100;
 await decodeSceneImage(image);
 image.naturalWidth=0;
 await assert.rejects(decodeSceneImage(image),/image_error/);
});

test('a failed farm load does not poison the terrain cache',async t=>{
 const before=globalThis.Image;
 t.after(()=>{if(before)globalThis.Image=before;else delete globalThis.Image;});
 let count=0;
 globalThis.Image=class{decode(){if(++count===1)throw Error('offline');}};
 const terrain={};
 const first=ensureTerrain(terrain,'farm');
 assert.equal(first,ensureTerrain(terrain,'farm'));
 await assert.rejects(first,/offline/);
 assert.equal(terrain.farm,undefined);
 const retry=await ensureTerrain(terrain,'farm');
 assert.equal(terrain.farm,retry);
 assert.equal(await ensureTerrain(terrain,'farm'),retry);
 assert.equal(count,2);
});
