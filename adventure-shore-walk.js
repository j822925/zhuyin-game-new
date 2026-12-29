import {LAMPS} from './adventure-baisha-lamps.js';
import {advanceWalkPhase} from './adventure-animation.js';
import {drawPartyMember,partyWalkFrame} from './adventure-party-art.js';
import {createFootTrail} from './adventure-travel-party.js';
import {mountShopkeeper} from './adventure-baisha-shopkeeper.js';
import {insideShape} from './adventure-baisha-drinks.js';
import {initialMapZoom,paintedView,missionFraming} from './adventure-baisha-viewport.js';

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const xyDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const button=(name,cls,action)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=name;b.onclick=action;return b;};
function fogLayer(w,h,visibility){
 const sheet=document.createElement('canvas');sheet.width=480;sheet.height=Math.round(480*h/w);
 const ctx=sheet.getContext('2d'),im=ctx.createImageData(sheet.width,sheet.height),data=im.data;
 for(let j=0;j<sheet.height;j++)for(let i=0;i<sheet.width;i++){
  const x=(i+.5)*w/sheet.width,y=(j+.5)*h/sheet.height;
  const n=Math.sin(x*.034+y*.017+Math.sin(y*.024)*2.4)*.44+Math.cos(y*.054-x*.019)*.22+Math.sin(x*.013-y*.02)*.31;
  const v=visibility(x,y),alpha=clamp((.99-v+n*.085)*1.28,0,1),t=4*n+3*Math.sin((x+y)*.012);
  const k=(j*sheet.width+i)*4;data[k]=240+t;data[k+1]=245+t;data[k+2]=246+t;data[k+3]=Math.round(255*alpha);
 }
 ctx.putImageData(im,0,0);return sheet;
}

// Turn only toward actual travel. A diagonal request may slide along just
// one wall, or be stopped completely by two blocked edges.
export function travelFacing(before,after,facing){
 const dx=after[0]-before[0],dy=after[1]-before[1];
 if(Math.hypot(dx,dy)<.0001)return facing;
 return Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?0:2;
}
export function slideFoot(foot,dx,dy,distance,allowed){
 const mag=Math.hypot(dx,dy);if(!mag||distance<=0)return false;
 const x=foot[0]+dx/mag*distance,y=foot[1]+dy/mag*distance;
 if(allowed(x,y)){foot[0]=x;foot[1]=y;}
 else if(dx&&allowed(x,foot[1]))foot[0]=x;
 else if(dy&&allowed(foot[0],y))foot[1]=y;
 else return false;
 return true;
}
export function mountWalk(host,scene,api){
 const world=document.createElement('div');world.className='bs-world bs-walk';world.tabIndex=0;world.setAttribute('aria-label',scene.name+'，點地或用方向鍵走動');
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
 const bar=document.createElement('div');bar.className='bs-map-controls';
 const meters=document.createElement('output');meters.className='bs-zoom-number';
 const toast=document.createElement('output');toast.className='bs-field-note';toast.setAttribute('aria-live','polite');
 host.append(world);world.append(canvas,bar,toast);
 const ctx=canvas.getContext('2d'),land=new Image();land.src=scene.image;
 land.onerror=()=>say('地圖暫時讀不到，請再進入一次。');
 const fog=scene.visibility?fogLayer(scene.w,scene.h,scene.visibility):null;
 // Shore and mission coordinates are art pixels on both axes.
 const stride=scene.speed*Math.PI/4;
 const held=new Set(),touches=new Map(),trail=createFootTrail(stride,1),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const previous=api.memory[scene.id]||{},saved=previous.foot;
 const foot=saved&&scene.ok(...saved)?saved.slice():scene.spawn.slice();
 let zoom=clamp(previous.zoom||scene.zoom,1,4),facing=0,phase=0,path=[],target=null,frame=0,dead=false,last=0;
 let boxW=1,boxH=1,scale=1,left=0,top=0,tap=null,pinch=null,quietUntil=0,hot=null,fitDefault=!previous.zoom;
 const pins=scene.pins.map(p=>{
  let press=null,handled=-Infinity;
  const b=button(p.icon,'bs-site',e=>{if(!e.detail||performance.now()-handled>450)choose(p);});
  b.setAttribute('aria-label',p.name);b.title=p.name;b.toggleAttribute('data-enter',!!p.enter);b.toggleAttribute('data-waypoint',!!p.waypoint);
  b.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;press=[e.pointerId,e.clientX,e.clientY];b.setPointerCapture(e.pointerId);};
  b.onpointercancel=()=>{press=null;};
  b.onpointerup=e=>{if(!press||press[0]!==e.pointerId)return;const [,x,y]=press;press=null;
   if(performance.now()<suppressUntil||Math.hypot(x-e.clientX,y-e.clientY)>14)return;
   e.preventDefault();handled=performance.now();choose(p);
  };
  const label=document.createElement('small');label.textContent=p.name;b.append(label);world.append(b);
  let picture;if(p.sprite){b.dataset.postFoe=scene.id;b.style.setProperty("--post-light",LAMPS[scene.id].hue);picture=new Image();picture.src=p.sprite;}return {...p,button:b,picture};
 });
 const counter=scene.keeper&&pins.find(p=>p.id==='counter');
 const waypoints=pins.filter(p=>p.waypoint);
 const foe=pins.find(p=>p.picture);
 let listed=[],hideRoads;
 if(scene.id==='shore'){
  const nav=document.createElement('nav'),list=document.createElement('div');
  nav.className='bs-road-list';nav.setAttribute('aria-label','已開放的月沙島路口');list.hidden=true;
  const roads=pins.filter(p=>p.enter&&!p.star&&(!scene.visibility||scene.visibility(...p.xy)>.46));
  const expand=open=>{list.hidden=!open;toggle.setAttribute('aria-expanded',String(open));};
  listed=roads.map(p=>p.id);hideRoads=()=>expand(false);
  const toggle=button('路口 ▾','',()=>expand(list.hidden));
  toggle.setAttribute('aria-expanded','false');nav.append(toggle);world.append(nav);
  if(api.resume||api.guide){
   const next=button(api.resume?'繼續挑戰':'下一步','bs-next',()=>{
    expand(false);clear();
    if(api.resume)api.resume.start();else api.guide(listed);
   });
   if(api.resume)next.setAttribute('aria-label','繼續挑戰'+api.resume.name);
   nav.append(next);
  }
  nav.append(list);
  for(const p of roads){
   const link=button(p.name,'',()=>{expand(false);choose(p);});
   if(p.status){
    const badge=document.createElement('small');badge.textContent=p.status;
    badge.classList.toggle('pending',['接著打','找妖怪','幫忙'].includes(p.status));link.append(badge);
   }
   link.setAttribute('aria-label','路口：'+p.name);list.append(link);
  }
  nav.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();expand(false);toggle.focus();return;}
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||(!list.contains(e.target)&&e.target!==toggle))return;
   e.preventDefault();e.stopPropagation();expand(true);
   const items=Array.from(list.children),at=items.indexOf(e.target);
   const index=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?at+1:at<0?items.length-1:at-1;
   items[clamp(index,0,items.length-1)]?.focus();
  });
  // Scroll the list independently, including while the pointer is over a route button.
  nav.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  world.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))expand(false);},true);
 }
 api.setupBook?.(listed,()=>{clear();held.clear();tap=null;hideRoads?.();});
 const placeKeeper=counter?mountShopkeeper(world,()=>go(counter.xy,counter)):null;
 function say(message){toast.textContent=message;quietUntil=performance.now()+2400;}
 function setZoom(n){zoom=clamp(n,1,4);meters.value=Math.round(zoom*100)+'%';out.disabled=zoom<=1;closer.disabled=zoom>=4;}
 const out=button('−','',()=>setZoom(zoom/1.35)),closer=button('＋','',()=>setZoom(zoom*1.35));
 out.setAttribute('aria-label','縮小地圖');closer.setAttribute('aria-label','放大地圖');bar.append(out,meters,closer);
 if(fitDefault&&world.clientWidth>1&&world.clientHeight>1){
  zoom=initialMapZoom(world.clientWidth,world.clientHeight,scene.w,scene.h,scene.zoom);fitDefault=false;
 }
 setZoom(zoom);
 function clear(){path=[];target=null;}
 function choose(p){if(dead)return;if(p.enter){clear();api.onArrive(p.id);}else go(p.xy,p);}
 function go(dest,pin){
  if(dead)return;
  world.focus({preventScroll:true});
  if(pin&&xyDistance(foot,dest)<scene.reach){clear();api.onArrive(pin.id);return;}
  const route=scene.path(...foot,...dest);
  if(!route.length){clear();say(scene.blockedHint||'這裡走不過去，沿旁邊的空地找找看。');return;}
  path=route;target=pin||null;
 }
 function finish(){if(target){const current=target;clear();api.onArrive(current.id);}}
 const allowed=(x,y)=>scene.ok(x,y);
 function blocked(){clear();say(scene.blockedHint||'前面有東西，點旁邊的空地試試。');}
 function tick(t){
  if(dead)return;
  const dt=Math.min(.06,(t-(last||t))/1000);last=t;
  const kx=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft')),ky=Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'));
  const before=foot.slice();
  let distance=dt*scene.speed;
  if(kx||ky)slideFoot(foot,kx,ky,distance,allowed);
  else while(distance>0&&path.length){
   const [x,y]=path[0],dx=x-foot[0],dy=y-foot[1],len=Math.hypot(dx,dy);
   if(len<=distance){
    if(!allowed(x,y)){blocked();break;}
    foot[0]=x;foot[1]=y;distance-=len;path.shift();if(!path.length)finish();
   }else{
    if(!slideFoot(foot,dx,dy,distance,allowed))blocked();
    distance=0;
   }
  }
  if(dead)return;
  facing=travelFacing(before,foot,facing);
  const walked=xyDistance(before,foot),moving=walked>.0001&&!reduced;
  phase=moving?advanceWalkPhase(phase,walked,stride):0;
  boxW=world.clientWidth||1;boxH=world.clientHeight||1;const dpi=Math.min(2,devicePixelRatio||1);
  const w=Math.round(boxW*dpi),h=Math.round(boxH*dpi);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  if(fitDefault&&boxW>1&&boxH>1){fitDefault=false;setZoom(initialMapZoom(boxW,boxH,scene.w,scene.h,scene.zoom));}
  const {actor,anchor}=scene.id==='shore'?{actor:scene.actor,anchor:.5}:missionFraming(boxW,boxH,scene.w,scene.h,zoom,scene.actor,foot[1],foe?.xy[1]);
  ({scale,left,top}=paintedView(boxW,boxH,scene.w,scene.h,zoom,...foot,anchor));
  placeKeeper?.(left,top,scale,boxW,boxH);
  if(api.onView)api.onView((foot[0]-left)*scale,(foot[1]-top)*scale,actor*scale);
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(dpi*scale,0,0,dpi*scale,-left*dpi*scale,-top*dpi*scale);
  if(land.complete&&land.naturalWidth)ctx.drawImage(land,0,0,scene.w,scene.h);
  else{ctx.fillStyle='#adc8bd';ctx.fillRect(0,0,scene.w,scene.h);}
  hot=null;
  const walkers=[{y:foot[1],draw:()=>api.paintHero(ctx,{x:foot[0],y:foot[1],height:actor,direction:facing,phase,walking:moving})}];
  const party=api.party?.members||[];
  if(party.length){const allyHeight=actor*.93;for(const p of trail.follow(scene.id,{x:foot[0],y:foot[1]},facing,actor*.57,party,q=>scene.ok(q.x,q.y))){
   const frame=partyWalkFrame(p,reduced);
   walkers.push({y:p.y,draw:()=>drawPartyMember(ctx,p.id,p.x,p.y,allyHeight,frame)});
  }}
  for(const pin of pins){
   const [x,y]=pin.xy,dist=xyDistance(foot,pin.xy),px=(x-left)*scale,py=(y-top)*scale;
   const charted=pin.enter&&!pin.star&&scene.id==='shore'&&(!scene.visibility||scene.visibility(x,y)>.46);
   const onMap=px>=10&&py>=18&&px<=boxW-10&&py<=boxH-5;
   const pinTop=py-(pin.picture?actor*1.62*scale:4);
   const headroom=px>boxW-190?156:px<185?100:57;
   const guide=pin.waypoint&&(!onMap||pinTop<headroom||px<58||px>boxW-64||py>boxH-38);
   const visible=(charted||pin.hit||dist<=scene.discover||pin.waypoint)&&onMap||guide;
   pin.button.hidden=!visible;
   if(visible){
     const near=dist<=scene.reach;
     // Both ends of the return trip put the player exactly on an exit.
     const exit=pin.id==='s0'||pin.id==='exit';
     const offset=exit?clamp(53+actor*scale*.42,68,126):Math.min(72,actor*scale*.8);
     const side=near&&!pin.picture&&(!pin.enter||exit)?(pin.id==='s0'?-offset:offset):0;
    if(guide){
     const dx=px-boxW/2,dy=py-boxH/2;
     pin.button.dataset.arrow=Math.abs(dx/boxW)>Math.abs(dy/boxH)?(dx<0?'←':'→'):(dy<0?'↑':'↓');
     pin.button.style.left=clamp(waypoints.length>1?boxW*(.32+.36*waypoints.indexOf(pin)):px,70,boxW-70)+'px';
     pin.button.style.top=(dy>0?boxH-46:Math.min(boxH*.5,148))+'px';
    }else{
     delete pin.button.dataset.arrow;
     const margin=exit?58:36;
     pin.button.style.left=clamp(px+side,margin,boxW-margin)+'px';pin.button.style.top=Math.max(46,pinTop)+'px';
    }
    pin.button.classList.toggle('near',dist<=scene.reach);
    if(dist<=scene.reach&&(!hot||dist<xyDistance(foot,hot.xy)))hot=pin;
   }
   pin.bounds=null;
   if((visible||dist<=scene.discover)&&pin.picture?.complete&&pin.picture.naturalWidth)walkers.push({y,draw:()=>{
    const size=actor*1.62,ratio=pin.picture.naturalWidth/pin.picture.naturalHeight;
    const bob=reduced?0:Math.sin(t*.002)*1.5,w=size*ratio;
    pin.bounds={left:x-w/2,right:x+w/2,top:y-size+bob,bottom:y+bob};
    ctx.save();ctx.shadowColor=LAMPS[scene.id].hue;ctx.shadowBlur=13;ctx.drawImage(pin.picture,pin.bounds.left,pin.bounds.top,w,size);ctx.restore();
   }});
  }
  for(const thing of walkers.sort((a,b)=>a.y-b.y))thing.draw();
  if(fog){
   const dx=reduced?0:2*Math.sin(t*.00019),dy=reduced?0:1.5*Math.sin(t*.00013);
   ctx.drawImage(fog,dx-3,dy-3,scene.w+6,scene.h+6);
  }
  if(t>quietUntil){
   const msg=hot&&!['s0','exit'].includes(hot.id)?'點「'+hot.name+'」或按空白鍵':scene.hint;
   if(toast.textContent!==msg)toast.textContent=msg;
  }
  frame=requestAnimationFrame(tick);
 }
 function key(e){
  if(e.key.startsWith('Arrow')){e.preventDefault();e.stopPropagation();held.add(e.key);clear();}
  else if((e.key===' '||e.key==='Enter')&&hot&&e.target===world&&!e.repeat){e.preventDefault();api.onArrive(hot.id);}
 }
 const pointer=e=>[e.clientX,e.clientY],spread=()=>{const [a,b]=[...touches.values()];return xyDistance(a,b);};
 const contact=new Map();let suppressUntil=0;
 world.addEventListener('pointerdown',e=>{
  // Ignore the synthetic click after a drag, but never discard a fresh tap.
  if(!contact.size)suppressUntil=0;
  contact.set(e.pointerId,pointer(e));
  if(contact.size>1){for(const f of contact.values())f.blocked=true;tap=null;suppressUntil=performance.now()+420;}
 },true);
 world.addEventListener('pointermove',e=>{const from=contact.get(e.pointerId);if(from&&(contact.size>1||xyDistance(from,pointer(e))>14)){from.blocked=true;tap=null;suppressUntil=performance.now()+420;}},true);
 for(const key of ['pointerup','pointercancel'])world.addEventListener(key,e=>{if(contact.size>1||contact.get(e.pointerId)?.blocked)suppressUntil=performance.now()+420;contact.delete(e.pointerId);},true);
 world.addEventListener('click',e=>{if(e.detail&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
 canvas.onpointerdown=e=>{e.preventDefault();world.focus({preventScroll:true});touches.set(e.pointerId,pointer(e));canvas.setPointerCapture(e.pointerId);
  if(touches.size===1)tap=pointer(e);else if(touches.size===2){pinch={base:Math.max(1,spread()),zoom};tap=null;}
 };
 canvas.onpointermove=e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,pointer(e));if(pinch&&touches.size===2)setZoom(pinch.zoom*spread()/pinch.base);};
 canvas.onpointerup=e=>{if(!touches.has(e.pointerId))return;const end=pointer(e);touches.delete(e.pointerId);
  if(tap&&performance.now()>=suppressUntil&&xyDistance(tap,end)<15){const box=canvas.getBoundingClientRect(),sx=end[0]-box.left,sy=end[1]-box.top;
   const x=left+sx/scale,y=top+sy/scale;
   let entry=null,best=Infinity;
   for(const p of pins){
    // Tapping the painted enemy must walk to its feet, not to blocked ground behind it.
    const r=p.bounds;
    if(r&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){entry=p;break;}
    if(!p.enter&&!p.star)continue;
    if(p.hit&&insideShape(x,y,p.hit)){entry=p;break;}
    if(p.button.hidden)continue;
    const dx=sx-(p.xy[0]-left)*scale,dy=sy-(p.xy[1]-top)*scale;
    const score=(dx/Math.min(54,Math.max(32,scene.actor*scale*.65)))**2+(dy/(dy<0?65:31))**2;
    if(score<=1&&score<best){entry=p;best=score;}
   }
   if(entry)choose(entry);else go([x,y]);
  }
  if(touches.size<2)pinch=null;tap=null;
 };
 const interrupt=e=>{
  if(!touches.delete(e.pointerId)&&!contact.has(e.pointerId))return;
  contact.delete(e.pointerId);pinch=null;tap=null;
 };
 canvas.onpointercancel=interrupt;
 world.addEventListener('lostpointercapture',interrupt,true);
 const resetInput=()=>{held.clear();touches.clear();contact.clear();pinch=null;tap=null;suppressUntil=0;last=0;};
 window.addEventListener('blur',resetInput);
 world.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-clamp(e.deltaY,-100,100)*.0025));},{passive:false});
 world.addEventListener('keydown',key);world.addEventListener('keyup',e=>held.delete(e.key));
 world.addEventListener('focusout',()=>held.clear());world.focus({preventScroll:true});frame=requestAnimationFrame(tick);
 return ()=>{dead=true;window.removeEventListener('blur',resetInput);api.memory[scene.id]={foot:foot.slice(),zoom};cancelAnimationFrame(frame);world.remove();};
}
