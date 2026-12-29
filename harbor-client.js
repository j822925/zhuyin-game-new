import {validPlan,harborDefaults} from './harbor-model.js';
const copy=v=>JSON.parse(JSON.stringify(v));
const same=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&
 Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>same(a[k],b[k]));
const validRecord=r=>r&&Number.isSafeInteger(r.revision)&&r.revision>=0&&validPlan(r.plan);
export function combinePlans(base,local,cloud){
 const plan=harborDefaults(),clashes=[];
 for(const name of ['house','mine']){
  const [b,l,r]=[base[name],local[name],cloud[name]];
  for(const i of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
   const value=l[i]===b[i]?r[i]:l[i];
   if(l[i]!==b[i]&&r[i]!==b[i]&&l[i]!==r[i])clashes.push({name,i,local:l[i],cloud:r[i],original:b[i]});
   if(value)plan[name][i]=value;
  }
 }
 plan.done=[...new Set([...cloud.done,...local.done])];
 return {plan,clashes};
}
// The craft journal has its own key. It never shares the wallet or furniture queue.
export function workshop(bridge,events={}){
 const key=bridge.key;
 let base,plan,rev,access=bridge.access,avatar='rabbit',active=null,dirty=false,pending,dead=false,clashes=[],timer,paused=false;
 let shelved=null,failures=0,last=0,turn=0,mode='loading',written='';
 const status=value=>{mode=value;if(!dead)events.status?.(value);};
 function journal(){
  if(!key||!base||dead)return true;
  try{
   if(dirty||shelved){
    const safeBase=clashes.length||shelved?copy(base):base;
    // Keep conflicts unresolved if the tablet is closed before a choice is made.
    for(const {name,i,original} of clashes){
     if(original)safeBase[name][i]=original;else delete safeBase[name][i];
    }
    // A studio can remain open when sailing is disabled. Keep the private
    // island draft local until the teacher allows that part of the game again.
    if(shelved)safeBase.mine=shelved.base;
    const draftPlan=shelved?{...plan,mine:shelved.mine}:plan;
    const json=JSON.stringify({base:safeBase,revision:rev,plan:draftPlan,pending});
    localStorage.setItem(key,json);written=json;
   }else if(written&&localStorage.getItem(key)===written){
    localStorage.removeItem(key);written='';
   }
   return true;
  }catch{return false;}
 }
 function merge(value){
  if(!validRecord(value))throw Error('broken_record');
  let update=combinePlans(base,plan,value.plan);
  base=copy(value.plan);rev=value.revision;plan=update.plan;clashes=update.clashes;
  pending=null;dirty=!same(plan,base);journal();
  if(clashes.length){status('conflict');events.conflict?.(clashes);}
  events.replace?.();
 }
 function resolve(prefer){
  if(!clashes.length)return;
  if(prefer==='cloud'){
   for(const {name,i,cloud} of clashes){
    if(cloud)plan[name][i]=cloud;else delete plan[name][i];
   }
  }else if(prefer!=='local')return;
  clashes=[];dirty=!same(plan,base);journal();events.replace?.();
  if(dirty){status('dirty');schedule(100);}else status('saved');
 }
 async function load(){
  const data=await bridge.post('load');
  if(dead)return;
  if(!validRecord(data)||!data.access)throw Error('broken_record');
  access={...data.access,frontier:data.frontier===true};avatar=data.avatar||'rabbit';
  base=copy(data.plan);plan=copy(data.plan);rev=data.revision;
  let draft;
  try{if(key){written=localStorage.getItem(key)||'';draft=written&&JSON.parse(written);}}catch{}
  if(validRecord(draft)&&validPlan(draft.base)&&draft.revision<=rev){
   base=draft.base;plan=draft.plan;
   // Acknowledged or partially acknowledged work must not be applied twice.
   if(draft.pending&&validRecord(draft.pending)&&same(draft.pending.plan,data.plan))base=data.plan;
   if(!access.play&&!same(plan.mine,data.plan.mine)&&!same(plan.mine,base.mine)){
    shelved={base:base.mine,mine:plan.mine};
    base={...base,mine:data.plan.mine};plan={...plan,mine:data.plan.mine};
   }
   merge(data);
  }
  if(!clashes.length){status(dirty?'dirty':'saved');if(dirty)schedule(500);}
 }
 function schedule(delay=2600){
  clearTimeout(timer);
  if(!dead&&!paused&&!clashes.length&&dirty)timer=setTimeout(()=>void flush(),delay);
 }
 function change(kind,value){
  if(dead||paused||!base||clashes.length)return false;
  if(!['house','mine','done'].includes(kind)||!(kind==='mine'?access.play:access.studio))return false;
  const next={...plan,[kind]:copy(value)};
  if(!validPlan(next))return false;
  plan=next;turn++;dirty=!!pending||!same(plan,base);
  const disk=journal();status(dirty?disk?'dirty':'no-disk':'saved');
  if(!last)last=Date.now();
  schedule(Math.max(80,Math.min(2600,10000-(Date.now()-last))));return true;
 }
 function flush(leaving=false){
  clearTimeout(timer);
  if(!dirty)return Promise.resolve(true);
  if(dead||clashes.length||paused)return Promise.resolve(false);
  if(active)return active.then(ok=>!ok||!dirty?ok:flush(leaving));
  const job=async()=>{
   pending??={op:crypto.randomUUID(),revision:rev,plan:copy(plan)};
   journal();
   const op=pending,stamp=turn;
   try{
    const saved=await bridge.post('save',op,leaving);
    if(!Number.isSafeInteger(saved.revision)||saved.revision!==op.revision+1)throw Error('invalid_save');
    base=copy(op.plan);rev=saved.revision;pending=null;failures=0;last=0;
    dirty=!same(plan,base);journal();status(dirty?'dirty':'saved');
    if(dirty)schedule(stamp===turn?200:1000);
    return true;
   }catch(e){
    if(e.message==='conflict'){
     try{
      const remote=validRecord(e.data)?e.data:await bridge.post('load');
      merge(remote);
      if(!clashes.length){status(dirty?'dirty':'saved');if(dirty)schedule(420);}
      return !dirty;
     }catch{}
    }
    if(['login_required','harbor_closed','forest_closed','studio_closed'].includes(e.message)){
     paused=true;status(e.message);events.revoke?.(e.message);return false;
    }
    failures++;status(journal()?'offline':'no-disk');
    if(failures<4)schedule(Math.min(30000,2000*2**failures));else if(globalThis.navigator?.onLine&&globalThis.document&&!document.hidden)schedule(90000);
    return false;
   }
  };
  active=job().finally(()=>{active=null;});return active;
 }
 async function settle(){
  for(let count=0;count<3&&dirty;count++)if(!await flush())return false;
  return !dirty;
 }
 const retry=()=>{failures=0;if(dirty)void flush();};
 const hide=()=>{if(document.hidden&&dirty)void flush(true);};
 const leave=()=>{if(dirty)void flush(true);};
 globalThis.addEventListener?.('online',retry);globalThis.addEventListener?.('pagehide',leave);
 globalThis.document?.addEventListener('visibilitychange',hide);
 return {load,change,resolve,flush,settle,get ready(){return !!base&&!paused;},get mode(){return mode;},get plan(){return plan;},get dirty(){return dirty;},
  get access(){return access;},get avatar(){return avatar;},get conflicts(){return clashes;},
  dispose(){dead=true;clearTimeout(timer);globalThis.removeEventListener?.('online',retry);globalThis.removeEventListener?.('pagehide',leave);globalThis.document?.removeEventListener('visibilitychange',hide);}
 };
}

// Only one same-class connection while "大家一起蓋" is visible. Reconnect from
// a full snapshot, never replay an unacknowledged edit over a classmate's work.
export function enterCrew(bridge,receive,scope=''){
 let ended=false,ready=false,ws,generation=0,retries=0,timer,tick,cursor=-1,timeout,waiting=false,resume;
 const clear=()=>{clearTimeout(timer);clearInterval(tick);clearTimeout(timeout);};
 function stop(){
  generation++;clear();ready=false;waiting=false;
  if(ws){ws.onopen=ws.onmessage=ws.onclose=ws.onerror=null;try{ws.close(1000,'leave');}catch{}ws=null;}
 }
 function disconnect(reason){
  if(ended)return;
  stop();
  if(['harbor_closed','forest_closed','login_required','moved','expired','writes_disabled','scope_small','activity_closed'].includes(reason)){
   ended=true;receive({kind:'closed',reason});return;
  }
  if(document.hidden)return;
  if(retries>=3){receive({kind:'interrupted'});return;}
  receive({kind:'joining',reconnecting:true});timer=setTimeout(connect,[800,2100,5500][retries++]);
 }
 async function connect(){
  if(ended||document.hidden)return;
  stop();const version=generation;
  receive({kind:'joining',reconnecting:!!retries});
  try{
   const {ticket}=await bridge.post('join',scope?{scope,...(resume?{resume}:{})}:{});
   if(version!==generation||ended||document.hidden)return;
   const socket=ws=bridge.socket();
   socket.onopen=()=>{if(version===generation)socket.send(JSON.stringify({kind:'arrive',ticket}));};
   socket.onmessage=({data})=>{
    if(version!==generation)return;
    if(data==='pong'){waiting=false;return;}
    let msg;try{msg=JSON.parse(data);}catch{return disconnect();}
    if(msg.kind==='closed'){disconnect(msg.reason);return;}
    if(msg.kind==='island'){
     if((msg.scope||'')!==scope){disconnect('harbor_closed');return;}
     resume=msg.match;ready=true;cursor=msg.version;clearTimeout(timeout);retries=0;
     tick=setInterval(()=>{
      if(waiting||socket.readyState!==1){disconnect();return;}
      waiting=true;
      try{socket.send('ping');}catch{disconnect();}
     },27000);
    }else if(!ready)return;
    if((msg.kind==='block'||msg.kind==='land')&&msg.version!==++cursor){disconnect();return;}
    receive(msg);
   };
   socket.onclose=e=>{if(version===generation)disconnect(e.reason);};
   socket.onerror=()=>{if(version===generation)disconnect();};
   timeout=setTimeout(()=>{if(version===generation&&!ready)disconnect();},11000);
  }catch(e){if(version===generation)disconnect(e.message);}
 }
 function restart(){
  if(ended)return;
  retries=0;void connect();
 }
 function tab(){if(document.hidden){stop();receive({kind:'away'});}else restart();}
 document.addEventListener('visibilitychange',tab);globalThis.addEventListener('online',restart);
 void connect();
 return {
  send(data){
   if(!ready||ws?.readyState!==1||ws.bufferedAmount>8192)return false;
   try{ws.send(JSON.stringify(data));return true;}catch{disconnect();return false;}
  },
  restart,
  close(){ended=true;stop();document.removeEventListener('visibilitychange',tab);globalThis.removeEventListener('online',restart);}
 };
}
