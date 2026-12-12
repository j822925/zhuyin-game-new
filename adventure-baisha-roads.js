import {QUESTS,nextFogHint} from './adventure-chapter-model.js';
import {missions} from './data/baisha-places.js';

// Only annotate existing pins. Discovery and route access still belong to the map.
export function roadStatus(c,id){
 if(c.battle?.id===id)return '接著打';
 if(id==='fog')return c.phase==='clear'?'涼飲舖':'找霧獸';
 if(!missions[id])return '';
 return {active:'找霧獸',item:'找物品',done:'已完成'}[c.quests[id]]??'未接任務';
}

export function roadGuide(c,name){
 if(c.phase==='star'){
   if(c.stars<3)return {message:'先找發光的引路星，點一下就會走過去。還有'+(3-c.stars)+'顆星要點亮。',routes:[]};
   return {message:'三顆引路星都亮了！到星燈霧原，找'+name('fog')+'。',routes:['fog']};
 }
 const routes=QUESTS.filter(q=>['active','item'].includes(c.quests[q.id])).map(q=>q.id);
 if(!routes.length)return {message:nextFogHint(c),routes,west:QUESTS.some(q=>c.quests[q.id]!=='done')};
 const message=routes.map(id=>{
   const m=missions[id];
   return c.quests[id]==='item'?'到'+m.place+'，點「'+m.object+'」，'+m.task+'。':'到'+m.place+'，封印'+name(id)+'，讓霧散去。';
 }).join(' ');
 return {message,routes};
}
