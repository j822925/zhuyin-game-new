import {withDeadline} from './game-requests.js?v=20261220-health1';

// Subjects come from independent services. Present each one as soon as it is
// ready while keeping a stable order and never carrying a list across logins.
export async function readExamGroups(groups,{current,update,timeoutMs=15000}){
 const rows=groups.map(()=>[]),missing=groups.map(()=>false);
 let waiting=groups.length;
 await Promise.all(groups.map(async({name,read},i)=>{
  try{
   const exams=await withDeadline(read,timeoutMs);
   if(!Array.isArray(exams)||exams.some(e=>!e?.id))throw Error('invalid_list');
   rows[i]=exams;
  }catch{missing[i]=true;}
  --waiting;
  if(current())update({
   exams:rows.flat(),
   missing:groups.filter((_,k)=>missing[k]).map(g=>g.name),
   waiting
  });
 }));
}
