// A stalled image must not hold the navigation lock. Share only this attempt,
// so a second tap can start over after an interrupted request.
const pending=new WeakMap();
export function decodeSceneImage(image,timeoutMs=15000){
 const src=image.src;
 const prior=pending.get(image);
 if(prior&&prior.src===src)return prior.job;
 let timer,detach;
 const ready=typeof image.decode==='function'
  ?Promise.resolve().then(()=>image.decode())
  :new Promise((resolve,reject)=>{
    if(image.complete){if(image.naturalWidth)resolve();else reject(Error('image_error'));return;}
    const failed=()=>reject(Error('image_error'));
    image.addEventListener('load',resolve);
    image.addEventListener('error',failed);
    detach=()=>{image.removeEventListener('load',resolve);image.removeEventListener('error',failed);};
   });
 const timeout=new Promise((_,reject)=>{
  timer=setTimeout(()=>{
   reject(Error('image_timeout'));
   if(image.src===src)image.removeAttribute?.('src');
  },timeoutMs);
 });
 const job=Promise.race([ready,timeout]).then(()=>{
  if(image.src!==src||image.naturalWidth===0)throw Error('image_changed');
 }).finally(()=>{
  clearTimeout(timer);
  detach?.();
  if(pending.get(image)?.job===job)pending.delete(image);
 });
 pending.set(image,{src,job});
 return job;
}
