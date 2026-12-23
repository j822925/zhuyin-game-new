import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRound,label,levels,roundFromId,perfectRound} from '../time-master-core.js';
import {cycle} from '../clock-face.js';
test('time options display exact hour, half past and digital forms',()=>{
 assert.equal(label(300,false),'五點');assert.equal(label(330,false),'五點半');
 assert.equal(label(300,true),'5:00');assert.equal(label(330,true),'5:30');
 assert.equal(label(0,false),'十二點');assert.equal(label(719,true),'11:59');
});
let seed=1;
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
for(let level=0;level<levels.length;level++)test('choice validity and difficulty '+level,()=>{
 for(let r=0;r<500;r++){
  const list=makeRound(level,rng);
  assert.equal(list.length,10);assert.equal(list.filter(q=>q.isDigital).length,5);
  assert.equal(new Set(list.map(q=>q.start)).size,10);
  assert.equal(new Set(list.map(q=>q.answer)).size,10);
  for(const q of list){
   assert.equal(cycle(q.start+q.add),q.answer);
   assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(v=>label(v,q.isDigital))).size,4);
   assert(q.options.includes(q.answer));assert(q.options.every(m=>Number.isInteger(m)&&m>=0&&m<720));
   if(level===0)assert(q.options.every(v=>v%30===0));
   if(level===1)assert(q.options.every(v=>v%30===15));
   if(level===2)assert(q.start%5===0&&q.start%15!==0);
   if(level===3)assert(q.start%5!==0);
   if(level===4)assert(q.add>0&&q.add<=60&&q.start%5===0);
  }
 }
});
test('time rewards require the ten original answers on the same difficulty',()=>{
 const id='3cd05965-a879-4b19-b32c-38fa826418b2';
 for(let level=0;level<5;level++){
  const keys=roundFromId(level,id).map(q=>q.answer);
  assert(perfectRound(level,id,keys));
  assert(!perfectRound(level,id,keys.slice(1)));
  assert(!perfectRound(level,id,[...keys,keys[0]]));
  assert(!perfectRound(level,id,[keys[0]+1,...keys.slice(1)]));
  assert(!perfectRound(level,id,keys.map(String)));
  assert(!perfectRound(level,id.slice(1),keys));
  assert(!perfectRound(level,'44444444'+id.slice(8),keys));
  assert(!perfectRound((level+1)%5,id,keys));
  assert(!perfectRound(5,id,keys));
 }
});
