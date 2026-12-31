import {GROVE_ENTRY,GROVE_EXIT,DESTINATIONS,islandWalkable} from './adventure-exploration-model.js';
import {ROOM_KITCHEN_APPROACH,ROOM_BEDROOM_APPROACH,clearSegment} from './adventure-model.js';
import {FARM_GATE,POND_BANK} from './adventure-life-model.js';
import {islandMapPoint} from './data/island-map-space.js';

const exit=(id,point,target,radius=55)=>({id,...point,target,radius});
function islandExit(d){
 if(!d.threshold)return {...exit(d.id,d.entry,d.kind==='route'?'grove':'destination',64),interaction:'offer'};
 const gate=exit(d.id,d.threshold,'destination',d.zone==='bridge'?19:32);
 // Stop on the public path just before the painted crossing when a child taps it.
 const dx=d.entry.x-gate.x,dy=d.entry.y-gate.y;
 const fraction=(gate.radius+8)/Math.hypot(dx,dy);
 gate.approach={x:gate.x+dx*fraction,y:gate.y+dy*fraction};
 return gate;
}
export const AREA_EXITS={
 forest:[exit('home',{x:260,y:370},'room'),exit('grove',{x:988,y:400},'grove'),exit('farm',FARM_GATE,'farm'),exit('pond',POND_BANK,'pond')],
 room:[exit('outside',{x:640,y:715},'forest',40),exit('kitchen',ROOM_KITCHEN_APPROACH,'kitchen'),exit('bedroom',ROOM_BEDROOM_APPROACH,'bedroom')],
 kitchen:[exit('living',ROOM_BEDROOM_APPROACH,'room')],
 bedroom:[exit('living',ROOM_KITCHEN_APPROACH,'room'),exit('bathroom',ROOM_BEDROOM_APPROACH,'bathroom')],
 bathroom:[exit('bedroom',ROOM_KITCHEN_APPROACH,'bedroom')],
 farm:[exit('village',{x:625,y:730},'forest')],
 grove:[exit('village',GROVE_ENTRY,'forest',85),exit('island',GROVE_EXIT,'island',85)],
 island:DESTINATIONS.map(islandExit),
};
export const districtGates=new Map(AREA_EXITS.island.filter(e=>e.approach).map(e=>[e.id,e]));
export function atDistrictGate(foot,gate){
 return Math.hypot(foot.x-gate.x,foot.y-gate.y)<=gate.radius+16&&clearSegment(foot,gate,islandWalkable);
}
// The shore is the map landing. Board at the walkable end of the wooden pier.
export const SHIP_STOP={...AREA_EXITS.island.find(e=>e.id==='harbor'),...islandMapPoint(501,886)};
// Latch until the player leaves the doorway: no bounce on arrival, reopen on
// closing a shop, or repeated locked-entry prompt while standing still.
export function createExitProximity(withFerry=false){
 const exits=withFerry?{...AREA_EXITS,island:AREA_EXITS.island.map(e=>e.id===SHIP_STOP.id?SHIP_STOP:e)}:AREA_EXITS;
 let current=null,held=new Set();
 const distance=(p,e)=>Math.hypot(p.x-e.x,p.y-e.y);
 function reset(area,p){current=area;held=new Set((exits[area]||[]).filter(e=>distance(p,e)<=e.radius+24).map(e=>e.id));}
 function poll(area,p,blocked=false,walkGoal=null){
  if(blocked)return null;
  if(current!==area){reset(area,p);return null;}
  for(const e of exits[area]||[]){
   const d=distance(p,e);if(d>e.radius+24)held.delete(e.id);
   else if(d<=e.radius&&!held.has(e.id)){
    if(walkGoal&&distance(walkGoal,e)>e.radius)continue;
    if(e.approach&&!atDistrictGate(p,e))continue;
    held.add(e.id);return e;
   }
  }
  return null;
 }
 return {reset,poll};
}
