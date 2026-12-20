import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BASE,COMPOUNDS,createCatalog,spellingChoices,poolFor} from '../core.js';
import {practicePools,tileChoices} from '../practice-pools.js';
import {mixedSource} from '../adventure-mixed-questions.js';

const catalog=createCatalog(JSON.parse(fs.readFileSync(new URL('../data/syllables.json',import.meta.url))));
const config={symbols:BASE,compounds:COMPOUNDS,spellingApproved:true};
const random=seed=>()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
test('every spelling, blank, compound and distractor has the same seeded order',()=>{
 const read=practicePools();
 for(const scope of [config,{symbols:['ㄅ','ㄆ','ㄧ','ㄚ','ㄛ'],compounds:['ㄧㄚ']}]){
  const pool=read('spelling',scope,catalog);
  assert.deepEqual(pool,poolFor('spelling',scope,catalog));
  const before=random(141),after=random(141);
  for(const q of pool)assert.deepEqual(tileChoices(q,pool,after),spellingChoices(q,pool,before),q.id);
 }
});
test('the lesson pool switches immediately after either the catalog or scope changes',()=>{
 const read=practicePools(),initial=read('spelling',config,catalog);
 assert.equal(initial,read('spelling',config,catalog));
 assert.equal(read('spelling',config,[]).length,0);
 assert.equal(read('single',{symbols:['ㄚ'],compounds:[]},catalog).length,1);
 assert.deepEqual(read('single',{symbols:['ㄅ'],compounds:[]},catalog).map(q=>q.label),['ㄅ']);
});
test('the same battle refreshes its approved scope after one minute, never globally',async t=>{
 let time=50000,reads=0;
 t.mock.method(Date,'now',()=>time);
 const q=()=>mixedSource({current:()=>true,read:async()=>({symbols:[++reads===1?'ㄕ':'ㄨ'],compounds:[]})},()=>.999);
 const signal=new AbortController().signal,a=q();
 assert.equal((await a.next(signal)).answer,'ㄕ');
 time+=59999;
 assert.equal((await a.next(signal)).answer,'ㄕ');
 assert.equal((await q().next(signal)).answer,'ㄨ');
 assert.equal(reads,2);
 time++;
 assert.equal((await a.next(signal)).answer,'ㄨ');assert.equal(reads,3);
});
test('a late timed-out battle cannot replace the scope obtained on retry',async()=>{
 let sendOld,count=0;
 const access={current:()=>true,read:async()=>++count===1?new Promise(r=>{sendOld=r;}):{symbols:['ㄜ'],compounds:[]}};
 const questions=mixedSource(access,()=>.999),first=new AbortController(),second=new AbortController();
 const waiting=questions.next(first.signal);first.abort();
 assert.equal((await questions.next(second.signal)).answer,'ㄜ');
 sendOld({symbols:['ㄚ'],compounds:[]});await assert.rejects(waiting,/重新/);
 assert.equal((await questions.next(second.signal)).answer,'ㄜ');assert.equal(count,2);
});
