import test from 'node:test';
import assert from 'node:assert/strict';
import {farmProgressReceipt,createFarmProgressRetry} from '../farm-progress-retry.js';
import {createFarmLearningBridge} from '../farm-learning-bridge.js';
import {forestSaveKey} from '../adventure-save-keys.js';

function round(overrides={}){
 return {roundId:'sample',mode:'single',seat:'900001',total:10,token:'do not keep',
  results:Array.from({length:10},(_,i)=>({firstCorrect:i<7,target:'omit',answer:'omit'})),...overrides};
}
const fakeStorage=()=>{
 const map=new Map();
 return {map,getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};
};
test('receipts preserve only validated first scores, including tutor practice, without words or answers',()=>{
 const p=round({mode:'spelling',total:11});
 p.results[0].tutorUsed=true;p.results.splice(2,0,{firstCorrect:false,target:'omit',tutorReviewOf:1});
 const minimal=farmProgressReceipt(p);
 assert.equal(minimal.total,10);assert.equal(minimal.results.length,10);
 assert.equal(minimal.results.filter(r=>r.firstCorrect).length,7);
 assert.doesNotMatch(JSON.stringify(minimal),/omit|token|answer|target|tutor/);
 assert.equal(farmProgressReceipt({...p,kind:'race'}),null);
 assert.equal(farmProgressReceipt({...p,total:10}),null);
 assert.equal(farmProgressReceipt(round({mode:'tone'})).mode,'tone');
 const rows=round().results.slice(0,5);
 assert.equal(farmProgressReceipt(round({mode:'reading',total:5,results:rows})).total,5);
});

test('a full farm write can be retried after reload without replaying a score or altering another class',()=>{
 const disk=fakeStorage(),tab=fakeStorage(),key=forestSaveKey('main','900001');
 const plot={crop:'carrot',plantId:'a',watered:true,ready:false};
 const state={version:1,life:{farmUnlocked:true,learningOwner:JSON.stringify(['main','live','900001']),plots:[plot]},
  additions:{future:'keep'},stars:60};
 const raw=JSON.stringify({revision:11,dirty:false,baseStars:60,state});
 disk.setItem(key,raw);
 const farm=createFarmLearningBridge({storage:disk,tabStorage:tab,href:'https://example.test/index.html?class=main'});
 const p=round();assert.equal(farm.begin(p,{verified:true}),true);
 assert.equal(disk.getItem(key),raw,'starting practice must not dirty an unchanged island');
 let current='900001',retry,attempts=0;
 const create=scope=>createFarmProgressRetry({scope,storage:tab,owner:()=>current,
  apply:r=>{attempts++;return farm.complete(r,{confirmed:true});},notify:f=>{retry=f;}});
 const write=disk.setItem;
 disk.setItem=()=>{throw Error('full');};
 const first=create('main');
 assert.equal(first.confirmed(p).status,'storage-error');assert.equal(typeof retry,'function');
 assert.doesNotMatch([...tab.map.values()].join(),/omit|answer|token/);
 current='900002';retry();assert.equal(attempts,1);
 disk.setItem=write;current='900001';create('grade2').restore();assert.equal(attempts,1);
 const restored=create('main');restored.restore();restored.restore();
 assert.equal(attempts,2);assert.equal(retry,null);assert.equal(tab.map.size,0);
 const after=JSON.parse(disk.getItem(key));assert.equal(after.state.life.plots[0].ready,true);
 assert.deepEqual(after.state.additions,state.additions);assert.equal(after.state.stars,60);assert.equal(after.revision,11);
 after.state.life.plots[0]={...plot,plantId:'b'};disk.setItem(key,JSON.stringify(after));
 assert.equal(restored.confirmed(p).grown,0,'a replacement crop cannot use the old ticket');
});

test('an unacknowledged wallet operation is never overwritten by a farm receipt',()=>{
 const storage=fakeStorage(),tabStorage=fakeStorage(),key=forestSaveKey('main','900001');
 const bridge=createFarmLearningBridge({storage,tabStorage,href:'https://example.test/?class=main'});
 const state={version:1,life:{farmUnlocked:true,learningOwner:JSON.stringify(['main','live','900001']),
  plots:[{crop:'carrot',plantId:'old',watered:true,ready:false}]}};
 storage.setItem(key,JSON.stringify({state}));assert(bridge.begin(round(),{verified:true}));
 const raw=JSON.stringify({state,operation:{operationId:'pending',delta:-3}});
 storage.setItem(key,raw);
 assert.equal(bridge.complete(round(),{confirmed:true}).status,'storage-error');
 assert.equal(storage.getItem(key),raw);
});
