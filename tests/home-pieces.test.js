import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,findPath,roomWalkable,clearSegment,ROOM_ENTRY,layoutKeyFor,placeFurniture,sanitizeState,storeFurniture,canReachInterior} from '../adventure-model.js';
import {referenceRoom} from '../data/home-reference-plans.js';
import {furnitureFor,FURNITURE,HOME_STYLES} from '../data/home-furniture.js';
import {homeHeight,isSeat,nearbyFloor} from '../home-floor-space.js';
import {seatPose,seatApproach,useSeat,drawSeatedPlayer,restApproach} from '../home-seats.js';
import {restKind} from '../adventure-rest-model.js';
import {pieceBounds} from '../home-piece-art.js';
import {encodeHomeSurfaceState} from '../home-surface-storage.js';

test('Each placed seat can be approached on the floor in every guide, independently of inventory order',()=>{
 let count=0;
 for(const style of HOME_STYLES)for(const room of ['room','kitchen','bedroom','bathroom']){
  const s=freshState(),plan=referenceRoom(style.id,room);
  s[layoutKeyFor(room)]=plan.layout;
  const ok=(x,y)=>roomWalkable(x,y,s,room);
  assert(canReachInterior(s,ROOM_ENTRY,room));
  for(const item of plan.layout.filter(i=>isSeat(furnitureFor(i.id)))){
   const at=seatApproach(s,room,item,ROOM_ENTRY);
   assert(at,style.id+item.id);
   const path=findPath(ROOM_ENTRY,at,ok,{width:1280,height:800,cell:16});
   let prev=ROOM_ENTRY;for(const p of path){assert(clearSegment(prev,p,ok));prev=p;}
   count++;
  }
 }
 assert.equal(count,30);
});
test('All actual seat products and their copies can sit; a seat is not a bed or a toilet',()=>{
 const chairs=FURNITURE.filter(isSeat);assert(chairs.length>=30);
 for(const f of chairs)for(let turn=0;turn<8;turn++){
  const pose=seatPose({id:f.id+'__2',x:600,y:600,turn});
  assert(Number.isFinite(pose.x)&&Number.isFinite(pose.y));
  assert(pose.height>130&&pose.y<600);
 }
 for(const id of ['daisy-complete-toilet','bed','lamp','rug'])assert.equal(seatPose({id}),null);
 assert(homeHeight(400)<homeHeight(710));
});
test('Sectional uses the same independent cutout after drag, store, restore and reload; all angles use the new sheet',()=>{
 const art={pieces:{sofa:{},living:{}}},s=freshState(),p=referenceRoom('moon','room'),id='moon-sofa';
 s.furnitureOwned.push(...p.items);s.layout=p.layout;
 const bounds=()=>pieceBounds(art,furnitureFor(id),s.layout.find(i=>i.id===id));
 const before=bounds();
 assert(placeFurniture(s,id,{x:470,y:610,turn:1}));
 assert.deepEqual(bounds().sprite,before.sprite);assert.equal(bounds().x,before.x-15);
 const reread=sanitizeState(JSON.parse(JSON.stringify(encodeHomeSurfaceState(s,FURNITURE))));
 assert.deepEqual(pieceBounds(art,furnitureFor(id),reread.layout.find(i=>i.id===id)),bounds());
 storeFurniture(s,id,'room');assert(!s.layout.some(i=>i.id===id));
 assert(placeFurniture(s,id,{x:485,y:680,turn:1}));
 assert.deepEqual(before,bounds());
 for(let turn=0;turn<8;turn++)assert.equal(pieceBounds(art,furnitureFor(id),{x:620,y:580,turn}).sprite.image,art.pieces.sofa);
});
test('Floor obstacles stop walking through solids and preserve the sectional notch, corner sink recess and rugs',()=>{
 const s=freshState();s.layout=[{id:'moon-sofa',turn:1,x:485,y:680},{id:'moon-rug',x:740,y:720}];
 const ok=(x,y)=>roomWalkable(x,y,s,'room');
 assert(!ok(420,555));assert(ok(580,640));assert(ok(760,667));
 assert(!clearSegment({x:420,y:400},{x:420,y:716},ok));
 assert(nearbyFloor({x:430,y:550},ok,320));
 s.kitchenLayout=[{id:'spatial-moon-corner-kitchen',mount:'corner-left',x:325,y:500}];
 assert(!roomWalkable(187,530,s,'kitchen'));assert(roomWalkable(320,530,s,'kitchen'));assert(!roomWalkable(390,425,s,'kitchen'));
 s.layout=[{id:'table',x:640,y:555},{id:'collection-bud-6',x:640,y:430,on:'table'}];
 assert(!ok(640,530));assert(ok(640,430));
 const route=findPath({x:640,y:690},{x:640,y:400},ok);
 assert(route.length>1);
});
test('Seat never changes rewards or saved coordinates and a second tap stands up',()=>{
 const s=freshState(),seat=s.layout.find(i=>i.id==='sofa'),before=structuredClone(s);
 const scene={area:'room',player:{...ROOM_ENTRY}};
 const api={scene:()=>scene,state:()=>s,blocked:()=>false,walkTo:(at,done)=>{Object.assign(scene.player,at);done();return true;},stop:()=>{scene.seated=null;}};
 useSeat(api,seat);assert.equal(scene.seated.id,'sofa');
 assert(roomWalkable(scene.player.x,scene.player.y,s));useSeat(api,seat);assert.equal(scene.seated,null);
 assert.deepEqual(before,s);
});

test('A seated character replaces normal drawing and leaves the floor anchor intact',t=>{
 const noop=()=>{},ctx={setTransform:noop,clearRect:noop,save:noop,restore:noop,translate:noop,transform:noop,ellipse:noop,beginPath:noop,fill:noop,drawImage:noop};
 const prev=globalThis.document;
 t.after(()=>{if(prev===undefined)delete globalThis.document;else globalThis.document=prev;});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const s=freshState(),at={...ROOM_ENTRY},area='room';
 let count=0;
 const scene={area,player:at,reduced:{matches:false},drawPlayer:()=>count++};
 assert.equal(drawSeatedPlayer(ctx,scene,s,0),false);
 for(let turn=0;turn<8;turn++){
   scene.seated={...seatPose({id:'moon-sofa',x:485,y:680,turn}),area,start:0};
   if(!drawSeatedPlayer(ctx,scene,s,500))scene.drawPlayer();
 }
 assert.equal(count,8);assert.deepEqual(at,ROOM_ENTRY);
 scene.area='kitchen';assert.equal(drawSeatedPlayer(ctx,scene,s,600),false);
});

test('Approach beds beside the trunk and reach bathroom fixtures in each furnished room',()=>{
 let beds=0;
 for(const style of HOME_STYLES)for(const area of ['bedroom','bathroom']){
  const state=freshState(),layout=referenceRoom(style.id,area).layout;
  state[layoutKeyFor(area)]=layout;
  for(const item of layout){
   const kind=restKind(furnitureFor(item.id));if(!kind)continue;
   if(kind==='sleep')beds++;
   const target=restApproach(state,area,item,ROOM_ENTRY);
   assert(target,item.id);assert(roomWalkable(target.x,target.y,state,area));
  }
 }
 assert.equal(beds,6);
});
