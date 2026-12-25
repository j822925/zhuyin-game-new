const CACHE_VERSION='v2',MAX_ITEMS=2048,MAX_BYTES=256*1024*1024,MAX_FILE=12*1024*1024,TTL=30*86400000;
function publicMedia(path,base){try{const u=new URL(path,base),b=new URL(base);return !u.username&&!u.password&&[...u.searchParams.keys()].every(k=>k==='v')&&u.origin===b.origin&&u.pathname.startsWith(b.pathname)&&/^(audio|assets)\//.test(u.pathname.slice(b.pathname.length))&&/\.(mp3|m4a|wav|ogg|webp|png|jpg|jpeg|svg)$/i.test(u.pathname);}catch{return false;}}
function cacheName(base){return 'zhuyin-public-media-'+encodeURIComponent(new URL(base).pathname)+'-'+CACHE_VERSION;}
function orderedCards(cards){const order=Array.from('ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩ');return cards.filter(c=>order.includes(c.symbol)).slice().sort((a,b)=>order.indexOf(a.symbol)-order.indexOf(b.symbol));}

const base=new URL('./',self.location.href),CACHE=cacheName(base),inflight=new Map();
// Only use the mirror for known public files at the existing published game.
// Each entry pins the exact bytes of one Git version. No user-supplied query,
// headers, referrer, cookies, API requests or save data go to the mirror.
const mirror='https://zhuyin-island-static.j822925.workers.dev/';
let publishedAssets;
if(base.href==='https://j822925.github.io/zhuyin-game-new/'){
 try{
  importScripts('./island-media-index.js');
  publishedAssets=self.islandPublicMedia;
 }catch{ /* A staged rollback or an old release can still use the original files. */ }
}
function signedFile(url){
 if(!publishedAssets)return;
 const u=new URL(url);
 if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname)||u.username||u.password)return;
 if([...u.searchParams.keys()].some(k=>k!=='v'))return;
 const path=u.pathname.slice(base.pathname.length);
 if(!/^(?:audio|assets)\/(?!.*(?:%2f|%5c|%2e))[\w%.\/-]+\.(?:mp3|m4a|wav|ogg|webp|png|jpg|jpeg|svg|mp4)$/i.test(path))return;
 const integrity=publishedAssets[path];
 if(typeof integrity==='string'&&/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity))return {path,integrity};
}
async function publicResponse(url,headers,signal){
 const file=signedFile(url);
 if(file){
  const controller=new AbortController(),stop=()=>controller.abort();
  const timer=setTimeout(stop,Math.min(14000,/\.(?:mp4|m4a)$/i.test(file.path)?14000:5500));
  signal.addEventListener('abort',stop,{once:true});
  try{
   const id=encodeURIComponent(file.integrity.slice(7,23));
   const asset=await fetch(new Request(mirror+file.path+'?v='+id,{
    credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',redirect:'error',
    signal:controller.signal,integrity:file.integrity
   }));
   if(asset.status===200&&asset.type!=='opaque'&&/^(?:image|audio|video)\//i.test(asset.headers.get('content-type')||'')){
    // A fresh response retains same-origin canvas and range behavior.
    const h=new Headers();
    for(const k of ['content-type','cache-control','content-length','accept-ranges']){
     const value=asset.headers.get(k);if(value)h.set(k,value);
    }
    if(asset.headers.has('content-encoding'))h.delete('content-length');
    return new Response(asset.body,{status:200,headers:h});
   }
  }catch{ /* Network, CORS or integrity issue: use the current site's original asset. */ }
  finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
 }
 return fetch(new Request(url,{headers,credentials:'omit',signal}));
}
let writes=Promise.resolve(),metadata;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const old=CACHE.slice(0,-2)+'v1';await caches.delete(old);await self.clients.claim();})()));

// Reconstruct oldest-first order once per worker lifetime. Limit concurrent
// lookups on tablets and do not retain the response bodies in the index.
async function readIndex(cache){
 const keys=await cache.keys(),rows=new Array(keys.length);
 let next=0;
 await Promise.all(Array.from({length:Math.min(6,keys.length)},async()=>{
  while(next<keys.length){
   const i=next++,key=keys[i],hit=await cache.match(key);
   if(!hit)continue;
   rows[i]={url:key.url,size:Number(hit.headers.get('x-media-size'))||MAX_FILE,
    saved:Number(hit.headers.get('x-media-saved'))||0};
  }
 }));
 const sizes=new Map();let total=0;
 for(const row of rows.filter(Boolean).sort((a,b)=>a.saved-b.saved)){
  sizes.set(row.url,row.size);total+=row.size;
 }
 return {sizes,total};
}
async function remember(cache,url,response,bytes){
 const size=bytes.byteLength;
 if(!size||size>MAX_FILE)return false;
 const headers=new Headers(response.headers);
 headers.set('x-media-size',String(size));headers.set('content-length',String(size));
 headers.delete('content-encoding');
 writes=writes.catch(()=>{}).then(async()=>{
  metadata??=await readIndex(cache);
  const {sizes}=metadata,old=sizes.get(url)||0;
  for(const [key,stored] of sizes){
   if(sizes.size+(old?0:1)<=MAX_ITEMS&&metadata.total-old+size<=MAX_BYTES)break;
   if(key===url)continue;
   await cache.delete(key);sizes.delete(key);metadata.total-=stored;
  }
  headers.set('x-media-saved',String(Date.now()));
  await cache.put(url,new Response(bytes,{status:200,headers}));
  sizes.delete(url);sizes.set(url,size);metadata.total+=size-old;
  return true;
 });
 return writes;
}
const canStore=response=>response.status===200&&response.type!=='opaque'&&
 !/no-store|private/i.test(response.headers.get('cache-control')||'')&&
 !/text\/html|application\/json/i.test(response.headers.get('content-type')||'')&&
 Number(response.headers.get('content-length'))<=MAX_FILE;

async function getMedia(request){
 const url=request.url;
 let cache,cached;
 try{
  cache=await caches.open(CACHE);cached=await cache.match(url);
  if(cached&&Date.now()-Number(cached.headers.get('x-media-saved'))<TTL)return {response:cached,hit:true};
 }catch{cache=null;}
 const headers=new Headers(request.headers);
 for(const k of ['range','if-range','x-zhuyin-prepare'])headers.delete(k);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),request.headers.has('X-Zhuyin-Prepare')?45000:20000);
 try{
  const response=await publicResponse(url,headers,controller.signal);
  if(!response.ok&&cached)return {response:cached};
  if(!cache||!canStore(response))return {response};
  // Stream ordinary playback without waiting for storage. Preparation and
  // range reads share a single full-body read and a single durable write.
  const bodyTimer=setTimeout(()=>controller.abort(),45000);
  const body=response.clone().arrayBuffer().finally(()=>clearTimeout(bodyTimer));
  const saved=body.then(bytes=>remember(cache,url,response,bytes)).catch(()=>false);
  return {response,body,saved};
 }catch(error){
  if(cached)return {response:cached};
  throw error;
 }finally{clearTimeout(timer);}
}
function sharedMedia(request){
 const key=request.url;
 if(!inflight.has(key)){
  const pending=getMedia(request);
  inflight.set(key,pending);
  const release=()=>{if(inflight.get(key)===pending)inflight.delete(key);};
  pending.then(media=>media.saved).then(release,release);
 }
 return inflight.get(key);
}
async function load(request,event){
 const range=request.headers.get('range');
 const match=range&&/^bytes=(\d*)-(\d*)$/.exec(range);
 if(range&&(!match||(!match[1]&&!match[2])))return fetch(request);
 const media=await sharedMedia(request),{response,saved}=media;
 if(saved)event.waitUntil(saved);
 // This marker is only used by our own downloader. Avoid transferring the
 // entire stored file back to the main thread merely to discard it.
 if(!range&&request.headers.get('X-Zhuyin-Prepare')==='1'&&(media.hit||await saved)){
  return new Response(null,{status:204,headers:{'X-Zhuyin-Saved':'1'}});
 }
 if(!range||response.status!==200)return response.clone();
 const body=await (media.body??=response.clone().arrayBuffer());
 const length=body.byteLength;
 const start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
 const end=match[1]&&match[2]?Math.min(Number(match[2]),length-1):length-1;
 if(start>end||start>=length)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
 const h=new Headers(response.headers);
 h.set('Content-Range','bytes '+start+'-'+end+'/'+length);h.set('Content-Length',String(end-start+1));
 h.set('Accept-Ranges','bytes');h.delete('Content-Encoding');
 return new Response(body.slice(start,end+1),{status:206,headers:h});
}
self.addEventListener('fetch',event=>{
 const {request}=event;
 if(request.method!=='GET'||request.headers.has('Authorization')||request.mode==='navigate')return;
 if(!publicMedia(request.url,base)&&!signedFile(request.url))return;
 event.respondWith(load(request,event).catch(()=>new Response('Media unavailable',{status:503})));
});
