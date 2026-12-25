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

test('a letter checkpoint, traced bow and the new reels survive a local reload',()=>{
 const c=freshMail();c.phase='clear';c.stars=3;c.bridgeReady=true;
 c.steps={'item-sail':3,watchLens:2,ending:5,unrelated:7,'item-sand':-1};
 c.bow=[[430,55],[382,96],[NaN,100],['wrong',33]];
 c.films=[1,31,41,50,51,51,52,-4];
 const reloaded=restoreMail(c);
 assert.deepEqual(reloaded.steps,{'item-sail':3,watchLens:2,ending:5});
 assert.deepEqual(reloaded.bow,[[430,55],[382,96]]);
 assert.deepEqual(reloaded.films,[1,31,41,50,51]);
 assert.equal(reloaded.ended,false);
});

test('the three souvenirs remain local, even when replaying the adventure',()=>{
 const base=freshState(),initial=structuredClone(base),cache=new Map();
 const session=key=>createMailTrial({state:()=>base,save:()=>assert.fail('cloud write')},
   {getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},slotName(key));
 const user=session('test-a'),earned={earned:true,worn:true,placed:true};
 Object.assign(user.state().chapter,{keeps:earned,steps:{ending:13},films:[46]});
 assert.ok(user.save());assert.deepEqual(session('test-a').state().chapter.keeps,earned);
 assert.ok(user.restart());const replay=session('test-a').state().chapter;
 assert.deepEqual(replay.keeps,earned);assert.deepEqual(replay.steps,{});assert.equal(replay.ended,false);
 assert.equal(session('test-b').state().chapter.keeps.earned,false);
 assert.deepEqual(base,initial);
});
