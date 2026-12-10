import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {MAX_ENERGY,RAW_FOOD,RECIPES,eatFood,foodRecovery} from '../adventure-food-model.js';
import {playerStats} from '../adventure-expedition-model.js';
import {commitLifeChange} from '../adventure-life-transaction.js';

test('each food restores its listed energy and health from a single serving',()=>{
 for(const [cooked,catalog] of [[false,RAW_FOOD],[true,RECIPES]]){
  for(const [id,food] of Object.entries(catalog)){
   const state=freshState();
   state.expedition.level=100;state.expedition.hp=1;state.life.nutrition.energy=0;
   const stock=cooked?state.life.nutrition.meals:state.life.harvest;
   stock[id]=2;
   assert(food.hp>0 && food.energy>0,id);
   assert.equal(eatFood(state,id,{cooked}),food.energy,id);
   assert.equal(state.life.nutrition.energy,food.energy,id);
   assert.equal(state.expedition.hp,1+food.hp,id);
   assert.equal(stock[id],1,id);
  }
 }
});

test('health and energy cap separately and a full hero keeps the portion',()=>{
 const state=freshState(),hero=state.expedition,nutrition=state.life.nutrition;
 const maxHP=playerStats(hero.level).hp,food=RAW_FOOD.carrot;
 state.life.harvest.carrot=4;
 for(const [missingEnergy,missingHP] of [[1,2],[0,2],[1,0],[0,0]]){
  nutrition.energy=MAX_ENERGY-missingEnergy;hero.hp=maxHP-missingHP;
  const count=state.life.harvest.carrot;
  assert.deepEqual(foodRecovery(food,nutrition.energy,hero.hp,maxHP),{energy:missingEnergy,hp:missingHP});
  assert.equal(eatFood(state,'carrot'),missingEnergy||missingHP);
  assert.equal(nutrition.energy,MAX_ENERGY);
  assert.equal(hero.hp,maxHP);
  assert.equal(state.life.harvest.carrot,count-Number(Boolean(missingEnergy||missingHP)));
 }
});

test('a failed save rolls back HP, energy and stock, a saved retry changes all three once',()=>{
 const state=freshState();
 state.expedition.hp=1;state.life.nutrition.energy=20;state.life.nutrition.meals.soup=1;
 const before=structuredClone(state),action=()=>eatFood(state,'soup',{cooked:true});
 assert.equal(commitLifeChange(state,action,()=>false),null);
 assert.deepEqual(state,before);
 assert.equal(commitLifeChange(state,action,()=>true),RECIPES.soup.energy);
 const restored=sanitizeState(JSON.parse(JSON.stringify(state)));
 assert.equal(restored.expedition.hp,Math.min(playerStats(1).hp,1+RECIPES.soup.hp));
 assert.equal(restored.life.nutrition.energy,20+RECIPES.soup.energy);
 assert.equal(restored.life.nutrition.meals.soup,0);
 assert.equal(eatFood(restored,'soup',{cooked:true}),0);
});
