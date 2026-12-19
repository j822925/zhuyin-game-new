import {GROVE_PRICE,FURNITURE,layoutFor,isInterior} from './adventure-model.js';
import {ACTIVITY_PRICES} from './adventure-life-model.js';
import {DESTINATIONS} from './adventure-exploration-model.js';
import {companionById,companionPrice,companionStatus} from './adventure-companions-model.js?v=bear-forest-v37';

export const TUTORIAL_VERSION=1;
export const INTRO_STEPS=['welcome','move','home','items','decor-select','decor-move','decor-place','decor-finish','outside','map','ready'];
const STATIC_IDS=[...INTRO_STEPS,'battle','farm-access','farm-plant','farm-water','farm-study','farm-harvest','pond-access','pond-cast','pond-reel','grove-access','furniture-access','clothes-access'];
const validId=id=>typeof id==='string'&&(STATIC_IDS.includes(id)||/^companion-[a-z0-9-]{1,48}$/.test(id));

// This is UI-only progress, kept apart from the wallet and the adventure save.
export function tutorialStorageKey(identity,preview=false){
 const classId=identity?.classId,studentId=identity?.studentId;
 if(typeof classId!=='string'||!/^[-a-zA-Z0-9_]{1,64}$/.test(classId)||!/^\d{6}$/.test(String(studentId||'')))return null;
 return `chidong.tutorial.${preview?'preview':'student'}.v${TUTORIAL_VERSION}:${classId}:${studentId}`;
}
export function freshTutorialProgress(){return {version:TUTORIAL_VERSION,done:[],skipped:[],introSkipped:false};}
export function sanitizeTutorialProgress(value){
 const p=freshTutorialProgress();if(!value||value.version!==TUTORIAL_VERSION)return p;
 for(const key of ['done','skipped'])p[key]=[...new Set((Array.isArray(value[key])?value[key]:[]).filter(validId))].slice(0,100);
 p.introSkipped=value.introSkipped===true;return p;
}
export const tutorialSeen=(progress,id)=>progress.done.includes(id)||progress.skipped.includes(id);
export const introFinished=progress=>progress.introSkipped||INTRO_STEPS.every(id=>progress.done.includes(id));
export function recordTutorialStep(progress,id,skipped=false){
 if(!validId(id))return false;const list=progress[skipped?'skipped':'done'];
 if(list.includes(id))return false;list.push(id);return true;
}
export function eligibleTutorialFeatures(state,cards=[]){
 if(!state||!Number.isInteger(state.stars)||state.stars<0)return [];
 const features=[];
 for(const id of ['farm','pond'])if(!state.life?.[id+'Unlocked']&&state.stars>=ACTIVITY_PRICES[id])features.push({id,cost:ACTIVITY_PRICES[id]});
 const energy=Number(state.life?.nutrition?.energy)>0;
 if(energy&&!state.groveUnlocked&&state.stars>=GROVE_PRICE)features.push({id:'grove',cost:GROVE_PRICE});
 if(energy&&state.world?.visited)for(const d of DESTINATIONS)if(d.kind==='shop'&&d.price>0&&d.ready&&!state.world?.shops?.includes(d.id)&&state.stars>=d.price)features.push({id:d.id,cost:d.price,name:d.name});
 if(energy&&state.companions)for(const id of cards){if(companionStatus(state,id,cards)==='available'){const c=companionById(id);features.push({id:'companion-'+id,cost:companionPrice(c),name:c.name,character:id});}}
 return features;
}
export function featureUnlocked(state,id){
 if(id==='farm'||id==='pond')return state.life?.[id+'Unlocked']===true;
 if(id==='grove')return state.groveUnlocked===true;
 if(id.startsWith('companion-'))return state.companions?.unlocked?.includes(id.slice(10))===true;
 return state.world?.shops?.includes(id)===true;
}
export function captureFarmTutorialState(state){
 const plots=state.life?.plots||[];
 return {plantIds:plots.filter(Boolean).map(p=>p.plantId),dryIds:plots.filter(p=>p&&!p.watered).map(p=>p.plantId),harvest:Object.values(state.life?.harvest||{}).reduce((n,v)=>n+(Number(v)||0),0)};
}
export function farmTutorialActionCompleted(id,before,state){
 if(!before)return false;const plots=state.life?.plots||[];
 if(id==='farm-plant')return plots.some(p=>p&&!before.plantIds.includes(p.plantId));
 if(id==='farm-water')return plots.some(p=>p?.watered&&before.dryIds.includes(p.plantId));
 if(id==='farm-harvest')return Object.values(state.life?.harvest||{}).reduce((n,v)=>n+(Number(v)||0),0)>before.harvest;
 return false;
}

// Track an actual preview and its committed position. A click on a palette or
// Save button is not itself evidence that an item was moved or placed.
const sameSpot=(a,b)=>!!a&&!!b&&a.id===b.id&&Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)<2&&(a.on||null)===(b.on||null)&&(a.surface??null)===(b.surface??null);
const spot=p=>({id:p.id,x:p.x,y:p.y,...(p.on?{on:p.on,surface:p.surface}:{} )});
export function observeDecorTutorial(previous,{state,area,decor}={}){
 if(!state||!isInterior(area))return null;
 const p=decor?.editing?decor.placement:null;
 if(p&&state.furnitureOwned?.includes(p.id)&&FURNITURE.some(f=>f.id===p.id)&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
  const attempt=previous?.id===p.id&&previous.area===area&&!previous.placed?previous:{id:p.id,area,start:spot(p),before:layoutFor(state,area).find(item=>item.id===p.id)?spot(layoutFor(state,area).find(item=>item.id===p.id)):null};
  const moved=p.valid===true&&Math.hypot(p.x-attempt.start.x,p.y-attempt.start.y)>=12;
  return {...attempt,moved,candidate:moved?spot(p):null,placed:false};
 }
 if(previous?.area===area&&previous.candidate){
  const saved=layoutFor(state,area).find(item=>item.id===previous.id);
  if(sameSpot(saved,previous.candidate)&&!sameSpot(saved,previous.before))return {...previous,placed:true};
 }
 return null;
}

export function tutorialFurnitureChoice(state,area='room'){
 const placed=new Set(['room','kitchen','bedroom','bathroom'].flatMap(a=>layoutFor(state,a).map(item=>item.id)));
 const choices=FURNITURE.filter(f=>state?.furnitureOwned?.includes(f.id)&&(!f.areas||f.areas.includes(area)));
 return choices.find(f=>f.id==='plant'&&!placed.has(f.id))||choices.find(f=>!placed.has(f.id))||choices.find(f=>f.id==='plant')||choices[0]||null;
}
