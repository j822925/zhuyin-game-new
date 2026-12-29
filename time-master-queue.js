import {createPracticeOutbox} from './practice-outbox.js?v=20261220-health1';
import {roundFromId,levels} from './time-master-core.js?v=20261223-time2';

// Match the existing claim route exactly. Never store a PIN, token or profile.
function validRound(row){
 const {roundId,level,answers}=row||{};
 return typeof roundId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(roundId)&&
  Number.isInteger(level)&&!!levels[level]&&Array.isArray(answers)&&answers.length===10&&
  roundFromId(level,roundId).every((q,i)=>q.options.includes(answers[i]));
}
export function createClockQueue({storage,key,current,send,update=()=>{},confirmed=()=>{},expired=()=>{}}){
 const outbox=createPracticeOutbox(()=>{
  try{
   const rows=JSON.parse(storage?.getItem(key)??'[]');
   return Array.isArray(rows)?rows.filter(validRound):[];
  }catch{return [];}
 },rows=>{
  if(!storage)return false;
  try{
   if(rows.length)storage.setItem(key,JSON.stringify(rows));
   else storage.removeItem(key);
   return true;
  }catch{return false;}
 });
 let running=null,stored=true;
 const notify=busy=>{if(current())update({busy,count:outbox.snapshot().length,stored});};
 function append(roundId,level,answers){
  if(!current())return;
  const record={roundId,level,answers:[...answers]};
  if(!validRound(record))throw Error('invalid_round');
  stored=outbox.append([record]);
  notify(!!running);
  return flush();
 }
 function flush(){
  if(running)return running;
  if(!current()||!outbox.snapshot().length)return Promise.resolve();
  // Refresh after each receipt, so even a second round completed during the
  // first submission is included. An outage never starts a retry loop.
  running=(async()=>{
   notify(true);
   while(current()){
    const row=outbox.snapshot()[0];
    if(!row)break;
    const {roundId:id,level,answers}=row;
    try{
     const result=await send({id,level,answers,record:true});
     if(!current())return;
     if(![0,1].includes(result?.stars)||!Number.isInteger(result.earned)||result.earned<0||
        !Number.isInteger(result.mistakes)||result.mistakes<0||result.mistakes>10||
        result.timeLevel!==level)break;
     stored=outbox.acknowledge(id);
     confirmed(id,result);
    }catch(error){
     if(current()&&error.message==='login_required')expired();
     break;
    }
   }
  })().finally(()=>{running=null;stored=outbox.persist();notify(false);});
  return running;
 }
 return {append,flush};
}
