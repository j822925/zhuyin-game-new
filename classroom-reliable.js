import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {withDeadline} from './game-requests.js?v=20261220-health1';
// One original send and at most one retry across reconnects and reloads.
// Receipt without state permits one read-only sync, never a second answer.
export function reliableCommands({getState,getSocket,onChange,onError,storage,key,now=Date.now}){
 const pending=new Map();
 let timer=null,enabled=false,lastWritten,lastSync=-Infinity,offset=0;
 function schedule(){
  if(enabled&&pending.size){
   if(timer===null)timer=setInterval(tick,1000);
  }else if(timer!==null){clearInterval(timer);timer=null;}
 }
 function persist(){
  schedule();
  if(!storage)return;
  try{
   const rows=[...pending.values()].filter(p=>p.d.kind==='answer');
   const text=JSON.stringify(rows);
   if(text===lastWritten)return;
   if(!rows.length)storage.removeItem(key);else storage.setItem(key,text);
   lastWritten=text;
  }catch{}
 }
 const valid=(p,s)=>s&&p.code===s.code&&(!p.d.activityId||p.d.activityId===s.activityId)&&p.d.index===s.index&&(
  p.d.kind==='answer'?['question','paused'].includes(s.phase):p.d.kind==='ready'?s.phase==='lobby':
  p.d.kind==='heard'?s.phase==='listening':p.d.phase===s.phase&&p.d.controlVersion===(s.controlVersion||0));
 function transmit(p){
  const w=getSocket(),s=getState();
  if(!enabled||w?.readyState!==1||!valid(p,s)||p.tries>=2||p.acked)return;
  if(p.d.kind==='answer'&&(s.phase!=='question'||now()+offset>=s.deadline))return;
  p.sent=now();p.tries++;persist();
  try{w.send(JSON.stringify(p.d));}catch{}
 }
 function sync(){
  const w=getSocket();
  if(!enabled||w?.readyState!==1||now()-lastSync<2000)return;
  lastSync=now();try{w.send(JSON.stringify({kind:'sync'}));}catch{}
 }
 function tick(){
  if(!enabled)return;
  const s=getState();
  for(const [id,p]of pending){
   if(!valid(p,s)){pending.delete(id);persist();onChange();continue;}
   if(getSocket()?.readyState!==1||s.phase==='paused'&&p.d.kind==='answer')continue;
   const due=p.d.kind==='answer'&&now()+offset>=s.deadline;
   if(!due&&now()-p.sent<3000)continue;
   if(!due&&!p.acked&&p.tries<2){transmit(p);continue;}
   if(!p.checked){p.checked=true;p.sent=now();persist();sync();continue;}
   if(now()-p.sent>=3500){
    pending.delete(id);persist();onError(Error('receipt_missing'));onChange();
   }
  }
 }
 function submit(kind,more={}){
  const s=getState();
  if(!enabled||!s||getSocket()?.readyState!==1)throw Error('network');
  const existing=[...pending.values()].find(p=>p.code===s.code&&p.d.index===s.index&&p.d.kind===kind);
  if(existing)return existing.d.id;
  if(kind==='answer'&&(s.mine?.answer!=null||s.phase!=='question'||now()+offset>=s.deadline))throw Error('wrong_phase');
  const d={kind,id:crypto.randomUUID(),activityId:s.activityId,version:s.version,controlVersion:s.controlVersion||0,phase:s.phase,index:s.index,...more};
  const p={d,code:s.code,sent:0,tries:0,acked:false,checked:false};
  pending.set(d.id,p);transmit(p);onChange();return d.id;
 }
 function state(s){
  offset=s.serverNow-now();
  for(const [id,p]of pending){
   const me=s.players?.find(x=>x.seat===s.seat);
   const done=p.d.kind==='answer'?s.mine?.answer!=null:p.d.kind==='ready'?me?.ready:p.d.kind==='heard'?me?.heard:false;
   if(!valid(p,s)||done)pending.delete(id);
  }
  persist();tick();
 }
 function receive(d){
  const p=pending.get(d.id);if(!p)return;
  if(d.type==='ack'&&!p.acked){p.acked=true;p.sent=now();persist();}
  else if(d.type==='error'){pending.delete(d.id);persist();onError(Error(d.error));onChange();}
 }
 function restore(code){
  try{for(const p of JSON.parse(storage?.getItem(key)||'[]')){
   if(p.code!==code||p.d?.kind!=='answer'||typeof p.d.value!=='string'||typeof p.d.id!=='string'||pending.has(p.d.id))continue;
   pending.set(p.d.id,{...p,tries:p.tries===1?1:2,sent:0});
  }}catch{}
 }
 return {submit,state,receive,restore,sync,answer:()=>[...pending.values()].find(p=>p.d.kind==='answer')?.d,
  control:()=>[...pending.values()].find(p=>!['answer','ready','heard'].includes(p.d.kind))?.d,
  hostPending:()=>[...pending.values()].some(p=>!['answer','ready','heard'].includes(p.d.kind)),
  start(){enabled=true;schedule();},stop(){enabled=false;schedule();}};
}
// Download once per device and reuse the exact bytes for playback (including Safari).
export function audioStore({fetcher=fetch,timeout=12000}={}){
 const files=new Map(),urls=new Set(),lifetime=new AbortController();
 async function download(url){
  for(let attempt=0;attempt<2;attempt++){
   try{
    const blob=await withDeadline(async signal=>{
     const r=await fetcher(url,{cache:'force-cache',signal});
     if(!r.ok)throw Error(r.status===429||r.status===404?'stop':'audio');
     return r.blob();
    },timeout,lifetime.signal);
    if(!blob.size||lifetime.signal.aborted)throw Error('audio');
    const local=URL.createObjectURL(blob);urls.add(local);return local;
   }catch(e){
    if(lifetime.signal.aborted||attempt===1||e.message==='stop')throw e;
    await new Promise(r=>setTimeout(r,300+attempt*500));
   }
  }
 }
 async function load(url){
  if(lifetime.signal.aborted)throw Error('disposed');
  url=audioSource(url);
  if(!files.has(url))files.set(url,download(url).catch(e=>{files.delete(url);throw e;}));
  return files.get(url);
 }
 return {load,dispose(){lifetime.abort();for(const u of urls)URL.revokeObjectURL(u);urls.clear();files.clear();}};
}

// Wake on displayed second boundaries, only while the countdown is visible.
export function questionClock(element,now=Date.now){
 let timer=null;
 function show(text){if(element.textContent!==text)element.textContent=text;}
 function refresh(deadline){
  clearTimeout(timer);timer=null;
  if(!Number.isFinite(deadline)){show('');return;}
  const ms=Math.max(0,deadline-now());
  show('⏱️ '+Math.ceil(ms/1000)+' 秒');
  if(ms>0)timer=setTimeout(()=>refresh(deadline),ms%1000||1000);
 }
 return refresh;
}
