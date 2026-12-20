import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalkSheetCache,walkSheetRequestUrl} from '../adventure-island-walk-sheet.js';
import {outfitAsset} from '../data/island-wardrobe.js';
import {decodeSceneImage} from '../adventure-image.js';

test('two stalled walks release their slots for the next preview and a fresh retry',async()=>{
 const a=outfitAsset('fox','base'),b=outfitAsset('swordsman','a'),c=outfitAsset('cat','base');
 const waiting=new Set([walkSheetRequestUrl(a),walkSheetRequestUrl(b)]),attempts=[];
 const cache=createWalkSheetCache(async src=>{
   attempts.push(src);
   const stuck=waiting.delete(src);
   const image={src,naturalWidth:1600,naturalHeight:1000,decode:()=>stuck?new Promise(()=>{}):Promise.resolve()};
   await decodeSceneImage(image,12);
   return image;
 });
 const first=cache.load(a),second=cache.load(b);
 assert.equal(cache.load(a),first);
 const next=cache.load(c);
 assert.equal(attempts.length,2);
 await Promise.all([assert.rejects(first,/image_timeout/),assert.rejects(second,/image_timeout/)]);
 assert.equal((await next).src,walkSheetRequestUrl(c));
 assert.equal(attempts.length,3,'no repeated requests for earlier versions after a timeout');
 assert.equal(cache.peek(a),undefined);
 const restored=await cache.load(a);
 assert.equal(cache.peek(a),restored);
 assert.equal(attempts.length,4);
});

test('a missing file may try the previous cached version, a stalled version ends this attempt',async()=>{
 const a=outfitAsset('swordsman','a'),attempts=[];
 const cache=createWalkSheetCache(async url=>{
   attempts.push(url);
   if(attempts.length===1)throw Error('missing');
   if(attempts.length===2)throw Error('image_timeout');
   return {naturalWidth:1600,naturalHeight:1000};
 });
 await assert.rejects(cache.load(a),/image_timeout/);
 assert.deepEqual(attempts,[walkSheetRequestUrl(a),a+'?v=20261210-fullwalk1']);
 await cache.load(a);
 assert.equal(attempts[2],attempts[0]);
});
