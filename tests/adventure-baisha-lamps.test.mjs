import assert from 'node:assert/strict';
import {test} from 'node:test';
import {freshState} from '../adventure-model.js';
import {shoreEnemies} from '../data/baisha-enemies.js';
import {freshChapter,beginChallenge,answerChallenge,eatChapterFood} from '../adventure-chapter-model.js';
import {LAMPS,lampAnswer,lampMax} from '../adventure-baisha-lamps.js';

const ids=Object.keys(LAMPS);
const team=['bud','stone'];
test('level 30 with the matching lantern can finish each quest alone without food',()=>{
 for(const id of Object.keys(LAMPS)){
  const s=freshState(),c=freshChapter();s.expedition.level=30;
  Object.assign(c,{phase:id==='fog'?'star':'clear',stars:3,island:'baisha'});
  if(id!=='fog')c.quests[id]='active';
  assert(beginChallenge(s,c,id));
  let result;
  for(let turn=0;c.battle&&turn<50;turn++){
   c.battle.question={prompt:'test'};
   result=lampAnswer(answerChallenge,s,c,true,[],id);
  }
  assert.equal(result,'won',id);
 }
});
function start(id,level=30){
 const state=freshState();
 const chapter=Object.assign(freshChapter(),{island:'baisha',phase:id==='fog'?'star':'clear',stars:3,quests:{[id]:'active'}});
 state.chapter=chapter;state.expedition.level=level;
 assert(beginChallenge(state,chapter,id));
 return state;
}
function strike(state,held,correct=true,members=team){
 const c=state.chapter;
 c.battle.question={prompt:'學習題',choices:['甲','乙'],answer:'甲'};
 return lampAnswer(answerChallenge,state,c,correct,members,held);
}
test('Each area keeps its own coloured lamp and identifying symbol',()=>{
 assert.deepEqual(ids,['fog','bud','sand','stone','sail','shell','whale','watch','port','deep']);
 for(const key of ['lamp','color','icon','guardian','hue','path'])assert.equal(new Set(ids.map(id=>LAMPS[id][key])).size,10);
 assert.equal(LAMPS.bud.color,'綠色');assert.equal(LAMPS.deep.lamp,'歸途燈');
});
test('All original attack, ally, defense and victory transitions survive a matching light',()=>{
 for(const id of ids){
  const state=start(id), twin=structuredClone(state);
  let previous;
  for(let i=0;i<200&&state.chapter.battle;i++){
    const correct=i%8!==1;
    const result=strike(state,id,correct);
    twin.chapter.battle.question={prompt:'學習題',choices:['甲','乙'],answer:'甲'};
    assert.equal(result,answerChallenge(twin,twin.chapter,correct,team));
    assert.deepEqual(state.chapter,twin.chapter);
    previous=result;
  }
  assert.equal(previous,'won',id);
  assert.equal(state.chapter.battle,null);assert(state.chapter.seals[id]);
 }
});
test('No lamp or wrong lamp always absorbs a correct strike and raises maximum HP, including all allies',()=>{
 for(const id of ids)for(const held of [null,...ids.filter(x=>x!==id)]){
  const state=start(id),c=state.chapter,b=c.battle;
  let limit=shoreEnemies[id].hp;b.hp=1;
  for(let count=0;count<3;count++){
    assert.equal(strike(state,held),'hit');
    assert(b.hp>limit);assert.equal(lampMax(b),b.hp);assert.equal(b.hp,b.lampMax);
    assert.equal(b.turn,count===2?'defend':'attack');
    limit=b.hp;
  }
  const hero=b.heroHP;
  assert.equal(strike(state,held),'hit');
  assert.equal(b.hp,limit);assert(b.heroHP<hero);
  assert.equal(strike(state,held,false),'miss');
  assert.equal(b.hp,limit);
  for(let turns=0;turns<200&&c.battle;turns++)strike(state,held);
  assert.equal(c.battle,null);assert(!c.seals[id]);assert(b.heroHP<=0);
 }
});
test('Regeneration keeps growing beyond 2,000 and survives a food action and local serialization',()=>{
 let state=start('deep',100);
 for(let i=0;i<60;i++)assert.equal(strike(state,'fog'),'hit');
 const hp=state.chapter.battle.hp;
 assert(hp>2000);assert.equal(lampMax(state.chapter.battle),hp);
 state=JSON.parse(JSON.stringify(state));
 assert.equal(lampMax(state.chapter.battle),hp);
 state.life.nutrition.meals.soup=1;
 state.chapter.battle.heroHP=40;
 assert.equal(eatChapterFood(state,'soup',true,()=>true),'used');
 const b=state.chapter.battle;
 assert.equal(b.hp,hp);assert.equal(b.lampMax,hp);
 assert(b.heroHP>40);assert.equal(b.turn,'defend');
 strike(state,'fog');assert.equal(b.turn,'attack');assert.equal(b.hp,hp);
 strike(state,'deep');assert(b.hp<hp);assert.equal(lampMax(b),hp);
});
test('No effect on unsubmitted rounds, failed callbacks, or bridge spars',()=>{
 const state=start('stone'),c=state.chapter;
 const orig=structuredClone(c);
 assert.equal(lampAnswer(answerChallenge,state,c,true,team,'fog'),null);
 assert.deepEqual(c,orig);
 c.battle.question={};const before=c.battle.hp;
 assert.throws(()=>lampAnswer(()=>{throw Error('interrupted');},state,c,true,team,null),/interrupted/);
 assert.equal(c.battle.hp,before);
 c.battle.id='empress';
 assert.equal(lampMax(c.battle,22),22);
 assert.equal(lampAnswer(()=>c.battle.hp,state,c,true,team,'fog'),before);
});
