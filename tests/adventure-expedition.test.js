import test from 'node:test';import assert from 'node:assert/strict';
import {freshState,sanitizeState,findPath} from '../adventure-model.js';
import {RECIPES} from '../adventure-food-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {ISLAND_WORLD,ISLAND_ENTRY,ISLAND_ROUTES,islandWalkable,DESTINATIONS} from '../adventure-exploration-model.js';
import {enterExpedition,leaveExpedition,startExpeditionBattle,answerExpedition,acknowledgeTransform,enemyStats,currentEnemy,playerStats,nextXP,expeditionFood} from '../adventure-expedition-model.js';
function state(z=ZONES[0]){const s=freshState();s.expedition.level=z.level;s.expedition.hp=playerStats(z.level).hp;s.life.harvest.carrot=10;s.life.nutrition.meals.soup=10;assert(enterExpedition(s,z.id,()=>0));return s;}
function win(s){let count=0,transforms=0;while(s.expedition.runs[s.expedition.active]?.battle){const b=s.expedition.runs[s.expedition.active].battle;if(b.phase==='transform'){transforms++;assert(acknowledgeTransform(s));continue;}const result=answerExpedition(s,true);assert(!result.lost);count++;assert(count<100);}return {count,transforms};}
test('each zone requires all current minions, one transformation, unique card and no repeated payment',()=>{for(const z of ZONES){const s=state(z),r=s.expedition.runs[z.id];assert(!startExpeditionBattle(s,z.minions));for(let i=0;i<z.minions;i++){s.expedition.hp=playerStats(s.expedition.level).hp;s.life.nutrition.energy=100;assert(startExpeditionBattle(s,i));win(s);assert(!startExpeditionBattle(s,i));}s.expedition.hp=playerStats(s.expedition.level).hp;s.life.nutrition.energy=100;assert(startExpeditionBattle(s,z.minions));const {transforms}=win(s);assert.equal(transforms,1);assert.equal(s.expedition.cards[z.id].wins,1);const stars=s.stars;assert(!answerExpedition(s,true).ok);assert.equal(s.stars,stars);assert(enterExpedition(s,z.id));assert(!s.expedition.runs[z.id].monsters.some(m=>m.done));assert(!startExpeditionBattle(s,z.minions));}});
test('reload preserves current round, cleared minions and paid entry; beast does not heal',()=>{const s=state(),r=s.expedition.runs.bud;r.monsters.forEach(m=>m.done=true);assert(startExpeditionBattle(s,3));while(r.battle.phase!=='transform')answerExpedition(s,true);const hp=r.battle.hp,energy=s.life.nutrition.energy;const loaded=sanitizeState(JSON.parse(JSON.stringify(s)));assert.equal(loaded.expedition.runs.bud.battle.phase,'transform');assert.equal(loaded.expedition.runs.bud.battle.hp,hp);assert(enterExpedition(loaded,'bud'));assert(!startExpeditionBattle(loaded,3));assert.equal(loaded.life.nutrition.energy,energy);assert(acknowledgeTransform(loaded));assert.equal(loaded.expedition.runs.bud.battle.hp,hp);});
test('wrong defense can defeat underlevel player, preserves earned items and resets run',()=>{const s=state(ZONES[9]);s.expedition.level=1;s.expedition.hp=40;const stars=s.stars;assert(startExpeditionBattle(s,0));answerExpedition(s,false);assert(answerExpedition(s,false).lost);assert.equal(s.life.nutrition.energy,0);assert.equal(s.expedition.active,null);assert.equal(s.expedition.runs.deep,undefined);assert.equal(s.stars,stars);assert.equal(s.life.harvest.carrot,10);assert(expeditionFood(s,'carrot'));assert(s.life.nutrition.energy>0);});
test('food works when energy full but HP low; eating consumes attack, defense cannot eat',()=>{const s=state();s.expedition.hp=1;s.life.nutrition.energy=100;assert(expeditionFood(s,'soup',true));assert.equal(s.expedition.hp,Math.min(playerStats(s.expedition.level).hp,1+RECIPES.soup.hp));assert(startExpeditionBattle(s,0));assert(expeditionFood(s,'carrot'));const count=s.life.harvest.carrot;assert(!expeditionFood(s,'carrot'));assert.equal(s.life.harvest.carrot,count);assert.equal(s.expedition.runs.bud.battle.phase,'defend');});
test('recommended ordinary late fights require seven answers; later XP takes 10–16 wins',()=>{for(const z of ZONES.slice(6)){const s=state(z);assert(startExpeditionBattle(s,0));assert.equal(win(s).count,7);}assert.equal(nextXP(18)/(8+2*17),10);assert.equal(nextXP(24)/(8+2*23),12);assert.equal(nextXP(28)/(8+2*27),16);});
test('all enlarged-map entrances and visible dead-end roads are reachable',()=>{for(const p of [...DESTINATIONS.map(d=>d.entry),...ISLAND_ROUTES.map(route=>route.at(-1))])assert(findPath(ISLAND_ENTRY,p,islandWalkable,ISLAND_WORLD),JSON.stringify(p));});

test('guardian friendship is permanent; same-visit rematches grant rewards once and never duplicate the card',()=>{const s=state(),r=s.expedition.runs.bud;r.monsters.forEach(m=>m.done=true);assert(startExpeditionBattle(s,3));win(s);assert.equal(s.expedition.cards.bud.wins,1);const stars=s.stars;assert(!answerExpedition(s,true).ok);assert.equal(s.stars,stars);s.life.nutrition.energy=100;s.expedition.hp=40;assert(startExpeditionBattle(s,3));const loaded=sanitizeState(JSON.parse(JSON.stringify(s)));assert(loaded.expedition.runs.bud.battle);win(loaded);assert.equal(loaded.expedition.cards.bud.wins,2);assert.equal(Object.keys(loaded.expedition.cards).length,1);assert(loaded.stars>stars);assert(enterExpedition(loaded,'bud'));assert(loaded.expedition.runs.bud.monsters.every(m=>!m.done));assert.equal(loaded.expedition.cards.bud.wins,2);});

test('a saved regional visit keeps the defeated minion and reward through reload in all ten regions',()=>{
 for(const z of ZONES){
  const s=state(z);assert(startExpeditionBattle(s,0));win(s);
  const saved=s.expedition.runs[z.id],balance=s.stars,energy=s.life.nutrition.energy,xp=s.expedition.xp;
  assert(leaveExpedition(s,{suspend:true}));
  const loaded=sanitizeState(JSON.parse(JSON.stringify(s)));assert.equal(loaded.expedition.active,null);
  assert(enterExpedition(loaded,z.id,()=>0,{resume:true}));
  const restored=loaded.expedition.runs[z.id];
  assert.equal(restored.id,saved.id);assert.deepEqual(restored.monsters.map(m=>m.done),saved.monsters.map(m=>m.done));
  assert(!startExpeditionBattle(loaded,0));assert.equal(loaded.life.nutrition.energy,energy);
  assert.equal(loaded.stars,balance);assert.equal(loaded.expedition.xp,xp);
  assert(leaveExpedition(loaded));assert(enterExpedition(loaded,z.id,()=>0,{resume:true}));
  assert(loaded.expedition.runs[z.id].monsters.every(m=>!m.done));assert.equal(loaded.stars,balance);
 }
});
test('a child can resume a saved guardian visit or choose a fresh visit without another reward',()=>{
 const s=state(),r=s.expedition.runs.bud;r.monsters.forEach(m=>m.done=true);
 assert(startExpeditionBattle(s,r.monsters.length));win(s);assert(leaveExpedition(s,{suspend:true}));
 const loaded=sanitizeState(JSON.parse(JSON.stringify(s))),balance=loaded.stars;
 assert(enterExpedition(loaded,'bud',()=>0,{resume:true}));
 assert(loaded.expedition.runs.bud.complete);assert.equal(loaded.expedition.cards.bud.wins,1);
 assert(leaveExpedition(loaded,{suspend:true}));assert(enterExpedition(loaded,'bud',()=>0,{restart:true}));
 assert(loaded.expedition.runs.bud.monsters.every(m=>!m.done));assert.equal(loaded.stars,balance);
});
