import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {crafts} from '../district-crafts.js';
import {views} from '../district-craft-frames.js';
import {installCrafts} from '../district-craft-art.js';
import {districtArt} from '../district-house-art.js';
import {stock} from '../district-house-shop.js';
import {AREAS,validStreet} from '../district-house-model.js';
import {districts} from '../district-estates.js';
import {roomState,supports,turn,propose,hitTest,ground} from '../district-house-layout.js';
import {FURNITURE,furnitureFor} from '../data/home-furniture.js';
import {canPlaceFurniture} from '../adventure-model.js';

const plain=districtArt({art:()=>({})});
const art=installCrafts(plain);
const base={x:640,y:545};
test('local stock stays in the correct neighbourhood, is not free and never enters the legacy inventory',()=>{
 assert.equal(crafts.length,130);assert.equal(new Set(crafts.map(f=>f.id)).size,130);
 assert.equal(plain.catalog,FURNITURE);
 for(const z of AREAS){
  const rows=stock(art,z),family=rows[0][1].slice(0,13);
  assert.deepEqual(rows.at(-1)[1].filter(x=>x.localCraft),family);
  assert.equal(family.length,13);
  for(const f of family){
   assert(f.price>=30&&f.price<=155);assert.equal(f.shopZone,z);
   assert.equal(art.product(f.id+'__64'),f);assert(!art.product(f.id+'__1'));
   assert(!furnitureFor(f.id));assert(!canPlaceFurniture(roomState([f.id],[]),f.id,base));
   assert(!art.valid(roomState([],[]),f.id,base));
  }
 }
});

test('8 directions and 10 rooms use the same measured footprints and complete pictures',()=>{
 for(const item of crafts){
  const {id,key,shopZone}=item;
  const f=art.product(id),page=views[key];
  const bytes=readFileSync(new URL('../assets/district-crafts-v1/'+key+'.webp',import.meta.url));
  assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.equal(page.frames.length,8);
  const s=roomState([id],[]);
  let p={id,...base,turn:0};
  for(let n=0;n<8;n++){
   assert.equal(art.effectiveTurn(p),n);
   const box=art.bounds(p);assert(box.w>25&&box.h>32);
   for(const at of [p,{...p,x:10,y:0},{...p,x:1200,y:800}]){
    const pos=ground(art,f,at,districts[shopZone].wall);
    const result=propose(art,s,id,pos);
    assert(result,key+' angle '+n);
    assert.equal(result[0].turn,n);
    const rect=art.bounds(result[0]);assert(rect.x>=0&&rect.x+rect.w<=1280&&rect.y>=0&&rect.y+rect.h<=800);
   }
   p=turn(art,p,1);
  }
  assert.equal(p.turn,0);
 }
});

test('lamps and toys sit on real surfaces, follow movement and stay individually selectable',()=>{
 for(const [id,other] of [['atelier-tile','atelier-signal'],['fox-table','atelier-conch'],['atelier-bench','plush-0'],['atelier-stool','atelier-conch']]){
  const items=[id,other],s=roomState(items,[{id,...base}]);
  const space=supports(art,s,other)[0];assert.equal(space.host,id);
  s.layout=propose(art,s,other,space.position);
  assert(s.layout);const old=s.layout.find(i=>i.id===other);
  const moved=propose(art,s,id,{...base,x:750});assert(moved);
  s.layout=moved;
  assert.equal(moved.find(v=>v.id===other).x,old.x+110);
  assert(validStreet({revision:4,lots:[{look:2,items,layout:JSON.parse(JSON.stringify(moved))},null]}));
  const visible=art.visible(s),p=visible.find(v=>v.on);
  if(other.startsWith('atelier-')){
   const rect=art.bounds(p);
   assert.equal(hitTest(art,visible,{x:rect.x+rect.w/2,y:rect.y+rect.h/2},.53),other);
   assert.equal(propose(art,s,other,turn(art,p,1)).find(v=>v.id===other).on,id);
  }
  assert.equal(propose(art,s,other,{x:565,y:655}).find(v=>v.id===other).on,undefined);
 }
});
test('a stocked cabinet keeps the same shelf when it turns and refuses to hide objects inside the back wall',()=>{
 const id='atelier-glass',toy='moon-lamp',s=roomState([id,toy],[{id,...base}]);
 const spaces=supports(art,s,toy);assert.deepEqual(spaces.map(s=>s.levelName),['櫃頂','中層','下層']);
 s.layout=propose(art,s,toy,spaces[1].position);
 assert.equal(propose(art,s,id,{...base,turn:4}),null);
 s.layout=propose(art,s,id,{...base,turn:1});assert(s.layout);
 assert.equal(art.visible(s).at(-1).surface,1);
});

test('sliding a rotated small lamp between identical tables preserves its independent direction and instance',()=>{
 const t='atelier-tile',u=t+'__2',v='atelier-signal__2';
 const s=roomState([t,u,v],[{id:t,x:420,y:570,turn:0},{id:u,x:830,y:570,turn:7},{id:v,x:440,y:680,turn:3}]);
 const [left,right]=supports(art,s,v);
 assert.equal(left.position.offsetX,0);
 assert.equal(right.position.turn,3);
 s.layout=propose(art,s,v,left.position);
 const pointed=supports(art,s,v,right.position);
 assert.equal(pointed.length,1);
 s.layout=propose(art,s,v,pointed[0].position);
 assert.equal(art.visible(s).find(p=>p.id===v).turn,3);
 assert.equal(art.visible(s).find(p=>p.id===v).on,u);
});

test('ten additions per district include three movable ornaments, a rug and the original local series',()=>{
 const newPieces=crafts.slice(30);
 for(const z of AREAS){
  const inStreet=newPieces.filter(f=>f.shopZone===z);
  assert.equal(inStreet.length,10);
  assert.equal(inStreet.filter(f=>f.small).length,3);
  assert.equal(inStreet.filter(f=>f.flat).length,1);
  const rows=stock(art,z);
  for(const f of inStreet){
   const categories=rows.slice(1,-1).filter(([,items])=>items.some(i=>i.id===f.id));
   assert.equal(categories.length,1,f.name);
   if(f.small||f.flat)assert.equal(categories[0][0],'擺飾');
   if(f.deck?.[3]==='座墊')assert.equal(categories[0][0],'床椅');
  }
  const mat=inStreet.find(f=>f.flat),seat=inStreet.find(f=>f.deck);
  const s=roomState([seat.id,mat.id],[{id:seat.id,...base}]);
  const poses=propose(art,s,mat.id,{...base,turn:1});
  assert(poses);
  s.layout=poses;
  const visible=art.visible(s);
  assert.equal(visible[0].id,mat.id);
  assert.equal(hitTest(art,visible,{x:base.x,y:base.y-23}),seat.id);
 }
});

test('each local shelf accepts the ornaments in its shop, including multilevel recesses, and keeps them on a valid turn',()=>{
 let n=0;
 for(const host of crafts.filter(f=>f.deck)){
  const product=art.product(host.id),levels=art.surfaces(product,base);
  for(const item of crafts.filter(x=>x.small&&x.shopZone===host.shopZone)){
   const start=roomState([host.id,item.id],[{id:host.id,turn:0,...base}]);
   const choices=supports(art,start,item.id);
   assert.equal(choices.length,levels.length,host.key+' '+item.key);
   for(const option of choices){
    const row=propose(art,start,item.id,option.position);
    assert(row,host.key);
    const filled=roomState(start.furnitureOwned,row);
    const next=propose(art,filled,host.id,{...base,turn:1});
    assert(next,host.key+' '+item.key+' '+option.i);
    const visible=art.visible(roomState(start.furnitureOwned,next)),child=visible.find(f=>f.id===item.id);
    assert.equal(child.on,host.id);assert.equal(child.surface,option.i);
    const r=art.bounds(child);assert.equal(hitTest(art,visible,{x:r.x+r.w/2,y:r.y+r.h/2},.37),item.id);
    if((host.levels&&option.i>0)||host.deck[3]==='座墊'||['oyster','sequin','boatshelf','fan'].includes(host.key)){
     assert.equal(propose(art,filled,host.id,{...base,turn:4}),null);
    }
    n++;
   }
  }
 }
 assert(n>=230);
});
