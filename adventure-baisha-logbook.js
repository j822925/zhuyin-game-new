import {QUESTS,questOffer} from './adventure-chapter-model.js';
import {zoneById} from './data/adventure-zones.js';
import {missions} from './data/baisha-places.js';

export const stops=['fog',...QUESTS.map(q=>q.id)];
const priority=['paused','item','stars','active','offer','full','locked','done'];
const labels={paused:'接著打',item:'找物品',stars:'找星星',active:'找霧獸',offer:'可接任務',full:'等一等',locked:'未開放',done:'已完成'};

// Read the current journey only. Shared gallery seals can belong to an earlier trip.
export function missionBook(c,enemyName,area='shore'){
 const full=QUESTS.filter(q=>['active','item'].includes(c.quests[q.id])).length>=2;
 const pages=stops.map((id,i)=>{
  const m=missions[id],q=QUESTS[i-1],guardian=zoneById(q?id:'bridge');
  let stage=q?c.quests[id]:c.phase==='clear'?'done':c.stars===3?'active':'stars';
  if(!stage)stage=questOffer(c,id)?full?'full':'offer':'locked';
  if(stage==='active'&&c.battle?.id===id)stage='paused';
  const enemy=enemyName(id);
  let hint;
  switch(stage){
   case 'stars':hint='在白霧邊點發光的星星。還有'+(3-c.stars)+'顆要點亮，就能走到星燈霧原。';break;
   case 'paused':hint='上次和'+enemy+'的戰鬥還沒結束。點「繼續挑戰」，就能從剛才的回合接著打。';break;
   case 'item':hint='霧獸已經封印了！點「'+m.object+'」，'+m.task+'，這裡的霧就會散了。';break;
   case 'active':hint=c.battle?'先打完和'+enemyName(c.battle.id)+'的戰鬥，再來找'+enemy+'。':'到'+m.place+'，點'+enemy+'，和夥伴一起封印牠！';break;
   case 'offer':hint='回西嶼，到'+guardian.name+'找'+guardian.boss+'。點一下守護者，選「我來幫忙」。';break;
   case 'full':hint='已經接了兩個任務。先完成其中一個，再到西嶼的'+guardian.name+'找'+guardian.boss+'。';break;
   case 'locked':{
    const needs=q.requires.length?q.requires.filter(k=>c.quests[k]!=='done'):['fog'];
    hint='先完成'+needs.map(k=>'「'+missions[k].place+'」').join('、')+'的任務，再去'+guardian.name+'找'+guardian.boss+'。';break;
   }
   case 'done':hint=m.done+(id==='fog'?' 渴了嗎？到橋邊的涼飲舖買杯飲料吧！':'');break;
  }
  return {id,number:i+1,place:m.place,stage,status:labels[stage],hint,enemy,guardian,title:q?.name??'點亮星燈石'};
 });
 const done=pages.filter(p=>p.stage==='done').length;
 const sealed=done+pages.filter(p=>p.stage==='item').length;
 // A finished field should point straight to the next job, even before returning to shore.
 const current=pages.find(p=>p.id===area&&p.stage!=='done');
 const first=current??(done===pages.length?pages[pages.length-1]:priority.map(stage=>pages.find(p=>p.stage===stage)).find(Boolean));
 return {pages,done,sealed,first};
}

export function recordKey(owner,journey){
 return owner?'zhuyin.baisha.practice.v1:'+(journey?'journey:':'direct:')+owner:null;
}
const counter=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function readRecords(raw){
 const rows={};
 for(const id of stops){
  const row=raw?.[id];
  if(!counter(row?.tries)||typeof row.round!=='string'||!row.round||row.round.length>80)continue;
  const answers=counter(row.answers),wins=Math.min(row.tries,counter(row.wins));
  rows[id]={round:row.round,level:counter(row.level),tries:row.tries,answers,correct:Math.min(answers,counter(row.correct)),ms:counter(row.ms),
    wins,losses:Math.min(row.tries-wins,counter(row.losses)),finished:row.finished===true};
 }
 return rows;
}

// Only aggregate counts are stored. No question text, handwriting or answers.
// The last random round id makes a restored fight the same attempt after a reload.
export function practiceLog(key,storage,now=()=>performance.now()){
 let rows={},timing=null,start=null,visible=true,bag=false;
 let local=!!(storage&&key);
 if(local){
  try{rows=readRecords(JSON.parse(storage.getItem(key)));}
  catch(error){if(!(error instanceof SyntaxError))local=false;}
 }
 function save(){
  if(local)try{storage.setItem(key,JSON.stringify(rows));}catch{local=false;}
 }
 function sync(){
  const t=now();
  if(start!==null){
   timing.ms+=Math.max(0,Math.round(t-start));
   save();
  }
  start=timing&&visible&&!bag?t:null;
 }
 function leave(){
  if(timing){sync();timing=null;start=null;}
  bag=false;
 }
 function ready({id,roundId},level){
  if(!stops.includes(id)||!roundId)return;
  const row=rows[id]??={round:null,tries:0,answers:0,correct:0,wins:0,losses:0,ms:0};
  if(row.round!==roundId){row.round=roundId;row.level=counter(level);row.tries++;row.finished=false;save();}
  if(row.finished||timing===row)return;
  if(timing)leave();
  timing=row;sync();
 }
 return {
  ready,leave,
  visible(value){visible=value;sync();},
  food(value){bag=value;sync();},
  answered({id,roundId},correct,result){
   if(!result||!timing||rows[id]!==timing||timing.round!==roundId)return;
   const row=timing;
   row.answers++;if(correct)row.correct++;
   if(result==='won'||result==='lost'){row.finished=true;row[result==='won'?'wins':'losses']++;}
   if(start===null)save();
   leave();
  },
  snapshot(){return {local,rows:structuredClone(rows)};}
 };
}

export function duration(ms){
 const seconds=Math.round(ms/1000);
 return ms>0&&!seconds?'不到 1 秒':(seconds>=60?Math.floor(seconds/60)+' 分 ':'')+seconds%60+' 秒';
}
export function scoreSummary(rows){
 const total={ms:0,answers:0,correct:0,tries:0,wins:0,losses:0};
 for(const row of Object.values(rows))for(const key of Object.keys(total))total[key]+=row[key];
 return total;
}
export const accuracy=r=>r.answers?Math.round(r.correct/r.answers*100)+'%':'—';
export function practiceCSV(pages,rows){
 const lines=[['地點','任務進度','挑戰次數','勝場','敗場','作答次數','答對次數','答對率','作答秒數','最近挑戰等級']];
 for(const p of pages){
  const r=rows[p.id];
  lines.push([p.place,p.status,...(r?[r.tries,r.wins,r.losses,r.answers,r.correct,r.answers?accuracy(r):'',(r.ms/1000).toFixed(1),r.level||'']:Array(8).fill(''))]);
 }
 return '\uFEFF'+lines.map(line=>line.join(',')).join('\r\n')+'\r\n';
}
