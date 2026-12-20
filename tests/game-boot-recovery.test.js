import test from 'node:test';
import assert from 'node:assert/strict';
import {attachEntrances} from '../game-boot.js';

test('a stalled optional lesson does not suppress later controls, and resolves only once',async()=>{
 const order=[],states=[];
 let release;
 const stuck=new Promise(resolve=>{release=resolve;});
 await attachEntrances(['reading','tone','hanzi'],id=>{
  order.push(id);
  if(id==='reading')return stuck;
 },()=>order.push('finish'),waiting=>states.push(waiting),12,12);
 assert.deepEqual(order,['reading','tone','hanzi','finish']);
 assert.deepEqual(states,[true]);
 release();await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(states,[true,false]);
 assert.equal(order.length,4);
});
test('late success never hides an unrelated failed lesson',async()=>{
 const states=[];
 let release;
 await attachEntrances(['failed','slow'],id=>{
  if(id==='failed')throw Error('offline');
  return new Promise(resolve=>{release=resolve;});
 },()=>{},waiting=>states.push(waiting),12,12);
 release();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(states.at(-1),true);
});
test('normally the guide starts once, after lesson and challenge links have settled',async()=>{
 const events=[];
 await attachEntrances(['a','b','c'],async id=>{await Promise.resolve();events.push(id);},
  ()=>events.push('buttons'),waiting=>events.push(waiting?'partial':'ready'));
 assert.deepEqual(events,['a','b','c','buttons','ready']);
});
