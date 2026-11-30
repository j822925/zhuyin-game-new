import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../adventure-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {createTravelParty,createFootTrail,partyIds,reconcilePartyRound} from '../adventure-travel-party.js';
import {enterExpedition,startExpeditionBattle,answerExpedition,sanitizeExpedition,acknowledgeTransform,expeditionFood} from '../adventure-expedition-model.js';
import {freshChapter,beginChallenge,answerChallenge,cleanChapter} from '../adventure-chapter-model.js';

test('a resident uses the exact level for their own area and seats two distinct teammates per outing',()=>{
 for(const z of ZONES){
  const p=createTravelParty();assert.equal(p.invite(z.id,z.level-1),'level');assert.equal(p.invite(z.id,z.level),'joined');
  assert.equal(p.invite(z.id,z.level),'already');assert.deepEqual(p.members,[z.id]);const copy=p.members;copy.pop();assert(p.has(z.id));
 }
 const p=createTravelParty();p.invite('bud',1);p.invite('stone',3);
 assert.equal(p.invite('deep',3,'stone'),'level');assert.equal(p.invite('sand',3),'full');assert.equal(p.invite('sand',3,'whale'),'full');
 assert.deepEqual(p.members,['bud','stone']);assert.equal(p.invite('sand',3,'stone'),'joined');assert.deepEqual(p.members,['bud','sand']);
 p.leave();assert.equal(p.members.length,0);assert.equal(p.invite('bud',1),'joined');
 assert.deepEqual(partyIds(['bad','__proto__','bud','bud','sand','deep']),['bud','sand']);
});
const team=['bud','stone'];
function battle(zone='deep',boss=false){
 const s=freshState();s.expedition.level=3;enterExpedition(s,zone,()=>.5);const run=s.expedition.runs[zone];
 if(boss)run.monsters.forEach(m=>m.done=true);
 assert(startExpeditionBattle(s,boss?run.monsters.length:0));
 return {s,run};
}
test('each ally receives a separate question, wrong answers do zero damage and defense follows the last ally',()=>{
 const {s,run}=battle('stone');const b=run.battle,take=ok=>answerExpedition(s,ok,()=>.99,team);
 const original=b.hp,stars=s.stars;
 const one=take(true);assert(!one.ally&&one.damage>0);assert.deepEqual(b.support,team);assert.equal(b.phase,'attack');
 b.question={mode:'single'};const after=b.hp,miss=take(false);assert.equal(miss.ally,'bud');assert.equal(miss.damage,0);assert.equal(b.hp,after);assert.equal(b.question,null);
 const two=take(true);assert.equal(two.ally,'stone');assert(b.hp<after);assert.equal(b.phase,'defend');assert(!b.support);
 const defense=take(true);assert.equal(defense.phase,'defend');assert.equal(b.phase,'attack');assert.equal(s.stars,stars);
 const win=take(true);assert(win.won);assert.equal(run.battle,null);assert.equal(s.stars,stars+win.stars);assert.equal(take(true).ok,false);assert(original>0);
});
test('a paid battle resumes with the actual invited queue and expires an absent ally without a free attack',()=>{
 const {s,run}=battle('stone');answerExpedition(s,false,()=>.5,team);
 const clean=sanitizeExpedition(s.expedition);let b=clean.runs.stone.battle;assert.deepEqual(b.support,team);reconcilePartyRound(b,['stone','whale']);assert.deepEqual(b.support,['stone']);
 b.question={previous:1};reconcilePartyRound(b,[]);assert.equal(b.phase,'defend');assert.equal(b.question,null);assert(!b.support);
 const legacy=structuredClone(s.expedition);delete legacy.runs.stone.battle.support;assert(!sanitizeExpedition(legacy).runs.stone.battle.support);
 run.battle.support=['bud','sand'];s.life.harvest.carrot=1;s.life.nutrition.energy=40;
 assert(expeditionFood(s,'carrot'));assert.equal(run.battle.phase,'defend');assert(!run.battle.support);
});
test('a guardian transforms once and living teammates keep their remaining turns',()=>{
 const {s,run}=battle('stone',true),b=run.battle;b.hp=3;const hit=answerExpedition(s,true,()=>1,team);
 assert(hit.transformed);assert.equal(b.phase,'transform');assert.equal(b.hp,1);assert.deepEqual(b.support,team);assert(acknowledgeTransform(s));assert.equal(b.phase,'attack');
 const end=answerExpedition(s,true,()=>1,team);assert(end.won);assert.equal(end.ally,'bud');assert.equal(s.expedition.cards.stone.wins,1);
});
test('footprint followers turn along the actual L-shaped road, stop and reset at a new entrance',()=>{
 const trail=createFootTrail(),lane=p=>(Math.abs(p.y-40)<.15&&p.x>=10&&p.x<=40.1)||(Math.abs(p.x-40)<.15&&p.y>=39.9&&p.y<=80);
 let steps;for(let x=15;x<=40;x+=.25)steps=trail.follow('route',{x,y:40},1,3,team,lane);
 for(let y=40;y<=60;y+=.25){steps=trail.follow('route',{x:40,y},0,3,team,lane);for(const p of steps)assert(lane(p));}
 assert.deepEqual(steps.map(p=>[p.x,p.y]),[[40,57],[40,54]]);
 assert(trail.follow('route',{x:40,y:60},0,3,team,lane).every(p=>!p.moving));
 steps=trail.follow('new',{x:20,y:40},1,3,team,lane);assert(steps.every(p=>p.x<=20&&p.y===40));
 assert.deepEqual(trail.follow('new',{x:20,y:40},1,3,[],lane),[]);
});
test('existing bridge encounters give each resident a separately answered strike before enemy defense',()=>{
 const s=freshState(),c=freshChapter();s.expedition.level=30;c.phase='star';c.island='baisha';c.stars=3;assert(beginChallenge(s,c,'fog'));
 const solve=(ok)=>{c.battle.question={prompt:'題',answer:'答',choices:['答']};return answerChallenge(s,c,ok,team);};
 assert.equal(solve(true),'hit');assert.equal(c.battle.hp,430);assert.deepEqual(cleanChapter(c).battle.support,team);
 assert.equal(solve(false),'miss');assert.equal(c.battle.hp,430);assert.deepEqual(c.battle.support,['stone']);
 assert.equal(solve(true),'hit');assert.equal(c.battle.turn,'defend');assert.equal(c.battle.hp,380);
 assert.equal(solve(true),'hit');assert.equal(c.battle.heroHP,190);assert.equal(c.battle.turn,'attack');
});
