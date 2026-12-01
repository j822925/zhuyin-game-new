import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {MAX_HERO_LEVEL,playerStats,nextXP,enterExpedition,startExpeditionBattle,answerExpedition,acknowledgeTransform} from '../adventure-expedition-model.js';
import {battleSnapshot,earnedBetween} from '../adventure-battle-presentation.js';
import {cleanChapter,freshChapter} from '../adventure-chapter-model.js';
import {mergeFarmProgress} from '../farm-learning-bridge.js';

function savedHero(level,xp,hp=playerStats(level).hp){
 const state=freshState();
 Object.assign(state.expedition,{level,xp,hp,cards:{sand:{wins:2}}});
 return sanitizeState(JSON.parse(JSON.stringify(state)));
}
function budFight(state,slot=0){
 assert.ok(startExpeditionBattle(state,slot));
 let result;
 do{
  if(state.expedition.runs.bud.battle.phase==='transform')assert.ok(acknowledgeTransform(state));
  result=answerExpedition(state,true,()=>1);
  assert.ok(result.ok&&!result.lost);
 }while(!result.won);
 return result;
}
test('a former level-30 save earns experience on its next real victory',()=>{
 const state=savedHero(30,0,95);
 assert.equal(nextXP(30),1056);
 assert.ok(enterExpedition(state,'bud'));
 const before=battleSnapshot(state),result=budFight(state);
 assert.deepEqual(earnedBetween(before,battleSnapshot(state)),{stars:result.stars,xp:8});
 const {expedition}=sanitizeState(JSON.parse(JSON.stringify(state)));
 assert.equal(expedition.level,30);
 assert.equal(expedition.hp,95);
 assert.equal(expedition.xp,8);
 assert.deepEqual(expedition.cards,{sand:{wins:2}});
});
test('every promotion from level 29 through 100 survives a save and a farm lesson update',()=>{
 assert.equal(MAX_HERO_LEVEL,100);
 for(let level=29;level<MAX_HERO_LEVEL;level++){
  const state=savedHero(level,nextXP(level)-3,50);
  assert.ok(enterExpedition(state,'bud'));
  const before=battleSnapshot(state),reward=budFight(state),after=battleSnapshot(state);
  assert.equal(after.level,level+1);
  assert.equal(after.hp,56);
  assert.equal(after.stats.hp-before.stats.hp,6);
  assert.equal(after.stats.attack-before.stats.attack,2);
  assert.equal(after.stats.defense-before.stats.defense,1);
  const capped=after.level===MAX_HERO_LEVEL;
  assert.equal(after.xp,capped?0:5);
  assert.equal(reward.xp,capped?3:8);
  assert.deepEqual(earnedBetween(before,after),{xp:reward.xp,stars:reward.stars});
  const roundtrip=sanitizeState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(roundtrip.expedition,state.expedition);
  const lesson=mergeFarmProgress(state,roundtrip);
  assert.deepEqual(lesson.expedition,state.expedition);
 }
});
test('at level 100, guardians still give stars and a card and the cap reports no more XP',()=>{
 const state=savedHero(101,9000,9999);
 assert.deepEqual(playerStats(100),{hp:634,attack:208,defense:102});
 assert.equal(state.expedition.hp,634);
 assert.equal(state.expedition.level,100);
 assert.equal(state.expedition.xp,0);
 assert.equal(nextXP(99),3264);
 assert.equal(nextXP(100),0);
 assert.ok(enterExpedition(state,'bud'));
 const run=state.expedition.runs.bud;
 run.monsters.forEach(m=>m.done=true);
 const before=battleSnapshot(state),reward=budFight(state,run.monsters.length);
 assert.equal(reward.card,'bud');
 assert.ok(reward.stars>0);
 assert.equal(reward.xp,0);
 assert.equal(state.expedition.level,100);
 assert.equal(state.expedition.xp,0);
 assert.deepEqual(earnedBetween(before,battleSnapshot(state)),{xp:0,stars:reward.stars});
});
test('chapter win and loss reports survive reloading at the old and new level limits',()=>{
 for(const level of [30,31,50,99,100]){
  const state=savedHero(level,0);
  const snapshot=battleSnapshot(state);
  for(const won of [true,false]){
   const report={id:'fog',roundId:'test-round',won,snapshot,after:snapshot,remainingHP:won?42:0};
   assert.deepEqual(cleanChapter({...freshChapter(),report}).report,report);
  }
 }
});
