// The server authenticates the session on every read and purchase. No game
// balances, session tokens or house inventories are taken from local drafts.
export function districtBridge(store,read,seat,classId){
 const address='https://zhuyin-api.j822925.workers.dev/district-homes?class='+encodeURIComponent(classId);
 const session=()=>{
  const current=read();
  if(current?.seat!==seat||!current.token)throw Error('login_required');
  return current.token;
 };
 let queue=Promise.resolve();
 async function request(data,retried=false){
  const token=session();
  const peek=data.kind==='street';
  if((!peek||store.busy)&&!await store.flush())throw Error('pending_save');
  store.districtBalance(undefined,peek);
  if(session()!==token)throw Error('login_required');
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),13000);
  try{
   const r=await fetch(address,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    signal:ctrl.signal,body:JSON.stringify(data)});
   const v=await r.json();
   if(session()!==token)throw Error('login_required');
   if(v?.street&&Number.isSafeInteger(v.stars)){
    try{store.districtBalance(v.stars,true);}
    catch(e){
     if(e.message!=='pending_save'||retried||!await store.flush())throw e;
     // A wallet change while a read was in flight must win over that
     // read's older snapshot. Refresh only on this rare collision.
     return request(data,true);
    }
   }
   if(!r.ok)throw Object.assign(Error(v?.error||'unavailable'),{data:v,transient:r.status>=500});
   if(!v?.street||!Number.isSafeInteger(v.stars)||data.kind!=='street'&&(!v.op||v.op!==data.op))throw Error('forest_unconfirmed');
   return v;
  }finally{clearTimeout(timer);}
 }
 return Object.freeze({key:store.key+':district-v1',
  send(data){
   const job=queue.then(()=>request(data));
   queue=job.catch(()=>{});
   return job;
  }
 });
}
