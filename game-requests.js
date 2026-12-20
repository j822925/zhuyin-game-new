// The deadline covers response bodies and decoding. This helper never retries
// a request; writes retain their own receipt and explicit retry flow.
export async function withDeadline(operation,timeoutMs=12000,owner){
 const cancelled=()=>new DOMException('Cancelled','AbortError');
 if(owner?.aborted)throw cancelled();
 const controller=new AbortController();
 let timer,cancel;
 // Some operations don't honour AbortSignal, especially while decoding the
 // body. End the wait as well as cancelling the underlying request.
 const interrupted=new Promise((_,reject)=>{
  cancel=()=>{reject(cancelled());controller.abort();};
  timer=setTimeout(()=>{reject(Error('request_timeout'));controller.abort();},timeoutMs);
  owner?.addEventListener('abort',cancel,{once:true});
 });
 try{
  return await Promise.race([interrupted,operation(controller.signal)]);
 }finally{
  clearTimeout(timer);
  owner?.removeEventListener('abort',cancel);
 }
}

export function readGameJson(url,options={},timeoutMs=12000,fetchImpl=globalThis.fetch){
 return withDeadline(async signal=>{
  const response=await fetchImpl(url,{...options,signal});
  if(!response.ok)throw Object.assign(Error('http_error'),{status:response.status});
  return response.json();
 },timeoutMs,options.signal);
}

// The classroom services return a localised reason for a rejected answer.
// Never turn a timeout into an automatic second submission.
export function classroomRequest(url,options,timeoutMs=16000,fetchImpl=globalThis.fetch){
 return withDeadline(async signal=>{
  const response=await fetchImpl(url,{...options,signal});
  const data=await response.json();
  if(!response.ok||data?.ok===false||!data){
   const message=typeof data?.error==='string'?data.error:'暫時無法儲存，請再試一次。';
   throw Object.assign(Error(message),{code:data?.code});
  }
  return data;
 },timeoutMs,options.signal).catch(error=>{
  if(error.message==='request_timeout'||error instanceof TypeError||error instanceof SyntaxError)
   throw Object.assign(Error('連線有點慢，請再試一次。'),{code:'request_timeout'});
  throw error;
 });
}

// Safari can leave play() pending if a connection stalls. Keep the user
// gesture synchronous, and only allow the latest attempt to affect the UI.
export function createPromptPlayer(media,timeoutMs=8000){
 let active=null,reloadURL=null;
 function stop(){
  active?.cancel();active=null;media.pause();
 }
 async function play(){
  stop();
  const url=media.src;
  let timer,cancel;
  const cancelled=new Promise(resolve=>{cancel=()=>resolve(false);});
  const attempt={cancel};active=attempt;
  try{
   if(media.error||reloadURL===url)media.load();
   reloadURL=null;
   media.currentTime=0;
   const started=Promise.resolve(media.play()).then(()=>true);
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('audio_timeout')),timeoutMs);});
   const ready=await Promise.race([started,timeout,cancelled]);
   return ready&&attempt===active&&media.src===url;
  }catch(error){
   if(active!==attempt||media.src!==url)return false;
   media.pause();reloadURL=url;
   throw error;
  }finally{
   clearTimeout(timer);
   if(active===attempt)active=null;
  }
 }
 return {play,stop};
}

// Battles require the *end* of a short prompt before either player can answer.
// A cancelled, stalled or replaced prompt can never count as heard.
export function createBattlePlayer(media,timeoutMs=12000){
 const player=createPromptPlayer(media);
 let finish=null;
 function stop(){finish?.(false);player.stop();}
 function play(){
  stop();
  return new Promise(resolve=>{
   const settle=ok=>{
    if(finish!==settle)return;
    finish=null;clearTimeout(timer);media.onended=null;media.onerror=null;
    if(!ok)player.stop();
    resolve(ok);
   };
   finish=settle;
   const timer=setTimeout(()=>settle(false),timeoutMs);
   media.onended=()=>settle(true);
   media.onerror=()=>settle(false);
   player.play().then(started=>{if(!started)settle(false);},()=>settle(false));
  });
 }
 function prime(){
  stop();
  // Four silent PCM samples unlock Safari without playing an unrelated letter.
  media.src='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
  void player.play().catch(()=>{});
 }
 return {play,stop,prime};
}
