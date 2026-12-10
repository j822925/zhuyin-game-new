import {loadIslandSheet,drawIslandSheet} from './adventure-island-walk-sheet.js';
import {outfitAsset,residentRole} from './data/island-wardrobe.js';
import {neighborhoods} from './data/island-neighborhoods.js';

// A close-up at each change in the story. Deliveries are shown only after
// the child has actually finished the action, never when a fight is lost.
export const storyBeats={
 bud:{at:'seal',text:'藤結鬆開了，掛著名牌的小苗籃緩緩落地。'},
 sand:{at:'deliver',text:'浮子回到繩上，小船終於穩穩浮起。'},
 stone:{at:'deliver',text:'路石轉向海邊。咚、咚、咚，三聲回音帶出了正確的路。'},
 sail:{at:'deliver',text:'風旗不再打轉，船長看清往港口的方向了。'},
 shell:{at:'deliver',text:'最後一顆珍珠掛回貝鈴。叮！失去的音回來了。'},
 whale:{at:'deliver',text:'搖籃曲唱對了。小鯨游出夢裡的圈圈，把尾巴舒展開來。'},
 watch:{at:'seal',text:'水裡的亮路碎開，真正的暗礁浮現在眼前。'},
 port:{at:'deliver',text:'真正的岸燈亮了！末班船認出了港口，慢慢靠岸。'},
 deep:{at:'seal',text:'兩條假路化成白霧。真正的潮道上，回信星盤正閃著光。'},
 homeward:{at:'deliver',text:'星盤指引著回家的路，最後一位居民也走過了潮道。'}
};
const clip=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clip(t);return t*t*(3-2*t);},lerp=(x,y,t)=>x+(y-x)*t;
const TAU=2*Math.PI;
function ellipse(c,x,y,rx,ry,color){if(rx<=0||ry<=0)return;c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
function path(c,d,fill,stroke=null,lw=2){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke(p);}}
function line(c,x1,y1,x2,y2,color,lw){c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function rings(c,x,y,k,rx,color){if(k<=0||k>=1)return;c.save();c.globalAlpha*=Math.sin(Math.PI*k);c.strokeStyle=color;c.lineWidth=2.7;c.beginPath();c.ellipse(x,y,rx*(.23+.77*k),rx*(.07+.22*k),0,0,TAU);c.stroke();c.restore();}
function glow(c,x,y,r,alpha=1){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,248,184,'+alpha+')');g.addColorStop(.38,'rgba(255,217,101,'+(.56*alpha)+')');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
function pearl(c,x,y,r){const g=c.createRadialGradient(x-r*.3,y-r*.42,1,x,y,r);g.addColorStop(0,'#fffef0');g.addColorStop(.38,'#f4e4c9');g.addColorStop(.77,'#e6afca');g.addColorStop(1,'#737fa0');ellipse(c,x,y,r,r,g);}
function boat(c,x,y,s,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
 path(c,'M-96 -9 Q-45 7 95 -13 Q78 26 33 31 L-58 29 Q-80 20 -96 -9Z','#925b3c','#4b3c33',3);
 path(c,'M-87 -3 Q0 10 85 -6 L74 3 Q0 18 -80 6Z','#e8c48c');
 path(c,'M-51 0 L-36 -24 L24 -27 L44 0Z','#ecdfb7','#564d3b',2);path(c,'M-32 -20 L16 -22 L29 -4 L-37 -3Z','#526f74');
 line(c,49,-5,47,-91,'#574530',4);path(c,'M47 -87 Q67 -74 56 -38 L80 -41 Q76 -66 47 -87Z','#f1d2a1','#927356');c.restore();}
function flag(c,x,y,turn,k){c.save();c.translate(x,y);line(c,0,0,0,-120,'#684730',5);ellipse(c,0,-121,5,5,'#ffdd8f');
 const w=90*turn,wave=Math.sin(k*13)*8*(1-k)+3;
 path(c,'M2 -116 Q'+w*.36+' '+(-129+wave)+' '+w*.64+' -111 Q'+w*.80+' -107 '+w+' -119 L'+w*.78+' -92 L'+w+' -81 Q'+w*.55+' '+(-66-wave)+' '+w*.40+' -86 Q'+w*.18+' -100 2 -86Z','#b24b3b','#774632',2);
 line(c,4,-104,w*.60,-99+wave*.4,'#edc77f',3);c.restore();}
function stone(c,x,y,s,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
 path(c,'M-36 11 L-26 -11 L-4 -25 L20 -17 L39 5 L30 14 L-20 19Z','#657974','#414f4c',2);
 path(c,'M-26 -11 L-4 -25 L20 -17 L6 -11 L-14 0Z','#a8b4a0');c.restore();}
function compass(c,x,y,angle){c.save();c.translate(x,y);ellipse(c,0,13,55,10,'#33494955');ellipse(c,0,0,48,26,'#695238');ellipse(c,0,-4,46,24,'#c49b57');ellipse(c,0,-5,39,19,'#587b79');
 c.save();c.scale(1,.51);c.rotate(angle);path(c,'M0 -37 L7 -6 L32 0 L7 6 L0 35 L-7 6 L-34 0 L-7 -6Z','#ffebad','#806142',1.5);path(c,'M0 -37 L7 -6 L0 1Z','#bd6b45');c.restore();pearl(c,0,-4,4);c.restore();}
function paintBeat(c,id,t,walkers){
 const k=smooth(t),phase=t*TAU;
 if(id==='bud'){
  for(let i=0;i<3;i++){const x=300+i*96,d=smooth((t-i*.09)/.74),y=lerp(91+i%2*15,213,d),a=(1-d)*Math.sin(phase*1.3+i)*.18;
   c.save();c.translate(x,y);c.rotate(a);path(c,'M-27 0 Q-28 -65 0 -82 Q35 -62 28 0',null,'#526b3d',4);path(c,'M-34 -3 Q0 3 34 -3 L25 30 Q0 40 -25 30Z','#bb884a','#685438',3);
   for(let j=-18;j<23;j+=10)line(c,j,-1,j*.72,29,'#e2b87a',2);path(c,'M0 -2 Q-25 -32 -17 -43 Q3 -41 2 -14 Q11 -45 28 -44 Q32 -27 6 -18Z','#6d9450','#4c6e44');
   c.rotate(.18);path(c,'M14 0 L29 -2 L34 6 L29 21 L14 17Z','#ffedb7','#81643b',1.5);line(c,18,6,27,8,'#517755',2);c.restore();}
 }else if(id==='sand'){
  const a=lerp(-.20,0,smooth((t-.15)/.7))+Math.sin(phase*2)*.028*(1-k);
  boat(c,442,187+Math.cos(phase)*2,1.13,a);
  c.strokeStyle='#c7a874';c.lineWidth=3;c.beginPath();c.moveTo(278,200);c.quadraticCurveTo(312,lerp(242,215,k),351,198);c.stroke();
  const y=183+Math.exp(-4*t)*Math.sin(t*15)*19;
  ellipse(c,300,y,13,17,'#e6d2aa');path(c,'M287 '+y+' q13 -5 26 0 l-2 6 q-11 -2 -22 0Z','#bd5b40');
  rings(c,300,y+16,(t*1.3)%1,64,'#d8f2e7');rings(c,442,223,t,134,'#bfe5df');
 }else if(id==='stone'){
  for(let i=0;i<3;i++){const x=286+i*110,y=209-i*13,d=smooth((t-i*.17)/.39);stone(c,x,y,.97,(1-d)*-.7);line(c,x-8,y+1,x+11,y-6,'#f6d88e',3);rings(c,x,y+13,(t-i*.17-.20)*1.85,87,'#f9dfa5');}
 }else if(id==='sail'){
  const dir=lerp(Math.cos(phase*2.7),1,smooth((t-.18)/.61));flag(c,385,234,dir,k);
  for(let i=0;i<4;i++){const x=lerp(246,495,(t+i*.24)%1),y=91+i*24;c.globalAlpha=.45;path(c,'M'+x+' '+y+' q22 -7 48 -2',null,'#f7f2db',2);}c.globalAlpha=1;
 }else if(id==='shell'){
  const a=Math.sin(phase*2.2)*.16*(1-k),px=400+Math.sin(a)*32,py=lerp(225,176,smooth(t/.48));
  c.save();c.translate(400,97);c.rotate(a);path(c,'M0 -22 Q-17 -18 -26 4 Q-28 21 -41 42 Q-4 61 41 42 Q27 23 26 4 Q19 -17 0 -22Z','#efd4a9','#886e58',3);
  for(let i=-2;i<=2;i++)path(c,'M0 -15 Q'+i*9+' 6 '+i*16+' 39',null,'#be9480',2);line(c,0,44,0,85,'#a98755',2);c.restore();
  pearl(c,px,py,13);if(t>.43){glow(c,400,173,39,Math.sin(Math.PI*clip((t-.43)/.4))*.8);for(let i=0;i<3;i++)rings(c,400,177,(t-.42-i*.12)*2.6,118,'#fff0aa');}
 }else if(id==='whale'){
  const s=smooth((t-.24)/.72),x=lerp(337,490,s),y=183+Math.sin(phase)*10;
  rings(c,340,209,t,90,'#caf4ea');c.save();c.translate(x,y);c.rotate(lerp(-.12,.04,s));
  path(c,'M-51 -11 Q-78 -16 -86 -42 Q-73 -44 -57 -27 Q-62 -53 -51 -57 Q-40 -38 -46 -17 Q-8 -47 30 -32 Q64 -30 68 -8 Q64 17 25 20 Q-24 22 -51 -11Z','#668e9a','#33586a',3);
  path(c,'M-24 10 Q15 14 65 -8 Q56 19 24 21 Q-3 22 -24 10Z','#cce0d5');path(c,'M10 -14 q8 7 16 0',null,'#2b5260',2.5);c.restore();
  for(let i=0;i<4;i++){const u=(t*.8+i*.23)%1;ellipse(c,x-36-i*12,y-10-u*45,2+i*.5,2+i*.5,'#d6eee5');}
 }else if(id==='watch'){
  const s=smooth((t-.12)/.75);for(let i=0;i<5;i++){const x=278+i*67,y=215-i*15;stone(c,x,y,.82,0);
   c.save();c.globalAlpha=1-s;path(c,'M'+(x-46)+' '+(y+9)+' l21 -24 70 -7 -15 29Z','#b7e6eb','#eefbf4',2);c.restore();
   rings(c,x,y+11,(t-i*.09)*1.8,56,'#d7eeee');}
 }else if(id==='port'){
  const s=smooth((t-.23)/.7);boat(c,lerp(266,439,s),lerp(170,199,s)+Math.sin(phase)*3,lerp(.57,.81,s),Math.sin(phase*1.4)*.03);
  path(c,'M505 202 L810 275 L810 302 L476 217Z','#997250','#5c4938',2);
  for(let j=0;j<10;j++){const x=511+j*32;line(c,x,204+j*7.6,x-22,218+j*8.3,'#644f3b',1.6);}
  line(c,500,215,500,239,'#614f3c',6);line(c,551,225,551,250,'#614f3c',7);
  line(c,520,212,520,104,'#705740',7);line(c,478,208,564,208,'#68513a',8);
  path(c,'M504 111 L508 78 L532 78 L536 111Z','#d99f4c','#705337',3);path(c,'M501 79 L520 63 L539 79Z','#536d68','#493d35');
  glow(c,520,94,lerp(5,74,smooth(t/.40)),.92);line(c,508,110,535,110,'#6b5136',4);
  rings(c,420,221,(t-.18),101,'#f4ddac');
 }else{
  const final=id==='homeward',s=smooth((t-.06)/.77);
  for(let j=0;j<3;j++){c.save();c.globalAlpha=j===1?1:final?0:1-s;
   for(let i=0;i<6;i++){const x=265+i*48,y=225-i*11+(j-1)*31*(1-i*.06);stone(c,x,y,.43,0);}c.restore();}
  if(final){const x=lerp(274,496,s),y=lerp(209,155,s);for(let i=0;i<3;i++){const xx=x-i*23,yy=y+i*6;
    if(walkers[i])drawIslandSheet(c,walkers[i],{x:xx,y:yy+8,height:38+i*2,direction:1,frame:t>=.97?1:(Math.floor(t*24)+i*2)%8});
    else{ellipse(c,xx,yy+9,8,2.5,'#32474755');line(c,xx-2,yy-1,xx-4,yy+7,'#524b42',3);line(c,xx+2,yy-1,xx+6,yy+6,'#524b42',3);path(c,'M'+(xx-7)+' '+(yy+1)+' q2 -19 7 -18 q6 0 8 19Z',['#8f5781','#406d73','#946f49'][i]);ellipse(c,xx,yy-18,5,5,'#e8bd8c');}}}
  else{compass(c,444,166,lerp(-.8,0,s));glow(c,444,163,53,s*.7);}
 }
}
export function vignetteKey(id,moment){const key=id==='deep'&&moment==='deliver'?'homeward':id;return storyBeats[key]?.at===moment?key:null;}
export function playVignette(host,key,done){
 const wrap=document.createElement('div'),screen=document.createElement('canvas'),skip=document.createElement('button'),caption=document.createElement('span'),world=host.querySelector('.bs-world');
 const region=key==='homeward'?'deep':key,desc=storyBeats[key].text,art=new Image(),walkers=[];
 // Anchor the hull or whale to the water band in its own landscape. A centered
 // crop of the square walking map would put these actors on the paved quay.
 const water={sand:[.48,.438,212],port:[.64,.466,208],whale:[.62,.448,198]}[key];
 wrap.className='bs-arrival bs-vignette';wrap.dataset.beat=key;wrap.dataset.phase='arriving';
 caption.className='bs-arrival-caption';caption.setAttribute('role','status');caption.textContent=desc;
 skip.type='button';skip.textContent='略過動畫';screen.setAttribute('aria-hidden','true');wrap.append(screen,caption,skip);host.append(wrap);world.inert=true;skip.focus({preventScroll:true});
 const ctx=screen.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,span=key==='homeward'?3750:3150;
 let dead=false,finished=false,t0=null,raf=0,last=-Infinity,fraction=0;
 function paint(t){
  const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,1.5);
  if(screen.width!==Math.round(w*d)||screen.height!==Math.round(h*d)){screen.width=Math.round(w*d);screen.height=Math.round(h*d);}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.save();
  const fade=reduced?1:smooth(t/.12);ctx.globalAlpha=fade;
  let ax=w/2,ay=h*.51;
  if(art.naturalWidth){const z=Math.max(w/art.naturalWidth,h/art.naturalHeight)*(reduced?1:1+.031*smooth(t)),iw=art.naturalWidth*z,ih=art.naturalHeight*z;
   const bx=water?Math.min(0,Math.max(w-iw,w*.48-iw*water[0])):(w-iw)/2;
   const by=water?Math.min(0,Math.max(h-ih,h*.53-ih*water[1])):(h-ih)*.49;
   ctx.drawImage(art,bx,by,iw,ih);if(water){ax=bx+iw*water[0];ay=by+ih*water[1];}
  }
  const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'rgba(19,44,49,.29)');shade.addColorStop(.42,'rgba(18,42,48,.07)');shade.addColorStop(1,'rgba(18,42,48,.4)');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  const factor=Math.min(w/485,h/340,water?1.42:2.05);ctx.translate(ax,ay);ctx.scale(factor,factor);ctx.translate(-400,water? -water[2]:-155);
  ctx.lineJoin='round';ctx.lineCap='round';paintBeat(ctx,key,reduced?1:smooth(t),walkers);ctx.restore();
 }
 function finish(){if(dead||finished)return;finished=true;cancelAnimationFrame(raf);fraction=1;paint(1);wrap.dataset.phase='revealed';skip.hidden=true;caption.hidden=true;done();}
 function tick(now){if(dead||finished)return;t0??=now;fraction=clip((now-t0)/(reduced?650:span));if(now-last>=32){last=now;paint(fraction);}if(fraction>=1){finish();return;}raf=requestAnimationFrame(tick);}
 art.onload=()=>{if(!dead)paint(fraction);};art.src='assets/'+(water?'baisha-battles-v1/':'baisha-missions/')+region+'.webp';
 if(key==='homeward')for(const [i,id] of ['bud','sand','port'].entries()){
  const url=outfitAsset(residentRole(neighborhoods[id].sprite).id,'resident');
  loadIslandSheet(url).then(image=>{walkers[i]=image;if(!dead)paint(fraction);}).catch(()=>{});
 }
 skip.onclick=finish;raf=requestAnimationFrame(tick);
 const observer=new ResizeObserver(()=>{if(!dead)paint(fraction);});observer.observe(wrap);
 return {finish,dispose(){if(dead)return;dead=true;observer.disconnect();cancelAnimationFrame(raf);world.inert=false;wrap.remove();}};
}
