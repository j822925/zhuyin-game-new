import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FURNITURE,HOME_STYLES,furnitureFor} from '../data/home-furniture.js';
import {referenceRoom} from '../data/home-reference-plans.js';
import {freshState,layoutKeyFor,placeFurniture,storeFurniture,sanitizeState,visibleHomeLayout} from '../adventure-model.js';
import {surfaceAnchor,planSurfacePlacement,furnitureSurfaces} from '../furniture-surfaces.js';
import {pieceBounds} from '../home-piece-art.js';
import {encodeHomeSurfaceState} from '../home-surface-storage.js';
import {collectibleCell} from '../home-staging.js';

const pieces=Object.fromEntries(['bedroom','bath','sofa','living','kitchen','accents','cases','collectibles','themes'].map(k=>[k,{name:k}]));
const shape=(item,area='room',roomStyle='moon')=>pieceBounds({pieces},furnitureFor(item.id),{...item,area,roomStyle});
const restore=s=>sanitizeState(JSON.parse(JSON.stringify(encodeHomeSurfaceState(s,FURNITURE))));
const at=(id,turn=0)=>({id,turn,x:650,y:585});
test('Both copies of each main sofa and table have independent art through all turns',()=>{
 for(const {id}of HOME_STYLES){
   const {sections}=referenceRoom(id,'room');
   for(const suffix of ['','__2'])for(let t=0;t<8;t++){
    assert.equal(shape(at(sections.lounge[0]+suffix,t),'room',id).sprite.image,pieces.sofa);
    assert.equal(shape(at(sections.coffee[0]+suffix,t),'room',id).sprite.image,pieces.cases);
    assert.equal(shape(at(sections.tv[0]+suffix,7),'room',id).sprite.image,pieces.cases);
   }
 }
});
test('All 6 reference beds, armchairs and refrigerators have different painted cells',()=>{
 for(const [room,section]of [['bedroom','bed'],['room','chair'],['kitchen','fridge']]){
  const frames=new Set();
  for(const {id}of HOME_STYLES){
   const plan=referenceRoom(id,room);
   const {sprite}=shape(plan.layout.find(i=>i.id===plan.sections[section][0]),room,id);
   frames.add([sprite.image.name,sprite.x,sprite.y].join('/'));
  }
  assert.equal(frames.size,6,section);
 }
});
test('Each room is recreated from real objects, not a flattened picture; the vase and tea can go different ways',()=>{
 for(const {id}of HOME_STYLES){
  const plan=referenceRoom(id,'room'),s=freshState(),[table]=plan.sections.coffee;
  s.furnitureOwned=[...new Set([...s.furnitureOwned,...plan.items])];s.layout=structuredClone(plan.layout);
  assert.equal(s.layout.filter(p=>p.on===table).length,2);
  const index=key=>s.layout.find(p=>p.id===key),vase=structuredClone(index('collection-bud-6')),tea='collection-bud-7';
  assert.equal(index(tea).on,table);
  assert(storeFurniture(s,tea,'room'));assert.deepEqual(index(vase.id),vase);
  assert(placeFurniture(s,tea,{x:600,y:660}));
  assert(placeFurniture(s,table,{x:702,y:595,turn:1}));
  const after=restore(s);
  assert(!after.layout.find(x=>x.id===tea).on);assert.equal(after.layout.find(x=>x.id===vase.id).on,table);
  assert.equal(after.furnitureOwned.length,s.furnitureOwned.length);
 }
});
test('Fresh surfaces on older, previously purchased furniture work after save and restore',()=>{
 const list=FURNITURE.filter(f=>collectibleCell(f.id)!=null);
 for(const f of list){
  const host=at(f.id),s=freshState();s.layout=[host];s.furnitureOwned=[...new Set([...s.furnitureOwned,f.id,'collection-deep-4'])];
  const surfaces=furnitureSurfaces(f,host);
  assert(surfaces.length,f.id);
  for(const [i,surface] of surfaces.entries()){
   const p=surfaceAnchor(host,surface);assert(p.y>=host.y-f.height&&p.y<host.y);
   const plan=planSurfacePlacement('collection-deep-4',host,i,s.layout,FURNITURE,p);assert(plan.ok,f.id);
   assert(placeFurniture(s,'collection-deep-4',plan.position),f.id);
   const child=restore(s).layout.find(p=>p.on===f.id);assert.equal(child.surface,i,f.id);
  }
 }
 assert.equal(list.length,14);
});
test('Sprites fit in the shipped alpha atlases and the staged shelves line up in room space',()=>{
 const atlas={};
 for(const file of ['cases','collectibles','themes']){
   const data=readFileSync(new URL('../assets/home-staging-v1/'+file+'.webp',import.meta.url));
   assert.equal(data.toString('ascii',8,16),'WEBPVP8X');
   assert(data[20]&16,file+' has an alpha channel');
   atlas[file]=[1+data.readUIntLE(24,3),1+data.readUIntLE(27,3)];
 }
 function check(b){
   if(!b?.sprite)return;
   const {image,x,y,w,h}=b.sprite,size=atlas[image.name];
   if(size)assert(x>=0&&y>=0&&x+w<=size[0]&&y+h<=size[1],image.name);
 }
 for(const f of FURNITURE)check(shape(at(f.id)));
 for(const {id} of HOME_STYLES)for(const area of ['room','kitchen','bedroom','bathroom']){
   const plan=referenceRoom(id,area),state={...freshState(),[layoutKeyFor(area)]:plan.layout};
   const visible=visibleHomeLayout(state,null,area);
   for(const p of visible){
    check(shape(p,area,id));
    if(!p.on)continue;
    const host=visible.find(h=>h.id===p.on),b=shape(host,area,id);
    if(b)assert(p.x>=b.x&&p.x<=b.x+b.w&&p.y<=b.y+b.h&&p.y>=b.y-2,p.id+' on '+p.on+' '+id);
   }
 }
});
