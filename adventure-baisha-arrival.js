import {places} from './adventure-shore-terrain.js';
import {paintedView} from './adventure-baisha-viewport.js';

const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function arrivalPhase(ms,reduced=false){
 const t=reduced?ms*4:ms;
 return {landing:ease(t/1600),chart:ease((t-1770)/560),clear:ease((t-2100)/1900),done:t>=4820};
}
const load=src=>{const i=new Image();i.src=src;return i;};
export function empressArrival(host,art,view,onSpeak){
 const world=host.querySelector('.bs-world'),wrap=document.createElement('div'),canvas=document.createElement('canvas'),fog=document.createElement('canvas');
 wrap.className='bs-arrival';wrap.setAttribute('aria-label','星翼女帝降臨，橋頭的霧正在散開');canvas.setAttribute('aria-hidden','true');
 const skip=document.createElement('button');skip.type='button';skip.textContent='略過動畫';
 const caption=document.createElement('span');caption.className='bs-arrival-caption';caption.setAttribute('role','status');
 wrap.append(canvas,caption,skip);host.append(wrap);world.inert=true;skip.focus({preventScroll:true});
 const ctx=canvas.getContext('2d'),mist=fog.getContext('2d'),portrait=load(art),map=load('assets/exploration/baisha-shore-v1.webp');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,start=0,ended=false,disposed=false,elapsed=0,last=-Infinity,ready=false;
 function paint(t){
  const {landing,chart,clear}=arrivalPhase(t,motion.matches);
  const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio||1,1.5);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  const v=view()||{x:w/2,y:h*.62,height:h*.18},size=Math.min(h*.39,Math.max(65,v.height*1.65),w*.31);
  const right=v.x<w*.62,side=right?1:-1;
  const footX=Math.max(size*.53,Math.min(w-size*.53,v.x+side*(v.height*.6+size*.39)));
  const footY=Math.max(size+4,Math.min(h-20,v.y-5));
  if(chart<1){
   const x=footX+side*size*(1-landing)*.55, y=motion.matches?footY:mix(-size*.15,footY,landing);
   ctx.save();ctx.globalAlpha=(1-chart)*landing*.27;ctx.fillStyle='#554627';ctx.beginPath();ctx.ellipse(footX,footY+1,size*.26,Math.max(2,size*.035),0,0,Math.PI*2);ctx.fill();ctx.restore();
   if(!motion.matches){
    ctx.save();
    for(let j=0;j<15;j++){const s=(t*.00045+j*.17)%1;const px=x+Math.sin(j*3.9+s*4)*size*.39,py=y-size*(.42+s*.85);ctx.globalAlpha=Math.sin(s*Math.PI)*(1-chart)*.8;ctx.fillStyle=j%3?'#fff6ca':'#ffce80';ctx.beginPath();ctx.ellipse(px,py,1+size*.009,2+size*.017,.35,0,Math.PI*2);ctx.fill();}
    ctx.restore();
   }
   if(portrait.naturalWidth){const width=size*portrait.naturalWidth/portrait.naturalHeight;ctx.drawImage(portrait,x-width/2,y-size,width,size);}
  }
  if(chart>0){
   ctx.save();ctx.globalAlpha=chart;
   const cover=Math.max(w/1536,h/1024),desired=Math.min(w/890,h/510)*mix(1.09,1,clear);
   const view=paintedView(w,h,1536,1024,desired/cover,mix(775,837,clear),595);
   const {scale}=view,pt=([x,y])=>[(x-view.left)*scale,(y-view.top)*scale];
   const [mx,my]=pt([0,0]);ctx.fillStyle='#95b6b9';ctx.fillRect(0,0,w,h);
   if(map.naturalWidth)ctx.drawImage(map,mx,my,1536*scale,1024*scale);
   const s=.5,fw=Math.ceil(w*s),fh=Math.ceil(h*s);
   if(fog.width!==fw||fog.height!==fh){fog.width=fw;fog.height=fh;}
   mist.setTransform(s,0,0,s,0,0);mist.globalCompositeOperation='source-over';mist.clearRect(0,0,w+2,h+2);
   const haze=mist.createLinearGradient(0,0,w*.4,h);haze.addColorStop(0,'#edf3f3');haze.addColorStop(.55,'rgba(236,243,241,.96)');haze.addColorStop(1,'#dce9ea');mist.fillStyle=haze;mist.fillRect(0,0,w+2,h+2);
   mist.globalCompositeOperation='destination-out';
   const hole=(x,y,rx,ry,amount)=>{mist.save();mist.translate(x,y);mist.scale(Math.max(1,rx),Math.max(1,ry));const g=mist.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+amount+')');g.addColorStop(.53,'rgba(0,0,0,'+amount*.92+')');g.addColorStop(1,'transparent');mist.fillStyle=g;mist.fillRect(-1,-1,2,2);mist.restore();};
   const [sx,sy]=pt(places.s3);hole(sx,sy,scale*153,scale*105,.87);
   for(const [i,id] of ['bud','sand'].entries()){
    const [dx,dy]=pt(places[id]),spread=ease((clear-i*.12)/(1-i*.12));
    for(let j=1;j<=7;j++){const f=j/7,k=clamp((spread-f+.19)*5.8);if(k)hole(mix(sx,dx,f),mix(sy,dy,f),scale*(id==='sand'?175:135),scale*109,k*.95);}
   }
   ctx.drawImage(fog,0,0,w,h);
   for(const [i,[id,label]] of [['bud','通梁榕根路'],['sand','通梁潮灘']].entries()){
    const a=ease((clear-.34-i*.14)/.34);if(!a)continue;
    const [x,y]=pt(places[id]);ctx.save();ctx.globalAlpha=a*chart;ctx.fillStyle='#ffdf81';ctx.strokeStyle='#705131';ctx.lineWidth=1.7;ctx.beginPath();ctx.arc(x,y,5.5,0,7);ctx.fill();ctx.stroke();
    const font=Math.max(15,Math.min(23,w*.030));ctx.font='bold '+font+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const bw=ctx.measureText(label).width+20,bh=font+12,xx=Math.max(bw/2+3,Math.min(w-bw/2-3,x));
    ctx.fillStyle='rgba(26,59,63,.93)';ctx.beginPath();const lx=xx-bw/2,ly=Math.max(4,Math.min(h-bh-4,y-bh-8)),r=bh/2;
    ctx.moveTo(lx+r,ly);ctx.arcTo(lx+bw,ly,lx+bw,ly+bh,r);ctx.arcTo(lx+bw,ly+bh,lx,ly+bh,r);ctx.arcTo(lx,ly+bh,lx,ly,r);ctx.arcTo(lx,ly,lx+bw,ly,r);ctx.fill();
    ctx.fillStyle='#fff8da';ctx.fillText(label,xx,ly+bh/2);ctx.restore();
   }
   ctx.restore();
  }
  const message=chart>=.35?'霧漸漸散了，兩條路露了出來……':'一道星光落在隊伍身旁……';
  if(caption.textContent!==message)caption.textContent=message;
 }
 function finish(){
  if(disposed||ended)return;ended=true;cancelAnimationFrame(raf);elapsed=5000;paint(elapsed);
  skip.hidden=true;caption.hidden=true;wrap.dataset.phase='revealed';onSpeak();
 }
 function tick(now){
  if(disposed||ended)return;
  if(!ready){raf=requestAnimationFrame(tick);return;}
  start||=now;elapsed=now-start;
  if(now-last>=1000/30){last=now;paint(elapsed);}
  if(arrivalPhase(elapsed,motion.matches).done){finish();return;}
  raf=requestAnimationFrame(tick);
 }
 skip.onclick=finish;const observer=new ResizeObserver(()=>{if(!disposed)paint(elapsed);});observer.observe(wrap);
 // A slow or missing illustration must never strand a saved victory.
 const limit=setTimeout(()=>{ready=true;},1400);
 Promise.allSettled([portrait.decode(),map.decode()]).then(()=>{ready=true;if(ended&&!disposed)paint(elapsed);});
 wrap.dataset.phase='arriving';raf=requestAnimationFrame(tick);
 return {finish,dispose(){if(disposed)return;disposed=true;clearTimeout(limit);cancelAnimationFrame(raf);observer.disconnect();world.inert=false;wrap.remove();}};
}
