import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {REFERENCE_ROOMS,referenceRoom} from '../data/home-reference-plans.js';
import {DISPLAY_CASES} from '../data/home-displays.js';
import {HOME_STYLES,furnitureFor} from '../data/home-furniture.js';
import {ZONE_SHOPS} from '../data/zone-shops.js';
import {WALK_OUTFITS} from '../data/walk-outfits.js';
import {wallPosition} from '../data/home-wall-furniture.js';
import {freshState,placeFurniture,layoutFor,sanitizeState,equipOutfit,equippedOutfit} from '../adventure-model.js';
import {unlockCompanion,selectCompanion} from '../adventure-companions-model.js';
import {checkoutCart} from '../adventure-cart-model.js';
import {alignNeighbor} from '../home-neighbor-alignment.js';
import {cabinets,moveExhibit,galleryLayout} from '../adventure-gallery-model.js';
import {floorRoute} from '../adventure-floor-route.js';
import {cabinetTarget} from '../adventure-gallery-art.js';
import {galleryWalkable,galleryExit} from '../adventure-gallery.js';

function start(){
 const s=freshState();s.world.shops=['furniture','clothes'];s.world.visited=true;s.stars=10000;
 s.layout=[];s.kitchenLayout=[];s.bathroomLayout=[];s.bedroomLayout=[];
 return s;
}
test('every guide uses real available items and positions retained by a reload',()=>{
 for(const {id:style} of HOME_STYLES)for(const room of Object.keys(REFERENCE_ROOMS)){
   const p=referenceRoom(style,room),s=start();
   assert(existsSync(new URL(room==='corner'?'../assets/home-guides-20261212/'+style+'-corner.webp':'../assets/home-album-v1/'+style+'.webp',import.meta.url)));
   for(const id of p.items){
     if(s.furnitureOwned.includes(id))continue;
     const shop=ZONE_SHOPS.find(z=>z.products.some(i=>i.kind==='furniture'&&i.id===id))?.id||'furniture';
     assert(checkoutCart(s,shop,[{kind:'furniture',id,quantity:1}]).ok,shop+' '+id);
   }
   for(const pos of p.layout)assert(placeFurniture(s,pos.id,pos,undefined,p.area),pos.id);
   // Save normalization puts supports before their contents. Compare by instance.
   const byId=items=>[...items].sort((a,b)=>a.id.localeCompare(b.id));
   assert.deepEqual(byId(layoutFor(sanitizeState(s),p.area)),byId(p.layout),style+' '+room);
 }
});
test('wall cases hold their exhibits on all three walls, wide case edges snap flush',()=>{
 assert.equal(DISPLAY_CASES.length,18);
 for(const f of DISPLAY_CASES.filter(f=>f.wall)){
   const p=referenceRoom(f.style,'corner'),s=start();s.furnitureOwned.push(...p.items);
   for(const pos of p.layout)assert(placeFurniture(s,pos.id,pos,undefined,'room'));
   for(const x of [50,1210,855]){
     const pos=wallPosition({x,y:280},furnitureFor(f.id),'room');
     assert(placeFurniture(s,f.id,pos,undefined,'room'));
     assert.equal(sanitizeState(s).layout.filter(i=>i.on===f.id).length,2);
   }
 }
 const snap=alignNeighbor('display-fox-console',{x:623,y:507},[{id:'display-daisy-console',x:400,y:500}],'room');
 assert.equal(snap.x,620);assert.equal(snap.y,500);
});
test('all cases and the kitchen door are reachable, each wall case stores three rows',()=>{
 assert.equal(cabinets.length,9);assert.equal(cabinets.reduce((n,k)=>n+k.size*k.rows,0),68);
 const start={x:123,y:582};
 for(const k of cabinets){
   const at=cabinetTarget('jade',k);
   for(const [from,to] of [[start,at],[at,galleryExit]]){
     assert(galleryWalkable(to.x,to.y),k.id);
     assert(floorRoute(from,to,1024,682,8,galleryWalkable).length,k.id);
   }
   if(k.rows===3){
     const s={furnitureOwned:['workshop-puffin','workshop-clay-vase','workshop-moss-cloche']};
     s.furnitureOwned.forEach((id,row)=>{s.gallery=moveExhibit(s,id,k.id,row,1);assert(s.gallery,id);});
     assert.equal(galleryLayout(JSON.parse(JSON.stringify(s))).length,3);
   }
 }
});
test('all new looks can be bought, equipped and kept',()=>{
 const looks=WALK_OUTFITS.filter(item=>item.id.endsWith('-resident'));assert.equal(looks.length,31);
 for(const {id,character,thumb} of looks){
   const s=start();assert(existsSync(thumb));const cards=[character];
   if(character!=='rabbit')assert(unlockCompanion(s,character,cards),character);
   assert(selectCompanion(s,character,cards),character);
   assert(checkoutCart(s,'clothes',[{kind:'clothes',id,quantity:1}]).ok,id);
   assert(equipOutfit(s,id));assert.equal(equippedOutfit(sanitizeState(s)),id);
 }
});
