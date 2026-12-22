import test from 'node:test';
import assert from 'node:assert/strict';
import {CLASS_FURNITURE,CLASS_MEALS} from '../data/guided-rewards.js';
import {cabinets,galleryCollection,galleryLayout,moveExhibit} from '../adventure-gallery-model.js';
import {furnitureFor} from '../data/home-furniture.js';
import {CLASS_ART} from '../data/guided-prize-art.js';
import {FURNITURE,ROOM_ENTRY,freshState,placementState,canPlaceFurniture,placeFurniture,sanitizeState,storeFurniture} from '../adventure-model.js';
import {furnitureSurfaces,planSurfacePlacement,freeSurfacePosition} from '../furniture-surfaces.js';
import {displayCase} from '../class-prize-display.js';
import {furnitureVisualBounds} from '../home-spatial-art.js';

const ids=CLASS_FURNITURE.map(f=>f.id);
test('all earned class decorations fit every empty case and survive a saved round trip',()=>{
 const state={furnitureOwned:ids};
 const pieces=galleryCollection(state);
 assert.deepEqual(pieces.map(f=>f.id),ids);
 for(const item of pieces){
  assert.ok(item.size===1||item.size===2);
  if(item.f.small)assert.equal(item.size,Math.ceil(item.f.fw/45));
  for(const cabinet of cabinets){
   const gallery=moveExhibit(state,item.id,cabinet.id,cabinet.rows-1,cabinet.size-item.size);
   assert.ok(gallery,item.id+' '+cabinet.id);
   const loaded=JSON.parse(JSON.stringify({...state,gallery}));
   assert.deepEqual(galleryLayout(loaded),[{id:item.id,caseId:cabinet.id,row:cabinet.rows-1,slot:cabinet.size-item.size,size:item.size}]);
   assert.equal(moveExhibit(loaded,item.id,null).items.length,0);
  }
 }
});
test('display keeps existing items in place, respects rooms and treats prize copies independently',()=>{
 const id='classdecor-boat-shelf',copy=id+'__2';
 const state={furnitureOwned:[id,copy,'classdecor-pencil-cup','plush-0'],bedroomLayout:[{id}],gallery:{v:1,items:[
  {id:'plush-0',caseId:'right',row:0,slot:0},{id:'classdecor-pencil-cup',caseId:'main',row:0,slot:0}
 ]}};
 const previous=structuredClone(state);
 assert.equal(moveExhibit(state,id,'main',0,2),null);
 assert.equal(moveExhibit(state,copy,'main',0,1),null);
 const gallery=moveExhibit(state,copy,'main',0,2);
 assert.deepEqual(gallery.items.slice(0,2),state.gallery.items);
 assert.equal(galleryLayout({...state,gallery}).at(-1).id,copy);
 assert.deepEqual(state,previous);
 assert.equal(furnitureFor(copy).id,id);
 assert.equal(furnitureFor(copy).height,123);
});
test('a class prize is not granted by displaying it, and meals stay in food inventory',()=>{
 const state={furnitureOwned:['classdecor-missing',...CLASS_MEALS.map(f=>f.id)]};
 assert.deepEqual(galleryCollection(state),[]);
 assert.equal(moveExhibit(state,ids[0],'left',0,0),null);
});
test('every class decoration fits each type of home display, with small hit boxes only while displayed',()=>{
 const cases=FURNITURE.filter(displayCase);
 assert.ok(cases.length>=27);
 for(const c of cases){
  const host={id:c.id,x:620,y:c.wall?235:495},s=freshState();
  s.layout=[host];s.furnitureOwned.push(...ids,c.id);
  const surfaces=furnitureSurfaces(c,host);
  assert(surfaces.length,c.id);
  for(const id of ids){
   const f=furnitureFor(id);
   for(const [i] of surfaces.entries()){
    const plan=planSurfacePlacement(id,host,i,s.layout,FURNITURE);
    assert(plan.ok&&canPlaceFurniture(s,id,plan.position),c.id+' '+id+' '+i);
    const box=furnitureVisualBounds(CLASS_ART,f,plan.position);
    assert(box.h<=36.001&&box.w<=42.001&&box.w>0&&box.h>0);
   }
   const next=placementState(s,id,freeSurfacePosition(id,host,0,s.layout,FURNITURE));
   assert(sanitizeState(next).layout.some(p=>p.id===id&&p.on===host.id),c.id+' '+id);
  }
 }
});
test('a classroom bookcase cannot swallow its contents, become its own host or occupy two places',()=>{
 const s=freshState(),shelf='classdecor-boat-shelf',copy=shelf+'__2',cup='classdecor-pencil-cup';
 const host={id:'display-daisy-shelves',x:610,y:510},book={id:shelf,x:350,y:470};
 s.furnitureOwned.push(host.id,shelf,copy,cup);s.layout=[host,book];
 const attach=(id,base)=>freeSurfacePosition(id,base,1,s.layout,FURNITURE);
 assert.equal(attach(shelf,book),null);
 assert.equal(attach(copy,book),null);
 assert(placeFurniture(s,cup,attach(cup,book),ROOM_ENTRY));
 assert.equal(attach(shelf,host),null);
 assert(!planSurfacePlacement(shelf,host,0,s.layout,FURNITURE).ok);
 assert(placeFurniture(s,copy,attach(copy,host),ROOM_ENTRY));
 assert(s.layout.some(p=>p.id===cup&&p.on===shelf));
 assert.equal(moveExhibit(s,copy,'main',0,0),null);
 assert(storeFurniture(s,copy));
 assert(moveExhibit(s,copy,'main',0,0));
 assert.equal(furnitureFor(copy).height,123);
});
