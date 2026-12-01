import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../adventure-model.js';
import {playerStats,enemyStats} from '../adventure-expedition-model.js';
import {zoneById} from '../data/adventure-zones.js';
import {shoreEnemies} from '../data/baisha-enemies.js';
import {freshChapter,beginChallenge,answerChallenge,cleanChapter} from '../adventure-chapter-model.js';

function fight(id,level,party){
  const state=freshState(),c=freshChapter();
  state.expedition.level=level;
  Object.assign(c,{phase:id==='fog'?'star':'clear',stars:3,island:'baisha'});
  if(id!=='fog')c.quests[id]='active';
  assert.ok(beginChallenge(state,c,id));
  let strikes=0,retaliations=0;
  while(c.battle){
    if(c.battle.turn==='attack')strikes++;else retaliations++;
    c.battle.question={prompt:'測試',answer:'甲',choices:['甲','乙'],audio:'',guide:false,retried:false};
    const saved=cleanChapter(c);
    assert.deepEqual(saved.battle,c.battle);
    const result=answerChallenge(state,saved,true,party);
    Object.assign(c,saved);
    if(result==='won'||result==='lost')return {result,strikes,retaliations};
    assert.ok(strikes+retaliations<300);
  }
  assert.fail('battle ended without a result');
}

test('ten Baisha fights retain their original level-30 party balance and grant equal hits to any invited resident',()=>{
  const dragon=enemyStats(zoneById('deep'),true);
  assert.equal(Object.keys(shoreEnemies).length,10);
  for(const [id,foe] of Object.entries(shoreEnemies)){
    assert.ok(foe.hp>dragon.hp&&foe.attack>Math.ceil(dragon.attack*1.15)&&foe.defense>dragon.defense);
    for(let level=1;level<=30;level++)assert.equal(fight(id,level,[]).result,'lost',id);
    for(const party of [['bud'],['stone'],['bud','stone']]){
      const fightResult=fight(id,30,party);
      const hits=Math.ceil(foe.hp/(playerStats(30).attack-foe.defense));
      assert.deepEqual(fightResult,{result:'won',strikes:hits,retaliations:Math.ceil(hits/(party.length+1))-1},id);
    }
  }
});
