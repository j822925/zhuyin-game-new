// Each authenticated seat has its own queue. Retries retain the original ID.
export function createToneRecorder({demo,storage,key,send,status,onSaved=()=>{}}){
 const memory=new Map(),flights=new Map();
 function read(owner){
  if(memory.has(owner))return memory.get(owner);
  try{
   const list=JSON.parse(storage.getItem(owner)||'[]');
   return Array.isArray(list)?list.filter(row=>row?.roundId):[];
  }catch{return [];}
 }
 function write(owner,list){
  memory.set(owner,list);
  try{
   if(list.length)storage.setItem(owner,JSON.stringify(list));else storage.removeItem(owner);
   return true;
  }catch{return false;}
 }
 function flush(){
  if(demo){status('教師試玩，不記正式成績。',false);return;}
  const owner=key();
  if(flights.has(owner))return flights.get(owner);
  if(!read(owner).length)return;
  const flight=(async()=>{
   status('正在保存練習紀錄…',false);
   try{
    while(owner===key()&&read(owner).length){
     const payload=read(owner)[0],out=await send(payload);
     if(!out||out.error||out.saved!==true)throw Error(out?.error||'network');
     write(owner,read(owner).filter(p=>p.roundId!==payload.roundId));
     if(owner===key()){status('',false);onSaved(payload,out);}
    }
   }catch(e){
    if(owner!==key())return;
    const stored=write(owner,read(owner));
    status(!stored?'此裝置無法暫存，請勿關閉分頁，按「再試保存」。':
     e.message==='authentication_required'?'登入已到期，請回首頁登入後再回來保存。':'尚未確認保存，請保留此分頁並按「再試保存」。',true);
   }
  })().finally(()=>flights.delete(owner));
  flights.set(owner,flight);
  return flight;
 }
 return {flush,enqueue(payload){
  if(demo){status('教師試玩，不記正式成績。',false);return;}
  if(payload.results.every(r=>r.skipped)){status('本回合全部跳過，沒有新增紀錄。',false);return;}
  const owner=key(),list=read(owner);
  if(!list.some(p=>p.roundId===payload.roundId))list.push(payload);
  write(owner,list);void flush();
 }};
}
