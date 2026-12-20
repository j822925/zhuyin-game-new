import test from 'node:test';
import assert from 'node:assert/strict';
import {HOME_STYLES,FURNITURE} from '../data/home-furniture.js';
import {referenceRoom} from '../data/home-reference-plans.js';
import {planOwnedRoom,roomSignature,saveAlbumRoom} from '../home-album-model.js';
import {inventoryItems,checkoutSale} from '../adventure-trade-inventory.js';
import {moveExhibit} from '../adventure-gallery-model.js';
import {openForestSync} from '../adventure-sync.js';
import {freshState,sanitizeState,layoutFor} from '../adventure-model.js';
import {encodeHomeSurfaceState} from '../home-surface-storage.js';
import {frameFor,albumScale} from '../home-album-art.js';
import {furnitureProductId} from '../furniture-instance.js';

test('all four rooms coexist after storage, by physical copy and surface',()=>{
 for(const {id} of HOME_STYLES){
   let s=freshState();s.wallpaper=id;s.wallpaperOwned.push(id);
   for(const area of ['room','kitchen','bedroom','bathroom']){
     const p=referenceRoom(id,area),frame=frameFor(id,area);
     assert.equal(Math.round(frame[2]*albumScale(frame)),1280);
     assert(frame[3]*albumScale(frame)>745);
     for(const item of p.items){
      const count=s.furnitureOwned.filter(x=>furnitureProductId(x)===item).length;
      if(!count)s.furnitureOwned.push(item);
      else if(planOwnedRoom(s,p).status.get(item)==='elsewhere')s.furnitureOwned.push(item+'__'+(count+1));
     }
     const draft=planOwnedRoom(s,p);
     assert.equal(draft.layout.length,p.layout.length,id+area);
     assert(saveAlbumRoom(s,p,draft,()=>true));
   }
   const after=sanitizeState(JSON.parse(JSON.stringify(encodeHomeSurfaceState(s,FURNITURE))));
   for(const area of ['room','kitchen','bedroom','bathroom']){
    const p=referenceRoom(id,area),draft=planOwnedRoom(after,p);
    assert.equal(draft.layout.length,p.layout.length,id+area);
    const sorted=a=>[...a].sort((a,b)=>a.id.localeCompare(b.id));
    assert.deepEqual(sorted(layoutFor(after,area)),sorted(draft.layout),id+area);
   }
 }
});
test('only the confirmed room changes, original possessions remain. No stale or failed edit',()=>{
 const s=freshState(),p=referenceRoom('moon','room');
 s.wallpaper='moon';s.furnitureOwned.push(...p.items,'display-moon-wall','workshop-clay-vase','workshop-moss-cloche');
 s.layout=referenceRoom('moon','corner').layout;
 s.gallery={items:[{id:'collection-bud-6',caseId:'left',slot:1,row:0}]};
 const before=structuredClone(s),plan=planOwnedRoom(s,p);
 assert.equal(plan.stored.length,3);
 assert.equal(plan.status.get('collection-bud-6'),'elsewhere');
 assert(!saveAlbumRoom(s,p,plan,()=>false));assert.deepEqual(s,before);
 s.furnitureOwned.push('collection-bud-6__2');assert(!saveAlbumRoom(s,p,plan,()=>true));
 const next=planOwnedRoom(s,p);assert(next.layout.some(i=>i.id==='collection-bud-6__2'));
 assert(saveAlbumRoom(s,p,next,()=>true));assert.deepEqual({...s,layout:before.layout,furnitureOwned:s.furnitureOwned.slice(0,-1)},before);
});

test('Bedroom shopping distinguishes a second copy from missing items without moving living-room pieces',()=>{
 const s=freshState(),living=referenceRoom('moon','room'),bed=referenceRoom('moon','bedroom');
 s.layout=living.layout;s.furnitureOwned.push(...living.items);
 const shared=bed.items.filter(id=>living.items.includes(id)),price=id=>FURNITURE.find(f=>f.id===id).price;
 const count=()=>planOwnedRoom(s,bed).needs;
 assert.deepEqual([...shared].sort(),['collection-moon-bookcase','moon-complete-picture','moon-rug']);
 const missing=bed.items.filter(id=>!shared.includes(id)).reduce((n,id)=>n+price(id),0);
 assert.deepEqual(count(),{missing,extra:shared.reduce((n,id)=>n+price(id),0),move:0});
 s.furnitureOwned.push(...shared.map(id=>id+'__2'));
 assert.deepEqual(count(),{missing,extra:0,move:0});
 const old=freshState();
 assert(planOwnedRoom(old,referenceRoom('daisy','bedroom')).needs.move>0);
});

test('A shared gallery keeps its vase when the room editor applies a guide after loading the save',async()=>{
 const plan=referenceRoom('moon','room'),id='collection-bud-6',spare=id+'__2';
 for(const duplicate of [false,true]){
   const raw=freshState();
   raw.wallpaper='moon';raw.wallpaperOwned.push('moon');
   raw.layout=[];raw.furnitureOwned.push(...plan.items);
   if(duplicate)raw.furnitureOwned.push(spare);
   raw.gallery=moveExhibit(raw,id,'main',0,0);
   assert(raw.gallery);
   const items=new Map(),storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
   const store=await openForestSync({key:'synthetic:album',storage,send:async op=>({
     enabled:true,state:op.state??raw,stars:raw.stars,revision:(op.revision??0)+1
   })});
   const state=sanitizeState(store.state),gallery=()=>store.currentState.gallery;
   const first=planOwnedRoom(state,plan,undefined,gallery());
   assert.equal(first.status.get(id),duplicate?'ready':'elsewhere');
   assert(!first.layout.some(p=>p.id===id));
   assert.equal(first.layout.some(p=>p.id===spare),duplicate);
   const moved=moveExhibit(store.currentState,id,'main',0,1);
   assert(moved);
   try{
     assert(store.save({...store.currentState,gallery:moved}));
     assert.notEqual(roomSignature(state,'room',gallery()),first.signature);
     assert(!saveAlbumRoom(state,plan,first,()=>true,undefined,gallery()));
     const shown=planOwnedRoom(state,plan,undefined,gallery());
     assert(saveAlbumRoom(state,plan,shown,()=>store.save(encodeHomeSurfaceState(state,FURNITURE)),undefined,gallery()));
     assert.deepEqual(gallery(),moved);
     assert.deepEqual(store.currentState.furnitureOwned,state.furnitureOwned);
     assert.equal(store.currentState.stars,raw.stars);
   }finally{await store.flush();}
 }
});
test('Only a stored copy can be sold while the original is displayed',()=>{
 const id='collection-bud-6',shop='region-bud',s=freshState(),line={kind:'furniture',id,quantity:1};
 s.furnitureOwned.push(id);s.gallery=moveExhibit(s,id,'main',0,0);assert(s.gallery);
 const stock=()=>inventoryItems(s,shop).find(x=>x.id===id).sellableQuantity;
 assert.equal(stock(),0);assert.equal(checkoutSale(s,shop,[line]).ok,false);
 s.furnitureOwned.push(id+'__2');assert.equal(stock(),1);
 assert(checkoutSale(s,shop,[line]).ok);
 assert(s.furnitureOwned.includes(id));assert(!s.furnitureOwned.includes(id+'__2'));
 assert.equal(s.gallery.items[0].id,id);
});
