import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,visibleHomeLayout,layoutKeyFor,roomWalkable,ROOM_ENTRY,canReachInterior,sanitizeState} from '../adventure-model.js';
import {referenceRoom} from '../data/home-reference-plans.js';
import {HOME_STYLES,furnitureFor,FURNITURE} from '../data/home-furniture.js';
import {pieceBounds} from '../home-piece-art.js';
import {encodeHomeSurfaceState} from '../home-surface-storage.js';
import {furnitureAtScale} from '../home-spatial-art.js';
const art={pieces:{bedroom:{},bath:{},living:{}}};
test('All bedroom and bath plans keep every purchased piece across a saved-game reload',()=>{
 for(const {id} of HOME_STYLES)for(const area of ['bedroom','bathroom']){
  const s=freshState(),plan=referenceRoom(id,area),key=layoutKeyFor(area);
  // Start with one set in storage, including the default rug normally in the lounge.
  s.layout=[];s.bedroomLayout=[];s.bathroomLayout=[];s.kitchenLayout=[];
  s.furnitureOwned=[...new Set([...s.furnitureOwned,...plan.items])];s[key]=plan.layout;
  const copy=sanitizeState(JSON.parse(JSON.stringify(encodeHomeSurfaceState(s,FURNITURE))));
  assert.deepEqual(copy[key].map(p=>p.id).sort(),[...plan.items].sort(),id+' '+area);
  assert(canReachInterior(copy,ROOM_ENTRY,area));
  const original=JSON.stringify(copy[key]),view=visibleHomeLayout(copy,null,area);
  assert.equal(JSON.stringify(copy[key]),original);
  assert(view.every(p=>p.area===area));
  const bed=view.find(p=>furnitureFor(p.id).rest==='sleep');
  if(bed)assert(!roomWalkable(bed.x-93,bed.y-118,copy,area));
 }
});
test('Rugs use the same painted material, projected area and centre through eight turns',()=>{
 for(const [id,area] of [['moon-rug','room'],['moon-rug','bedroom'],['collection-watch-12','bathroom']]){
  const box=turn=>pieceBounds(art,furnitureFor(id),{x:670,y:665,turn,area});
  const origin=box(0);
  for(let i=1;i<8;i++){
   const r=box(i);
   assert.equal(r.sprite.image,origin.sprite.image);
   assert.equal(r.rug.width*r.rug.height,origin.w*origin.h);
   assert(Math.abs(r.y+r.h/2-(origin.y+origin.h/2))<1e-6);
   assert(Math.abs(r.x+r.w/2-670)<1e-6);
  }
 }
});
test('Moon bedroom and bath artwork follows moved furniture and keeps the floor toy off a small shelf',()=>{
 for(const area of ['bedroom','bathroom']){
  const plan=referenceRoom('moon',area);
  for(const item of plan.layout){
   const get=x=>pieceBounds(art,furnitureFor(item.id),{...item,x,area});
   const a=get(item.x);if(!a)continue;
   const b=get(item.x+22);
   assert.equal(a.sprite.image,b.sprite.image);
   assert(Math.abs(b.x-a.x-22)<.001);
   assert(a.x>=0&&a.y>=0&&a.x+a.w<=1280&&a.y+a.h<=800,item.id);
  }
 }
 const toy=furnitureFor('collection-bridge-8');
 assert(furnitureAtScale(toy,{}).height>furnitureAtScale(toy,{on:'case'}).height);
});
test('Kitchen mats and paired chairs have room scale without compounding or scaling props',()=>{
 for(const id of ['collection-bud-12','collection-moon-dining-chair','spatial-moon-dining-chair']){
  const f=furnitureFor(id),scaled=furnitureAtScale(f,{});
  assert(scaled.height>f.height);
  assert.equal(furnitureAtScale(scaled,{}).height,scaled.height);
  assert.equal(furnitureAtScale(f,{on:'desk'}),f);
 }
});
