import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../adventure-model.js';
import {needsFood} from '../adventure-hunger.js';
import {backpackItems,eatFromBackpack} from '../adventure-map-backpack.js';
import {ENERGY_COST,ENERGY_DECAY_MS,canSpendEnergy} from '../adventure-food-model.js';
import {enterLocalEncounter,enterExpedition,startExpeditionBattle,expeditionFood} from '../adventure-expedition-model.js';
import {CLASS_MEALS} from '../data/guided-rewards.js';
import {ZONES} from '../data/adventure-zones.js';
import {quoteSale} from '../adventure-trade-inventory.js';

test('hunger prompts follow action cost, including elapsed time, without charging the player',()=>{
 const s=freshState(),n=s.life.nutrition;
 for(const value of [0,1,7,8,9,100]){
  n.energy=value;
  assert.equal(needsFood(s),value===0);
  assert.equal(needsFood(s,true),value<ENERGY_COST.battle);
  assert.equal(canSpendEnergy(s,'fish'),true);
  assert.equal(n.energy,value);
 }
 n.energy=8;n.updatedAt-=ENERGY_DECAY_MS;
 assert(needsFood(s,true));assert(!needsFood(s));assert.equal(n.energy,7);
});
test('food shortcut shows only edible inventory at home and away, and failed saves keep servings',()=>{
 const s=freshState(),meal=CLASS_MEALS[0].id;
 s.life.nutrition.energy=0;s.life.nutrition.meals[meal]=2;s.life.harvest.carrot=1;
 s.life.seeds.carrot=10;s.life.bait.basic=4;
 const before=structuredClone(s);
 for(const home of [true,false]){
  const foods=backpackItems(s,{home,foodOnly:true});
  assert.deepEqual(foods.map(i=>i.id).sort(),[meal,'carrot'].sort());
  assert.deepEqual(s,before);
  assert.equal(eatFromBackpack(s,foods[0],()=>false),null);
  assert.deepEqual(s,before);
 }
 assert(quoteSale(s,'furniture',[]).needsFood);
 const carrot=backpackItems(s,{foodOnly:true}).find(i=>i.id==='carrot');
 assert(eatFromBackpack(s,carrot,()=>true));
 assert.equal(s.life.harvest.carrot,0);assert.equal(s.life.nutrition.meals[meal],2);
 assert(!needsFood(s,true));assert.equal(s.stars,before.stars);
 assert(!quoteSale(s,'furniture',[]).needsFood);
});
test('a paid warm-village fight resumes at zero without another charge',()=>{
 const s=freshState();s.life.nutrition.energy=7;
 assert(!enterLocalEncounter(s,'forest','mushroom'));
 s.life.nutrition.energy=8;
 assert(enterLocalEncounter(s,'forest','mushroom'));
 const paid=structuredClone(s);
 assert(enterLocalEncounter(s,'forest','mushroom'));
 assert.equal(s.life.nutrition.energy,0);
 assert.deepEqual(s,paid);
});
test('food before a district fight does not consume a turn; food in the fight still does',()=>{
 const s=freshState();s.life.harvest.carrot=2;s.life.nutrition.energy=0;
 assert(enterExpedition(s,ZONES[0].id));
 const r=s.expedition.runs[ZONES[0].id];
 assert(!startExpeditionBattle(s,0));assert(!r.battle);
 assert(expeditionFood(s,'carrot'));assert(!r.battle);
 assert(startExpeditionBattle(s,0));assert.equal(r.battle.turn,0);
 assert(expeditionFood(s,'carrot'));assert.equal(r.battle.turn,1);
 assert.equal(r.battle.phase,'defend');
});
