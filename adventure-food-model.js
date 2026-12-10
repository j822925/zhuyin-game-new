import {furnitureFor} from './data/home-furniture.js';
import {playerStats} from './adventure-hero-stats.js';
import {COLLECTION_CROPS,COLLECTION_RAW_FOOD,COLLECTION_RECIPES} from './data/collection-foods.js';
import {LESSON_CROPS,LESSON_RAW_FOOD,LESSON_RECIPES} from './data/lesson-harvest-foods.js';
import {SHOP_FOODS} from './data/zone-shop-foods.js';
export const MAX_ENERGY=100;
export const ENERGY_COST={fish:0,battle:8};
export const ENERGY_DECAY_MS=60*60*1000;
export const RAW_FOOD={...COLLECTION_RAW_FOOD,...LESSON_RAW_FOOD,
 strawberry:{name:'草莓',energy:9,hp:5,description:'紅紅的草莓戴著綠葉帽，吃起來酸酸甜甜。'},
 cucumber:{name:'小黃瓜',energy:8,hp:4,description:'細長的小黃瓜，咬起來清脆爽口。'},
 blueberry:{name:'藍莓',energy:10,hp:8,description:'藍紫色的小果子，一顆一口剛剛好。'},
 lettuce:{name:'萵苣',energy:6,hp:7,description:'嫩綠的菜葉一層層，每一片都脆脆的。'},
 carrot:{name:'紅蘿蔔',energy:8,hp:4,description:'尖尖的橘色菜根，咬一口又甜又脆。'},
 tomato:{name:'小番茄',energy:6,hp:5,description:'小小的紅果實，咬開來滿是酸甜的汁。'},
 corn:{name:'甜玉米',energy:8,hp:3,description:'金黃的玉米粒，一排排擠在一起。'}
};
export const INGREDIENT_NAMES={...Object.fromEntries(Object.entries({...COLLECTION_CROPS,...LESSON_CROPS}).map(([id,crop])=>[id,crop.name])),carrot:'紅蘿蔔',tomato:'小番茄',corn:'甜玉米',pumpkin:'南瓜',fish:'魚'};
import {CLASS_MEALS} from './data/guided-rewards.js';
export const RECIPES={...Object.fromEntries(CLASS_MEALS.map(item=>[item.id,item])),...SHOP_FOODS,...COLLECTION_RECIPES,...LESSON_RECIPES,
 soup:{name:'蔬菜暖湯',ingredients:{carrot:1,tomato:1},energy:35,hp:20,art:2,description:'第一道家常料理，把今天的收穫煮成暖暖的一碗。'},
 tomatoFish:{name:'番茄烤魚',ingredients:{fish:1,tomato:2},energy:55,hp:32,art:3,description:'把池塘釣到的魚，配上香甜的小番茄。'},
 cornCup:{name:'香甜玉米盅',ingredients:{corn:2,tomato:1},energy:45,hp:13,art:4,description:'金黃玉米加上番茄丁，裝進小木杯。'},
 pumpkinPlate:{name:'南瓜烤蔬菜',ingredients:{pumpkin:1,carrot:1},energy:40,hp:18,art:5,description:'慢慢烤出南瓜和紅蘿蔔的香甜。'},
};
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(9999,n):0;
export function freshNutrition(now=Date.now()){return {energy:MAX_ENERGY,meals:Object.fromEntries(Object.keys(RECIPES).map(id=>[id,0])),updatedAt:now};}
export function sanitizeNutrition(raw,now=Date.now()){const n=freshNutrition(now);if(!raw||typeof raw!=='object')return n;
 n.energy=Number.isFinite(raw.energy)?Math.max(0,Math.min(MAX_ENERGY,Math.floor(raw.energy))):MAX_ENERGY;
 for(const id of Object.keys(RECIPES))n.meals[id]=count(raw.meals?.[id]);
 n.updatedAt=Number.isFinite(raw.updatedAt)&&raw.updatedAt>0?Math.min(now,raw.updatedAt):now;decayEnergy(n,now);return n;
}
// Retain the fraction of the hour across reloads; no per-frame or per-login penalty.
export function decayEnergy(n,now=Date.now()){if(!n||!Number.isFinite(now)||now<n.updatedAt)return 0;const hours=Math.floor((now-n.updatedAt)/ENERGY_DECAY_MS);if(hours<1)return 0;const lost=Math.min(n.energy,hours);n.energy-=lost;n.updatedAt+=hours*ENERGY_DECAY_MS;return hours;}
export function hasEnergy(state){decayEnergy(state.life?.nutrition);return state.life?.nutrition?.energy>0;}
export function canSpendEnergy(state,action){const cost=ENERGY_COST[action];decayEnergy(state.life?.nutrition);return Number.isInteger(cost)&&state.life?.nutrition?.energy>=cost;}
export function spendEnergy(state,action){if(!canSpendEnergy(state,action))return false;state.life.nutrition.energy-=ENERGY_COST[action];return true;}
export function ingredientCount(state,id){return id==='fish'?Object.values(state.life.fish).reduce((a,b)=>a+b,0):(state.life.harvest[id]||0);}
export function canCook(state,id,{stationId,area}={}){decayEnergy(state.life?.nutrition);if(area!=='kitchen'||!state.furnitureOwned?.includes(stationId)||!furnitureFor(stationId)?.cooking||!state.kitchenLayout?.some(f=>f.id===stationId))return false;const r=Object.hasOwn(RECIPES,id)&&RECIPES[id];return !!r&&!r.buyOnly&&!r.rewardOnly&&state.life.nutrition.meals[id]<9999&&Object.entries(r.ingredients).every(([key,n])=>ingredientCount(state,key)>=n);}
export function cookMeal(state,id,context){if(!canCook(state,id,context))return false;
 for(const [key,amount]of Object.entries(RECIPES[id].ingredients)){
  if(key==='fish'){let remaining=amount;for(const fish of Object.keys(state.life.fish)){const used=Math.min(remaining,state.life.fish[fish]);state.life.fish[fish]-=used;remaining-=used;}}
  else state.life.harvest[key]-=amount;
 }
 state.life.nutrition.meals[id]++;return true;
}
export function foodRecovery(food,energy,hp,maxHP){
 return {
  energy:Math.max(0,Math.min(food.energy,MAX_ENERGY-energy)),
  hp:Math.max(0,Math.min(food.hp??0,maxHP-hp)),
 };
}
// All locations share the pantry. The caller owns the appropriate hero HP pool.
export function consumeFoodServing(life,id,cooked,hp,maxHP){
 const catalog=cooked?RECIPES:RAW_FOOD,nutrition=life.nutrition;
 const stock=cooked?nutrition.meals:life.harvest;
 decayEnergy(nutrition);
 if(!Object.hasOwn(catalog,id)||!(stock[id]>0))return null;
 const gain=foodRecovery(catalog[id],nutrition.energy,hp,maxHP);
 if(!gain.energy&&!gain.hp)return null;
 stock[id]--;
 nutrition.energy+=gain.energy;
 return gain;
}
export function eatFood(state,id,{cooked=false}={}){
 const hero=state.expedition;
 const gain=consumeFoodServing(state.life,id,cooked,hero?.hp??0,hero?playerStats(hero.level).hp:0);
 if(!gain)return 0;
 if(hero)hero.hp+=gain.hp;
 return gain.energy||gain.hp;
}
