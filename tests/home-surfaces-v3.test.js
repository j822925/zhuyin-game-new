import test from 'node:test';
import assert from 'node:assert/strict';
import {FURNITURE, HOME_STYLES, furnitureFor} from '../data/home-furniture.js';
import {freshState,sanitizeState} from '../adventure-model.js';
import {encodeHomeSurfaceState} from '../home-surface-storage.js';
import {floorPosition} from '../home-spatial-model.js';
import {attachedPosition,furnitureSurfaces,surfaceAnchor,surfaceCapacity,surfaceOffsetAt} from '../furniture-surfaces.js';

const glass='collection-deep-4';
const at=(host,offsetX,id=glass)=>attachedPosition({id,on:host.id,surface:0,offsetX},[host],FURNITURE);
const capacity=host=>surfaceCapacity(glass,host,0,[host],FURNITURE);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);

test('Small pompom mat uses its own size; all six full-sized living rugs keep their visual scale',()=>{
 const mat=furnitureFor('classdecor-pompom-rug');
 assert.equal(mat.height,62);
 const rugs=FURNITURE.filter(f=>f.flat&&f.fw>=200&&/(^|-)rug$/.test(f.id));
 assert.equal(rugs.length,6);
 for(const f of rugs)assert.equal(f.height,248,f.name);
});

test('Side-wall cabinets without side paintings keep props on the visible horizontal counter',()=>{
 const ids=HOME_STYLES.flatMap(s=>['tv-stand','nightstand','bath-cabinet'].map(role=>'collection-'+s.id+'-'+role));
 ids.push('honey-pantry','moon-complete-cabinet','display-honey-low-cabinet');
 for(const id of ids)for(const side of ['left','right']){
  const f=furnitureFor(id),sign=side==='left'?1:-1;
  const host={id,...floorPosition({x:side==='left'?180:1100,y:480},f,{area:f.areas?.[0]||'room'})};
  assert.equal(host.mount,side);
  const s=furnitureSurfaces(f,host)[0],center=surfaceAnchor(host,s);
  const limit=(s.width-furnitureFor(glass).fw)/2;
  assert.deepEqual(capacity(host),capacity({id,x:640,y:520}));
  for(const offset of [-limit,0,limit]){
   const item=at(host,offset);
   close(item.x,center.x+sign*offset);close(item.y,center.y);
   close(surfaceOffsetAt(host,s,item),offset);
  }
 }
});

test('Side-facing counters spread items over the painted top; TV diagonals and capacity remain stable',()=>{
 for(const {id:style} of HOME_STYLES)for(const role of ['tv-stand','kitchen-base','appliance-counter']){
  const id='collection-'+style+'-'+role,f=furnitureFor(id);
  const front={id,x:660,y:600},base=capacity(front);
  for(const turn of [1,2,6,7]){
   const host={...front,turn},s=furnitureSurfaces(f,host)[0];
   const limit=(s.width-furnitureFor(glass).fw)/2;
   assert.deepEqual(capacity(host),base);
   for(const offset of [-limit,limit]){
    const item=at(host,offset);
    if(turn===2||turn===6)assert(item.y>host.y-f.height,id+' '+turn+' stays below the upper edge');
    close(surfaceOffsetAt(host,s,item),offset);
    if(turn===1||turn===7){
     const rise=role==='tv-stand'?.095:.096;
     close(item.y,host.y+s.dy+offset*rise*(turn===1?-1:1));
     assert(item.y>host.y-f.height&&item.y<host.y-f.height*.71,'base rests on the shallow painted top');
    }
   }
   if(turn===2||turn===6){
    const near=at(host,-limit),far=at(host,limit);
    assert(Math.abs(near.x-far.x)>55,'two small items can be seen side by side');
    assert(Math.abs(near.y-far.y)<10,'both stay within the shallow worktop');
   }
   assert.equal(at(host,limit+2),null);
  }
 }
});

test('An existing TV and stereo survive reloading with their original relative offsets',()=>{
 for(const side of ['left','right']){
  const id='collection-moon-tv-stand',f=furnitureFor(id);
  const host={id,...floorPosition({x:side==='left'?180:1100,y:480},f)};
  const state=freshState();
  state.layout=[host];
  for(const [itemId,offsetX] of [['collection-port-1',-52],['collection-port-5',58]]){
   const child=at(host,offsetX,itemId);assert(child);
   // Reconstruct legacy coordinates along the old steep wall axis.
   state.layout.push({id:itemId,...child,x:host.x+(side==='left'?1:-1)*(.34*offsetX-25),y:child.y-offsetX});
  }
  state.furnitureOwned.push(...state.layout.map(p=>p.id));
  const reload=sanitizeState(JSON.parse(JSON.stringify(encodeHomeSurfaceState(state,FURNITURE))));
  for(const p of state.layout.slice(1)){
   const item=reload.layout.find(q=>q.id===p.id);
   assert(item,p.id);assert.equal(item.offsetX,p.offsetX);assert.equal(item.on,id);
   const target=at(host,p.offsetX,p.id);
   close(item.x,target.x);close(item.y,target.y);
  }
 }
});

test('Repainted empty cabinets use their exposed ledge and retain the existing reverse face',()=>{
 for(const [id,min,max] of [['ocean-cabinet',16,26],['fox-complete-cabinet',34,44],['moon-complete-cabinet',10,22],['honey-pantry',15,25],['collection-berry-bath-cabinet',8,16]]){
  const f=furnitureFor(id),host={id,x:640,y:600},s=furnitureSurfaces(f)[0];
  const y=surfaceAnchor(host,s).y-host.y+f.height;
  assert(y>=min&&y<=max,id+' prop sits on the painted ledge');
  close(at(host,0).y,at({...host,turn:0},0).y);
  // Reverse paintings have distinct upper lips. A fixed .82 ratio drops the
  // tall cabinet's props onto its vertical back panel.
  const expected=f.height-(id==='honey-pantry'?20:f.role==='bath-cabinet'?14:22);
  close(at({...host,turn:4},0).y,host.y-expected);
 }
});
