import test from 'node:test';
import assert from 'node:assert/strict';
import {paintedView,initialMapZoom,missionFraming} from '../adventure-baisha-viewport.js';
import {bridgeSignPosition,bridgeLandingHit} from '../adventure-baisha-bridge-entry.js';
import {BRIDGE_END,BRIDGE_RETURN,bridgeEntered,chapterEvent,freshChapter} from '../adventure-chapter-model.js';

test('every map fills both axes at minimum, default and maximum zoom, even after rotating near an edge',()=>{
 for(const [aw,ah] of [[512,512],[1536,1024]])for(const [w,h] of [[1915,862],[1366,768],[1024,768],[768,1024],[390,844],[844,390]]){
  const initial=initialMapZoom(w,h,aw,ah,aw===512?1.6:3.35);
  assert(initial>=1&&initial<=4);
  for(const zoom of [1,initial,4])for(const [x,y] of [[0,0],[aw,0],[aw,ah],[0,ah],[aw*.42,ah*.65]]){
   const {scale,left,top}=paintedView(w,h,aw,ah,zoom,x,y,.65);
   assert(left>=0&&top>=0);assert((aw-left)*scale>=w-1e-8&&(ah-top)*scale>=h-1e-8);
   const px=(x-left)*scale,py=(y-top)*scale;assert(px>=-1e-8&&px<=w+1e-8&&py>=-1e-8&&py<=h+1e-8);
   assert(Math.abs(left+px/scale-x)<1e-8&&Math.abs(top+py/scale-y)<1e-8);
  }
 }
});
test('the initial view shows the whole mantis and the arriving player without letterboxing',()=>{
 for(const [w,h] of [[1915,862],[1536,690],[1366,768],[1024,768],[768,1024],[844,390]]){
  const zoom=initialMapZoom(w,h,512,512,1.6),{actor,anchor}=missionFraming(w,h,512,512,zoom,51,423,282);
  const {scale,top}=paintedView(w,h,512,512,zoom,253,423,anchor);
  assert((282-actor*1.62-top)*scale>=0);assert((423-top)*scale<h);assert((512-top)*scale>=h-1e-8);
 }
});
test('bridge sign follows only the final span, inside safe tap bounds at desktop and tablet sizes',()=>{
 for(const [w,h] of [[1915,862],[768,1024],[390,844],[844,390]]){
  const p=bridgeSignPosition({x:w-1,y:0},{x:w-20,y:18},w,h);
  assert(p.x+60<=w&&p.x>=60&&p.y>=100&&p.y+24<h);
  assert.equal(bridgeSignPosition({x:w+400,y:10},{x:w+90,y:55},w,h),null);
 }
 for(const s of [.1,.4,1,2]){
  assert(bridgeLandingHit(BRIDGE_END,s));assert(!bridgeLandingHit(BRIDGE_RETURN,s));
 }
 const inbound={x:BRIDGE_END.x-90,y:BRIDGE_END.y+20};
 assert(bridgeEntered(inbound,BRIDGE_END));assert(!bridgeEntered(BRIDGE_END,inbound));
});
test('the bridge preserves eligibility and a second click cannot cross twice',()=>{
 for(const phase of ['friends','promise','star','clear']){
  const c={...freshChapter(),phase,quests:{bud:'active'}};
  const can=['star','clear'].includes(phase);
  assert.equal(!!chapterEvent(c,'cross'),can);assert.equal(c.island,can?'baisha':'xiyu');
  assert.deepEqual(c.quests,{bud:'active'});assert.equal(!!chapterEvent(c,'cross'),false);
 }
});
