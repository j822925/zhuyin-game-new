// A small stage for the landing screen. Nothing here mutates the adventure save.
import {islandRole,outfitAsset} from './data/island-wardrobe.js';
import {drawIslandSheet,walkSheetRequestUrl} from './adventure-island-walk-sheet.js';
import {optimizedImage} from './data/portrait-thumbnails.js?v=20261123-starenvoys1';
import {decodeSceneImage} from './adventure-image.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const circle=2*Math.PI;
const smooth=t=>t*t*(3-2*t);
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
  if(url)try{
    const im=await image(url);
    if(!needed())return null;
    if(im.naturalWidth*5===im.naturalHeight*8){
      // Retain a tablet-sized atlas only, with the same anchors and pose key.
      const atlas=document.createElement('canvas');
      atlas.width=atlas.naturalWidth=1536;atlas.height=atlas.naturalHeight=960;atlas.src=url;
      const g=atlas.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,1536,960);
      return {walk:atlas};
    }
  }catch{/* A portrait can still ride in on a cloud. */}
  if(!person.image||!needed())return null;
  const still=await image(optimizedImage(person.image)+'?v=cozy-final');
  return {still};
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
function rider(c,art,x,y,h,t){
  // Some earned friends have a portrait but no approved walking sequence.
  // Give them an actual flying mount, retaining the original artwork.
  const im=art.still,k=Math.min(h*.82/im.naturalHeight,h*.92/im.naturalWidth);
  y-=h*(.09+.027*Math.sin(t*2));
  for(let i=0;i<3;i++)star(c,x+Math.sin(t+i*2)*h*.39,y+h*(.05+.03*i),h*.035,'#ffef85');
  c.drawImage(im,x-im.naturalWidth*k*.5,y-im.naturalHeight*k-h*.065,im.naturalWidth*k,im.naturalHeight*k);
  const puff=c.createLinearGradient(0,y-h*.22,0,y+.03*h);
  puff.addColorStop(0,'#fffef3');puff.addColorStop(.65,'#fffefa');puff.addColorStop(1,'#91d4e5');
  ellipse(c,x,y-h*.037,h*.37,h*.08,puff);
  for(const i of [-1,1,0])ellipse(c,x+h*.205*i,y-h*.092,h*.15,i ? .097*h : .125*h,puff);
}
function book(c,x,y,h,t){
  // Two open covers and a turning page, in the same space as the reader.
  c.save();c.translate(x,y);c.scale(h/180,h/180);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.beginPath();c.moveTo(0,8);c.lineTo(38,-3);c.lineTo(44,23);c.lineTo(0,34);
    c.closePath();c.fillStyle='#358f82';c.fill();c.strokeStyle='#76462a';c.lineWidth=2;c.stroke();
    c.beginPath();c.moveTo(0,5);c.quadraticCurveTo(13,-5,36,-5);c.lineTo(38,-1);c.lineTo(0,9);c.fillStyle='#fffabb';c.fill();
    star(c,20,15,8,'#ffd46a',5);c.restore();
  }
  const turn=Math.cos(t*3.2);
  c.beginPath();c.moveTo(0,6);c.lineTo(turn*34,-4-14*(1-turn*turn));c.lineTo(turn*28,0);c.fillStyle='#fffbe8';c.fill();c.restore();
}
function drawVisitor(c,a,w,h,time,still){
  if(!a.art)return;
  const tall=a.size,x=a.x*w,y=a.y*h;
  c.save();c.globalAlpha=a.alpha;
  ellipse(c,x+tall*.035,y,tall*.28,tall*.049,'#5d492228');
  ellipse(c,x,y,tall*.18,tall*.034,'#44392340');
  if(a.art.walk)drawIslandSheet(c,a.art.walk,{x,y:y-a.hop,height:tall,direction:a.facing,
    frame:a.id==='rabbit'&&!a.walking&&a.facing===0?2:undefined,walking:a.walking&&!still,phase:a.phase,shadow:false});
  else rider(c,a.art,x,y,tall,time);
  if(!still&&a.mood==='book'&&!a.walking&&a.rest>time)book(c,x,y-tall*.32,tall,time);
  else if(a.signal>time&&!still)speech(c,x+tall*.32,y-a.hop-tall*.91,clamp(tall*.146,14,29),a.mood,time);
  else if(a.lead&&!still&&a.mark>time){
    const v=y-a.hop-tall*1.085+Math.sin(time*4)*3;
    star(c,x,v,13,'#fff8d9',5);star(c,x,v,9,'#ffc22a',5);
  }
  c.restore();
}
export function meadow(canvas,{intro=false}={}){
  const c=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,actors=[],members=[],time=0,raf=0,last=0,live=false,disposed=false,swapAt=20,side=1,fly=null;
  const recent=new Set(),pending=new Map();
  let queue=Promise.resolve();
  const random=(lo,hi)=>lo+Math.random()*(hi-lo);
  function portrait(person){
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
    for(const a of actors){
      if(!a)continue;
      a.x=clamp(a.x,b.left,b.right);a.y=clamp(a.y,b.far,b.near);
      a.tx=clamp(a.tx,b.left,b.right);a.ty=clamp(a.ty,b.far,b.near);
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
    if(intro)return i?[.654,near-.067]:[.391,near-.014];
    return i===0?[.5,near-.012]:[i===1?left+.052:right-.062,far+.03];
  }
  function retire(a){
    const walk=a?.art?.walk;
    if(walk)walk.width=walk.height=1;
    if(a)a.art=null;
  }
  function spawn(person,i){
    retire(actors[i]);
    const [x,y]=seat(i);
    const a={id:person.id,lead:i===0,x,y,tx:x,ty:y,alpha:0,walking:false,hop:0,phase:0,facing:0,size:0,
      rest:time+random(2.4,5.4),signal:0,mark:i===0?time+3:0};
    actors[i]=a;
    portrait(person).then(art=>{
      if(disposed||actors[i]!==a)return;
      a.art=art;
      if(live&&w)render(0);
    });
  }
  function addGuest(i){
    const id=nextFriend(members.map(m=>m.id),actors.filter(Boolean).map(a=>a.id),recent);
    if(id)spawn(members.find(m=>m.id===id),i);
  }
  function cast(hero,owned){
    if(disposed||!hero)return;
    members=owned;
    if(actors[0]?.id!==hero.id){
      actors.forEach(retire);actors=[];recent.clear();swapAt=time+19;spawn(hero,0);
    }
    for(let i=1;i<=2;i++){
      if(actors[i]&&!members.some(m=>m.id===actors[i].id)){retire(actors[i]);actors[i]=null;}
      if(!actors[i])addGuest(i);
    }
  }
  function aim(a,x,y){
    a.tx=x;a.ty=y;a.signal=0;a.mark=0;a.rest=0;
  }
  function cheer(a,kind){
    a.mood=kind;a.signal=time+2.15;a.rest=time+random(3,5.8);
    a.tx=a.x;a.ty=a.y;a.facing=kind==='sea'?2:0;a.walking=false;
    if(kind==='sea'||kind==='book')a.signal=0;
    if(kind==='heart')a.jumpAt=time;
  }
  function wander(a,i,dt){
    const b=frameBounds(w,h),x=a.x*w,y=a.y*h;
    if(a.leaving){
      a.alpha=Math.max(0,a.alpha-dt*1.5);
      if(!a.alpha){const old=a.id;addGuest(i);if(actors[i]?.id===old)a.leaving=false;}
      return;
    }
    if(time>=a.rest){
      if(a.rest>0){
        const [center]=seat(i),r=i ? .052 : .108;
        const dx=(a.x<center?1:-1)*random(.033,r);
        const withFriends=actors.some(other=>other&&!other.lead);
        const spread=w/h<1.15 ? .057 : .088;
        const tx=a.lead&&withFriends?clamp(center+dx,.5-spread,.5+spread):clamp(center+dx,b.left,b.right);
        aim(a,tx,i?random(b.far,b.near-.089):random(b.near-.048,b.near));
      }
      const vx=(a.tx-a.x)*w,vy=(a.ty-a.y)*h,d=Math.hypot(vx,vy),step=Math.min(d,dt*a.size*.52);
      if(d<2){
        const kind=a.request?'heart':['sleep','song','sea','flower','book'][Math.floor(random(0,5))];
        a.request=false;cheer(a,kind);
      }else{
        a.walking=true;a.phase+=step/Math.max(1,a.size*.56)*circle;
        a.x+=vx/d*step/w;a.y+=vy/d*step/h;
        a.facing=Math.abs(vx)>Math.abs(vy)*.68?(vx>0?1:3):(vy>0?0:2);
      }
    }
    a.hop=Math.max(0,Math.sin(clamp((time-(a.jumpAt??-1))/.47,0,1)*Math.PI)*a.size*.105);
  }
  function openScene(a,i){
    const end=seat(i),progress=smooth(clamp((time-.18*i)/1.95,0,1));
    const left=i!==1;
    a.x=end[0]+(left?-.144:.173)*(1-progress);a.y=end[1]-.076*(1-progress);
    a.walking=progress<1;a.phase=progress*5*circle;a.facing=a.walking?(left?1:3):0;
    a.mark=0;
    const leap=clamp((time-2.04-i*.15)/.54,0,1);
    a.hop=a.size*.18*4*leap*(1-leap);
    if(time>2.58+i*.15){a.mood=i?'song':'heart';a.signal=4.6;}
  }
  function render(dt){
    const still=motion.matches;
    c.clearRect(0,0,w,h);
    if(!still){
      if(!intro&&time>=swapAt&&members.length>actors.filter(Boolean).length){
        if(actors[side])actors[side].leaving=true;
        side=3-side;swapAt=time+random(19,27);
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
    const people=actors.filter(Boolean);
    for(const [i,a] of actors.entries()){
      if(!a)continue;
      a.size=Math.min(w*(a.lead ? .29 : .225),h*(a.lead ? .283 : .21))*(1+(a.y-.66)*1.05);
      if(a.art&&!a.leaving)a.alpha=still?1:Math.min(1,a.alpha+dt*3);
      if(!still){if(intro)openScene(a,i);else wander(a,i,dt);}
    }
    if(!still&&!intro){
      const bx=w*(.49+.223*Math.cos(time*.54)),by=h*(.44+.095*Math.sin(time*1.72));
      butterfly(c,bx,by,clamp(Math.min(h/680,w/780),.64,1.34),time);
    }
    for(const a of people.sort((a,b)=>a.y-b.y)){
      if(still){a.walking=false;a.facing=0;a.hop=0;}
      drawVisitor(c,a,w,h,still?0:time,still);
    }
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
      if(!motion.matches)time+=dt;
      last=now;render(dt);
    }
    if(!motion.matches)raf=requestAnimationFrame(frame);
  }
  function wake(){
    cancelAnimationFrame(raf);last=0;raf=0;
    if(live&&!disposed&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function hit(e){
    if(!live||intro||!w||!actors[0])return;
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const found=actors.filter(Boolean).sort((a,b)=>b.y-a.y).find(a=>Math.abs(x-w*a.x)<a.size*.38&&y<h*a.y+9&&y>h*a.y-a.size);
    if(found){cheer(found,'heart');if(motion.matches){found.alpha=1;render(0);}return;}
    if(y<h*.43||motion.matches)return;
    const b=frameBounds(w,h),a=actors[0];
    let tx=clamp(x/w,b.left,b.right),ty=clamp(y/h,b.far,b.near);
    for(const other of actors.slice(1))if(other&&Math.abs(tx-other.x)<a.size*.53/w)tx=other.x+(other.x<.5?1:-1)*a.size*.53/w;
    tx=clamp(tx,b.left,b.right);
    a.request=true;aim(a,tx,ty);fly={x:w*tx,y:h*ty,t:time};
  }
  document.addEventListener('visibilitychange',wake);motion.addEventListener?.('change',wake);canvas.addEventListener('click',hit);
  return {cast,run(active){
      if(live===active||disposed)return;
      live=active;
      if(live)box();else wake();
    },
    dispose(){disposed=true;live=false;cancelAnimationFrame(raf);observer.disconnect();actors.forEach(retire);actors=[];members=[];
      document.removeEventListener('visibilitychange',wake);motion.removeEventListener?.('change',wake);canvas.removeEventListener('click',hit);
      canvas.width=canvas.height=1;}};
}
