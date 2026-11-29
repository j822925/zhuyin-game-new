import test from 'node:test';
import assert from 'node:assert/strict';
import {battleModes,battleModeOrder} from '../adventure-mixed-questions.js';
import {shuffle} from '../core.js';

test('name is deferred without rearranging other open island subjects',()=>{
 let seed=0x83c1d412;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const counts=Object.fromEntries(battleModes.map(m=>[m,0]));
 for(let i=0;i<60000;i++){
  const before=seed,original=shuffle(battleModes,rng);
  seed=before;const order=battleModeOrder(rng);
  assert.deepEqual(order.filter(m=>m!=='name'),original.filter(m=>m!=='name'));
  assert.equal(order.find(m=>m==='name'),'name');
  counts[order[0]]++;
 }
 assert.ok(Math.abs(counts.name/60000-1/12)<.004);
 for(const mode of battleModes.filter(m=>m!=='name'))assert.ok(Math.abs(counts[mode]/60000-11/84)<.006,mode);
});
