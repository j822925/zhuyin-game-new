import {districtBridge} from './district-house-bridge.js';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {createStudentSession} from './student-session.js';
import {createApiClient} from './api-client.js';
import {freshState} from './adventure-model.js';
import {keepPendingLocally} from './home-conflict-recovery.js';
import {openForestSync,forestSaveKey} from './adventure-sync.js';
// WebKit may cancel an ordinary fetch as soon as pagehide fires. Keep the
// existing idempotent save and local recovery journal. Large bodies still use
// the ordinary request, leaving headroom for any other in-flight keepalive.
export function createForestSaveClient(endpoint,leaving,fetchImpl=globalThis.fetch){
 return createApiClient(endpoint,{timeoutMs:15000,fetchImpl(url,init){
  const body=init?.body;
  if(leaving()&&typeof body==='string'&&body.length<=49152&&new TextEncoder().encode(body).byteLength<=49152){
   return fetchImpl(url,{...init,keepalive:true});
  }
  return fetchImpl(url,init);
 }});
}
export async function connectForestStudent({classId='main',blocked}={}){
 const suffix=classId==='main'?'':':class:'+classId,key='zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live'+suffix;
 const auth=createStudentSession({storage:sessionStorage,key}),session=auth.read();if(!session){blocked('login');return null;}
 const endpoint='https://zhuyin-api.j822925.workers.dev/api';
 const api=createApiClient(endpoint),saveKey=forestSaveKey(classId,session.seat);
 // A stalled iPad POST is safe to retry with the same durable operation id.
 // Allow reads their normal deadline. A stuck write must not lock the arena for 45s.
 const writes=createApiClient(endpoint,{timeoutMs:15000});
 let leavingPage=false;
 const saveClient=createForestSaveClient(endpoint,()=>leavingPage||document.hidden);
 let dialog=null,store,statusTimer,leavingAfterError=false;
 function leaveForHome(){
  // Preserve the exact local journal for the next authenticated visit.
  leavingAfterError=true;
  location.href=new URL('index.html?class='+classId,location.href).href;
 }
 const savingNote=document.createElement('div');savingNote.id='forest-saving-note';savingNote.setAttribute('role','status');savingNote.hidden=true;savingNote.style.cssText='position:fixed;z-index:10000;top:86px;left:50%;transform:translateX(-50%);padding:7px 15px;border:1px solid #c7b48b;border-radius:18px;background:#fff9e9ed;color:#486044;font-size:13px;pointer-events:none';document.body.append(savingNote);
 let inputLocks=[];
 function releaseInputs(){for(const [node,inert]of inputLocks)node.inert=inert;inputLocks=[];}
 function status(kind,error){
  if(kind==='error'&&error==='pending_save')return;
  clearTimeout(statusTimer);
  if(kind==='saving'){
   dialog?.close();
   savingNote.hidden=true;
   statusTimer=setTimeout(()=>{
    savingNote.textContent='☁ 保存中';savingNote.hidden=false;
    statusTimer=setTimeout(()=>{savingNote.textContent='網路比較慢，正在保存…';},3500);
   },450);
   // Preserve the former modal's brief input lock so pending purchases cannot race.
   if(!inputLocks.length)for(const node of document.body.children){if(node===savingNote||node===dialog||['SCRIPT','STYLE','LINK'].includes(node.tagName))continue;inputLocks.push([node,node.inert]);node.inert=true;}
   return;
  }
  releaseInputs();
  if(kind==='saved'){dialog?.close();const note=document.getElementById('save-note');if(note)note.textContent='☁ 已儲存';if(!savingNote.hidden){savingNote.textContent='☁ 已保存';statusTimer=setTimeout(()=>savingNote.hidden=true,950);}return;}
  savingNote.hidden=true;
  if(!dialog){dialog=document.createElement('dialog');dialog.id='forest-save-status';dialog.setAttribute('aria-label','保存森林進度');dialog.oncancel=e=>e.preventDefault();document.body.append(dialog);}
  dialog.replaceChildren();const h=document.createElement('h2');h.textContent=kind==='saving'?'☁ 正在保存…':'📶 進度尚未確認保存';dialog.append(h);
  if(kind==='error'){
   const retry=document.createElement('button');retry.textContent='重新儲存';retry.onclick=()=>void store.flush();dialog.append(retry);
   const addHome=()=>{const home=document.createElement('button');home.textContent='回學習廣場';home.onclick=leaveForHome;dialog.append(home);};
   if(error==='storage_unavailable'){
    const p=document.createElement('p');
    h.textContent='這台裝置暫時無法儲存';
    p.textContent=store?.awaitingReceipt?'雲端已保存。請騰出空間後重試，星幣不會重複扣款。':
     store?.busy?'請檢查裝置的可用空間，再試一次。':'這次操作沒有保存。請檢查裝置的可用空間，再試一次。';
    dialog.append(p);
    if(!store?.busy){retry.textContent='回到遊戲';retry.onclick=()=>dialog.close();}
    addHome();
   }else if(error==='forest_tab_changed'){
    h.textContent='其他分頁已更新進度';
    retry.textContent='重新讀取進度';retry.onclick=()=>{leavingAfterError=true;location.reload();};
    addHome();
   }else if(['forest_conflict','insufficient_stars'].includes(error)){
    retry.hidden=true;
    h.textContent='☁ 有兩份不同的進度';
    const p=document.createElement('p'),resume=document.createElement('button'),home=document.createElement('button');
    const pending=localStorage.getItem(saveKey);
    p.textContent='雲端已有更新。可以把這台裝置尚未送出的進度留在本機，從雲端繼續遊戲。兩份進度不會合併。';
    resume.textContent='保留本機進度，從雲端繼續';
    home.textContent='先回學習廣場';
    home.onclick=leaveForHome;
    if(store&&!store.ownsRecord(pending))resume.hidden=true;
    resume.onclick=()=>{
     if(auth.read()?.seat!==session.seat){status('error','authentication_required');return;}
     resume.disabled=true;
     try{
      if(!keepPendingLocally(localStorage,saveKey,pending,crypto.randomUUID())){
       p.textContent='進度已改變，請先回學習廣場再進來。';return;
      }
      leavingAfterError=true;location.reload();
     }catch{
      p.textContent='這台裝置暫時無法保留進度，原本的紀錄還在。請先回學習廣場。';
     }
    };
    dialog.append(p,resume,home);
   }else{
    if(error==='authentication_required'){retry.hidden=true;h.textContent='請回學習廣場重新登入，再回來保存。';}
    addHome();
   }
  }
  if(!dialog.open)dialog.showModal();
  if(!store)document.dispatchEvent(new Event('adventure-ui-blocked'));
 }
 const sendVisit=async data=>{
  const current=auth.read();if(current?.seat!==session.seat)throw Error('authentication_required');
  const transfer=data.kind==='visit-give'||data.kind==='visit-claim';
  const result=await (transfer?writes:api).post({...data,seat:session.seat,token:current.token});
  if(auth.read()?.seat!==session.seat)throw Error('authentication_required');
  if(result.error)throw Error(result.error);
  // Only the gift API can supply an accepted receipt and a matching, later save.
  if(transfer&&(!(result.saved===true||result.duplicate===true)||!result.giftId||
   !Number.isSafeInteger(result.revision)||result.revision<=data.revision||
   !Number.isSafeInteger(result.stars)||result.stars<0||!result.state||typeof result.state!=='object'||
   Array.isArray(result.state)||(data.kind==='visit-claim'&&result.giftId!==data.giftId)))throw Error('forest_unconfirmed');
  return result;
 };
 const giftKey=saveKey+':gift-operation';
 const giftRejected=e=>['gift_protected','gift_quantity','gift_owned','gift_mail_full','gift_claimed','gift_unavailable','visit_closed','visit_unavailable','invalid_payload','forest_closed','writes_disabled','forest_conflict','id_conflict'].includes(e.message);
 // A confirmed gift survives an interrupted response. Resolve it before reading a save.
 const recovery=localStorage.getItem(giftKey);
 function forgetGift(raw){
  if(localStorage.getItem(giftKey)===raw)localStorage.removeItem(giftKey);
 }
 if(recovery){
  try{await sendVisit(JSON.parse(recovery));}
  catch(e){if(!giftRejected(e))throw e;}
  // The save journal can contain newer furniture, farm or chapter edits.
  // Only forest sync owns it and may resolve its revision against the cloud.
  if(localStorage.getItem(giftKey)!==recovery){status('error','forest_tab_changed');return null;}
  forgetGift(recovery);
 }
 try{store=await openForestSync({key:saveKey,storage:localStorage,fresh:freshState,onStatus:status,onRebased:()=>location.reload(),onBalance:stars=>window.dispatchEvent(new CustomEvent('forest-wallet',{detail:{stars}})),send:async data=>{
  const current=auth.read();if(current?.seat!==session.seat)throw Error('authentication_required');
  const result=await (data.kind==='forest-save'?saveClient:api).post({...data,seat:session.seat,token:current.token});
  if(auth.read()?.seat!==session.seat)throw Error('authentication_required');
  if(store&&data.kind==='forest-save'&&(result.saved===true||result.duplicate===true))celebrateReward('coin',data.delta,data.operationId);
  return result;
 }});}catch(e){if(['forest_conflict','insufficient_stars','authentication_required','forest_tab_changed'].includes(e.message)){status('error',e.message);return null;}throw e;}
 store.seat=session.seat;store.classId=classId;
 store.visitRequest=sendVisit;
 let transferring=false;
 store.visitTransfer=async payload=>{
  if(transferring)throw Error('pending_save');
  transferring=true;
  let operation;
  try{
   operation=localStorage.getItem(giftKey);
   if(!operation){
    // An empty payload only re-checks an existing operation.
    if(!payload?.kind||!await store.flush()||localStorage.getItem(giftKey))throw Error('pending_save');
    operation=JSON.stringify({...payload,operationId:crypto.randomUUID(),revision:store.revision});
    localStorage.setItem(giftKey,operation);
   }else if(payload?.kind)throw Error('pending_save');
   const result=await sendVisit(JSON.parse(operation));
   if(localStorage.getItem(giftKey)!==operation)throw Error('forest_tab_changed');
   const next=store.adopt(result);
   forgetGift(operation);
   return next;
  }catch(e){
   if(operation&&giftRejected(e))forgetGift(operation);
   if(['forest_tab_changed','authentication_required','forest_conflict'].includes(e.message))status('error',e.message==='forest_conflict'?'forest_tab_changed':e.message);
   throw e;
  }finally{transferring=false;}
 };
 store.getPendingGift=()=>!!localStorage.getItem(giftKey);
 const home=document.getElementById('forest-home');if(home)home.href=new URL('index.html?class='+classId,location.href).href;
 const note=document.querySelector('.trail-footnote');if(note)note.textContent='星星與星幣共用；買過的入口只付一次。';
 const mission=document.querySelector('#mission-battle span');if(mission)mission.textContent='練習注音，獲得經驗與星星';
 window.addEventListener('pageshow',e=>{leavingPage=false;if(e.persisted)location.reload();});
 // iPad may suspend a background page. Try to flush now; the local journal remains
 // the recovery source if the operating system stops the request before its reply.
 const flushOnHide=e=>{
  if(e?.type==='pagehide')leavingPage=true;
  if(!leavingAfterError&&!dialog?.open)void store.flush();
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushOnHide();});
 window.addEventListener('pagehide',flushOnHide);
 // Explicit exits wait for the same durable operation; no sendBeacon with credentials.
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||a.target==='_blank'||a.dataset.forestLeaving||a.getAttribute('href').startsWith('#'))return;const url=new URL(a.href);if(url.origin!==location.origin)return;e.preventDefault();void store.flush().then(ok=>{if(ok)location.assign(url.href);});},true);
 if(store.harborAccess?.studio===true)store.districtHomes=districtBridge(store,()=>auth.read(),session.seat,classId);
 if(store.harborAccess?.studio===true||store.harborAccess?.play===true){
  const base='https://zhuyin-api.j822925.workers.dev/harbor/';
  const suffix='?class='+encodeURIComponent(classId);
  store.harbor=Object.freeze({
   access:Object.freeze({studio:store.harborAccess.studio===true,play:store.harborAccess.play===true}),
   key:saveKey+':port-v1',
   socket:()=>new WebSocket(base.replace('https:','wss:')+'socket'+suffix),
   async post(action,data={},leaving=false){
    if(!['check','join','load','save'].includes(action))throw Error('invalid_action');
    const current=auth.read();
    if(current?.seat!==session.seat)throw Error('login_required');
    const control=new AbortController(),timer=setTimeout(()=>control.abort(),14500);
    try{
     const response=await fetch(base+action+suffix,{method:'POST',cache:'no-store',redirect:'error',
      signal:control.signal,keepalive:leaving,credentials:'omit',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+current.token},body:JSON.stringify(data)});
     const body=await response.json();
     if(!response.ok)throw Object.assign(Error(body.error||'unavailable'),{data:body});
     return body;
    }finally{clearTimeout(timer);}
   }
  });
 }
 return store;
}
