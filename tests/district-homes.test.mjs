import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {AREAS,housePrice,validLook,validLot,cleanLayout,validStreet,blankStreet,saleInZone,MAX_ITEMS} from '../district-house-model.js';
import {districts,asset} from '../district-estates.js';
import {FURNITURE,furnitureFor} from '../data/home-furniture.js';
import {freshState} from '../adventure-model.js';
import {openForestSync} from '../adventure-sync.js';
import {nextFurnitureId} from '../furniture-instance.js';
import {stock} from '../district-house-shop.js';
import {hitTest} from '../district-house-layout.js';

test('all ten communities have two different plots, three choices at the same price, their own empty room and matching inventory',()=>{
 assert.deepEqual(AREAS,Object.keys(districts));assert.equal(AREAS.length,10);
 assert.equal(housePrice('none'),null);
 const all=new Set();
 for(const [i,id] of AREAS.entries()){
  const d=districts[id];
  assert.equal(housePrice(id),500+i*100);
  assert.equal(d.sites.length,2);assert.equal(d.names.length,3);
  assert.equal(new Set(d.names).size,3);assert.notDeepEqual(...d.sites);
  for(const [x,y,w,h] of d.sites)assert(x>w/2&&x+w/2<=100&&y>h&&y<100);
  for(const k of [0,1,2,'room']){
   const path=new URL('../'+asset(id,k),import.meta.url);
   assert(statSync(path).size>1024&&statSync(path).size<320000);
   assert.equal(readFileSync(path).subarray(8,12).toString(),'WEBP');
  }
  const list=stock({catalog:FURNITURE},id);
  assert.equal(list[0][0],'特色');assert.ok(list[0][1].length);
  assert.deepEqual(list.at(-1)[1],FURNITURE.filter(f=>saleInZone(f,id)));
  for(const f of list.at(-1)[1]){
   assert(f.price>0&&!f.starter&&!f.giftOnly&&!f.wall);all.add(f.id);
   assert.notEqual(f.style,'classroom');
  }
 }
 assert.ok(all.size>=200);
 assert.equal(saleInZone(furnitureFor('plush-0'),'stone'),true);
 assert.equal(saleInZone(furnitureFor('plush-0'),'bud'),false);
});
test('layout cannot mint items, reuse an instance, float unsupported, or use an unknown pose',()=>{
 const b=blankStreet(),id='fox-sofa',toy='plush-0',items=[id,toy,nextFurnitureId([toy],toy)];
 assert.ok(validStreet(b));
 assert.ok(!validLook(3)&&!validLook(-1)&&!validLot(2)&&!validLot('0'));
 const sofa={id,x:600,y:595,turn:1},doll={id:toy,x:600,y:510,on:id,surface:0,offsetX:0};
 const withItems=[sofa,doll];
 assert.deepEqual(cleanLayout(withItems,items),withItems);
 assert.deepEqual(cleanLayout([{...sofa,stars:10000}],items),[sofa]);
 for(const bad of [[doll],[sofa,sofa],[{...sofa,y:Infinity}],[{...sofa,id:'bed'}],[{...sofa,turn:8}],[sofa,{...doll,surface:'0'}],[sofa,{...doll,on:toy}]]){
  assert.equal(cleanLayout(bad,items),null);
 }
 assert(!validStreet({revision:2,lots:[{items:Array(MAX_ITEMS+1).fill('fox-bed'),layout:[],look:0},null]}));
});
test('a toy has a finger-sized target on the seat and on the floor',()=>{
 const view={product:furnitureFor,bounds:p=>({x:p.x-10,y:p.y-10,w:20,h:20})};
 const chair={id:'fox-sofa',x:520,y:560},toy={id:'plush-0',x:511,y:551};
 assert.equal(hitTest(view,[toy,chair],{x:523,y:559},0.6),toy.id);
 assert.equal(hitTest(view,[chair,{...toy,on:chair.id}],{x:503,y:551},.8),toy.id);
 assert.equal(hitTest(view,[chair],{x:520,y:560}),chair.id);
});
test('the forest does not apply a receipt twice; a street peek does not flush a location-only save',async()=>{
 let raw=null,stars=860,balance,full=false;
 const requests=[];
 const store=await openForestSync({key:'trial',fresh:freshState,onBalance:s=>{balance=s;},
  storage:{getItem:()=>raw,setItem:(k,s)=>{if(full)throw Error('full');raw=s;}},
  send:async data=>{
   if(data.kind==='forest-load')return {enabled:true,state:freshState(),stars,revision:1};
   requests.push(data.delta);stars+=data.delta;
   return {saved:true,enabled:true,state:data.state,stars,revision:data.revision+1};
  }});
 assert.ok(store.save({...store.state,visited:true}));
 store.districtBalance(stars,true);
 assert.equal(requests.length,0);
 await store.flush();stars-=500;
 store.districtBalance(stars);store.districtBalance(stars);
 assert.equal(balance,360);
 assert.ok(store.save({...store.currentState,stars:balance+4}));
 await store.flush();
 assert.deepEqual(requests,[0,4]);assert.equal(balance,364);
 full=true;
 store.districtBalance(300);
 assert.equal(store.currentState.stars,300);
 raw='different tab';
 assert.throws(()=>store.districtBalance(285),/forest_tab_changed/);
 assert.equal(store.currentState.stars,300);
});
test('only the server studio grant enables the lazy housing UI',()=>{
 const r=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
 assert.match(r('adventure-student.js'),/if\(store\.harborAccess\?\.studio===true\)store\.districtHomes=districtBridge/);
 assert.match(r('adventure-expedition-ui.js'),/if\(housing&&!currentHome\)mountLots/);
 assert.match(r('adventure-expedition-ui.js'),/district-homes\.bundle\.js\?v=20261229-crafts3/);
 assert.match(r('district-homes.js'),/district-homes\.css\?v=20261229-crafts3/);
 assert.doesNotMatch(r('district-homes.bundle.js'),/student-session|[0-9]{6}.*[Ss]eat/);
});
