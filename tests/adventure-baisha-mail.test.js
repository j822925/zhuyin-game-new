import assert from 'node:assert/strict';
import {test} from 'node:test';
import {freshState} from '../adventure-model.js';
import {postRoute,postScenes} from '../data/baisha-mail-story.js';
import {LAMPS} from '../adventure-baisha-lamps.js';
import {alignRun,borrow,createMailTrial,freshMail,markDelivered,restoreMail,slotName,stageFor} from '../adventure-baisha-mail-run.js';

test('the two routes can be interleaved and the last letter needs all three destinations',()=>{
 let c=freshMail();
 assert.equal(borrow(c,'fog'),false);
 c.mail={stage:'sent',letters:3,partner:false};
 c.phase='promise';
 assert.ok(borrow(c,'fog'));
 assert.equal(stageFor(c,'fog'),'bridge');
 assert.equal(borrow(c,'deep'),false);
 c.bridgeReady=true;c.phase='clear';alignRun(c);
 assert.deepEqual(postRoute.filter(id=>stageFor(c,id)==='active'),['bud','sand']);
 for(const id of ['sand','sail','port','bud','stone','whale','watch','shell','deep']){
   if(id!=='deep')assert.equal(stageFor(c,'deep'),'locked');
   assert.ok(borrow(c,id),id);
   assert.equal(markDelivered(c,id),false);
   c.quests[id]='item';
   c.pending={id,step:'seal'};
   c=restoreMail(c);
   assert.equal(c.pending.step,'seal');
   assert.ok(markDelivered(c,id));
   assert.equal(markDelivered(c,id),false);
   c=restoreMail(c);
   assert.deepEqual(c.pending,{id,step:'deliver'});
   c.pending=null;
 }
 assert.deepEqual(c.lamps,postRoute);
 assert.ok(postRoute.every(id=>postScenes[id].threat&&stageFor(c,id)==='done'));
 assert.equal(new Set(postRoute.map(id=>LAMPS[id].icon)).size,10);
 c.ended=true;c.films=Array.from({length:32},(_,i)=>i);
 const end=restoreMail(c);
 assert.equal(end.ended,true);assert.deepEqual(end.films,c.films);
});

test('a failed match keeps its enchanted HP after a reload, without preserving a question',()=>{
 const c=alignRun({...freshMail(),phase:'clear',bridgeReady:true,lamps:['fog'],held:'fog'});
 c.battle={id:'bud',roundId:'trial',turn:'defend',balanceVersion:2,heroHP:83,hp:3020,lampMax:3020,question:{prompt:'private'}};
 const copy=restoreMail(c);
 assert.equal(copy.battle.hp,3020);assert.equal(copy.battle.question,null);
 assert.ok(!borrow(copy,'bud'));
 assert.equal(restoreMail({...c,held:'bud',lamps:['bud']}).battle.lampMax,undefined);
});

test('story saves isolate the trial, other accounts and the original inventory',()=>{
 const base=freshState(),storage=new Map(),original=structuredClone(base);
 const api={state:()=>base,save:()=>assert.fail('must not save to the original game')};
 const local={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 const session=id=>createMailTrial(api,local,slotName(id));
 const trial=session('a'),s=trial.state();
 s.stars=22;s.life.nutrition.meals.stew=6;s.chapter.letterIntro=true;
 s.chapter.battle={id:'bud',question:{prompt:'private'}};
 assert.ok(trial.save());assert.ok(!storage.get(slotName('a')).includes('private'));
 assert.equal(session('a').state().stars,22);
 assert.equal(session('a').state().life.nutrition.meals.stew,6);
 assert.equal(session('b').state().chapter.letterIntro,false);
 assert.ok(trial.restart());assert.equal(session('a').state().chapter.letterIntro,false);
 storage.set(slotName('a'),'truncated');
 assert.deepEqual(session('a').state().chapter,freshMail());
 assert.deepEqual(base,original);
 assert.equal(slotName(''),null);
});
