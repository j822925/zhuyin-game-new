import test from 'node:test';
import assert from 'node:assert/strict';
import {indoorCanvasSize,roomPlayerContext} from '../adventure-indoor-hero-art.js';
import {createWalkSheetCache,walkSheetRequestUrl,drawIslandSheet,sheetColumn} from '../adventure-island-walk-sheet.js';
import {walkingGround} from '../adventure-roaming-depth.js';
import {communityCamera} from '../adventure-community-camera.js';
import {islandWardrobe,outfitAsset} from '../data/island-wardrobe.js';

test('only the 201 regular walk requests change cache keys, leaving on-disk URLs, portraits, NPCs and other packs intact',()=>{
  const changed=new Set();for(const role of islandWardrobe){
    for(const type of ['base','a','b']){
      const path=outfitAsset(role.id,type),url=walkSheetRequestUrl(path);
      assert(!path.includes('?'));assert.equal(url.split('?')[0],path);
      assert.equal(new URLSearchParams(url.split('?')[1]).get('v'),'20261210-fullwalk1');changed.add(url);
    }
    for(const type of ['portrait','base-card','a-card','b-card','resident']){
      const path=outfitAsset(role.id,type);assert.equal(walkSheetRequestUrl(path),path);
    }
  }
  assert.equal(changed.size,201);
  for(const path of ['assets/island-battle-cast-20261202-v3/snow/base.webp','assets/walk-outfits/v56/bear-gentleman.webp'])
    assert.equal(walkSheetRequestUrl(path),path);
});

test('old and larger WebP sheets share direction, idle, all 32 walk cells, size and sole',()=>{
  for(const width of [256,320,336,352,368,400]){
    const height=width*5/4,image={naturalWidth:width*8,naturalHeight:height*4};
    const ctx={drawImage(...a){this.args=a;},save(){},restore(){}};
    for(let d=0;d<4;d++)for(let f=-1;f<8;f++){
      const walking=f>=0,phase=(f+.5)*Math.PI/4;
      const result=drawIslandSheet(ctx,image,{x:90,y:192,height:166,direction:d,walking,phase,shadow:false});
      const col=walking?f:1;
      assert.equal(result,col);assert.equal(sheetColumn(walking,phase),col);
      const [,sx,sy,sw,sh,x,y,w,h]=ctx.args;
      assert.deepEqual([sx,sy,sw,sh],[col*width,d*height,width,height]);
      assert(Math.abs(x+w/2-90)<1e-9);assert(Math.abs(y+.945*h-192)<1e-9);
      assert(Math.abs(h*.91-166)<1e-9);
    }
  }
});

test('the byte budget bounds retained WebPs, limits concurrent decode and coalesces rapid outfit changes',async()=>{
  const urls=[],done=new Map(),pic={naturalWidth:2816,naturalHeight:1760};
  const bytes=pic.naturalWidth*pic.naturalHeight*4;
  const cache=createWalkSheetCache(url=>new Promise(ok=>{urls.push(url);done.set(url,()=>ok({...pic}));}),bytes*2);
  const a=outfitAsset('snow','a'),b=outfitAsset('snow','b'),c=outfitAsset('rabbit','base');
  const first=cache.load(a),again=cache.load(a),second=cache.load(b),third=cache.load(c);
  assert.equal(again,first);assert.equal(urls.length,2);
  done.get(walkSheetRequestUrl(a))();await first;assert.equal(urls.length,3);
  done.get(walkSheetRequestUrl(b))();await second;
  assert(cache.peek(a));done.get(walkSheetRequestUrl(c))();await third;
  assert(cache.peek(a));assert(!cache.peek(b));assert(cache.peek(c));assert.equal(urls.length,3);
});

test('a device offline during upgrade can read the previous unversioned WebP; a failed request remains retryable',async()=>{
  const path=outfitAsset('snow','base'),old={naturalWidth:2048,naturalHeight:1280},requested=[];
  const cache=createWalkSheetCache(async url=>{requested.push(url);if(url!==path)throw Error('offline');return old;});
  assert.equal(await cache.load(path),old);assert.deepEqual(requested,[walkSheetRequestUrl(path),path]);
  assert.equal(await cache.load(path),old);assert.equal(requested.length,2);
  let valid=false;
  const retry=createWalkSheetCache(async()=>valid?old:{naturalWidth:32,naturalHeight:32});
  await assert.rejects(retry.load(path));valid=true;assert.equal(await retry.load(path),old);
});

test('a four-person visit can retain four maximum-size outfits without alternating redecodes',async()=>{
  let loads=0;const cache=createWalkSheetCache(async()=>{loads++;return {naturalWidth:3200,naturalHeight:2000};});
  const paths=['rabbit','fox','snow','bear'].map(id=>outfitAsset(id,'a'));
  await Promise.all(paths.map(url=>cache.load(url)));
  for(let cycle=0;cycle<10;cycle++)for(const url of paths)assert(cache.peek(url));
  assert.equal(loads,4);
});
test('a Retina watch-0 hero renders at device pixels with the same CSS feet and logical body size',()=>{
  const {height}=walkingGround('home','assets/resident-homes/watch-0.webp',51,84,false);
  const world=communityCamera(1024,768,1,{x:.51,y:.84});
  const cssHeight=height*world.height/100*200/166;
  const sz=indoorCanvasSize(cssHeight,2);
  assert(sz.height>=cssHeight*2&&sz.height<cssHeight*2+40);
  assert(sz.width/sz.height===.9);
  assert.deepEqual(indoorCanvasSize(4000,4),{width:864,height:960});
  const c={ops:[],setTransform(...a){this.ops.push(a);},clearRect(...a){this.ops.push(a);}};
  const cv={width:180,height:200,getContext:()=>c};
  assert.equal(roomPlayerContext(cv,cssHeight,2),c);
  assert.deepEqual(c.ops[0],[sz.width/180,0,0,sz.height/200,0,0]);
  assert.deepEqual(c.ops[1],[0,0,180,200]);
  assert(Math.abs((192*sz.height/200)*(cssHeight/sz.height)-.96*cssHeight)<1e-8);
  assert(Math.abs((166*sz.height/200)*(cssHeight/sz.height)-height*world.height/100)<1e-8);
  const previous=cv.height;
  roomPlayerContext(cv,(previous-40)/2,2);
  assert.equal(cv.height,previous,'reversing one step does not allocate a fresh canvas');
  roomPlayerContext(cv,5,1);assert.equal(cv.height,200);
});
