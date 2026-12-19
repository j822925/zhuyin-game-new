import {destination} from './new-player-model.js?v=20261219-guidebattle1';
import {CROP_LESSONS} from './data/farm-lessons.js';
import {CROP_ACCURACY,growingPlantIds,farmRoundScore,settleFarmRound} from './farm-rounds.js';

// Only the authenticated tutorial calls these helpers. The ticket lives in
// this run's tab storage. No real farm key, account or answer goes into it.
const key='farm-trip';
const stageFor=mode=>['hanzi-reading','hanzi-writing','name-writing'].includes(mode)?'hanzi':mode;
function island(trial){
 const state=JSON.parse(trial.disk.getItem('island'));
 return state?.life?.farmUnlocked&&Array.isArray(state.life.plots)?state:null;
}
export function farmDestination(trial,mode,base=location.href){
 if(!trial.current()||!Object.hasOwn(CROP_LESSONS,mode)||['hanzi-copy','name-copy'].includes(mode))return null;
 const state=island(trial);
 if(!state)return null;
 const plantIds=growingPlantIds(state,mode);
 if(!plantIds.length)return null;
 const id=crypto.randomUUID(),url=new URL(destination(stageFor(mode),base));
 trial.session.setItem(key,JSON.stringify({mode,plantIds,id}));
 url.searchParams.set('guideFarm',id);
 return url.href;
}
export function guideFarm(trial,stage,url){
 const id=url.searchParams.get('guideFarm');
 if(!id||!trial.current()||url.searchParams.getAll('guideFarm').length!==1)return null;
 const read=()=>{try{return JSON.parse(trial.session.getItem(key));}catch{return null;}};
 const trip=read();
 if(trip?.id!==id||!Object.hasOwn(CROP_LESSONS,trip.mode)||stageFor(trip.mode)!==stage||!Array.isArray(trip.plantIds))return null;
 const {mode,plantIds}=trip;
 const back=new URL(destination('island',url));back.searchParams.set('returnFarm','1');
 const current=()=>trial.current()&&read()?.id===id;
 let retry=false;
 function finish(result){
  retry=false;
  if(!current()||!result?.round||result.stage!==stage)return '';
  if(stage==='hanzi'&&mode!==(result.mode==='name-writing'?result.mode:'hanzi-'+result.mode))return '這次練習的項目不同，先回農場吧。';
  const rows=result.rows,total=rows?.length;
  const payload={mode,roundId:result.round,kind:'solo',total,expectedTotal:total,completed:true,results:rows};
  const score=farmRoundScore(payload);
  if(!score)return '這回合還沒完成，作物會等你。';
  if(score.correct*100<score.total*CROP_ACCURACY){
   retry=true;
   return '答對 '+score.correct+'／'+score.total+' 題，再練一次吧！';
  }
  try{
   // Reload the latest save so other plots, purchases and placed items stay intact.
   const state=island(trial);
   if(!state)return '請回農場看看作物。';
   // The real learningOwner is never claimed by a tutorial. Only the
   // matching, still-watered plots are shared with this temporary view.
   const view={life:{plots:state.life.plots,learningOwner:id}};
   const ticket={mode,plantIds,owner:id,roundId:result.round,expectedTotal:total};
   if(settleFarmRound(view,ticket,payload)){
    trial.disk.setItem('island',JSON.stringify(state));
    return '作物長大了！回農場收成吧！';
   }
   return '回農場看看作物吧！';
  }catch{return '作物進度還沒存好，請回農場再試一次。';}
 }
 return {mode,lesson:CROP_LESSONS[mode],back:back.href,current,finish,get retry(){return retry;}};
}
export function leaveFarmLesson(trial){trial.session.removeItem(key);}
