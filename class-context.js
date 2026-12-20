// Class is explicit in each URL. Never reuse the last class visited on a device.
export const currentClass=typeof location==='undefined'?'main':new URL(location.href).searchParams.get('class')||'main';
export const classStorageKey=key=>currentClass==='main'?key:key+':class:'+currentClass;
export function classUrl(value,base=globalThis.location?.href||'https://example.test/'){
 const url=new URL(value,base);if(currentClass!=='main'||new URL(globalThis.location?.href||base).searchParams.has('class'))url.searchParams.set('class',currentClass);return url.href;
}
if(typeof document!=='undefined'){
 function start(){
  if(document.documentElement.dataset.classContextReady===currentClass)return;
  document.documentElement.dataset.classContextReady=currentClass;
  const base=new URL('.',location.href);
  function link(a){
   if(!a?.href||a.hasAttribute('download'))return;
   const u=new URL(a.href,location.href);
   if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
   if(!u.pathname.endsWith('/')&&!u.pathname.endsWith('.html'))return;
   const value=classUrl(u);if(a.href!==value)a.href=value;
  }
  // A newly inserted link can be tapped before the observer runs.
  document.addEventListener('click',e=>link(e.target.closest?.('a[href]')),true);
  for(const a of document.querySelectorAll('a[href]'))link(a);
  new MutationObserver(records=>{
   for(const record of records){
    if(record.type==='attributes'){
     if(record.target.localName==='a')link(record.target);
     continue;
    }
    for(const node of record.addedNodes){
     if(node.nodeType!==1||!node.isConnected)continue;
     if(node.localName==='a')link(node);
     if(node.childElementCount)for(const a of node.querySelectorAll('a[href]'))link(a);
    }
   }
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  if(currentClass==='main')return;
  const manifest=document.querySelector('link[rel=manifest]');if(manifest&&currentClass==='grade2'&&!new URL(manifest.href).pathname.endsWith('/manifest-grade2.webmanifest'))manifest.href=new URL('manifest-grade2.webmanifest?v=20261023-exam1',import.meta.url).href;
  const banner=document.createElement('div');banner.id='class-banner';banner.setAttribute('role','status');banner.style.cssText='text-align:center;padding:8px;background:#e3eed7;color:#285548;font-weight:bold';banner.textContent='🏫 正在確認班級…';document.body.prepend(banner);
  const endpoint=location.hostname==='127.0.0.1'?location.origin:'https://zhuyin-api.j822925.workers.dev';
  fetch(classUrl(endpoint+'/class-info'),{cache:'no-store'}).then(r=>r.json()).then(out=>{if(!out.class)throw Error();banner.textContent='🏫 '+out.class.name+'・池東注音探險島';document.title=out.class.name+'｜'+document.title;const title=document.querySelector('meta[name=apple-mobile-web-app-title]');if(title)title.content=out.class.name+'注音';}).catch(()=>{banner.textContent='⚠ 找不到這個班級，請使用老師提供的遊戲網址。';});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
