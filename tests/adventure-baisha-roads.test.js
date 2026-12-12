import test from 'node:test';
import assert from 'node:assert/strict';
import {roadGuide,roadStatus} from '../adventure-baisha-roads.js';
import {beginChallenge,chapterEvent,cleanChapter,freshChapter,openRoads,QUESTS} from '../adventure-chapter-model.js';
import {freshState} from '../adventure-model.js';
import {missions} from '../data/baisha-places.js';
import {plazaStory} from '../data/baisha-plaza-story.js';
import {openForestSync} from '../adventure-sync.js';

const name=id=>plazaStory[id].name;
const cleared=()=>({...freshChapter(),phase:'clear',stars:3,island:'baisha'});

test('a replayed chapter save uses the authenticated load for eligibility and never spends twice',async()=>{
 for(const grant of [undefined,'baisha-v1:journey','baisha-v1:direct']){
   const state={chapter:cleared()},calls=[];
   const operation={operationId:'resume-test',revision:4,state,delta:0};
   const data=new Map([['save',JSON.stringify({operation,state,dirty:true})]]);
   const storage={getItem:k=>data.get(k),removeItem:k=>data.delete(k),setItem:(k,v)=>data.set(k,v)};
   const send=async req=>{
     calls.push(req.kind);
     const current={enabled:true,revision:5,stars:27,state};
     if(req.kind==='forest-save'){
       assert.deepEqual(req,{kind:'forest-save',...operation});
       return {...current,duplicate:true};
     }
     return {...current,state:{...state,chapterAccess:grant}};
   };
   const store=await openForestSync({send,storage,key:'save',fresh:()=>({})});
   assert.deepEqual(calls,['forest-save','forest-load']);assert.equal(store.trialGrant,grant);
   assert(!('chapterAccess' in store.state));assert.equal(store.state.stars,27);
   assert.deepEqual(store.state.chapter,state.chapter);assert.equal(data.size,0);
 }
});

test('the guide counts the stars without granting access to a later challenge',()=>{
 const c={...freshChapter(),phase:'star',island:'baisha'};
 for(let i=0;i<3;i++){
   const before=structuredClone(c),guide=roadGuide(c,name);
   assert.deepEqual(guide.routes,[]);assert(guide.message.includes(String(3-i)+'顆'));
   assert.deepEqual(c,before);assert(chapterEvent(c,'light',i+1));
 }
 const guide=roadGuide(c,name);
 assert.deepEqual(guide.routes,['fog']);assert.match(guide.message,/霧森鹿王/);
 assert.equal(roadStatus(c,'fog'),'找霧獸');
});

test('the two unlocked paths name the right guardians before accepting a mission',()=>{
 const c=cleared(),g=roadGuide(c,name);
 assert(g.west);assert.deepEqual(g.routes,[]);
 assert.match(g.message,/花芽原野找花冠之主/);assert.match(g.message,/暖沙灣找耀沙守衛/);
 assert.equal(roadStatus(c,'bud'),'未接任務');assert.equal(roadStatus(c,'fog'),'涼飲舖');
});

test('every errand distinguishes the fight, delivery and completion without changing progression',()=>{
 const c=cleared();
 for(const {id} of QUESTS){
   assert(chapterEvent(c,'return'));assert(chapterEvent(c,'quest',id));assert(chapterEvent(c,'cross'));
   const guide=roadGuide(c,name);
   assert.deepEqual(guide.routes,[id]);assert(guide.routes.every(x=>openRoads(c).includes(x)));
   assert(guide.message.includes(name(id)));assert.equal(roadStatus(c,id),'找霧獸');
   c.quests[id]='item';assert(roadGuide(c,name).message.includes(missions[id].object));
   assert.equal(roadStatus(c,id),'找物品');assert(chapterEvent(c,'deliver',id));assert.equal(roadStatus(c,id),'已完成');
 }
 const end=roadGuide(c,name);
 assert.deepEqual(end.routes,[]);assert(!end.west);assert.match(end.message,/霧都散了/);
});

test('two parallel tasks offer only the two correct destinations',()=>{
 const c=cleared();c.quests={bud:'item',sand:'active'};
 const before=structuredClone(c),g=roadGuide(c,name);
 assert.deepEqual(g.routes,['bud','sand']);assert.match(g.message,/小苗的名牌/);assert(g.message.includes(name('sand')));
 assert(!g.message.includes(name('bud')));assert.deepEqual(c,before);
});

test('returning via the bridge carries the existing shore round, HP and turn without restarting it',()=>{
 for(const id of ['fog','bud','deep']){
   const state=freshState(),c=cleared();
   if(id==='fog')c.phase='star';else c.quests[id]='active';
   assert(beginChallenge(state,c,id));Object.assign(c.battle,{turn:'defend',hp:32,heroHP:17});
   const saved=structuredClone(c.battle);
   assert(chapterEvent(c,'return'));const loaded=cleanChapter(c);
   assert.equal(roadStatus(loaded,id),'接著打');assert(chapterEvent(loaded,'cross'));
   assert(!beginChallenge(state,loaded,'sand'));assert(beginChallenge(state,loaded,id));
   assert.deepEqual(loaded.battle,saved);
 }
});
