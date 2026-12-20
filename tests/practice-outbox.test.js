import test from 'node:test';
import assert from 'node:assert/strict';
import {createPracticeOutbox} from '../practice-outbox.js';
const a={roundId:'first',seat:'a'},b={roundId:'second',seat:'b'};
test('concurrent tabs preserve pending rounds and do not reinsert ones already sent',()=>{
 let disk=[a];
 const tab=()=>createPracticeOutbox(()=>structuredClone(disk),v=>{disk=structuredClone(v);return true;});
 const first=tab(),second=tab();
 assert.deepEqual(first.snapshot(),[a]);
 assert(second.append([b]));assert(first.acknowledge(a.roundId));
 assert.deepEqual(disk,[b]);assert.deepEqual(second.snapshot(),[b]);
 assert(second.acknowledge(b.roundId));assert(first.persist());assert.deepEqual(disk,[]);
});
test('lost storage keeps unsent scores in memory and later confirmations remove only that round',()=>{
 let disk=[b],full=true;
 const queue=createPracticeOutbox(()=>disk,records=>{if(full)return false;disk=records;return true;});
 assert.equal(queue.append([a]),false);assert.deepEqual(queue.snapshot(),[b,a]);
 assert.equal(queue.acknowledge(b.roundId),false);assert.deepEqual(queue.snapshot(),[a]);
 full=false;assert(queue.persist());assert.deepEqual(disk,[a]);
});
test('refreshing the plaza never rewrites a queue without a change',()=>{
 let writes=0;
 const queue=createPracticeOutbox(()=>[a],()=>{writes++;return true;});
 assert(queue.persist());assert.equal(writes,0);assert.equal(queue.snapshot().length,1);
});
