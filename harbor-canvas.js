import {sharedOffset} from './harbor-landing.js';
import {walkCharacter} from './data/walk-catalog.js?v=panda-hold-v49';
import {createWalkSheetCache} from './adventure-island-walk-sheet.js';
import {EDGE,SPAWN,point,xy,land,buildable,walkPath,isDecoration} from './harbor-model.js';
import {X,Y,Z,noise,gradient,diamond,oval,poly,paintBlock} from './harbor-tiles.js';
import {sea,star,boat} from './harbor-art.js';
import {loadWalker,drawWalker} from './adventure-characters.js';
const SIDE=EDGE-1,C=SIDE/2;
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
// Width and height of the visible ornament above the column. Keep picking
// and occlusion on the same silhouette so a tree cannot hide a beacon.
const propBounds={h:[34,85],c:[23,31],l:[16,69],k:[15,55]};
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
   const k=row.at(-1),[w,h]=propBounds[k];
   if(dx<=w&&y>v-dz-h&&y<v-dz)return i;
   if(k==='k'&&x-u>0&&x-u<33&&y>v-dz-49&&y<v-dz-22)return i;
  }
 }
 return -1;
}
// The two front neighbours hide every lower face below their shorter wall.
// Keep the top tile itself because it can have a different material or a prop.
export function visibleStacks(order,cells,turn){
 const stacks=[];
 for(const [i,x,y] of order){
  const col=cells[i];if(!col)continue;
  const [u,v]=rotate(xy(i),turn);
  const height=(p,q)=>here(cells[point(...rotate([p,q],(4-turn)%4))]);
  const first=Math.max(0,Math.min(here(col)-1,height(u+1,v),height(u,v+1)));
  stacks.push({i,x,y,col,first});
 }
 return stacks;
}
// Highest edge between the camera and a foot point. Only guidance markers
// can float above a roof. Feet, shadows and posts are drawn at their own depth.
export function foregroundTop(stacks,x,y,z=y){
 let edge=z;
 for(const b of stacks){
  if(b.y<=y||Math.abs(x-b.x)>=X)continue;
  const prop=propBounds[b.col.at(-1)],dx=Math.abs(x-b.x);
  const marker=prop&&dx<=prop[0]?prop[1]:0;
  const top=b.y-here(b.col)*Z-Math.max(marker,Y*(1-dx/X));
  if(top<edge)edge=top;
 }
 return edge;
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
// Each room retains reduced strips only for the people currently there. The
// independent decoder keeps at most its most recent source sheet during a visit.
export function cast(refresh){
 const sprites=new Map(),loading=new Set(),backoff=new Map();
 const sheets=createWalkSheetCache(undefined,1);
 let ended=false,pending=Promise.resolve(),present=new Set();
 function retire(id){
  const img=sprites.get(id);
  if(img)img.width=img.height=1;
  sprites.delete(id);clearTimeout(backoff.get(id));backoff.delete(id);
 }
 function keep(group){
  const ids=new Set(group.map(a=>a.avatar));
  for(const id of present)if(!ids.has(id))retire(id);
  present=ids;
 }
 async function prepare(id){
  if(ended||!present.has(id))return;
  const role=walkCharacter(id);
  if(!role?.walk)return;
  const art=role.walk.kind==='island-sheet'
   ?{role,sheet:await sheets.load(role.walk.image)}
   :await loadWalker(id);
  if(ended||!present.has(id))return;
  const atlas=canvasOf(8*114,4*116),c=atlas.getContext('2d');c.imageSmoothingQuality='high';
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
   const x=col*114,y=row*116;c.save();c.beginPath();c.rect(x,y,114,116);c.clip();
   drawWalker(c,null,art,{x:x+57,y:y+107,height:92,direction:row,walking:col!==0,phase:(col-.75)*Math.PI*2/7,shadow:false});c.restore();
  }
  sprites.set(id,atlas);refresh();
 }
 function get(id,priority=false){
  if(sprites.has(id)||loading.has(id)||backoff.has(id)||ended)return sprites.get(id);
  loading.add(id);
  const work=async()=>{
   try{await prepare(id);}catch{}finally{
    loading.delete(id);
    if(!ended&&present.has(id)&&!sprites.has(id)){
     const retry=()=>{
      if(ended||!present.has(id))return;
      backoff.set(id,null);
      // One retry, using the same decoding lanes. Staying offline must not
      // cause continuous requests or decode an entire class in parallel.
      if(priority)void prepare(id).catch(()=>{});
      else pending=pending.then(()=>prepare(id)).catch(()=>{});
     };
     backoff.set(id,setTimeout(retry,1800));
    }
   }
  };
  // Draw yourself immediately. A slow classmate asset cannot delay your walker.
  if(priority)void work();
  else pending=pending.then(work);
 }
 function reconnect(){
  for(const [id,timer] of backoff)if(!sprites.has(id)){clearTimeout(timer);backoff.delete(id);}
  refresh();
 }
 globalThis.addEventListener('online',reconnect);
 return {get,keep,dispose(){
  ended=true;globalThis.removeEventListener('online',reconnect);
  for(const id of present)retire(id);
  present.clear();
 }};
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
 let buildings=[],lampHits=[],terrainKey='',topBars=[];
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
  // Reserve space for the two compact tool rows on short screens. Keep the
  // full canvas for gestures and preserve one continuous ocean behind them.
  const rail=Number(getComputedStyle(canvas).getPropertyValue('--hb-map-tools'))||0;
  fit=Math.min(cw/(31*X),Math.max(80,ch-rail)/(34*Y));
  if(was){panX*=fit/was;panY*=fit/was;}
  clampPan();
  const width=Math.round(cw*dpr),height=Math.round(ch*dpr);
  if(canvas.width!==width||canvas.height!==height){
   background.width=canvas.width=width;background.height=canvas.height=height;terrainKey='';
  }
  // Record the actual controls, including enlarged touch targets, only at
  // resize. A beacon behind a tall roof still needs a reachable button.
  topBars=bars.map(el=>{const r=el.getBoundingClientRect();return [r.left-rect.left-24,r.right-rect.left+24,r.bottom-rect.top+27];});
  render(true);
 }
 function transform(c){
  c.setTransform(dpr,0,0,dpr,0,0);c.translate(...origin());c.scale(baseScale(),baseScale());
 }
 function local(x,y){
  const [u,v]=origin();return [(x-u)/baseScale(),(y-v)/baseScale()];
 }
 function drawGround(){
  const {cells={},beacons=[]}=state;
  buildings=visibleStacks(order,cells,turn);
  // Edits and peer arrivals change columns, not the coastline. Coalesce drag
  // events per frame and skip off-screen terrain when the view is magnified.
  const key=[cw,ch,dpr,zoom,turn,panX,panY,state.tool==='walk',...beacons].join('/');
  if(terrainKey===key)return;
  terrainKey=key;
  const c=background.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  sea(c,cw,ch,true);transform(c);c.lineJoin=c.lineCap='round';
  const paths=new Set(beacons),[left,top]=local(0,0),[right,bottom]=local(cw,ch);
  const area=order.filter(([,x,y])=>x>left-100&&x<right+100&&y>top-75&&y<bottom+75);
  for(const [,x,y] of area){
   c.save();c.translate(x,y+22);diamond(c,1.88,'#b4f5db55');diamond(c,1.43,'#e4fff099');c.restore();
  }
  for(const [,x,y] of area)shore(c,x,y);
  for(const [i,x,y] of area)grass(c,i,x,y,paths,state.tool!=='walk');
  const [pierX,pierY]=place(point(8,17),turn);
  const [u,v]=rotate([8,18.5],turn);
  const [sx,sy]=project([u,v]);
  for(let n=0;n<4;n++){
   const tx=pierX+(sx-pierX)*n*.48,ty=pierY+(sy-pierY)*n*.48;
   marker(c,tx,ty,'#db9e58','#a8703d',.84);marker(c,tx,ty-3,'#f0ba70','#ffdf89',.8);
  }
  boat(c,sx+(turn===0||turn===1?-62:62),sy+25,.77);
 }
 function column(c,{x,y,col,first}){
  if(topView){
   c.save();c.translate(x,y);c.scale(.95,.37);
   const item=col.at(-1);icons.draw(c,item,0,isDecoration(item)?30:-19);c.restore();
   oval(c,x,y,13,13,'#213f51d5');c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='bold 19px sans-serif';c.fillText(col.length,x,y);return;
  }
  for(let j=first;j<col.length;j++)icons.draw(c,col[j],x,y-Z*(j+(isDecoration(col[j])?0:1)));
 }
 function beacon(x,y,on,k){
  oval(ctx,x,y,33,16,on?'#fcab29':'#177d8c');
  oval(ctx,x,y-4,31,15,on?'#fdda56':'#2ba7b4');
  ctx.save();ctx.translate(x,y-4);ctx.scale(k,k);
  if(on){
   const glow=ctx.createRadialGradient(0,-44,4,0,-44,48);glow.addColorStop(0,'#fff78acb');glow.addColorStop(1,'#fff78a00');
   oval(ctx,0,-44,48,48,glow);
  }
  ctx.globalAlpha=on?1:.82;
  icons.draw(ctx,'l',0,0);ctx.globalAlpha=1;
  if(!on){oval(ctx,0,-44,13,13,'#297584');star(ctx,0,-44,9,'#edfffc',4);}
  else star(ctx,0,-42,12,'#fffbe7',4);
  ctx.restore();
 }
 function hiddenLamp(x,y,k,on){
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  const edge=on?'#df8119':'#1d626e';
  poly(ctx,[-11,11,0,30,11,11],'#fffdf0',edge,2);
  oval(ctx,0,0,20,20,edge);oval(ctx,0,0,17,17,'#fffdf0');
  ctx.scale(.45,.45);icons.draw(ctx,'l',0,31);
  if(on)star(ctx,24,-24,18,'#ffac13',4);
  ctx.restore();
 }
 function frame(now){
  raf=0;if(disposed||!cw||document.hidden)return;
  if(now-last<26){render();return;}
  last=now;
  if(rebuild){drawGround();rebuild=false;}
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(background,0,0);transform(ctx);
  const s=baseScale(),small=reduced();
  const {cells={},beacons=[],lit=[],me,peers=[],tool}=state;
  let again=false;
  const labels=[];lampHits=[];
  for(const b of buildings)oval(ctx,b.x+6,b.y+4,44,19,"#46642438");
  const ppl=me?[me,...peers]:peers;
  sprites.keep(ppl);
  if(me)sprites.get(me.avatar,true);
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
   const [dx,dy]=sharedOffset(count,moving);
   const px=u+(x-u)*t+dx,py=v+(y-v)*t+dy;
   const step=z+(zz-z)*(t*t*(3-2*t)),lift=moving?Math.sin(t*Math.PI)*Math.min(36,Math.abs(zz-z)*.36):0;
   ordered.push({a,pose,px,py,depth:py,z:py-step,lift,moving,phase:qi*3.2});
  }
  for(const i of beacons){
   const [x,y]=place(i,turn);
   ordered.push({beacon:i,px:x,py:y,depth:y-.1});
  }
  if(selected>=0&&land(selected))ordered.push({marker:true,depth:place(selected,turn)[1]-.05});
  ordered.sort((a,b)=>a.depth-b.depth||Number(a.a===me)-Number(b.a===me));
  let bi=0;
  const paintUntil=y=>{while(bi<buildings.length&&buildings[bi].y<=y)column(ctx,buildings[bi++]);};
  const [cx,cy]=origin();
  function pinTop(x){
   let min=25;
   const u=cx+x*s;
   for(const [l,r,b] of topBars)if(u>=l&&u<=r)min=Math.max(min,b);
   return (min-cy)/s;
  }
  for(const item of ordered){
   const {a,pose,px,py,z,lift,moving,phase}=item;
   paintUntil(item.depth);
   if(item.marker){
    paintUntil(item.depth+.1);
     const [x,y]=place(selected,turn),floor=topView?0:here(cells[selected])*Z;
     marker(ctx,x,y-floor,tool==='erase'?'#ff726957':'#fff7ae75',tool==='erase'?'#c83542':'#ffe057',1.04);
     marker(ctx,x,y-floor,'transparent','#fffef1',.88);
     if(spark+470>now&&!small&&tool!=='walk'){
      const t=(now-spark)/470;ctx.globalAlpha=1-t;
      for(let n=0;n<4;n++)star(ctx,x-24+n*17,y-floor-25-t*49+noise(n)*17,7,'#fffbea',4);
      ctx.globalAlpha=1;again=true;
     }
    continue;
   }
   if(item.beacon!==undefined){
    const i=item.beacon,on=lit.includes(i),k=clamp(.58/s,.7,1.4);
    const high=topView?py:foregroundTop(buildings,px,py);
    beacon(px,py,on,k);
    if(high<py-12){
     if(tool==='walk'){
      const size=clamp(.83/s,.68,2.3);
      const yy=Math.max(pinTop(px),Math.min(py-51*k,high-34*size));
      lampHits.push({i,x:px,y:yy,rx:Math.max(22*size,22/s),ry:Math.max(22*size,22/s)});
      labels.push(()=>hiddenLamp(px,yy,size,on));
     }
    }else lampHits.push({i,x:px,y:py-31*k,rx:Math.max(20*k,19/s),ry:Math.max(36*k+4,22/s)});
    continue;
   }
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
   if(mine||a.waveUntil>now){
    const top=topView?z:foregroundTop(buildings,px,py,z);
    const dy=Math.max(pinTop(px),Math.min(z-h-lift-16*scale,top-16*scale));
    if(a.waveUntil>now){labels.push(()=>cheer(ctx,px,Math.max(pinTop(px),dy-17*scale),a.sign,1.3*scale));again=true;}
    else labels.push(()=>poly(ctx,[px-10*scale,dy,px+10*scale,dy,px,dy+12*scale],'#ffbf37','#fffce3',3));
   }
  }
  paintUntil(Infinity);
  for(const draw of labels)draw();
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
  e.preventDefault();canvas.focus({preventScroll:true});
  try{canvas.setPointerCapture(e.pointerId);}catch{return;}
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
  if(!drag&&!contacts.size&&Math.hypot(...input(e).map((x,i)=>x-originTouch[i]))<=(e.pointerType==='touch'?14:6)){
   const xy=local(...input(e));
   const target=pick(order,state.cells,...xy,topView);
   const lamp=lampHits.filter(({x,y,rx,ry})=>Math.abs(x-xy[0])<=rx&&Math.abs(y-xy[1])<=ry)
    .sort((a,b)=>Math.hypot(a.x-xy[0],a.y-xy[1])-Math.hypot(b.x-xy[0],b.y-xy[1]))[0];
   // A foreground roof wins in build mode. In walk mode a visible pin
   // stands for a lamp behind the wall and never edits the wall.
   tap(lamp&&(state.tool==='walk'||!buildable(target))?lamp.i:target);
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
 const bars=canvas.parentElement?.classList.contains('hb-drawing')?
  [...canvas.parentElement.querySelectorAll('.hb-ground-tools,.hb-lights')]:[];
 const observer=new ResizeObserver(size);observer.observe(canvas);
 for(const el of bars)observer.observe(el);
 function wake(){if(document.hidden){cancelAnimationFrame(raf);raf=0;contacts.clear();}else size();}
 document.addEventListener('visibilitychange',wake);size();
 return {resetCrew(id){if(id)actors.delete(id);else actors.clear();render();},update(next,ground=true){state=next;render(ground);},zoom:zoomAt,home,turn:turnRight,
  overhead(){topView=!topView;render(true);return topView;},celebrate(){celebration=performance.now();render();},
  dispose(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',wake);
   icons.dispose();sprites.dispose();canvas.width=canvas.height=background.width=background.height=1;
   for(const key of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','keydown','wheel','contextmenu'])canvas['on'+key]=null;}
 };
}
