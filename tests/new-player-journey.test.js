import test from 'node:test';
import assert from 'node:assert/strict';
import {journeyProgress,nextStop,practiceHost,PATH_KEY} from '../new-player-route.js';
import {mixedSource} from '../adventure-mixed-questions.js';
import {freshState} from '../adventure-model.js';
import {createTrial} from '../new-player-model.js';

function store(){
 const data=new Map();
 return {get length(){return data.size;},key:i=>Array.from(data.keys())[i],
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
const conditions={stars:1,energy:8,cost:1,required:8,level:1,minimum:1};
const plan=(p,changes)=>nextStop(p,{...conditions,...changes});
const advance=(p,...flags)=>flags.forEach(p.mark);

test('a fresh account is silent until the grove, steps resume without touching the wallet',()=>{
 const disk=store(),p=journeyProgress(disk);
 disk.setItem('island','untouched');
 assert.equal(plan(p),null);
 for(const [flag,next] of [['started','grove'],['grove','stats'],['stats','world'],['world','map'],['wide','map'],['zoom','map'],['move','zones'],['zones','study'],['study','shop'],['shop','invite'],['invite','visit'],['visit','plaza']]){
  p.mark(flag);p.mark(flag);
  assert.equal(plan(journeyProgress(disk)),next);
 }
 assert.equal(p.arena,false);
 p.mark('plaza');assert.equal(journeyProgress(disk).arena,true);
 p.mark('done');assert.equal(journeyProgress(disk).arena,false);
 assert.equal(plan(p),null);p.reset();
 assert.equal(plan(journeyProgress(disk)),null);
 assert.equal(disk.getItem('island'),'untouched');
});

test('a child can finish the free route, then come back for a newly affordable purchase',()=>{
 const p=journeyProgress(store());
 advance(p,'started','grove','stats','world','wide','zoom','move','zones','study');
 assert.equal(plan(p,{stars:0}),'invite');
 assert.equal(plan(p,{stars:0,level:0}),'visit');
 assert.equal(plan(p,{energy:0}),'visit');
 advance(p,'invite','visit','plaza','done');
 assert.equal(plan(p,{stars:0}),null);
 assert.equal(plan(p,{stars:1}),'shop');
 p.mark('shop');assert.equal(plan(p),null);assert(!p.arena);
});

test('out of energy, no automatic charge or request to fight',()=>{
 const p=journeyProgress(store());p.mark('started');
 assert.equal(plan(p,{energy:7}),'stats');
 advance(p,'stats','world','wide','zoom','move','zones');
 assert.equal(plan(p,{energy:0}),'visit');
 assert.equal(plan(p,{energy:8}),'study');
});

test('pause, return, replay and account switch stay within the current private trial',()=>{
 let current=true;
 const disk=store(),trial=createTrial(disk,store(),()=>current);
 const p=journeyProgress(trial.disk);
 advance(p,'started','grove','paused');
 assert.equal(plan(journeyProgress(trial.disk)),null);p.forget('paused');
 assert.equal(plan(journeyProgress(trial.disk)),'stats');
 assert.equal(disk.getItem(PATH_KEY),null);
 current=false;p.mark('plaza');assert(!journeyProgress(trial.disk).arena);
 current=true;assert(!journeyProgress(trial.disk).arena);
 assert(trial.reset());assert(!trial.current());
});

test('the visit uses only a fictional read-only room and cannot contact a peer or change settings',async()=>{
 let current=true;
 const host=practiceHost(()=>current,freshState);
 const list=await host.visitRequest({kind:'visit-list'});
 assert.deepEqual(list.peers,[{seat:'棉花兔',open:true,ready:true}]);
 const get=()=>host.visitRequest({kind:'visit-snapshot',target:list.peers[0].seat});
 const a=await get();assert(a.readOnly);a.snapshot.stars=345;
 assert.notEqual((await get()).snapshot.stars,345);
 for(const kind of ['visit-snapshot','visit-ticket','visit-setting','visit-mail','visit-gift','profile']){
  await assert.rejects(host.visitRequest({kind,target:'another'}),/visit_unavailable/);
 }
 current=false;await assert.rejects(get(),/visit_unavailable/);
});

test('the first guided question prefers an existing taught word, never an unopened lesson',async()=>{
 const data={scope:{lessonIds:['one'],termId:'t'},catalog:{lessons:[{id:'one',termId:'t'}],items:[{id:'rice',lessonId:'one',enabled:true,character:'飯',examples:[{word:'吃飯',readings:['ㄔ','ㄈㄢˋ'],targetIndex:1}]}]}};
 function bank(allowed){
  return mixedSource({current:()=>true,read:async route=>{
   if(route==='config')return {symbols:['ㄅ','ㄇ','ㄈ','ㄢ'],compounds:[]};
   if(route==='hanzi/bootstrap')return allowed?data:{...data,scope:{lessonIds:[]}};
   return {};
  }},()=>.95);
 }
 const signal=new AbortController().signal;
 const q=await bank(true).next(signal,true);
 assert.equal(q.mode,'reading');assert.equal(q.character,'飯');
 assert.equal((await bank(false).next(signal,true)).mode,'single');
 assert.equal((await bank(true).next(signal)).mode,'single');
 const cancelled=new AbortController();cancelled.abort();
 await assert.rejects(bank(true).next(cancelled.signal,true));
});
