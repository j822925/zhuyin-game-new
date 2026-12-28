import {drawClock,words} from './clock-face.js?v=20261223-clock1';
export const timeTitles=['整點和半點','一刻和三刻','五分五分數','一分一分數','再過幾分鐘'];
export function timeOptions(select,any=false){
 if(any)select.add(new Option('不限難度',''));
 for(const [i,title] of timeTitles.entries())select.add(new Option(title,i));
}
export function showClock(host,q,answers){
 const {start,isDigital,add}=q.clock;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=600;
 canvas.setAttribute('aria-label','題目鐘面');
 canvas.style.cssText='display:block;width:min(30dvh,60vw,275px);max-width:100%;margin:4px auto';
 drawClock(canvas,start);
 const caption=document.createElement('strong');
 caption.textContent=add?'再過 '+add+' 分鐘，是幾點？':'現在是幾點？';
 caption.style.cssText='display:block;text-align:center;color:#254c47;font-size:clamp(18px,3vh,26px)';
 host.replaceChildren(caption,canvas);
 if(!isDigital)for(const b of answers.children){
  const [h,m]=b.dataset.value.split(':').map(Number);
  b.textContent=words(h*60+m).replace(/整$/,'');
  b.setAttribute('aria-label',b.textContent);
 }
}
