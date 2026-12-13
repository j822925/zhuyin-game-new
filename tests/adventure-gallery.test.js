import test from 'node:test';
import assert from 'node:assert/strict';
import {galleryCollection,galleryLayout,moveExhibit} from '../adventure-gallery-model.js';
import {floorRoute} from '../adventure-floor-route.js';
test('each owned piece occupies one location and cabinet space respects size',()=>{
 let state={furnitureOwned:['plush-0','plush-0__2','gift-bud'],layout:[{id:'gift-bud'}]};
 assert.equal(galleryCollection(state).length,3);
 state.gallery=moveExhibit(state,'plush-0','main',0,0);
 assert.equal(moveExhibit(state,'gift-bud','main',0,1),null);
 assert.equal(moveExhibit(state,'plush-0__2','main',0,0),null);
 state.gallery=moveExhibit(state,'plush-0','window',1,3);
 assert.equal(galleryLayout(state).length,1);
 const restore=JSON.parse(JSON.stringify(state));assert.deepEqual(galleryLayout(restore),galleryLayout(state));
 restore.gallery=moveExhibit(restore,'plush-0',null);
 assert.equal(galleryLayout(restore).length,0);assert.equal(restore.furnitureOwned.length,3);
});
test('ten differently sized earned treasures fit at once with spare space, unrewarded ones remain absent',()=>{
 const keys=['fog','bud','sand','stone','sail','shell','whale','watch','port','deep'];
 const state={furnitureOwned:['plush-0'],chapter:{seals:{}}};assert.equal(galleryCollection(state).length,1);
 state.chapter.seals=Object.fromEntries(keys.map(k=>[k,true]));
 const slots=[['main',0,0],['left',0,0],['left',0,1],['right',0,0],['right',0,2],['rack',0,0],['rack',0,1],['window',0,0],['main',0,2],['window',1,0]];
 keys.forEach((id,i)=>{state.gallery=moveExhibit(state,'relic-'+id,...slots[i]);assert.ok(state.gallery,id);});
 state.gallery=moveExhibit(state,'plush-0','rack',1,0);assert.equal(galleryLayout(state).length,11);
});
test('floor routing goes around a case',()=>{const ok=(x,y)=>x>=0&&y>=0&&x<100&&y<100&&!(x>35&&x<65&&y<70);const route=floorRoute({x:15,y:25},{x:85,y:25},100,100,10,ok);assert.ok(route.some(p=>p.y>70));assert.ok(route.every(p=>ok(p.x,p.y)));});

import {exhibitLabels} from '../adventure-gallery.js';
test('the same product has separate case, spare and room labels and keeps the correct physical ID',()=>{
 const state={furnitureOwned:['plush-0','plush-0__2','plush-0__3'],layout:[{id:'plush-0__3'}]};
 state.gallery=moveExhibit(state,'plush-0','wall-right',1,1);
 const labels=exhibitLabels(galleryCollection(state),new Map(galleryLayout(state).map(p=>[p.id,p])));
 assert.equal(new Set(labels.map(x=>x.title)).size,3);
 assert.match(labels[0].where,/右側壁櫃.*中層 2/);
 assert.match(labels[1].where,/可擺/);
 assert.match(labels[2].where,/屋內/);
 const next=moveExhibit(state,labels[1].item.id,'main',0,0);
 assert.deepEqual(next.items.map(p=>p.id),['plush-0','plush-0__2']);
});

test('side cabinets retain old positions below and independently store the new upper row',()=>{
 const sides=['left','right'],makeId=i=>'collection-shell-2'+(i?'__'+(i+1):'');
 const s={furnitureOwned:Array.from({length:12},(_,i)=>makeId(i))};
 const originals=sides.flatMap((caseId,i)=>[0,1,2].map(slot=>({caseId,id:makeId(i*3+slot),row:0,slot})));
 s.gallery={v:1,items:structuredClone(originals)};
 for(let n=0;n<6;n++){
  const itemId=makeId(6+n),id=sides[Math.floor(n/3)];
  assert.equal(moveExhibit(s,itemId,id,0,n%3),null);
  s.gallery=moveExhibit(s,itemId,id,1,n%3);assert(s.gallery);
 }
 const restored=JSON.parse(JSON.stringify(s));
 assert.deepEqual(restored.gallery.items.slice(0,6),originals);
 assert.equal(galleryLayout(restored).length,12);
 const labels=exhibitLabels(galleryCollection(restored),new Map(galleryLayout(restored).map(i=>[i.id,i])));
 assert.equal(labels[0].where,'左側玻璃櫃 · 下層 1');
 assert.equal(labels[11].where,'右側玻璃櫃 · 上層 3');
 assert.equal(moveExhibit(restored,makeId(11),'main',1,0),null);
 assert.equal(moveExhibit(restored,makeId(11),'right',2,2),null);
 assert.equal(moveExhibit(restored,makeId(11),'left',1,0),null);
 restored.gallery=moveExhibit(restored,makeId(11),null);
 restored.gallery=moveExhibit(restored,makeId(5),'right',1,2);
 assert.equal(galleryLayout(restored).length,11);
 assert.equal(restored.furnitureOwned.length,12);
});
