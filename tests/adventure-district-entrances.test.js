import test from 'node:test';
import assert from 'node:assert/strict';
import {clearSegment,findPath} from '../adventure-model.js';
import {DESTINATIONS,ISLAND_ENTRY,ISLAND_WORLD,islandWalkable} from '../adventure-exploration-model.js';
import {atDistrictGate,createExitProximity,districtGates} from '../adventure-exits.js';

const gates=[...districtGates.values()];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('every painted district has a walkable stopping place immediately outside its own crossing',()=>{
 assert.deepEqual(gates.map(g=>g.id),DESTINATIONS.filter(d=>d.zone).map(d=>d.id));
 assert.equal(gates.length,10);
 for(const gate of gates){
  const d=DESTINATIONS.find(d=>d.id===gate.id);
  assert(distance(gate,gate.approach)>gate.radius,gate.id);
  assert(distance(gate,gate.approach)<distance(gate,d.entry),gate.id);
  assert(atDistrictGate(gate.approach,gate),gate.id);
  assert(atDistrictGate(d.threshold,gate),gate.id);
  assert.equal(atDistrictGate(d.entry,gate),false,gate.id+' return landing');
  assert.equal(atDistrictGate(ISLAND_ENTRY,gate),false,gate.id+' map entry');
  for(const other of gates){
   if(other!==gate)assert.equal(atDistrictGate(other.approach,gate),false,gate.id);
  }
 }
});

test('all ten doors are reachable along uninterrupted walkable ground from spawn and from one another',()=>{
 const starts=[ISLAND_ENTRY,...gates.map(g=>g.approach)];
 for(const gate of gates)for(const start of starts){
  const path=findPath(start,gate.approach,islandWalkable,ISLAND_WORLD);
  assert(path?.length,gate.id);
  assert.deepEqual(path.at(-1),gate.approach,gate.id);
  let previous=start;
  for(const next of path){assert(clearSegment(previous,next,islandWalkable),gate.id);previous=next;}
 }
});

test('an obstruction within conversational distance still blocks entry',()=>{
 let obstructions=0;
 for(const gate of gates){
  for(let y=-45;y<=45;y+=3)for(let x=-45;x<=45;x+=3){
   const p={x:gate.x+x,y:gate.y+y};
   if(distance(p,gate)>gate.radius+16||clearSegment(p,gate,islandWalkable))continue;
   obstructions++;
   assert.equal(atDistrictGate(p,gate),false,gate.id);
  }
 }
 assert(obstructions>0);
});

test('passing a door or walking to its approach never enters or consumes the next deliberate crossing',()=>{
 for(const gate of gates){
  const tracker=createExitProximity();
  tracker.reset('island',ISLAND_ENTRY);
  assert.equal(tracker.poll('island',gate,false,ISLAND_ENTRY),null,gate.id);
  assert.equal(tracker.poll('island',gate,false,gate.approach),null,gate.id);
  assert.equal(tracker.poll('island',gate.approach),null,gate.id);
  assert.equal(tracker.poll('island',gate)?.id,gate.id);
  assert.equal(tracker.poll('island',gate),null,gate.id);
 }
});
