// The release loader sets this marker only after authenticated trial selection.
export function heroDetailEnabled(actor, student=globalThis.ForestStudent, release=globalThis.document?.documentElement?.dataset?.adventureRelease) {
 return actor?.kind==='hero' && student?.heroCombatHD===true && release==='baisha-v1';
}
export function heroCanvasPixels(cssSide, density=1) {
 return Math.min(896,Math.max(360,Math.ceil(cssSide*Math.min(2,Math.max(1,density||1))/32)*32));
}
const detailRoot='assets/hero-battle-detail-v1/';
const active=new Map();
const lastKey=(id,skin)=>id+'/'+skin;
async function loadLook(id,skin){
 const key=lastKey(id,skin);
 if(!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(key))return null;
 const {heroRects}=await import(new URL(detailRoot+'frames.js',document.baseURI).href);
 const rects=heroRects[key];if(!rects)return null;
 const image=new Image();image.src=new URL(detailRoot+key+'.webp',document.baseURI).href;
 await image.decode();return {image,rects};
}
export function loadHeroDetail(id,skin){
 const key=lastKey(id,skin);
 if(active.has(key)){const job=active.get(key);active.delete(key);active.set(key,job);return job;}
 const job=loadLook(id,skin).catch(()=>{if(active.get(key)===job)active.delete(key);return null;});
 active.set(key,job);while(active.size>3)active.delete(active.keys().next().value);return job;
}
// Keep the game's original pivots, timing, staff origin and effects. Only the
// registered source rectangle changes. This adapter never patches a shared canvas.
export function detailContext(ctx,standard,detail){
 const methods=new Map();
 const drawImage=(img,...args)=>{
  const rect=img===standard&&args.length===8&&detail.rects[args.slice(0,4).join(',')];
  if(rect)return ctx.drawImage(detail.image,...rect,...args.slice(4));
  return ctx.drawImage(img,...args);
 };
 return new Proxy(ctx,{get(target,k){if(k==='drawImage')return drawImage;
   const val=Reflect.get(target,k,target);if(typeof val!=='function')return val;
   if(!methods.has(k))methods.set(k,val.bind(target));return methods.get(k);},
  set(target,k,val){return Reflect.set(target,k,val,target);}});
}
