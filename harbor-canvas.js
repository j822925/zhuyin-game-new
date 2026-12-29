import {EDGE,SPAWN,point,xy,land,buildable,walkPath,isDecoration} from './harbor-model.js';
import {X,Y,Z,noise,gradient,diamond,oval,poly,paintBlock} from './harbor-tiles.js';
import {sea,star,boat} from './harbor-art.js';
import {loadWalker,drawWalker} from './adventure-characters.js';
const SIDE=EDGE-1,C=SIDE/2;
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const here=v=>v?.length-(isDecoration(v?.at(-1))?1:0)||0;
const rotate=([x,y],n)=>[[x,y],[SIDE-y,x],[SIDE-x,SIDE-y],[y,SIDE-x]][n];
const project=([x,y])=>[(x-y)*X,(x+y-SIDE)*Y];
export function place(i,turn=0){return project(rotate(xy(i),turn));}
export function cellOrder(turn){
 return Array.from({length:EDGE*EDGE},(_,i)=>i).filter(land).map(i=>[i,...place(i,turn)]).sort((a,b)=>a[2]-b[2]||a[1]-b[1]);
}
// Reverse the exact paint order, including the side of a tower. A second
// tap on a roof therefore edits the same column as a tap on the door.
export function pick(order,cells,x,y,topView=false){
 for(let j=order.length-1;j>=0;j--){
  const [i,u,v]=order[j],row=cells[i]||'',dx=Math.abs(x-u);
  if(dx>X+.25)continue;
  const edge=Y*(1-dx/X),dz=topView?0:here(row)*Z;
  if(y>=v-edge-dz-.18&&y<=v+edge+.18)return i;
  if(!topView&&isDecoration(row.at(-1))){
   const k=row.at(-1),w=k==='h'?31:k==='c'?22:14,h=k==='h'?83:k==='c'?25:57;
   if(dx<=w&&y>v-dz-h&&y<v-dz)return i;
  }
 }
 return -1;
}
const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function blockIcons(){
 const images=new Map();
 return {
  draw(ctx,k,x,y){
   let tile=images.get(k);
   if(!tile){
    tile=canvasOf(160,266);const c=tile.getContext('2d');
    c.translate(80,156);c.scale(1.5,1.5);paintBlock(c,k);images.set(k,tile);
   }
   ctx.drawImage(tile,x-80/1.5,y-104,tile.width/1.5,tile.height/1.5);
  },
  dispose(){for(const im of images.values())im.width=im.height=1;images.clear();}
 };
}
// Keep small animation strips for this room, not decoded full player atlases per peer.
function cast(refresh){
 const sprites=new Map(),loading=new Set();
 let ended=false,queue=Promise.resolve();
 function get(id){
  if(sprites.has(id)||loading.has(id)||ended)return sprites.get(id);
  loading.add(id);
  queue=queue.then(async()=>{
   if(ended)return;
   let art;
   try{art=await loadWalker(id);}catch{return;}
   if(ended)return;
   const atlas=canvasOf(8*114,4*116),c=atlas.getContext('2d');c.imageSmoothingQuality='high';
   for(let row=0;row<4;row++)for(let col=0;col<8;col++){
    const x=col*114,y=row*116;c.save();c.beginPath();c.rect(x,y,114,116);c.clip();
    drawWalker(c,null,art,{x:x+57,y:y+107,height:92,direction:row,walking:col!==0,phase:(col-.75)*Math.PI*2/7,shadow:false});c.restore();
   }
   sprites.set(id,atlas);refresh();
  }).catch(()=>{});
 }
 return {get,dispose(){ended=true;for(const img of sprites.values())img.width=img.height=1;sprites.clear();}};
}
function shore(c,x,y){
 c.save();c.translate(x,y);
 poly(c,[-48,0,0,23,48,0,48,21,0,45,-48,21],'#dca65b');
 poly(c,[-48,0,0,23,48,0,48,14,0,38,-48,14],'#fac877');
 poly(c,[0,23,48,0,48,20,0,44],'#88573231');
 c.restore();
}
function grass(c,i,x,y,paths,focus){
 c.save();c.translate(x,y);const path=paths.has(i)||!buildable(i);
 const v=noise(i*28+43),col=path?v>.58?'#ffe9a9':'#ffe29b':v<.2?'#aada65':v<.7?'#b3df6c':'#b9e777';
 diamond(c,1.015,col,focus?'#54864967':path?'#e9bd6345':'#6da54242',1.45);
 if(path){
  oval(c,-12,3,3.5,1.9,'#dcb75b9e');oval(c,11,-5,2.5,1.5,'#d7a75f7d');
  if(v>.73)oval(c,17,4,6,3,'#fff1c9');
 }else if(v>.53){
  const u=v*56-42;
  poly(c,[u-6,-7,u,-3,u+4,-10,u+1,0,u-4,-1],'#69a7408c');
  if(v>.92)for(let j=0;j<3;j++)oval(c,-11+j*9,noise(i+j)*11,3,2,'#fff4bb');
 }
 c.restore();
}
const marker=(c,x,y,fill,edge,r=1)=>{
 c.save();c.translate(x,y);diamond(c,r,fill,edge,3.6);c.restore();
};
const signs={hi:'👋',heart:'💛',clap:'👏',star:'⭐'};
function cheer(c,x,y,k,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);
 oval(c,0,0,22,22,'#21687860');oval(c,0,-2,21,21,'#fffef3');
 poly(c,[-6,16,0,24,5,16],'#fffef3');
 c.font='24px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(signs[k]||'⭐',0,-1);c.restore();
}
function fireworks(c,elapsed,x,y,scale){
 if(elapsed>=1600)return;
 for(let i=0;i<42;i++){
  const t=elapsed/1600,ang=noise(i+18)*Math.PI*2,dist=(.35+noise(i*4))*(1-(1-t)**3)*145*scale;
  c.globalAlpha=Math.min(1,(1-t)*1.8);
  star(c,x+Math.cos(ang)*dist,y+Math.sin(ang)*dist+t*t*120*scale,(5+noise(i*9)*7)*scale,['#ffd24b','#ff6d80','#fffbe1','#72e7ff'][i%4]);
 }
 c.globalAlpha=1;
}
export function createScene(canvas,callback,initial={}){
 const ctx=canvas.getContext('2d',{alpha:false}),background=canvasOf(1,1),icons=blockIcons();
 let state=initial,turn=0,zoom=1,order=cellOrder(0),selected=-1,topView=false,panX=0,panY=0,fit=1;
 let cw=0,ch=0,dpr=1,rebuild=true,disposed=false,raf=0,last=0,celebration=-9999,spark=-9999,effect=null;
 const actors=new Map(),contacts=new Map(),sprites=cast(()=>render());
 const baseScale=()=>fit*zoom;
 const origin=()=>[cw*.5+panX,ch*.515+panY];
 function clampPan(){
  const s=baseScale();
  panX=clamp(panX,-s*X*13,s*X*13);panY=clamp(panY,-s*Y*13,s*(topView?14*Y:14*Y+9*Z));
 }
 function size(){
  if(disposed)return;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const was=fit;cw=Math.round(rect.width);ch=Math.round(rect.height);
  dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2050000/(cw*ch)));
  fit=Math.min(cw/(31*X),ch/(34*Y));
  if(was){panX*=fit/was;panY*=fit/was;}
  clampPan();
  background.width=canvas.width=Math.round(cw*dpr);background.height=canvas.height=Math.round(ch*dpr);
  render(true);
 }
 function transform(c){
  c.setTransform(dpr,0,0,dpr,0,0);c.translate(...origin());c.scale(baseScale(),baseScale());
 }
 function local(x,y){
  const [u,v]=origin();return [(x-u)/baseScale(),(y-v)/baseScale()];
 }
 function drawGround(){
  const c=background.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  sea(c,cw,ch,true);transform(c);c.lineJoin=c.lineCap='round';
  const {cells={},beacons=[]}=state,paths=new Set(beacons);
  for(const [,x,y] of order){
   c.save();c.translate(x,y+22);diamond(c,1.88,'#b4f5db55');diamond(c,1.43,'#e4fff099');c.restore();
  }
  for(const [,x,y] of order)shore(c,x,y);
  for(const [i,x,y] of order)grass(c,i,x,y,paths,state.tool!=='walk');
  const [pierX,pierY]=place(point(8,17),turn);
  const [u,v]=rotate([8,18.5],turn);
  const [sx,sy]=project([u,v]);
  for(let n=0;n<4;n++){
   const tx=pierX+(sx-pierX)*n*.48,ty=pierY+(sy-pierY)*n*.48;
   marker(c,tx,ty,'#db9e58','#a8703d',.84);marker(c,tx,ty-3,'#f0ba70','#ffdf89',.8);
  }
  boat(c,sx+(turn===0||turn===1?-62:62),sy+25,.77);
  const view=topView;
  c.imageSmoothingQuality='high';
  for(const [i,x,y] of order){
   const col=cells[i]||'';if(!col)continue;
   oval(c,x+6,y+4,44,19,'#46642438');
   if(view){
    c.save();c.translate(x,y);c.scale(.95,.37);
    const item=col.at(-1);icons.draw(c,item,0,isDecoration(item)?30:-19);c.restore();
    oval(c,x,y,13,13,'#213f51d5');c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='bold 19px sans-serif';c.fillText(col.length,x,y);continue;
   }
   for(let j=0;j<col.length;j++)icons.draw(c,col[j],x,y-Z*(j+(isDecoration(col[j])?0:1)));
  }
 }
 function frame(now){
  raf=0;if(disposed||!cw||document.hidden)return;
  if(now-last<26&&!rebuild){render();return;}
  last=now;
  if(rebuild){drawGround();rebuild=false;}
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(background,0,0);transform(ctx);
  const s=baseScale(),small=reduced();
  const {cells={},beacons=[],lit=[],me,peers=[],tool,material}=state;
  let again=false;
  if(selected>=0&&land(selected)){
   const [x,y]=place(selected,turn),floor=topView?0:here(cells[selected])*Z;
   marker(ctx,x,y-floor,tool==='erase'?'#ff726957':'#fff7ae75',tool==='erase'?'#c83542':'#ffe057',1.04);
   marker(ctx,x,y-floor,'transparent','#fffef1',.88);
   if(spark+470>now&&!small&&tool!=='walk'){
    const t=(now-spark)/470;ctx.globalAlpha=1-t;
    for(let n=0;n<4;n++)star(ctx,x-24+n*17,y-floor-25-t*49+noise(n)*17,7,'#fffbea',4);
    ctx.globalAlpha=1;again=true;
   }
  }
  for(const i of beacons){
   const [x,y]=place(i,turn),on=lit.includes(i);
   oval(ctx,x,y,33,16,on?'#fcab29':'#177d8c');
   oval(ctx,x,y-4,31,15,on?'#fdda56':'#2ba7b4');
   const k=clamp(.58/s,.7,1.4);ctx.save();ctx.translate(x,y-4);ctx.scale(k,k);
   if(on){
    const glow=ctx.createRadialGradient(0,-44,4,0,-44,48);glow.addColorStop(0,'#fff78acb');glow.addColorStop(1,'#fff78a00');
    oval(ctx,0,-44,48,48,glow);
   }else ctx.filter='none';
   ctx.globalAlpha=on?1:.82;
   icons.draw(ctx,'l',0,0);ctx.globalAlpha=1;
   if(!on){oval(ctx,0,-44,13,13,'#297584');star(ctx,0,-44,9,'#edfffc',4);}
   else star(ctx,0,-42,12,'#fffbe7',4);
   ctx.restore();
  }
  const ppl=me?[...peers,me]:peers;
  const alive=new Set(ppl.map(a=>a.id));
  for(const id of actors.keys())if(!alive.has(id))actors.delete(id);
  const ordered=[],stacks=new Map();
  for(const a of ppl){
   let pose=actors.get(a.id);
   if(!pose){pose={from:a.cell,to:a.cell,route:[],direction:0,since:now};actors.set(a.id,pose);}
   if(pose.to!==a.cell){
    // Finish the in-progress tile before taking a new route. This keeps the
    // feet on their current path even after rapid changes of destination.
    const prev=pose.route,k=Math.min(prev.length,(now-pose.since)/(pose.ms||160));
    const at=Math.floor(k),remaining=at<prev.length&&k>at,step=remaining?prev[at]:null;
    const from=at?prev[at-1]:pose.from,via=remaining?step:from;
    let next=walkPath(via,a.cell,cells);
    if(!next.length&&via!==a.cell){
     // Another builder may have sealed a passage after the server accepted
     // this move. Restore the server position instead of walking through walls.
     pose.from=a.cell;pose.route=[];pose.since=now;pose.to=a.cell;
     if(a===me)callback.arrive?.(a.cell);
    }else{
     pose.from=from;pose.route=remaining?[step,...next]:next;pose.to=a.cell;
     pose.ms=Math.max(87,Math.min(182,2400/Math.max(1,pose.route.length)));
     pose.since=now-(remaining?(k-at)*pose.ms:0);
     if(pose.route.length===0&&a===me)callback.arrive?.(a.cell);
    }
   }
   const route=pose.route,n=route.length;
   const qi=small?n:clamp((now-pose.since)/(pose.ms||160),0,n);
   const j=Math.min(Math.floor(qi),n),cell=j?route[j-1]:pose.from,b=route[j]??cell,t=qi-j;
   const [u,v]=place(cell,turn),[x,y]=place(b,turn),moving=j<n;
   let z=topView?0:here(cells[cell])*Z,zz=topView?0:here(cells[b])*Z;
   if(moving){
    pose.direction=Math.abs(x-u)>8?(x>u?1:3):(y>v?0:2);again=true;
   }else if(n){
    pose.route=[];pose.from=a.cell;
    if(a===me)callback.arrive?.(a.cell);
   }
   const count=stacks.get(cell)||0;stacks.set(cell,count+1);
   const crowd=(count%2?-1:1)*Math.ceil(count/2);
   const shift=count?(crowd*30):0;
   const px=u+(x-u)*t+shift,py=v+(y-v)*t+Math.min(count,4)*6;
   const step=z+(zz-z)*(t*t*(3-2*t)),lift=moving?Math.sin(t*Math.PI)*Math.min(36,Math.abs(zz-z)*.36):0;
   ordered.push({a,pose,px,py,depth:py,z:py-step,lift,moving,phase:qi*3.2});
  }
  ordered.sort((a,b)=>a.depth-b.depth);
  for(const {a,pose,px,py,z,lift,moving,phase} of ordered){
   const mine=a.id===me?.id,scale=clamp(.78/s,.78,1.4),h=(mine?95:82)*scale;
   const img=sprites.get(a.avatar);
   oval(ctx,px,z,25*scale,10*scale,'#2745436a');
   if(mine){ctx.strokeStyle='#fffaad';ctx.lineWidth=3.5*scale;ctx.beginPath();ctx.ellipse(px,z,26*scale,10.5*scale,0,0,Math.PI*2);ctx.stroke();}
   if(img){
    const k=moving?1+Math.floor((phase%(Math.PI*2))/(Math.PI*2)*7):0;
    ctx.drawImage(img,k*114,pose.direction*116,114,116,px-57*h/92,z-107*h/92-lift,114*h/92,116*h/92);
   }else{
    oval(ctx,px,z-28*scale,22*scale,27*scale,mine?'#ffed83':'#e4f8ff');
    star(ctx,px,z-30*scale,16*scale,'#e59e3e');
   }
   if(a.waveUntil>now){cheer(ctx,px,z-h-32*scale,a.sign,1.3*scale);again=true;}
   else if(mine){
    const dy=z-h-lift-16*scale;
    poly(ctx,[px-10*scale,dy,px+10*scale,dy,px,dy+12*scale],'#ffbf37','#fffce3',3);
   }
  }
  if(now-celebration<1600&&!small){fireworks(ctx,now-celebration,0,-70,1.65);again=true;}
  if(again)render();
 }
 function render(ground=false){
  if(disposed)return;
  if(ground)rebuild=true;
  if(!raf)raf=requestAnimationFrame(frame);
 }
 function focus(i){
  selected=i;const [x,y]=place(i,turn),s=baseScale(),dy=y-(topView?0:here(state.cells?.[i])*Z);
  const top=dy*s+origin()[1],side=x*s+origin()[0];
  if(top<50)panY+=60-top;else if(top>ch-30)panY+=ch-50-top;
  if(side<30)panX+=40-side;else if(side>cw-30)panX+=cw-40-side;
  clampPan();render(true);
 }
 function zoomAt(change,x=cw*.5,y=ch*.5){
  const [u,v]=local(x,y);zoom=clamp(zoom*change,.86,3.35);
  panX=x-cw*.5-u*baseScale();panY=y-ch*.515-v*baseScale();
  clampPan();render(true);
 }
 function turnRight(){
  const pos=selected>=0?selected:state.me?.cell??SPAWN;
  const [x,y]=place(pos,turn);turn=(turn+1)%4;order=cellOrder(turn);
  if(zoom>1.2){
   const [u,v]=place(pos,turn);panX+=(x-u)*baseScale();panY+=(y-v)*baseScale();
  }else{panX=panY=0;}
  clampPan();render(true);
 }
 function home(){zoom=1;panX=panY=0;render(true);}
 function input(e){
  const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];
 }
 function pinch(){
  const [[x,y],[a,b]]=[...contacts.values()];
  return {x:(x+a)/2,y:(y+b)/2,d:Math.max(10,Math.hypot(x-a,y-b))};
 }
 let originTouch,drag,pair;
 canvas.onpointerdown=e=>{
  if(e.button>0||contacts.size>=2||e.pointerType==='touch'&&(e.width>55||e.height>55))return;
  e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  const p=input(e);contacts.set(e.pointerId,p);
  if(contacts.size===1){originTouch=p;drag=false;}
  else{pair=pinch();drag=true;}
 };
 canvas.onpointermove=e=>{
  const prior=contacts.get(e.pointerId);if(!prior)return;
  const p=input(e);contacts.set(e.pointerId,p);
  if(contacts.size>=2&&pair){
   const next=pinch();
   zoomAt(next.d/pair.d,pair.x,pair.y);panX+=next.x-pair.x;panY+=next.y-pair.y;pair=next;clampPan();render(true);return;
  }
  if(!drag&&Math.hypot(p[0]-originTouch[0],p[1]-originTouch[1])>(e.pointerType==='touch'?14:6))drag=true;
  if(drag){panX+=p[0]-prior[0];panY+=p[1]-prior[1];clampPan();render(true);}
 };
 function tap(i){
  if(i<0)return;
  selected=i;callback.tap?.(i);
  if(state.tool!=='walk'){spark=performance.now();focus(i);}
  render();
 }
 canvas.onpointerup=e=>{
  if(!contacts.delete(e.pointerId))return;
  if(!drag&&!contacts.size){
   const xy=local(...input(e));
   const lamp=(state.beacons||[]).find(i=>{
    const [u,v]=place(i,turn);
    return Math.abs(u-xy[0])<=Math.max(22,15/baseScale())&&xy[1]<=v+9&&xy[1]>=v-68*clamp(.58/baseScale(),.7,1.4);
   });
   tap(lamp??pick(order,state.cells,...xy,topView));
  }
  if(contacts.size<2)pair=null;
 };
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(contacts.delete(e.pointerId)){drag=true;pair=null;}};
 canvas.onwheel=e=>{e.preventDefault();zoomAt(e.deltaY>0?.88:1.13,...input(e));};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(selected<0?SPAWN:selected);return;}
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(!dir)return;e.preventDefault();
  const [x,y]=rotate(xy(selected>=0?selected:SPAWN),turn),a=x+dir[0],b=y+dir[1];
  if(a<0||a>=EDGE||b<0||b>=EDGE)return;
  const i=point(...rotate([a,b],(4-turn)%4));if(land(i))focus(i);
 };
 const observer=new ResizeObserver(size);observer.observe(canvas);
 function wake(){if(document.hidden){cancelAnimationFrame(raf);raf=0;contacts.clear();}else size();}
 document.addEventListener('visibilitychange',wake);size();
 return {resetCrew(id){if(id)actors.delete(id);else actors.clear();render();},update(next,ground=true){state=next;render(ground);},zoom:zoomAt,home,turn:turnRight,
  overhead(){topView=!topView;render(true);return topView;},celebrate(){celebration=performance.now();render();},
  dispose(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',wake);
   icons.dispose();sprites.dispose();canvas.width=canvas.height=background.width=background.height=1;
   for(const key of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','keydown','wheel','contextmenu'])canvas['on'+key]=null;}
 };
}
