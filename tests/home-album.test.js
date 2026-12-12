import test from 'node:test';
import assert from 'node:assert/strict';
import {HOME_STYLES,FURNITURE} from '../data/home-furniture.js';
import {referenceRoom} from '../data/home-reference-plans.js';
import {planOwnedRoom,saveAlbumRoom} from '../home-album-model.js';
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
