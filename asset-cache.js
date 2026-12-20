import {cacheName,publicMedia,TTL} from './cache-policy.js?v=20261220-health1';
const base=new URL('.',import.meta.url).href;
let registration;
export function startMediaCache(){
 if(registration)return registration;
 const work=(async()=>{
  if(typeof navigator==='undefined'||!('serviceWorker'in navigator))return false;
  try{await navigator.serviceWorker.register(new URL('media-worker.js',import.meta.url),{scope:new URL(base).pathname,updateViaCache:'none'});
   if(navigator.serviceWorker.controller)return true;
   return await new Promise(resolve=>{const done=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',change);resolve(!!navigator.serviceWorker.controller);},change=()=>done(),timer=setTimeout(done,2200);navigator.serviceWorker.addEventListener('controllerchange',change);});
  }catch{return false;}
 })();let timer;registration=Promise.race([work,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),2500);})]).finally(()=>clearTimeout(timer));
 const attempt=registration;attempt.then(ok=>{if(!ok&&registration===attempt)registration=null;});return attempt;
}
void startMediaCache();
export async function missingMedia(paths,{signal}={}){
 if(signal?.aborted)return [];
 const urls=[...new Set(paths.filter(p=>publicMedia(p,base)).map(p=>new URL(p,base).href))];
 if(!urls.length)return [];
 const present=new Set();
 let stopped=false,next=0,timer,stop;
 // The cache may be disabled, or the tablet may be suspended during a lookup.
 // Allow cancellation without waiting for a hundreds-long serial scan.
 const cancelled=new Promise(resolve=>{
  stop=()=>{stopped=true;resolve();};
  timer=setTimeout(stop,15000);
  signal?.addEventListener('abort',stop,{once:true});
 });
 const check=async()=>{
  const cache=await caches.open(cacheName(base));
  await Promise.all(Array.from({length:Math.min(6,urls.length)},async()=>{
   while(!stopped&&next<urls.length){
    const url=urls[next++];
    const response=await cache.match(url);
    if(response&&Date.now()-Number(response.headers.get('x-media-saved'))<TTL)present.add(url);
   }
  }));
 };
 try{await Promise.race([check(),cancelled]);}
 catch{/* Cache access is optional. Keep the successfully checked entries. */}
 finally{stopped=true;clearTimeout(timer);signal?.removeEventListener('abort',stop);}
 return signal?.aborted?[]:urls.filter(url=>!present.has(url));
}
export async function prepareMedia(paths,{signal,onProgress=()=>{},timeoutMs=8000,concurrency=2,retries=0,retryDelayMs=500}={}){
 const missing=await missingMedia(paths,{signal}),failedUrls=[];let next=0,completed=0,retrying=0;
 const workers=Math.max(1,Math.min(8,Math.floor(Number(concurrency)||2))),attempts=Math.max(0,Math.min(2,Math.floor(Number(retries)||0)));
 const progress=()=>onProgress({completed,total:missing.length,failed:failedUrls.length,retrying});
 const waitRetry=ms=>new Promise(resolve=>{let timer;const done=()=>{clearTimeout(timer);signal?.removeEventListener('abort',done);resolve();};timer=setTimeout(done,ms);signal?.addEventListener('abort',done,{once:true});if(signal?.aborted)done();});
 progress();
 await Promise.all(Array.from({length:Math.min(workers,missing.length)},async()=>{while(next<missing.length&&!signal?.aborted){
  const url=missing[next++];let ok=false;
  for(let attempt=0;attempt<=attempts&&!signal?.aborted;attempt++){
   if(attempt){retrying++;progress();await waitRetry(retryDelayMs*attempt);retrying--;if(signal?.aborted)break;}
   const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,timeoutMs);signal?.addEventListener('abort',abort,{once:true});let retryable=true;
   try{if(signal?.aborted)break;const response=await fetch(url,{credentials:'omit',headers:{'X-Zhuyin-Prepare':'1'},signal:controller.signal});if(!response.ok){retryable=response.status>=500||[408,429].includes(response.status);throw Error('unavailable');}if(response.status!==204)await response.arrayBuffer();ok=true;completed++;break;}catch{if(!retryable)break;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  }
  if(!ok&&!signal?.aborted)failedUrls.push(url);progress();
 }}));
 // A timed-out client request may nevertheless have completed in the media worker.
 if(failedUrls.length&&!signal?.aborted){const remaining=await missingMedia(failedUrls,{signal});completed+=failedUrls.length-remaining.length;failedUrls.splice(0,failedUrls.length,...remaining);progress();}
 return {completed,total:missing.length,failed:failedUrls.length,cancelled:!!signal?.aborted};
}
let warming=false;
export async function warmAudio(paths){
 if(warming||document.hidden||navigator.connection?.saveData||navigator.connection?.effectiveType==='2g')return;
 warming=true;try{await prepareMedia(paths.slice(0,2));}finally{warming=false;}
}
