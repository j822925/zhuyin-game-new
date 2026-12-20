import test from 'node:test';
import assert from 'node:assert/strict';
import {createToneRecorder} from '../tone-record-client.js';
const row=id=>({roundId:id,results:[{id:'T0001',answers:[1,1]}]});
test('a synchronous failed write or send leaves one retryable tone round',async()=>{
 const calls=[],awards=[],notes=[];
 const recorder=createToneRecorder({key:()=>'local',storage:undefined,
  status:(text,retry)=>notes.push({text,retry}),onSaved:p=>awards.push(p.roundId),
  send:p=>{calls.push(p.roundId);if(calls.length===1)throw Error('offline');return {saved:true};}});
 recorder.enqueue(row('a'));await recorder.flush();
 assert(notes.at(-1).retry);assert.match(notes.at(-1).text,/勿關閉/);
 await recorder.flush();await recorder.flush();
 assert.deepEqual(calls,['a','a']);assert.deepEqual(awards,['a']);
});
test('the next seat can save while a previous receipt is delayed, with no cross-seat award display',async()=>{
 const disk=new Map(),awards=[];let release,seat='a';
 const recorder=createToneRecorder({storage:{setItem:(k,v)=>disk.set(k,v),getItem:k=>disk.get(k),removeItem:k=>disk.delete(k)},
  key:()=>seat,status:()=>{},onSaved:p=>awards.push([seat,p.roundId]),
  send:p=>p.roundId==='first'?new Promise(resolve=>{release=resolve;}):{saved:true}});
 recorder.enqueue(row('first'));const pending=recorder.flush();seat='b';
 recorder.enqueue(row('other'));await recorder.flush();
 assert(disk.has('a'));assert(!disk.has('b'));
 release({saved:true});await pending;
 assert.equal(disk.size,0);assert.deepEqual(awards,[['b','other']]);
});
