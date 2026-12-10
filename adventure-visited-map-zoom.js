const minZoom=1,maxZoom=2.5,step=1.25,dragThreshold=6;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

// surface contains both the illustration and its percentage-positioned markers.
export function createVisitedMapZoom(viewport,surface,{plus,minus,reset:resetButton}){
 const events=new AbortController(),pointers=new Map();
 let scale=1,shiftX=0,shiftY=0,moved=false,blockClickUntil=0,pinch=null;
 const listen=(target,type,handler,extra={})=>target.addEventListener(type,handler,{...extra,signal:events.signal});
 const center=()=>({x:viewport.clientWidth/2,y:viewport.clientHeight/2});
 function geometry(){
  const frame=viewport.getBoundingClientRect(),map=surface.getBoundingClientRect();
  const left=map.left-frame.left-viewport.clientLeft,top=map.top-frame.top-viewport.clientTop;
  return {left,top,baseX:left-shiftX,baseY:top-shiftY,width:map.width/scale,height:map.height/scale};
 }
 function contain(start,extent,space){
  return extent<=space?(space-extent)/2:clamp(start,space-extent,0);
 }
 function paint(map,next,left,top){
  if(!map.width||!map.height)return;
  shiftX=contain(left,map.width*next,viewport.clientWidth)-map.baseX;
  shiftY=contain(top,map.height*next,viewport.clientHeight)-map.baseY;
  scale=next;
  surface.style.transform='translate('+shiftX+'px,'+shiftY+'px) scale('+scale+')';
  viewport.style.setProperty('--atlas-inverse-zoom',String(1/scale));
  viewport.dataset.overview=String(scale===minZoom);
  plus.disabled=scale>=maxZoom;minus.disabled=scale<=minZoom;
 }
 function zoom(next,from=center(),to=from){
  const map=geometry();
  next=clamp(next,minZoom,maxZoom);
  paint(map,next,to.x-(from.x-map.left)*next/scale,to.y-(from.y-map.top)*next/scale);
 }
 function pan(dx,dy){
  const map=geometry();
  paint(map,scale,map.left+dx,map.top+dy);
 }
 function reset(){
  pointers.clear();moved=false;blockClickUntil=0;pinch=null;
  paint(geometry(),minZoom,0,0);
 }
 function point(e){
  const rect=viewport.getBoundingClientRect();
  return {x:e.clientX-rect.left-viewport.clientLeft,y:e.clientY-rect.top-viewport.clientTop};
 }
 function pair(){
  const [a,b]=pointers.values();
  return {center:midpoint(a.last,b.last),distance:distance(a.last,b.last)};
 }
 function startPinch(){
  const map=geometry(),{center,distance}=pair();
  return {distance,scale,anchorX:(center.x-map.left)/scale,anchorY:(center.y-map.top)/scale};
 }
 viewport.style.touchAction='none';viewport.style.userSelect='none';viewport.style.webkitTouchCallout='none';
 surface.style.transformOrigin='0 0';
 if(viewport.tabIndex<0)viewport.tabIndex=0;
 listen(viewport,'dragstart',e=>e.preventDefault());
 listen(viewport,'pointerdown',e=>{
  if(e.button!==0)return;
  if(!pointers.size){moved=false;blockClickUntil=0;}
  const last=point(e),marker=e.target.closest('button');
  pointers.set(e.pointerId,{start:last,last,marker});
  if(pointers.size===2){moved=true;pinch=startPinch();}
  // Keep tracking when the pointer slides past the edge of the map.
  if(e.target instanceof Element)e.target.setPointerCapture(e.pointerId);
 });
 listen(viewport,'pointermove',e=>{
  const finger=pointers.get(e.pointerId);
  if(!finger)return;
  const prev=finger.last;
  finger.last=point(e);
  if(pinch){
   const current=pair();
   if(pinch.distance===0){pinch=startPinch();return;}
   const next=clamp(pinch.scale*current.distance/pinch.distance,minZoom,maxZoom);
   paint(geometry(),next,current.center.x-pinch.anchorX*next,current.center.y-pinch.anchorY*next);
  }else{
   if(!moved&&distance(finger.start,finger.last)<dragThreshold)return;
   const from=moved?prev:finger.start;
   moved=true;pan(finger.last.x-from.x,finger.last.y-from.y);
  }
 },{passive:true});
 function finish(e){
  const finger=pointers.get(e.pointerId);
  if(!finger)return;
  pointers.delete(e.pointerId);
  pinch=pointers.size>=2?startPinch():null;
  if(e.type==='pointerup'&&distance(finger.start,point(e))>=dragThreshold)moved=true;
  if(e.pointerType==='touch'&&!moved&&e.type==='pointerup'&&finger.marker){
   // Browsers can omit the native click on the first tap after a pinch.
   // Activate on release, then discard any delayed compatibility click.
   blockClickUntil=performance.now()+550;
   if(document.elementFromPoint(e.clientX,e.clientY)?.closest('button')===finger.marker)finger.marker.click();
   return;
  }
  if(moved||e.type!=='pointerup')blockClickUntil=performance.now()+550;
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(viewport,type,finish);
 listen(viewport,'click',e=>{
  if(e.detail>0&&(pointers.size&&moved||performance.now()<blockClickUntil)){
   e.preventDefault();e.stopImmediatePropagation();
  }
 },{capture:true});
 listen(viewport,'wheel',e=>{
  if(!e.ctrlKey)return;
  e.preventDefault();zoom(scale*Math.exp(-clamp(e.deltaY,-80,80)*.01),point(e));
 },{passive:false});
 listen(plus,'click',()=>zoom(scale*step));listen(minus,'click',()=>zoom(scale/step));listen(resetButton,'click',reset);
 const directions={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]};
 listen(viewport,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='+'||e.key==='=')zoom(scale*step);
  else if(e.key==='-')zoom(scale/step);
  else if(e.key==='0'||e.key==='Home')reset();
  else if(Object.hasOwn(directions,e.key))pan(...directions[e.key]);
  else return;
  e.preventDefault();e.stopPropagation();
 });
 listen(viewport,'focusin',e=>{
  const marker=e.target.closest('button');
  if(!marker||!marker.matches(':focus-visible'))return;
  const a=viewport.getBoundingClientRect(),b=marker.getBoundingClientRect(),margin=4;
  const dx=Math.max(0,a.left+margin-b.left)+Math.min(0,a.right-margin-b.right);
  const dy=Math.max(0,a.top+margin-b.top)+Math.min(0,a.bottom-margin-b.bottom);
  if(dx||dy)pan(dx,dy);
 });
 const observer=new ResizeObserver(()=>pan(0,0));observer.observe(viewport);observer.observe(surface);
 reset();
 return {reset,destroy(){events.abort();observer.disconnect();pointers.clear();}};
}
