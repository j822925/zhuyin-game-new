import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {backpackItems,eatFromBackpack} from '../adventure-map-backpack.js';
import {MAX_ENERGY,RAW_FOOD,RECIPES} from '../adventure-food-model.js';

test('the field pack shows edible harvests, meals, seed and bait but hides house and ingredient storage',()=>{
 const s=freshState();
 Object.assign(s.life.harvest,{tomato:2,pumpkin:3});
 s.life.nutrition.meals.soup=1;s.life.fish.silver=2;s.life.seeds.sunflower=4;
 const key=i=>i.kind+':'+i.id;
 const all=new Set(backpackItems(s,{home:true}).map(key));
 for(const id of ['meal:soup','harvest:pumpkin','fish:silver','bait:basic','seeds:sunflower','clothes:daisy','wallpaper:original','tool:wand'])assert(all.has(id),id);
 assert([...all].some(i=>i.startsWith('furniture:')));
 const outdoors=backpackItems(s).map(key);
 for(const id of ['meal:soup','harvest:tomato','bait:basic','seeds:sunflower'])assert(outdoors.includes(id),id);
 for(const id of ['harvest:pumpkin','fish:silver','clothes:daisy','wallpaper:original','tool:wand'])assert(!outdoors.includes(id),id);
 assert.deepEqual(backpackItems(s,{foodOnly:true}).map(key).sort(),['harvest:tomato','meal:soup']);
});

test('old saves retain received furniture copies, guardian cards and unlocked original outfits',()=>{
 const raw=freshState(),id=raw.furnitureOwned[0];raw.furnitureOwned.push(id+'__2');
 raw.expedition.cards.sand={wins:2};raw.chapter={version:1,seals:{sand:true,bud:false}};raw.companions.unlocked.push('fox');
 const items=backpackItems(sanitizeState(raw),{home:true});
 assert.equal(items.find(i=>i.id===id).quantity,2);
 assert(items.some(i=>i.id==='sand'&&i.kind==='card'));
 assert.deepEqual(items.filter(i=>i.kind==='relic').map(i=>i.id),['sand']);
 assert(items.some(i=>i.id==='fox-original'&&i.kind==='clothes'));
});

test('one spoon consumes a single serving in place, full energy or a failed save keeps the serving',()=>{
 const s=freshState();s.life.harvest.carrot=2;s.life.nutrition.energy=0;
 const carrot={kind:'harvest',id:'carrot'};let writes=0;
 assert.equal(eatFromBackpack(s,carrot,()=>false),null);
 assert.equal(s.life.harvest.carrot,2);assert.equal(s.life.nutrition.energy,0);
 assert.equal(eatFromBackpack(s,carrot,()=>{writes++;return true;}),8);
 assert.equal(s.life.harvest.carrot,1);assert.equal(s.life.nutrition.energy,8);
 s.life.nutrition.energy=100;
 assert.equal(eatFromBackpack(s,carrot,()=>{writes++;return true;}),0);
 assert.equal(s.life.harvest.carrot,1);assert.equal(writes,1);
});

test('every edible item is listed at home and away with a description and the energy one serving restores',()=>{
 const s=freshState();
 for(const id of Object.keys(RECIPES))s.life.nutrition.meals[id]=2;
 for(const id of Object.keys(RAW_FOOD))s.life.harvest[id]=2;
 const key=i=>i.kind+':'+i.id;
 const home=new Set(backpackItems(s,{home:true}).map(key));
 const food=backpackItems(s,{foodOnly:true});
 assert.equal(food.length,Object.keys(RECIPES).length+Object.keys(RAW_FOOD).length);
 for(const item of food){
  const entry=(item.kind==='meal'?RECIPES:RAW_FOOD)[item.id];
  assert(home.has(key(item))&&entry.description?.trim(),key(item));
  s.life.nutrition.energy=0;
  assert.equal(eatFromBackpack(s,item,()=>true),entry.energy,key(item));
  s.life.nutrition.energy=MAX_ENERGY-1;
  assert.equal(eatFromBackpack(s,item,()=>true),1,key(item));
 }
});
