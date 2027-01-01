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

import {reward,challengeView,startEncounter,answerWave,inWave,waveHP} from '../adventure-baisha-encounter.js';
import {answerChallenge} from '../adventure-chapter-model.js';
import {battleSnapshot,earnedBetween} from '../adventure-battle-presentation.js';
import {bridgeBlocked} from '../adventure-baisha-bridge-guard.js';
import {islandMapPoint} from '../data/island-map-space.js';

test('the near bridge stops walkers and long tap paths, without blocking the Empress or the way home',()=>{
 const trial={...freshMail(),phase:'star'},pt=islandMapPoint;
 assert.ok(bridgeBlocked(trial,pt(1183,160),pt(1185,158)));
 assert.ok(bridgeBlocked(trial,pt(1183,160),pt(1325,112)));
 assert.ok(!bridgeBlocked(trial,pt(1183,160),pt(1182,158),pt(1181,154)));
 assert.ok(!bridgeBlocked(trial,pt(1183,157),pt(1184,159)));
 assert.ok(!bridgeBlocked({...trial,bridgeReady:true},pt(1183,160),pt(1185,158)));
 assert.ok(!bridgeBlocked({...trial,phase:'clear'},pt(1183,160),pt(1185,158)));
});
test('the ten zones have independent fixed amounts, halving only after a victory',()=>{
 for(const [i,id] of postRoute.entries()){
  assert.deepEqual(reward(id,false),{xp:60+5*i,stars:5});
  assert.deepEqual(reward(id,true),{xp:500+50*i,stars:100+50*i});
  assert.deepEqual(reward(id,true,1),{xp:250+25*i,stars:50+25*i});
  assert.deepEqual(reward(id,true,9),{xp:120,stars:9});
 }
 assert.deepEqual([0,1,2,3,4,5].map(n=>reward('fog',true,n)),[
  {xp:500,stars:100},{xp:250,stars:50},{xp:125,stars:25},{xp:120,stars:12},{xp:120,stars:9},{xp:120,stars:9}
 ]);
});

function offlineRun(){
 const source=freshState(),db=new Map(),key=slotName('offline');
 Object.assign(source.expedition,{level:29,hp:208,xp:0});source.stars=0;
 const local={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const open=()=>createMailTrial({state:()=>source,toast(){},save:()=>assert.fail('cloud write')},local,key);
 return {source,open,local};
}
test('a solo attempt never adds friends, stays paid after losing and cannot farm the first creature',()=>{
 const {open,source}=offlineRun(),game=open(),s=game.state();
 const c=Object.assign(s.chapter,{phase:'star',stars:3,held:'fog',lamps:['fog'],bridgeReady:true,island:'baisha'});
 assert.ok(startEncounter(s,c,'fog'));
 const b=c.battle;
 b.question={};answerWave(s,c,true,[]);
 assert.equal(b.turn,'defend');assert.equal(b.support,undefined);
 const turns=[];
 while(b.turn==='defend'){turns.push(b.counter);b.question={};answerWave(s,c,true,[]);}
 assert.deepEqual(turns,[0,1,2]);
 b.question={};assert.equal(answerWave(s,c,true,[]),'down');
 assert.ok(game.save());assert.equal(s.stars,5);assert.equal(s.expedition.xp,60);
 b.heroHP=1;b.question={};assert.equal(answerWave(s,s.chapter,false,[]),'lost');
 assert.ok(game.save());
 const next=open(),copy=next.state();
 assert.ok(startEncounter(copy,copy.chapter,'fog'));
 assert.deepEqual(copy.chapter.battle.wave,[0,90,90]);
 assert.ok(next.save());assert.equal(copy.stars,5);assert.equal(copy.expedition.xp,60);
 assert.equal(source.stars,0);assert.equal(source.expedition.xp,0);
});
test('a sealed old save receives one local first victory, transactionally, with no XP top-up',()=>{
 const {open,local}=offlineRun(),game=open(),s=game.state();
 Object.assign(s.chapter,{phase:'clear',bridgeReady:true,lamps:['fog'],held:'fog'});alignRun(s.chapter);
 assert.ok(game.save());
 const set=local.setItem;local.setItem=()=>{throw Error('quota');};
 assert.equal(game.creditEarlierVictory(),false);assert.equal(s.stars,0);assert.equal(s.expedition.xp,0);
 local.setItem=set;
 assert.deepEqual(game.creditEarlierVictory().paid,['fog']);
 assert.equal(game.creditEarlierVictory(),null);
 const next=open();assert.equal(next.creditEarlierVictory(),null);
 const copy=next.state();
 assert.deepEqual([copy.expedition.level,copy.expedition.xp,copy.stars],[29,500,100]);
});
test('first victory, reloads and five full rematches per area never replay story or repay a receipt',()=>{
 for(const [i,id] of postRoute.entries()){
  const {open,source}=offlineRun();
  let game=open(),s=game.state();
  const quests=Object.fromEntries(postRoute.slice(1).map(key=>[key,key===id?'active':'done']));
  Object.assign(s.chapter,{phase:i?'clear':'star',island:'baisha',stars:3,bridgeReady:true,lamps:[id],held:id,quests:i?quests:{}});
  s.chapter=restoreMail(s.chapter);
  const ids=['bud','sand'];
  assert.ok(game.save());game.creditEarlierVictory();
  for(let round=0;round<6;round++){
   const before=battleSnapshot(s);
   assert.ok(startEncounter(s,s.chapter,id));
   assert.deepEqual(s.chapter.battle.wave,Array(3).fill(waveHP(id)));
   assert.ok(game.save());
   game=open();s=game.state();
   assert.equal(game.creditEarlierVictory(),null);
   assert.equal(!!s.chapter.battle?.rematch,round>0);
   for(let n=0;n<65&&s.chapter.battle;n++){
    const c=s.chapter,b=c.battle,duel=challengeView(c,id,b.rematch);
    b.question={};
    const res=inWave(b)?answerWave(s,duel,true,ids):answerChallenge(s,duel,true,ids);
    c.battle=duel.battle;
    assert.notEqual(res,'lost',id);
    if(res==='won')c.report={id,won:true,roundId:b.roundId,rematch:!!b.rematch,remainingHP:b.heroHP};
    assert.ok(game.save());
   }
   const mob=reward(id,false),boss=reward(id,true,round);
   const r=s.chapter.report;
   assert.equal(r?.won,true,id);assert.deepEqual(earnedBetween(r.snapshot,r.after),boss);
   assert.deepEqual(earnedBetween(before,battleSnapshot(s)),{xp:3*mob.xp+boss.xp,stars:15+boss.stars});
   const seen=battleSnapshot(s);
   assert.ok(game.save());game=open();s=game.state();
   assert.ok(game.save());assert.deepEqual(battleSnapshot(s),seen);
   assert.equal(!!s.chapter.report.rematch,round>0);
   assert.equal(s.chapter.bossWins[id],round+1);
   delete s.chapter.report;
   if(i){assert.equal(s.chapter.quests[id],round?'done':'item');s.chapter.quests[id]='done';}
  }
  assert.equal(source.stars,0);assert.equal(source.expedition.xp,0);
 }
});
