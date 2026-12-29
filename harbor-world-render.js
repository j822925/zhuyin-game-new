import {SIDE,PLANE,coord,point,terrain,valid,seed} from './harbor-fields.js';
import {scenery} from './harbor-world-art.js';
import {activeNode} from './harbor-range.js';
import {diamond,oval} from './harbor-tiles.js';
import {star,boat} from './harbor-art.js';

const X=48,Y=24,Z=42,H=13;
const cos=[1,0,-1,0],sin=[0,1,0,-1];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const grassHeight=t=>(t?.h||0)*H;
const elev=(cells,i)=>grassHeight(terrain(i))+Math.min(1,cells[i]?.[0].length||0)*Z;
export function iso(x,y,turn){
 const u=x*cos[turn]-y*sin[turn],v=x*sin[turn]+y*cos[turn];
 return [(u-v)*X,(u+v)*Y];
}
export function invert(x,y,turn){
 const u=(y/Y+x/X)/2,v=(y/Y-x/X)/2;
 return [u*cos[turn]+v*sin[turn],v*cos[turn]-u*sin[turn]];
}
export function facing(x,y){
 return Math.abs(x)>Math.abs(y)*1.02?x>0?1:3:y>0?0:2;
}
export function character(c,sprites,who,x,y,direction,phase,own,size){
 const sheet=sprites.get(who.avatar,own),height=size*(own?1:.89),u=height/92;
 oval(c,x,y+1,25*u,9*u,'#12252858');
 if(own){
  c.strokeStyle='#fff2a0';c.lineWidth=3*u;c.beginPath();c.ellipse(x,y,27*u,10*u,0,0,Math.PI*2);c.stroke();
 }
 if(sheet){
  c.drawImage(sheet,(phase>0?1+Math.floor(phase)%7:0)*114,direction*116,114,116,x-57*u,y-107*u,114*u,116*u);
 }else{
  oval(c,x,y-height*.4,22*u,29*u,own?'#ffe078':'#fffbe5');star(c,x,y-height*.4,17*u,'#ce8437');
 }
}
function chip(c,text,x,y,paper='#fff8db',ink='#604128'){
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='800 16px "PingFang TC","Microsoft JhengHei",sans-serif';
 const w=c.measureText(text).width+24;
 c.lineJoin='round';c.beginPath();if(c.roundRect)c.roundRect(x-w/2,y-17,w,34,14);else c.rect(x-w/2,y-17,w,34);
 c.fillStyle=paper;c.fill();c.strokeStyle='#6b45286a';c.lineWidth=2;c.stroke();
 c.fillStyle=ink;c.fillText(text,x,y+1);c.restore();return w;
}
export function createView(canvas,state,cast,events){
 const c=canvas.getContext('2d',{alpha:false});
 const art=scenery(),sprites=cast(redraw),actors=new Map(),sparks=[];
 const board=document.createElement('canvas'),cache=board.getContext('2d',{alpha:false});
 const moving=new Map(),badges=new Map();
 let disposed=false,width=0,height=0,pixel=1,zoom=1,turn=0,scale=1,frame=0,refreshAt=0;
 let floor=null,center=[0,0],origin=[0,0],pickers=[],stamps=[],spotlight,look=[0,0],focus=null,drawnAt=-1;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function redraw(){
  if(disposed||frame||document.hidden)return;
  frame=requestAnimationFrame(draw);
 }
 function resize(){
  if(disposed)return;
  if(width===canvas.clientWidth&&height===canvas.clientHeight)return;
  width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
  pixel=Math.min(devicePixelRatio||1,1.7,Math.sqrt(1800000/(width*height)));
  canvas.width=Math.max(1,Math.round(width*pixel));canvas.height=Math.max(1,Math.round(height*pixel));
  c.imageSmoothingEnabled=true;floor=null;
  cancelAnimationFrame(frame);frame=0;drawnAt=-60;draw(performance.now());
 }
 const obs=new ResizeObserver(resize);obs.observe(canvas);
 const oriented=i=>{const [x,y]=coord(i);return iso(x,y,turn);};
 function floorPatch(lx,ly,z,margin){
  const w=Math.ceil(width/scale)+2*margin,h=Math.ceil(height/scale)+2*margin;
  const x=Math.floor(lx)-margin,y=Math.floor(ly)-margin;
  const ratio=Math.min(1,Math.sqrt(2540000/(w*h)));
  board.width=Math.ceil(w*ratio);board.height=Math.ceil(h*ratio);
  // Re-draw the ground only when the camera leaves its buffered patch.
  cache.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio);
  const bg=z?'#26223e':'#477e6c';cache.fillStyle=bg;cache.fillRect(x,y,w+2,h+2);
  const features=[],squares=[],darkness=[];
  const maxRow=Math.ceil((y+h+310)/Y),minRow=Math.floor((y-70)/Y);
  for(let r=minRow;r<=maxRow;r++){
   let d=Math.floor((x-125)/X);if((r-d)&1)d++;
   for(;d*X<=x+w+125;d+=2){
    const sx=d*X,sy=r*Y,[a,b]=invert(sx,sy,turn);
    const i=point(a,b,z),out=i<0;
    const tile=terrain(out?point(clamp(a,0,SIDE-1),clamp(b,0,SIDE-1),z):i);
    const py=sy-grassHeight(tile),ledge=tile.h&&[1,-1].some(q=>{
     const [x1,y1]=invert(sx+X*q,sy+Y,turn);return (terrain(point(x1,y1,z))?.h??tile.h)<tile.h;
    });
    if(py<=y+h+25)art.floor(cache,sx,py,tile,ledge);
    if(out){
     if(tile.ground!=='water')darkness.push([sx,py,Math.min(.93,.22+.075*(Math.abs(a-tile.x)+Math.abs(b-tile.y)))]);
     continue;
    }
    const s={x:sx,y:py,sy,t:tile,i};
    if(!tile.edge&&!tile.water)squares.push(s);
    features.push(s);
   }
  }
  for(const [tx,ty,alpha] of darkness){
   cache.save();cache.translate(tx,ty);cache.globalAlpha=alpha;
   diamond(cache,1.036,bg);cache.restore();
  }
  floor={x,y,w,h,z,features,squares};
 }
 function badge(id,text){badges.set(id,{text,till:performance.now()+2100});redraw();}
 function sparkle(i,text='',mined=false){
  if(!valid(i))return;
  const at=performance.now();sparks.push({i,text,mined,at});
  if(sparks.length>12)sparks.shift();
  redraw();
 }
 function travel(id,from,path,to,snap=false){
  const now=performance.now(),prev=moving.get(id);
  if(prev&&prev.to===to&&!snap)return;
  if(snap||!path?.length||from>=PLANE!==(to>=PLANE)){
   moving.delete(id);if(id===state.me?.id){look=[0,0];floor=null;}
  }else{
   const q=[from,...path],ms=state.pace||155;
   moving.set(id,{q,ms,to,start:now,now:from});
  }
  redraw();
 }
 function actor(who,now){
  const run=moving.get(who.id),own=who===state.me;
  let at=who.cell,part=0,next=at,phase=0,arrived=false;
  if(run){
   const elapsed=Math.max(0,(now-run.start)/run.ms),n=Math.floor(elapsed);
   if(n>=run.q.length-1){at=next=run.to;moving.delete(who.id);arrived=true;}
   else{at=run.now=run.q[n];next=run.q[n+1];part=elapsed-n;phase=elapsed*2.15+.1;}
  }
  const [x,y]=oriented(at),[u,v]=oriented(next),height=elev(state.world.cells,at),future=elev(state.world.cells,next);
  const pos=actors.get(who.id)||{direction:0};
  if(next!==at)pos.direction=facing(u-x,v-y);
  const leap=calm?0:Math.sin(part*Math.PI)*Math.min(22,2+Math.abs(future-height)*.46);
  const px=x+(u-x)*part,sy=y+(v-y)*part;
  const py=sy-height-(future-height)*part-leap;
  Object.assign(pos,{x:px,y:py,sy,who,phase,own,at});actors.set(who.id,pos);
  if(own&&arrived)queueMicrotask(()=>{if(!disposed&&!moving.has(who.id))events.arrive?.(at);});
  return pos;
 }
 function draw(now){
  frame=0;if(disposed||!width||!height||!state.me||document.hidden)return;
  if(moving.size&&now-drawnAt<21){redraw();return;}
  drawnAt=now;
  const me=state.me,z=me.cell>=PLANE?1:0,below=z===1;
  const parties=[me,...state.peers.filter(p=>(p.cell>=PLANE)===below)];
  const all=new Set(parties.map(p=>p.id));
  for(const k of actors.keys())if(!all.has(k))actors.delete(k);
  for(const k of moving.keys())if(!all.has(k))moving.delete(k);
  for(const [k,m] of badges)if(!all.has(k)||m.till<now)badges.delete(k);
  const self=actor(me,now),cam=focus||self;
  scale=clamp(Math.min(width/970,height/550),.70,1.24)*zoom;
  const bias=state.mode==='walk'?.555:.48;
  center=[cam.x+look[0],cam.y-34+look[1]];
  origin=[width*.5-center[0]*scale,height*bias-center[1]*scale];
  const left=-origin[0]/scale,top=-origin[1]/scale;
  if(!floor||floor.z!==z||left<floor.x||top<floor.y||left+width/scale>floor.x+floor.w||top+height/scale>floor.y+floor.h)
   floorPatch(left,top,z,240);
  c.setTransform(pixel,0,0,pixel,0,0);
  c.fillStyle=below?'#27233e':'#8bc0c0';c.fillRect(0,0,width,height);
  c.save();c.translate(...origin);c.scale(scale,scale);
  c.drawImage(board,floor.x,floor.y,floor.w,floor.h);
  const screen=(x,y,pad=105)=>x>=left-pad&&x<=left+width/scale+pad&&y>=top-65&&y<=top+height/scale+pad;
  const world=state.world,serverTime=Date.now()+state.skew;
  const order=[],labels=[],stacked=new Map();
  pickers=[];stamps=[];
  if(state.mode!=='walk'){
   for(const {x,y,i,t} of floor.squares){
    if(!(t.build||t.wall&&world.dug[i]===1)||!screen(x,y,64)||world.cells[i])continue;
    c.save();c.translate(x,y);diamond(c,.98,'#fff8dd11','#3159276b',1.55/scale);c.restore();
   }
  }
  let nextTick=Infinity;
  const hasPeople=parties.filter(p=>p===me||distance2(self.at,p.cell)<37);
  for(const p of parties)if(!hasPeople.includes(p))moving.delete(p.id);
  sprites.keep(hasPeople);sprites.get(me.avatar,true);
  for(const p of hasPeople){
   const pos=p===me?self:actor(p,now);
   if(!screen(pos.x,pos.y))continue;
   const count=stacked.get(pos.at)||0;stacked.set(pos.at,count+1);
   const nudge=pos.phase||count===0?0:(count%2?1:-1)*Math.ceil(count/2)*24;
   order.push({player:pos,x:pos.x+nudge,y:pos.y,sy:pos.sy+.45});
  }
  const trail=moving.get(me.id);
  if(trail)for(const i of trail.q.slice(trail.q.indexOf(trail.now)+1)){
   const [u,v]=oriented(i);oval(c,u,v-elev(world.cells,i),5.4,3.2,'#fffac8db');
  }
  for(const item of floor.features){
   const {x,y,t,i,sy}=item;if(!screen(x,y,335))continue;
   const node=activeNode(t,world.dug,serverTime),prop=node||t.prop,stack=world.cells[i]?.[0]||'';
   if(t.node&&!node&&world.dug[i]!==1){
    nextTick=Math.min(nextTick,world.dug[i]-serverTime);
    oval(c,x,y,19,8,below?'#24223883':'#64523365');
    oval(c,x+4,y-1,13,4,'#fed78970');
   }
   if(prop||stack||i===state.selection)order.push({...item,node,prop,stack});
   if(t.x===99&&t.y===189&&!z)order.push({vessel:true,sy,x,y});
  }
  order.sort((a,b)=>a.sy-b.sy||a.x-b.x);
  let active=false;
  const label=(x,y,h,name,idx,paper,ink)=>labels.push({x:x*scale+origin[0],y:(y-h)*scale+origin[1]-24,name,idx,paper,ink});
  const small=width<600||height<400;
  for(const e of order){
   const {x,y,sy,stack,i,prop,t,node,player}=e;
   if(e.vessel){boat(c,x,y,.95);continue;}
   if(player){
    const {who,direction,phase,own}=player,size=clamp((small?65:81)/scale,69,112);
    character(c,sprites,who,x,y,direction,phase,own,size);
    const mark=badges.get(who.id);
    if(mark&&now<mark.till){label(x,y,size,mark.text,null);nextTick=Math.min(nextTick,mark.till-now);}
    else if(own){
     const up=10/scale,tip=y-size-7/scale;
     polyTip(c,x,tip,up);
    }
    continue;
   }
   if(i===state.selection){
    c.save();c.translate(x,y+1);
    diamond(c,1,'#fff8a079','#fcad22',4/scale);diamond(c,.82,'transparent','#fffddd',2/scale);c.restore();
   }
   if(!prop&&!stack)continue;
   const end=stack.at(-1),decor=end==='f'||end==='a',steps=stack.length-(decor?1:0);
   const h=prop?(t.landmark?120:prop==='log'?117:prop==='wall'||prop==='cliff'?74:prop==='stone'?49:63):steps*Z+(decor?55:0);
   const cover=sy>self.sy&&Math.abs(x-self.x)<(t.landmark?95:65)&&y-h<self.y+9&&y>self.y-105;
   if(cover)c.globalAlpha=.29;
   if(prop){
    art.thing(c,x,y,prop,t.type,t.shade);
    if(t.landmark)label(x,y,h-7,t.landmark.name,i,below?'#fff1b4':'#fff6d9','#604025');
   }
   if(stack){
    for(let j=0;j<stack.length;j++)art.brick(c,x,y-Z*(j+(j===steps&&decor?0:1)),stack[j]);
   }
   if(cover)c.globalAlpha=1;
   if(!t.edge&&(node||stack||t.landmark))pickers.push({x,y,h,i,w:t.landmark?63:prop==='log'?39:node?34:48,covered:cover});
  }
  c.restore();
  if(below){
   const layer=c.createRadialGradient(width*.5,height*bias,Math.min(width,height)*.17,width*.5,height*bias,Math.max(width,height)*.61);
   layer.addColorStop(0,'#12132a00');layer.addColorStop(1,'#100e318a');c.fillStyle=layer;c.fillRect(0,0,width,height);
  }
  for(let j=sparks.length-1;j>=0;j--){
   const a=sparks[j],frac=(now-a.at)/795;
   if(frac>=1||calm&&frac>.68){sparks.splice(j,1);continue;}
   const [u,v]=oriented(a.i),x=origin[0]+u*scale,y=origin[1]+(v-elev(world.cells,a.i))*scale;
   c.globalAlpha=Math.min(1,2.1-frac*2.1);
   if(!calm)for(let k=0;k<9;k++){
    const b=k*2.4,d=(12+49*seed(k,3))*frac;
    star(c,x+Math.cos(b)*d,y-24+Math.sin(b)*d-frac*18,6*(1-frac)+1,k%2?'#fff381':'#fffadd',4);
   }
   if(a.text)chip(c,a.text,x,y-72-(calm?0:frac*35),'#fff5b5');
   c.globalAlpha=1;active=true;
  }
  for(const {x,y,name,idx,paper,ink} of labels){
   if(x<55||x>width-55||y<39||y>height-53)continue;
   const w=chip(c,name,x,y,paper,ink);
   if(idx!=null)stamps.push({x,y,i:idx,w});
  }
  if(spotlight){
   const [u,v]=oriented(spotlight.i);
   const x=u*scale+origin[0],y=(v-elev(world.cells,spotlight.i))*scale+origin[1];
   if(now>spotlight.until)spotlight=null;
   else{
    c.beginPath();c.ellipse(x,y,43*scale,20*scale,0,0,Math.PI*2);c.lineWidth=3;c.strokeStyle='#ffef79';c.stroke();
    nextTick=Math.min(nextTick,spotlight.until-now);
   }
  }
  if(moving.size||active)redraw();
  clearTimeout(refreshAt);
  if(nextTick<Infinity)refreshAt=setTimeout(redraw,Math.max(100,nextTick+45));
  events.region?.(terrain(self.at),parties.length);
 }
 function pick(x,y){
  for(const q of stamps)if(Math.abs(q.x-x)<=q.w/2+6&&Math.abs(q.y-y)<=23)return q.i;
  if(!floor)return -1;
  const a=(x-origin[0])/scale,b=(y-origin[1])/scale;
  let obstructed=-1;
  for(let j=pickers.length-1;j>=0;j--){
   const q=pickers[j],dx=Math.abs(a-q.x);
   if(dx>q.w+2||b>q.y+Math.max(6,(q.w-dx)*.5)||b<q.y-q.h-Math.max(0,(q.w-dx)*.46))continue;
   if(!q.covered)return q.i;
   if(obstructed<0)obstructed=q.i;
  }
  if(obstructed>=0)return obstructed;
  for(let j=floor.squares.length-1;j>=0;j--){
   const q=floor.squares[j];if(Math.abs(a-q.x)+2*Math.abs(b-q.y)<=X+1)return q.i;
  }
  return -1;
 }
 function centerView(){
  focus=null;look=[0,0];redraw();
 }
 function zoomBy(r){
  zoom=clamp(zoom*r,.68,1.59);floor=null;redraw();
 }
 const pointers=new Map();let pinch,start;
 const offset=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 const span=()=>{const [p,q]=pointers.values();return Math.max(5,Math.hypot(p[0]-q[0],p[1]-q[1]));};
 canvas.onpointerdown=e=>{
  if(!state.ready||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  const p=offset(e);pointers.set(e.pointerId,p);
  if(pointers.size===1)start={p,look:[...look]};
  else{start=null;pinch=span();}
 };
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const p=offset(e);pointers.set(e.pointerId,p);
  if(pointers.size===2){
   const next=span();
   if(Math.abs(next-pinch)>3){zoomBy(next/pinch);pinch=next;}
  }else if(start&&pointers.size===1){
   const dx=p[0]-start.p[0],dy=p[1]-start.p[1];
   if(!start.drag&&Math.hypot(dx,dy)<9)return;
   start.drag=true;look=[clamp(start.look[0]-dx/scale,-490,490),clamp(start.look[1]-dy/scale,-350,350)];redraw();
  }
 };
 canvas.onpointerup=e=>{
  if(!pointers.delete(e.pointerId))return;
  const click=start&&!start.drag&&!pointers.size;start=null;
  if(click&&state.ready)events.pick(pick(...offset(e)));
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointers.delete(e.pointerId))start=null;};
 canvas.onwheel=e=>{e.preventDefault();zoomBy(e.deltaY<0?1.1:1/1.1);};
 canvas.oncontextmenu=e=>e.preventDefault();
 const onVisible=()=>{if(!document.hidden)redraw();};
 document.addEventListener('visibilitychange',onVisible);
 resize();
 return {
  redraw,travel,center:centerView,sparkle,badge,zoomBy,
  rotate(){turn=(turn+1)%4;floor=null;centerView();},
  axis:(dx,dy)=>invert(dx*X,dy*Y,turn).map(n=>Math.sign(n)),
  point(i){const [x,y]=oriented(i);return [origin[0]+x*scale,origin[1]+(y-elev(state.world.cells,i))*scale];},
  highlight(i){spotlight={i,until:performance.now()+1200};redraw();},
  isWalking:()=>moving.has(state.me?.id),
  reset(){moving.clear();badges.clear();actors.clear();sparks.length=0;floor=null;state.selection=-1;spotlight=null;pointers.clear();start=null;centerView();},
  dispose(){
   disposed=true;obs.disconnect();cancelAnimationFrame(frame);clearTimeout(refreshAt);
   document.removeEventListener('visibilitychange',onVisible);sprites.dispose();art.dispose();
   board.width=board.height=canvas.width=canvas.height=1;
  }
 };
}
function polyTip(c,x,y,u){
 c.beginPath();c.moveTo(x,y);c.lineTo(x-u,y-u);c.lineTo(x+u,y-u);c.closePath();
 c.fillStyle='#ffe346';c.strokeStyle='#75452b';c.lineWidth=1.6;c.fill();c.stroke();
}
function distance2(a,b){
 return Math.max(Math.abs(a%SIDE-b%SIDE),Math.abs(Math.floor(a/SIDE)-Math.floor(b/SIDE)));
}
