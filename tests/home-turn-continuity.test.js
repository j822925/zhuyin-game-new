import test from 'node:test';
import assert from 'node:assert/strict';
import {FURNITURE, freshState, layoutKeyFor, placeFurniture, sanitizeState, visibleHomeLayout} from '../adventure-model.js';
import {furnitureFor} from '../data/home-furniture.js';
import {turnPaintings} from '../data/home-turn-art.js';
import {islandSnapshot} from '../island-visits-model.js';
import {freeSurfacePosition,furnitureSurfaces,attachedPosition,surfaceDistance,surfaceOffsetAt} from '../furniture-surfaces.js';
import {floorPosition,spatialFloorValid,placementBlocksDoor} from '../home-spatial-model.js';
import {turnControl,coveredShelf,loungeBox,profileSize,turnProfile} from '../home-turn-profile.js';
const point={x:640,y:580};
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b);
const turns=[0,1,2,3,4,5,6,7,0];
const modes=f=>turnControl(f,!!turnPaintings[f.id]);
const roundtrip=(s,area)=>islandSnapshot(sanitizeState(s))[layoutKeyFor(area)];
function setup(id){
 const f=furnitureFor(id),state=freshState(),area=f.areas?.[0]||'room',key=layoutKeyFor(area);
 for(const k of ['layout','bedroomLayout','kitchenLayout','bathroomLayout'])state[k]=[];
 state.furnitureOwned=[...new Set([...state.furnitureOwned,id,'plush-0','moon-lamp','plush-3','collection-port-1','collection-port-5'])];
 return {f,state,area,key};
}

test('every exposed deck retains its width, reversible tap projection and stored offset through a full turn',()=>{
 let count=0;
 for(const f of FURNITURE){
  if(modes(f)!=='angles')continue;
  const area=f.areas?.[0]||'room',base={...point,id:f.id,area};
  const original=furnitureSurfaces(f,{...base,turn:0});
  for(const turn of turns){
   const p={...base,turn};
   const next=furnitureSurfaces(f,p);
   assert.equal(next.length,original.length,f.id+' shelf count at '+turn);
   for(const [surface,s] of next.entries()){
    assert.equal(s.width,original[surface].width,f.id+' shelf width');
    for(const offsetX of [-1,0,1]){
     const child=attachedPosition({id:'plush-0',on:f.id,surface,offsetX},[p],FURNITURE);
     assert(child&&Number.isFinite(child.x)&&Number.isFinite(child.y),f.id+' '+surface+' '+turn);
     close(surfaceDistance(p,s,child),0);
     close(surfaceOffsetAt(p,s,child),offsetX);count++;
    }
   }
  }
 }
 assert(count>1900,String(count));
});

test('a saved toy stays on each deck across rotations and returns to exactly the same spot for a visitor',()=>{
 let count=0;
 for(const product of FURNITURE){
  if(modes(product)!=='angles')continue;
  const id=product.id,{state,area,key}=setup(id),deck=furnitureSurfaces(product,{...point,id,area,turn:0});
  if(!deck.length)continue;
  assert(placeFurniture(state,id,{...point,turn:0},undefined,area),id);
  const host=state[key].find(p=>p.id===id);
  for(const [surface] of deck.entries()){
   const child=['plush-0','moon-lamp','plush-3'][surface];
   const spot=freeSurfacePosition(child,{...host,area},surface,state[key],FURNITURE);
   assert(spot&&placeFurniture(state,child,{...spot,turn:1},undefined,area),id+' accepts child '+surface);
   count++;
  }
  const start=roundtrip(state,area),owned=[...state.furnitureOwned];
  for(const turn of turns){
   assert(placeFurniture(state,id,{...point,turn},undefined,area),id+' turns to '+turn);
   const snapshot=roundtrip(state,area);
   assert.deepEqual(snapshot.map(p=>[p.id,p.on,p.surface,p.offsetX]),start.map(p=>[p.id,p.on,p.surface,p.offsetX]),id+' saved '+turn);
   assert.deepEqual(state.furnitureOwned,owned);
   const visible=visibleHomeLayout(state,null,area);
   for(const item of snapshot.filter(p=>p.on)){
    const covered=coveredShelf(product,snapshot.find(p=>p.id===id),item);
    assert.equal(visible.some(p=>p.id===item.id),!covered,id+' occlusion '+turn);
    if(covered)assert(visibleHomeLayout(state,item,area).some(p=>p.id===item.id),'inventory preview available');
   }
  }
  assert.deepEqual(roundtrip(state,area),start,id+' exact return');
 }
 assert(count>80);
});

test('the physical cushion follows a sectional clamped against the left or right wall',()=>{
 for(const f of FURNITURE.filter(f=>f.id==='sofa'||f.id.endsWith('-sofa')))for(const x of [192,640,1088])for(const turn of turns){
  const p={id:f.id,x,y:425,turn,area:'room'},b=loungeBox(p);
  for(const offsetX of [-32,0,32]){
   const v=attachedPosition({on:f.id,surface:0,id:'plush-0',offsetX},[p],FURNITURE);
   assert(v.x>b.x+b.w*.15&&v.x<b.x+b.w*.85);
   assert(v.y>b.y+b.h*.28&&v.y<b.y+b.h*.74);
  }
 }
});

test('oversize side pieces no longer snap onto the doorway, smaller ones still align to it',()=>{
 for(const f of FURNITURE.filter(f=>f.role==='tv-stand'||f.id==='sofa'||f.id.endsWith('-sofa'))){
  for(const x of [140,1130])for(const y of [400,500,660,740]){
   const p=floorPosition({x,y},f,{area:'room'});
   assert(spatialFloorValid(f,p)&&!placementBlocksDoor(f,p,'room'),f.id+' '+JSON.stringify(p));
   if(f.role==='tv-stand')assert.equal(p.mount,x<320?'left':'right');
  }
 }
});

test('a manually oriented kitchen unit returns to the same painted scale with straight sides',()=>{
 for(const f of FURNITURE.filter(f=>turnProfile(f)&&turnPaintings[f.id])){
  const profile=turnProfile(f);
  for(const [i,cell] of turnPaintings[f.id].cells.entries()){
   const {w,h}=profileSize(f,[1,3,4,2][i],cell);
   assert(w>0&&w<=profile[1]+.01&&h>0&&h<=profile[0]+.01,f.id);
   close(w/h,cell.w/cell.h);
  }
 }
 for(const f of FURNITURE.filter(f=>f.ceiling||f.wall))assert.equal(modes(f),'wall');
 assert.equal(modes(furnitureFor('table')),'coffee');
 assert.equal(modes(furnitureFor('album-armchair')),'armchair');
 assert.equal(modes(furnitureFor('album-side-table')),'fixed');
});
