// Shared scene for the optional opening and the signed-in lawn.
import {islandRole,outfitAsset} from './data/island-wardrobe.js';
import {drawIslandSheet,walkSheetRequestUrl,sheetColumn} from './adventure-island-walk-sheet.js';
import {decodeSceneImage} from './adventure-image.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const circle=2*Math.PI;

// Each row is one approved walk and its forward-facing resting pose.
// Repack with tools/pack-island-welcome.mjs if the order or direction changes.
export const welcomeParty=[
  {id:'rabbit',  dir:0,x:.500,y:.798,size:.277,delay:.16},
  {id:'fox',     dir:1,x:.344,y:.759,size:.229,delay:0},
  {id:'panda',   dir:3,x:.656,y:.759,size:.229,delay:.12},
  {id:'bear',    dir:0,x:.426,y:.590,size:.177,delay:.08},
  {id:'frog',    dir:0,x:.574,y:.590,size:.173,delay:.28},
  {id:'penguin', dir:1,x:.283,y:.614,size:.187,delay:1.54},
  {id:'lion',    dir:3,x:.717,y:.614,size:.184,delay:1.68},
  {id:'cat',     dir:0,x:.211,y:.719,size:.189,delay:0,from:.318},
  {id:'koala',   dir:0,x:.789,y:.719,size:.187,delay:.12,from:.682}
];

export function nextFriend(owned,present,recent,random=Math.random){
  const free=[...new Set(owned)].filter(id=>id&&!present.includes(id));
  const fresh=free.filter(id=>!recent.has(id));
  if(!free.length)return;
  if(!fresh.length)recent.clear();
  const group=fresh.length?fresh:free;
  const id=group[Math.floor(random()*group.length)];
  recent.add(id);return id;
}
export function frameBounds(w,h){
  // Keep the near edge above the controls, including a tablet in portrait.
  const compact=w/h<.84;
  return {near:compact ? .684 : .712,far:compact ? .534 : .562,
    left:compact ? .14 : .244,right:compact ? .86 : .826};
}
export function walkFile(id){
  return islandRole(id)?walkSheetRequestUrl(outfitAsset(id,'base')):'';
}
async function image(url){
  const im=new Image();im.decoding='async';im.src=url;
  await decodeSceneImage(im,8000);return im;
}
async function artFor(person,needed){
  const url=walkFile(person.id);
  if(!url)return null;
  const im=await image(url);
  if(!needed()||im.naturalWidth%8||im.naturalHeight%4||im.naturalWidth*5!==im.naturalHeight*8)return null;
  const atlas=document.createElement('canvas');
  atlas.width=atlas.naturalWidth=1536;atlas.height=atlas.naturalHeight=960;atlas.src=url;
  const g=atlas.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,1536,960);
  return {walk:atlas};
}

// Points are foot positions in the 1536 x 1024 landscape, from the
// meadow to the edge. Match background-position: center 46% / cover.
const bridge=[[425,575],[389,557],[353,534],[319,520],[285,511],[258,512],[227,521],
  [202,513],[164,498],[130,490],[100,491],[61,508],[0,515]];
const lane=[[1260,554],[1293,541],[1322,529],[1354,518],[1391,515],[1440,516],[1499,511],[1536,505]];
function landscape(w,h){
  const scale=Math.max(w/1536,h/1024);
  return {scale,x:(w-1536*scale)*.5,y:(h-1024*scale)*.46};
}
export function routeToEdge(w,h,left,x,y){
  const frame=landscape(w,h),sign=left?-1:1;
  const route=[{x:x*w,y:y*h,d:0}];
  const pad=Math.min(w*.225,h*.21);
  const outer=left?-pad:w+pad;
  function add(x,y){
    const prior=route.at(-1);
    if((x-prior.x)*sign<.1)return;
    route.push({x,y,d:prior.d+Math.hypot(x-prior.x,y-prior.y)});
  }
  for(const [u,v] of left?bridge:lane){
    const px=frame.x+u*frame.scale;
    if((outer-px)*sign<=0)break;
    // Skip waypoints that are cropped away on a portrait screen, and
    // leave enough room for a diagonal approach from a nearby lawn seat.
    if((px-x*w)*sign>Math.min(w,h)*.042)add(px,frame.y+v*frame.scale);
  }
  add(outer,route.length>1?route.at(-1).y:(.55+y)*h/2);
  return route;
}
function onRoute(a,w,h,fraction){
  const path=a.path,d=path.at(-1).d*fraction;
  let k=1;
  while(k<path.length-1&&path[k].d<d)k++;
  const p=path[k-1],q=path[k],t=(d-p.d)/(q.d-p.d);
  a.x=(p.x+(q.x-p.x)*t)/w;a.y=(p.y+(q.y-p.y)*t)/h;
}

// Repaint just the near handrail over passing feet, keeping the gaps
// between the posts transparent. This uses the same cached background.
const railing='M196 514 Q202 511 209 515 L209 521 Q220 517 233 504 L233 496 Q238 492 245 496 L245 505 L274 498 L275 489 Q281 486 286 491 L286 501 L314 508 L315 501 Q322 498 328 502 L328 514 L351 534 L352 529 Q359 526 365 531 L362 557 L369 567 L355 572 L331 556 L284 536 L235 542 L195 555 Z '+
  'M209 526 Q222 521 233 510 L233 527 L209 539 Z M245 510 L274 503 L274 522 L245 525 Z '+
  'M286 505 L314 513 L314 529 L286 522 Z M327 519 L350 538 L350 551 L327 534 Z';
function foreground(c,bg,rail,f){
  c.save();c.translate(f.x,f.y);c.scale(f.scale,f.scale);
  c.clip(rail,'evenodd');c.drawImage(bg,0,0,1536,1024);c.restore();
}
function ellipse(c,x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,circle);c.fillStyle=color;c.fill();
}
function star(c,x,y,r,color='#ffda52',n=4){
  c.beginPath();
  for(let i=0;i<n*2;i++){
    const a=i*Math.PI/n-Math.PI/2,l=i%2?r*.42:r;
    c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function speech(c,x,y,r,mood,time){
  c.save();c.translate(x,y+Math.sin(time*4)*2);
  c.scale(r/22,r/22);c.beginPath();c.moveTo(-6,16);c.lineTo(-13,26);c.lineTo(3,19);c.fillStyle='#fff9e8';c.fill();
  ellipse(c,0,2,23,21,'#9d6d4670');ellipse(c,0,0,23,21,'#fffdf0');
  if(mood==='heart'){
    c.fillStyle='#f36968';c.beginPath();c.moveTo(0,12);c.bezierCurveTo(-27,-5,-8,-18,0,-7);c.bezierCurveTo(8,-18,27,-5,0,12);c.fill();
  }else if(mood==='flower'){
    for(let i=0;i<5;i++)ellipse(c,Math.sin(i*circle/5)*8,Math.cos(i*circle/5)*8,5,6,'#ef8c91');
    ellipse(c,0,0,5,5,'#ffbd26');
  }else{
    c.textAlign='center';c.font='900 26px system-ui,sans-serif';c.fillStyle=mood==='sleep'?'#527abb':'#009878';c.fillText(mood==='sleep'?'Z':'♪',0,8);
    if(mood==='sleep'){c.font='bold 13px sans-serif';c.fillText('z',12,-8);}
  }
  c.restore();
}
function butterfly(c,x,y,s,t){
  c.save();c.translate(x,y);c.rotate(.29*Math.cos(t*2));c.scale(s,s);
  for(const side of [-1,1]){
    c.save();c.scale(side*(.28+.72*Math.abs(Math.cos(t*7))),1);
    c.rotate(.37);ellipse(c,7,-5,7,10,'#9f531f');ellipse(c,7,-6,6,8,'#ffb62f');ellipse(c,5,5,5,5,'#fff4be');ellipse(c,8,-8,2,3,'#fff6cd');c.restore();
  }
  ellipse(c,0,0,1.4,6,'#704122');c.restore();
}
function drawVisitor(c,a,w,h,time,still,party){
  if(!a.art&&!party)return;
  const tall=a.size,x=a.x*w,y=a.y*h;
  c.save();
  ellipse(c,x+tall*.035,y,tall*.28,tall*.049,'#5d492228');
  ellipse(c,x,y,tall*.18,tall*.034,'#44392340');
  if(party){
    const frame=a.walking&&!still?sheetColumn(true,a.phase):8,k=tall/250;
    c.drawImage(party,frame*240,a.row*312,240,312,x-120*k,y-a.hop-288*k,240*k,312*k);
  }else{
    drawIslandSheet(c,a.art.walk,{x,y:y-a.hop,height:tall,direction:a.facing,
      frame:a.id==='rabbit'&&!a.walking&&a.facing===0?2:undefined,walking:a.walking&&!still,phase:a.phase,shadow:false});
  }
  if(a.signal>time&&!still)speech(c,x+tall*.32,y-a.hop-tall*.91,clamp(tall*.146,12,29),a.mood,time);
  else if(a.lead&&!still&&a.mark>time){
    const v=y-a.hop-tall*1.085+Math.sin(time*4)*3;
    star(c,x,v,13,'#fff8d9',5);star(c,x,v,9,'#ffc22a',5);
  }
  c.restore();
}

// A short shower of stars and petals behind the gathering, clear of the title.
function celebrate(c,w,h,time){
  if(time<3.16||time>5.7)return;
  c.save();
  for(let i=0;i<40;i++){
    const t=(time-3.16-(i%7)*.093)/1.96;
    if(t<=0||t>=1)continue;
    const flip=i%2?1:-1;
    const x=w*(.5+flip*(.21+.13*Math.cos(i*3.31)+(.24*Math.sin(i*4.938))*t));
    const y=h*(.64-(.91+.37*Math.sin(i*8.3))*t+1.51*t*t);
    const r=clamp(h*.008,2,9)*Math.sin(t*Math.PI);
    c.globalAlpha=Math.min(1,(1-t)*3);
    const color=['#fff8ab','#ff827b','#ffcf27','#6eeed3','#fffef0'][i%5];
    if(i%3===0)star(c,x,y,r*1.6,color,5);
    else {c.save();c.translate(x,y);c.rotate(i+t*11);ellipse(c,0,0,r*.53,r,color);c.restore();}
  }
  c.restore();
}

export function meadow(canvas,{intro=false}={}){
  const c=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,actors=[],members=[],time=0,raf=0,last=0,live=false,disposed=false,swapAt=13,side=1,fly=null;
  let party=null,background=null,initialized=false,openingReady;
  const rail=typeof Path2D==='function'?new Path2D(railing):null;
  const recent=new Set(),pending=new Map(),missing=new Set();
  let queue=Promise.resolve();
  const random=(lo,hi)=>lo+Math.random()*(hi-lo);
  if(rail){
    background=new Image();
    background.src=new URL('assets/island-lobby-v1/green.webp',import.meta.url).href;
  }
  if(intro){
    actors=welcomeParty.map((person,row)=>({row,id:person.id,signal:0,hop:0}));
    openingReady=image(new URL('assets/island-lobby-v1/welcome-walk-1.webp',import.meta.url).href).then(im=>{
      if(disposed||!live||im.naturalWidth!==2160||im.naturalHeight!==312*welcomeParty.length)return false;
      party=im;
      if(w)render(0);
      return true;
    }).catch(()=>false); // The logo and sign-in are usable even on a failed download.
  }
  function loadWalk(person){
    const id=person.id;
    if(!pending.has(id)){
      // An avatar can change places while the image decodes. Keep that request
      // if it is still on screen, but never allocate an atlas for a departed guest.
      const needed=()=>!disposed&&actors.some(a=>a?.id===id);
      const task=queue.then(()=>needed()?artFor(person,needed):null)
        .catch(()=>null).finally(()=>pending.delete(id));
      pending.set(id,task);queue=task.then(()=>{});
    }
    return pending.get(id);
  }
  function box(){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height){w=h=0;return;}
    w=rect.width;h=rect.height;
    const scale=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1800000/(w*h)));
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const b=frameBounds(w,h);
    for(const [i,a] of actors.entries()){
      if(!a)continue;
      if(intro){
        const p=welcomeParty[i];
        a.endX=.5+(p.x-.5)*clamp(1.55-w/h,1,1.21);
        a.path=p.dir?routeToEdge(w,h,p.dir===1,a.endX,p.y):null;
      }else if(a.path){
        // Preserve distance along the trail instead of clamping a half-exited
        // friend back onto the lawn when a tablet rotates.
        const start=a.entering?seat(i):a.start;
        a.path=routeToEdge(w,h,i===1,...start);
        onRoute(a,w,h,a.progress);
      }else{
        a.x=clamp(a.x,b.left,b.right);a.y=clamp(a.y,b.far,b.near);
        a.tx=clamp(a.tx,b.left,b.right);a.ty=clamp(a.ty,b.far,b.near);
      }
    }
    if(live){
      render(0);
      // A frame requested while the tab was zero-sized has already ended.
      if(!raf&&!motion.matches)wake();
    }
  }
  const observer=new ResizeObserver(box);observer.observe(canvas);
  function seat(i){
    const {left,right,far,near}=frameBounds(w||1,h||1);
    return i===0?[.5,near-.012]:[i===1?left+.052:right-.062,far+.03];
  }
  function retire(a){
    const walk=a?.art?.walk;
    if(walk)walk.width=walk.height=1;
    if(a)a.art=null;
  }
  function spawn(person,i,enter=false){
    retire(actors[i]);
    const [x,y]=seat(i);
    const a={id:person.id,lead:i===0,x,y,tx:x,ty:y,walking:false,hop:0,phase:0,facing:0,size:0,
      rest:time+random(2.4,5.4),signal:0,mark:i===0?time+3:0};
    actors[i]=a;
    if(enter&&!motion.matches)travel(a,i,true);
    loadWalk(person).then(art=>{
      if(disposed||actors[i]!==a)return;
      if(!art){
        missing.add(a.id);actors[i]=null;
        if(i)addGuest(i,enter);
        return;
      }
      a.art=art;
      if(live&&w)render(0);
    });
  }
  function addGuest(i,enter){
    const ids=members.map(m=>m.id).filter(id=>!missing.has(id));
    const visible=actors.filter(Boolean).map(a=>a.id);
    const id=nextFriend(ids,visible,recent);
    if(id)spawn(members.find(m=>m.id===id),i,enter);
    else if(actors[i]?.waitUntil){
      // There is no other eligible friend. Reuse the existing walk atlas.
      travel(actors[i],i,true);
    }
  }
  function cast(hero,owned){
    if(intro||disposed||!hero)return;
    members=owned.filter(m=>m&&walkFile(m.id)&&m.id!==hero.id);
    for(let i=1;i<=2;i++){
      if(actors[i]&&!members.some(m=>m.id===actors[i].id)){
        retire(actors[i]);actors[i]=null;
      }
    }
    if(actors[0]?.id!==hero.id){
      retire(actors[0]);actors[0]=null;
      if(walkFile(hero.id)&&!missing.has(hero.id))spawn(hero,0);
    }
    for(let i=1;i<=2;i++)if(!actors[i])addGuest(i,initialized);
    initialized=true;
  }
  function travel(a,i,entering){
    a.start=entering?seat(i):[a.x,a.y];a.entering=entering;a.progress=entering?1:0;
    a.waitUntil=0;
    a.signal=a.hop=0;a.jumpAt=undefined;a.request=false;
    a.path=routeToEdge(w||1,h||1,i===1,...a.start);
    onRoute(a,w||1,h||1,a.progress);
  }
  function followTrail(a,i,dt){
    if(a.waitUntil){
      if(time<a.waitUntil)return;
      addGuest(i,true);
      return;
    }
    const distance=a.path.at(-1).d;
    const step=dt*a.size*.76;
    a.progress=clamp(a.progress+(a.entering?-1:1)*step/distance,0,1);
    onRoute(a,w,h,a.progress);
    a.walking=true;a.facing=(i===1)===a.entering?1:3;
    a.phase+=step/Math.max(1,a.size*.56)*circle;
    if(a.entering&&a.progress===0){
      settle(a,i);a.rest=time+random(2.3,4.2);
    }else if(!a.entering&&a.progress===1){
      // Even the trailing foot, shadow and hat are beyond the edge here.
      a.waitUntil=time+random(1.25,2.5);
    }
  }
  function settle(a,i){
    [a.x,a.y]=seat(i);
    a.tx=a.x;a.ty=a.y;a.path=null;a.waitUntil=0;
    a.walking=false;a.facing=0;a.rest=time+3;
  }
  function aim(a,x,y){
    a.tx=x;a.ty=y;a.signal=0;a.mark=0;a.rest=0;
  }
  function cheer(a,kind){
    a.mood=kind;a.signal=time+2.15;a.rest=time+random(3,5.8);
    a.tx=a.x;a.ty=a.y;a.facing=kind==='sea'?2:0;a.walking=false;
    if(kind==='sea')a.signal=0;
    if(kind==='heart')a.jumpAt=time;
  }
  function wander(a,i,dt){
    if(a.path){followTrail(a,i,dt);return;}
    const b=frameBounds(w,h);
    if(time>=a.rest){
      if(a.rest>0){
        const [center]=seat(i),r=i ? .052 : .108;
        const dx=(a.x<center?1:-1)*random(.033,r);
        const withFriends=actors.some(other=>other&&!other.lead);
        const spread=w/h<1.15 ? .057 : .088;
        const lawnLeft=w/h>=1.36 ? .281 : b.left;
        const tx=a.lead&&withFriends?clamp(center+dx,.5-spread,.5+spread):clamp(center+dx,lawnLeft,b.right);
        aim(a,tx,i?random(b.far,b.near-.089):random(b.near-.048,b.near));
      }
      const vx=(a.tx-a.x)*w,vy=(a.ty-a.y)*h,d=Math.hypot(vx,vy),step=Math.min(d,dt*a.size*.52);
      if(d<2){
        const kind=a.request?'heart':['sleep','song','sea','flower'][Math.floor(random(0,4))];
        a.request=false;cheer(a,kind);
      }else{
        a.walking=true;a.phase+=step/Math.max(1,a.size*.56)*circle;
        a.x+=vx/d*step/w;a.y+=vy/d*step/h;
        a.facing=Math.abs(vx)>Math.abs(vy)*.68?(vx>0?1:3):(vy>0?0:2);
      }
    }
    a.hop=Math.max(0,Math.sin(clamp((time-(a.jumpAt??-1))/.47,0,1)*Math.PI)*a.size*.105);
  }
  function openScene(a,i,still){
    const p=welcomeParty[i],t=still?6:time;
    const start=p.delay,duration=p.dir?(i<3?2.55:2.08):2.17;
    const u=clamp((t-start)/duration,0,1);
    // Ease to a stop on the last few steps, keeping the travel speed even.
    const progress=u<.84?u/.92:1-((1-u)**2)/(.32*.92);
    const size=Math.min(w*p.size*.993,h*p.size);
    if(a.path){
      onRoute(a,w,h,1-progress);
      a.size=size*(.76+progress*.24);
      a.phase=progress*a.path.at(-1).d/Math.max(1,size*.77)*circle;
    }else{
      const fromY=p.from ? .532 : (i ? .457 : .491);
      a.x=a.endX+((p.from??a.endX)-a.endX)*(1-progress);
      a.y=p.y-(p.y-fromY)*(1-progress);
      a.size=size*(.5+.5*progress);a.phase=progress*(i?2.5:4)*circle;
    }
    a.walking=u<1;
    const leap=clamp((t-3.62-Math.abs(p.x-.5)*1.38)/.51,0,1);
    a.hop=4*leap*(1-leap)*a.size*.151;
    a.signal=t>4.2&&(i===0||i===7||i===8)?5.56:0;
    a.mood=i===0?'heart':i===7?'flower':'song';
  }
  function render(dt){
    const still=motion.matches;
    c.clearRect(0,0,w,h);
    if(!still){
      if(!intro&&time>=swapAt&&!actors.some(a=>a?.path)){
        const first=actors[side]?.art?side:3-side;
        if(actors[first]?.art){
          travel(actors[first],first,false);
          side=3-first;swapAt=time+random(17,23);
        }else swapAt=time+5;
      }
      for(let i=0;i<11;i++){
        const pos=(time*.07+i*.271)%1;
        const k=Math.sin(pos*Math.PI);
        c.globalAlpha=.78*k*k;
        star(c,(.1+.81*((i*.323+.12)%1)+.02*Math.sin(time+i))*w,h*(.8-.52*pos),2+3*k,'#fffce2');
      }
      c.globalAlpha=1;
      if(intro&&time<2.4)for(let i=16;i>=0;i--){
        const t=clamp((time-i*.021)/2.24,0,1);
        star(c,w*(.06+t*.79),h*(.45-.31*Math.sin(t*2.9)),(i?6:19)*(1-i/18),i?'#fff7d5':'#ffdc46',5);
      }
    }
    if(intro&&!party)return;
    if(intro&&!still)celebrate(c,w,h,time);
    for(const [i,a] of actors.entries()){
      if(!a)continue;
      if(intro){openScene(a,i,still);continue;}
      // If Reduce Motion is enabled during a crossing, show a still group
      // on the lawn instead of freezing a guest partly outside the screen.
      if(still&&a.path)settle(a,i);
      a.size=Math.min(w*(a.lead ? .29 : .225),h*(a.lead ? .283 : .21))*(1+(a.y-.66)*1.05);
      if(!still&&a.art)wander(a,i,dt);
    }
    const people=actors.filter(Boolean);
    if(!still&&!intro){
      const bx=w*(.49+.223*Math.cos(time*.54)),by=h*(.44+.095*Math.sin(time*1.72));
      butterfly(c,bx,by,clamp(Math.min(h/680,w/780),.64,1.34),time);
    }
    // Paint the near railing after the walkers on the bridge but before
    // nearer characters, so it cannot cut across a face in the front row.
    const scene=landscape(w,h),railY=scene.y+573*scene.scale;
    let cover=false;
    for(const a of people.sort((a,b)=>a.y-b.y)){
      if(cover&&a.y*h>=railY){foreground(c,background,rail,scene);cover=false;}
      if(still){a.walking=false;a.facing=0;a.hop=0;}
      drawVisitor(c,a,w,h,still?0:time,still,party);
      if(rail&&background?.naturalWidth&&a.y*h<railY){
        const x=(a.x*w-scene.x)/scene.scale;
        if(x>110&&x<435)cover=true;
      }
    }
    if(cover)foreground(c,background,rail,scene);
    if(!still&&!intro){
      if(fly&&time-fly.t<.75){
        const z=(time-fly.t)/.75;
        c.strokeStyle='rgba(255,253,224,'+(1-z)+')';c.lineWidth=3;c.beginPath();c.ellipse(fly.x,fly.y,10+24*z,4+10*z,0,0,circle);c.stroke();
      }
    }
  }
  function frame(now){
    raf=0;if(!live||disposed||document.hidden||!w||!h)return;
    if(!last||now-last>=31||motion.matches){
      const dt=last?Math.min(.08,(now-last)*.001):.033;
      if(!motion.matches&&(!intro||party))time+=dt;
      last=now;render(dt);
    }
    if(!motion.matches)raf=requestAnimationFrame(frame);
  }
  function wake(){
    cancelAnimationFrame(raf);last=0;raf=0;
    if(live&&!disposed&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function hit(e){
    if(!live||intro||!w||!h)return;
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const found=actors.filter(Boolean).sort((a,b)=>b.y-a.y).find(a=>Math.abs(x-w*a.x)<a.size*.38&&y<h*a.y+9&&y>h*a.y-a.size);
    if(found){if(!found.path&&!motion.matches)cheer(found,'heart');return;}
    if(y<h*.43||motion.matches||!actors[0]?.art)return;
    const b=frameBounds(w,h),a=actors[0];
    let tx=clamp(x/w,b.left,b.right),ty=clamp(y/h,b.far,b.near);
    for(const other of actors.slice(1))if(other&&Math.abs(tx-other.x)<a.size*.53/w)tx=other.x+(other.x<.5?1:-1)*a.size*.53/w;
    tx=clamp(tx,b.left,b.right);
    a.request=true;aim(a,tx,ty);fly={x:w*tx,y:h*ty,t:time};
  }
  document.addEventListener('visibilitychange',wake);motion.addEventListener?.('change',wake);canvas.addEventListener('click',hit);
  return {cast,openingReady,run(active){
      if(live===active||disposed)return;
      live=active;
      if(live)box();else wake();
    },
    dispose(){disposed=true;live=false;cancelAnimationFrame(raf);observer.disconnect();actors.forEach(retire);actors=[];members=[];
      document.removeEventListener('visibilitychange',wake);motion.removeEventListener?.('change',wake);canvas.removeEventListener('click',hit);
      party=null;background=null;canvas.width=canvas.height=1;}};
}
