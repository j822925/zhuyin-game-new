// Practice and the island use the same crop rules without loading the rest of the map.
import {COLLECTION_CROPS} from './data/collection-foods.js';
import {LESSON_CROPS} from './data/lesson-harvest-foods.js';
import {CROP_LESSONS,isVariableFarmLesson,validFarmLessonTotal} from './data/farm-lessons.js';
import {validLearningRound} from './tutor-rules.js';
export const CROP_ACCURACY=70;
export const CROPS={...COLLECTION_CROPS,...LESSON_CROPS,strawberry:{name:'草莓',icon:'🍓',lesson:'single',art:0,atlas:'extraCrops'},cucumber:{name:'小黃瓜',icon:'🥒',lesson:'spelling',art:1,atlas:'extraCrops'},blueberry:{name:'藍莓',icon:'🫐',lesson:'tone',art:2,atlas:'extraCrops'},lettuce:{name:'萵苣',icon:'🥬',lesson:'reading',art:3,atlas:'extraCrops'},carrot:{name:'紅蘿蔔',icon:'🥕',lesson:'single',art:3},tomato:{name:'小番茄',icon:'🍅',lesson:'spelling',art:4},sunflower:{name:'向日葵',icon:'🌻',lesson:'spelling',art:5},corn:{name:'甜玉米',icon:'🌽',lesson:'single',art:0,atlas:'cooking'},pumpkin:{name:'南瓜',icon:'🎃',lesson:'spelling',art:1,atlas:'cooking'}};
export function plotStage(plot){return !plot?'empty':!plot.watered?'seed':plot.ready?'ready':'growing';}
// An already-open activity may still have an outstanding ticket under its old mode.
function matchesCropLesson(crop,mode){return CROPS[crop]?.lesson===mode||(crop==='peanut'&&mode==='hanzi-copy')||(crop==='taro'&&mode==='name-copy');}
export function growingPlantIds(state,mode){
 return state.life.plots.filter(p=>plotStage(p)==='growing'&&matchesCropLesson(p.crop,mode)).map(p=>p.plantId);
}
// Snapshot the planted batch at the START of an existing island round.
export function beginFarmRound(state,{owner,mode,roundId,total,expectedTotal=total,allowClaim=false}){
 if(!state.life?.farmUnlocked||!Object.hasOwn(CROP_LESSONS,mode)||!owner||!roundId)return null;
 if(isVariableFarmLesson(mode)&&(!validFarmLessonTotal(mode,expectedTotal)||total!==expectedTotal))return null;
 if(state.life.learningOwner?state.life.learningOwner!==owner:!allowClaim)return null;
 const plantIds=growingPlantIds(state,mode);
 if(!plantIds.length)return null;state.life.learningOwner=owner;
 return {owner,mode,roundId,plantIds,...(isVariableFarmLesson(mode)?{expectedTotal}: {})};
}
export function farmRoundScore(result){
 if(isVariableFarmLesson(result?.mode)){
  if(result.kind!=='solo'||result.completed!==true||!validFarmLessonTotal(result.mode,result.total)||result.expectedTotal!==result.total||!Array.isArray(result.results)||result.results.length!==result.total||!result.results.every(r=>typeof r?.firstCorrect==='boolean'&&!r.tutorReviewOf&&!r.tutorSpacer&&!r.bonus))return null;
  return {correct:result.results.filter(r=>r.firstCorrect).length,total:result.total};
 }
 if(!['single','spelling','tone','reading'].includes(result?.mode)||result.kind==='race'||!Array.isArray(result.results)||result.results.length!==result.total||!result.results.every(r=>typeof r?.firstCorrect==='boolean'))return null;
 if(result.mode==='reading'?result.total!==5:!validLearningRound(result))return null;
 const base=result.results.filter(r=>!r.tutorReviewOf&&!r.tutorSpacer);
 if(base.length!==(result.mode==='reading'?5:10))return null;
 return {correct:base.filter(r=>r.firstCorrect).length,total:base.length};
}
export function settleFarmRound(state,ticket,result){
 const score=farmRoundScore(result);
 if(isVariableFarmLesson(result?.mode)&&ticket?.expectedTotal!==result.total)return 0;
 if(!ticket||!score||state.life?.learningOwner!==ticket.owner||result.roundId!==ticket.roundId||result.mode!==ticket.mode||score.correct*100<score.total*CROP_ACCURACY||!Array.isArray(ticket.plantIds))return 0;
 let grown=0;for(const p of state.life.plots){if(plotStage(p)==='growing'&&matchesCropLesson(p.crop,ticket.mode)&&ticket.plantIds.includes(p.plantId)){p.ready=true;grown++;}}return grown;
}
