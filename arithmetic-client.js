import {withDeadline} from './game-requests.js?v=20261220-health1';
import {createArithmeticService,createMemoryStore} from './arithmetic-service.js?v=20261116-hub1';
import {MESSAGES} from './arithmetic-api.js?v=20261116-hub1';
export const uid=()=>crypto.randomUUID();
export function createArithmeticClient({endpoint,classId,getSession,fetchImpl=fetch,timeoutMs=15000}){
 return {async request(action,data={}){
  const session=getSession();
  if(!session||session.expires<=Date.now())throw Error('authentication_required');
  const {token,seat}=session;
  const assertOwner=()=>{
   const now=getSession();
   if(!now||now.seat!==seat||now.token!==token||now.expires<=Date.now())throw Error('authentication_required');
  };
  try{
   const result=await withDeadline(async signal=>{
    const response=await fetchImpl(new URL('/arithmetic/'+action,endpoint),{
     method:'POST',cache:'no-store',credentials:'omit',signal,
     headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
     body:JSON.stringify({...data,classId})
    });
    const out=await response.json().catch(()=>null);
    if(!out||typeof out!=='object')throw Error('service_unavailable');
    if(!response.ok||out.error)throw Object.assign(Error(out.code||'service_unavailable'),{status:response.status,userMessage:out.error});
    if(out.run?.seat&&out.run.seat!==seat)throw Error('authentication_required');
    return out;
   },timeoutMs);
   assertOwner();
   return result;
  }catch(error){
   assertOwner();
   if(error.message==='request_timeout')throw Error('service_unavailable');
   throw error;
  }
 }};
}
export function demoClients({storage,classId='main'}={}){const students=[{seat:'990001',name:'試玩小勇士',test:1},{seat:'990002',name:'試玩小探險家',test:1}],store=createMemoryStore({storage,classId}),service=createArithmeticService({store,students:async()=>students});const requester=role=>({request:(action,data={})=>service[action.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]({role,classId,seat:'990001'},data)});return {student:requester('student'),teacher:requester('teacher')};}
export const errorText=e=>e.userMessage||MESSAGES[e.message]||(e.name==='AbortError'?'連線較慢，請保留畫面並重試。':'暫時無法完成，請稍後再試。');
// Keep completed but closed tasks separate from the current exercise. All
// drafts use the existing per-tab key and are read only by the same student.
export function roundStorage({storage,key,owner}){
 let fallback;
 function record(){
  let raw=fallback;
  if(!raw)try{raw=JSON.parse(storage?.getItem(key)||'null');}catch{}
  if(!raw||raw.owner!==owner())return {owner:owner(),value:null,held:[]};
  return {...raw,held:Array.isArray(raw.held)?raw.held:[]};
 }
 function write(next){
  try{
   if(next.value||next.held.length)storage.setItem(key,JSON.stringify(next));
   else storage.removeItem(key);
   fallback=null;
   return true;
  }catch{fallback=structuredClone(next);return false;}
 }
 return {
  read:()=>record().value,
  held:()=>record().held,
  save(value){return write({...record(),value});},
  clear(){
   const old=record();
   if(old.value)write({...old,value:null});
  },
  hold(value){
   const old=record(),id=value.run.id;
   const held=old.held.filter(d=>d.run.id!==id);
   return write({...old,value:old.value?.run?.id===id?null:old.value,held:[...held,value]});
  },
  complete(id){
   const old=record(),held=old.held.filter(d=>d.run.id!==id);
   if(old.value?.run?.id===id||held.length!==old.held.length)
    write({...old,value:old.value?.run?.id===id?null:old.value,held});
  }
 };
}
export function startRejected(error){
 return (!error.status||error.status>=400&&error.status<500)&&[
  'scope_closed','scope_too_small','task_closed','invalid_task','invalid_config',
  'invalid_answers','invalid_request_id','request_conflict','not_found'
 ].includes(error.message);
}
