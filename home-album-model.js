import {layoutFor,layoutKeyFor,placeFurniture,canReachInterior,ROOM_ENTRY} from './adventure-model.js';
import {furnitureProductId} from './furniture-instance.js';
import {furnitureFor} from './data/home-furniture.js';
import {hasEnergy} from './adventure-food-model.js';

const rooms=['room','bedroom','kitchen','bathroom'];
export const roomSignature=(state,area,gallery=state.gallery)=>JSON.stringify([area,state.wallpaper,state.furnitureOwned,rooms.map(a=>layoutFor(state,a)),gallery?.items]);
// No purchases, no reward grants, no moving other rooms' or the gallery's belongings.
// Resolve the particular copy before attaching tabletop objects to their supports.
export function planOwnedRoom(state,plan,player=ROOM_ENTRY,gallery=state.gallery){
 const {area}=plan,key=layoutKeyFor(area),here=layoutFor(state,area);
 const reserved=new Set([...rooms.filter(a=>a!==area).flatMap(a=>layoutFor(state,a).map(p=>p.id)),...(gallery?.items||[]).map(i=>i.id)]);
 const available=new Map(),used=new Map(),status=new Map();
 for(const id of state.furnitureOwned){
   const product=furnitureProductId(id);
   if(!available.has(product))available.set(product,[]);
   if(!reserved.has(id))available.get(product).push(id);
 }
 const draft={...state,[key]:[]};
 for(const p of plan.layout){
   // An initial lamp already in storage/this room can fill the same role.
   // The freely obtainable shop lamp is the fallback when the starter is in use.
   const ids=available.get(p.id)??[];
   if(p.id==='honey-complete-lamp'&&!ids.length)ids.push(...available.get('lamp')||[]);
   if(!ids?.length){status.set(p.id,available.has(p.id)?'elsewhere':'missing');continue;}
   if(p.on&&!used.has(p.on)){status.set(p.id,'surface');continue;}
   const id=ids.find(i=>here.some(v=>v.id===i))||ids[0];
   const position={...p,id,...(p.on?{on:used.get(p.on)}:{})};
   if(!placeFurniture(draft,id,position,player,area)){status.set(p.id,'blocked');continue;}
   ids.splice(ids.indexOf(id),1);used.set(p.id,id);status.set(p.id,'ready');
 }
 // Only quote purchases. Reusing a piece elsewhere is an optional alternative
 // to buying a copy. A free starter can be moved, but never bought again.
 const needs={missing:0,extra:0,move:0};
 for(const [id,reason] of status){
  const cost=furnitureFor(id).price;
  if(reason==='missing')needs.missing+=cost;
  if(reason==='elsewhere'){if(cost>0)needs.extra+=cost;else needs.move++;}
 }
 const layout=draft[key],stored=here.filter(p=>!layout.some(q=>q.id===p.id));
 return {key,layout,status,stored,needs,signature:roomSignature(state,area,gallery),
    ok:!!layout.length&&hasEnergy(state)&&!Array.from(status.values()).includes('blocked')&&canReachInterior(draft,player,area)};
}

// Revalidate the layout on the actual state at confirmation, including changes
// from other sessions. Never replace the inventory, currency or player stats.
export function saveAlbumRoom(state,plan,shown,save,player=ROOM_ENTRY,gallery=state.gallery){
 const current=planOwnedRoom(state,plan,player,gallery);
 if(!current.ok||shown.signature!==current.signature||JSON.stringify(shown.layout)!==JSON.stringify(current.layout))return false;
 const key=current.key,prior=state[key];
 state[key]=current.layout;
 try{if(save()===true)return true;}catch{}
 state[key]=prior;return false;
}
