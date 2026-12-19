import {COLLECTION_FISH} from './data/collection-foods.js';
import {CROPS,plotStage} from './farm-rounds.js';
export {CROPS,CROP_ACCURACY,plotStage,beginFarmRound,farmRoundScore,settleFarmRound} from './farm-rounds.js';
export {CROP_LESSONS} from './data/farm-lessons.js';
import {FREE_SEEDS,SEEDS} from './adventure-exploration-model.js';
import {STARTER_BAIT} from './adventure-bait.js';
import {freshNutrition,sanitizeNutrition,spendEnergy,hasEnergy} from './adventure-food-model.js';
// Local prototype activities use the existing home's wallet and save boundary.
export const ACTIVITY_PRICES={pond:10,farm:10};
export const CROP_HARVEST_YIELD=6;
export const FISH={silver:{name:'圓圓鯽魚',color:'#a8c2ba',art:0,weight:25},gold:{name:'金尾魚',color:'#e6b56e',art:1,weight:17.5},star:{name:'星點魚',color:'#a4b0ce',art:2,weight:7.5},...COLLECTION_FISH};
// Retain the original trio and split half the pond encounters among new catches.
export function fishForRoll(n){const pool=Object.entries(FISH).filter(([id])=>id!=='star').concat([['star',FISH.star]]);let remaining=Math.max(0,Math.min(.999999,Number(n)||0))*100;for(const [id,f]of pool){remaining-=f.weight;if(remaining<0)return id;}return 'star';}
export const FARM_GATE={x:450,y:735};
export const POND_BANK={x:855,y:645};
export const FARM_ENTRY={x:625,y:720};
export const FARM_PLOTS=[355,620,885].flatMap((x,i)=>[{id:i,x,y:418},{id:i+3,x,y:598}]).sort((a,b)=>a.id-b.id);
export const FARM_TREES=[{x:90,y:235,size:240,type:1},{x:175,y:115,size:215,type:2},{x:1110,y:170,size:250,type:1},{x:1180,y:412,size:220,type:2},{x:140,y:650,size:210,type:1},{x:1100,y:765,size:210,type:1}];
export function freshLife(){return {bait:{basic:STARTER_BAIT},baitGiftVersion:1,pondUnlocked:false,farmUnlocked:false,seeds:Object.fromEntries(Object.keys(SEEDS).map(id=>[id,0])),learningOwner:null,plots:Array(6).fill(null),harvest:Object.fromEntries(Object.keys(CROPS).map(id=>[id,0])),fish:Object.fromEntries(Object.keys(FISH).map(id=>[id,0])),fishFound:Object.fromEntries(Object.keys(FISH).map(id=>[id,0])),fishing:null,nutrition:freshNutrition()};}
export function sanitizeLife(raw){const s=freshLife();if(!raw||typeof raw!=='object')return s;s.pondUnlocked=raw.pondUnlocked===true;s.farmUnlocked=raw.farmUnlocked===true;const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,9999):0;
 if(typeof raw.learningOwner==='string'&&raw.learningOwner.length<200)s.learningOwner=raw.learningOwner;
 if(raw.baitGiftVersion===1)s.bait.basic=count(raw.bait?.basic);
 s.nutrition=sanitizeNutrition(raw.nutrition);for(const id of Object.keys(SEEDS))s.seeds[id]=count(raw.seeds?.[id]);
 for(const id of Object.keys(CROPS))s.harvest[id]=count(raw.harvest?.[id]);for(const id of Object.keys(FISH)){s.fish[id]=count(raw.fish?.[id]);s.fishFound[id]=Math.max(s.fish[id],count(raw.fishFound?.[id]));}
 if(s.farmUnlocked)for(let i=0;i<6;i++){const p=raw.plots?.[i];if(!p||!Object.hasOwn(CROPS,p.crop))continue;const watered=p.watered===true||(Number.isFinite(p.readyAt)&&p.readyAt>0);s.plots[i]={crop:p.crop,plantId:typeof p.plantId==='string'&&p.plantId?p.plantId:crypto.randomUUID(),watered,ready:watered&&p.ready===true,...(p.growthSeen===true?{growthSeen:true}:{})};}
 if(s.pondUnlocked&&Object.hasOwn(FISH,raw.fishing?.fish)&&Number.isFinite(raw.fishing.biteAt)&&raw.fishing.biteAt>0)s.fishing={fish:raw.fishing.fish,biteAt:raw.fishing.biteAt};return s;
}
export function unlockActivity(state,id){if(!Object.hasOwn(ACTIVITY_PRICES,id)||!state.life)return false;const key=id+'Unlocked',price=ACTIVITY_PRICES[id];if(state.life[key]||!Number.isInteger(state.stars)||state.stars<price)return false;state.stars-=price;state.life[key]=true;return true;}
export function plantCrop(state,index,crop){if(!state.life?.farmUnlocked||!Number.isInteger(index)||index<0||index>=6||!Object.hasOwn(CROPS,crop)||state.life.plots[index])return false;if(!FREE_SEEDS.includes(crop)){if(!(state.life.seeds?.[crop]>0))return false;state.life.seeds[crop]--;}state.life.plots[index]={crop,plantId:crypto.randomUUID(),watered:false,ready:false};return true;}
export function waterCrop(state,index){const p=state.life?.plots?.[index];if(!state.life?.farmUnlocked||!Number.isInteger(index)||!p||p.watered)return false;p.watered=true;return true;}
export function harvestCrop(state,index){const p=state.life?.plots?.[index];if(!state.life?.farmUnlocked||!Number.isInteger(index)||plotStage(p)!=='ready')return false;if(state.life.harvest[p.crop]+CROP_HARVEST_YIELD>9999)return false;state.life.harvest[p.crop]+=CROP_HARVEST_YIELD;state.life.plots[index]=null;return p.crop;}
export function castLine(state,now=Date.now(),rng=Math.random){if(!state.life?.pondUnlocked||state.life.fishing||!(state.life.bait?.basic>0)||!Number.isFinite(now)||now<=0)return false;const n=Math.max(0,Math.min(.999999,Number(rng())||0));if(!Number.isFinite(n)||!spendEnergy(state,'fish'))return false;const fish=fishForRoll(n);state.life.bait.basic--;state.life.fishing={fish,biteAt:now+2500};return true;}
export function reelFish(state,now=Date.now()){const f=state.life?.fishing;if(!state.life?.pondUnlocked||!f||!Number.isFinite(now)||now<f.biteAt)return false;state.life.fish[f.fish]=Math.min(9999,state.life.fish[f.fish]+1);state.life.fishFound[f.fish]=Math.min(9999,state.life.fishFound[f.fish]+1);state.life.fishing=null;return f.fish;}
export function farmWalkable(x,y,padding=13){if(!Number.isFinite(x)||!Number.isFinite(y)||x<35||x>1245||y<70||y>766)return false;if(x>510-padding&&x<765+padding&&y>105-padding&&y<261+padding)return false;
 if(FARM_TREES.some(t=>((x-t.x)/(23+padding))**2+((y-t.y+8)/(17+padding))**2<1))return false;
 return !FARM_PLOTS.some(p=>x>p.x-93-padding&&x<p.x+93+padding&&y>p.y-66-padding&&y<p.y+5+padding);
}

