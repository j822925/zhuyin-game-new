// Real-time, silent story scenes. Timelines use seconds, drawing actors use ms.
// All sources are local. Only the cast for the current reel is decoded.
import {prepareCastDrawing} from './adventure-candidate-cast-art.js';
import {plazaStory} from './data/baisha-plaza-story.js';
import {postRoute,lampGuide} from './data/baisha-mail-story.js';
import {zoneById} from './data/adventure-zones.js';
import {LAMPS} from './adventure-baisha-lamps.js';
export const storyTitles={
 1:'星翼女帝喚醒十張好友卡',6:'木花盆上的小帆船',9:'比船還大的螃蟹',12:'阿公，船畫對了嗎？',15:'從高處看見一張弓',18:'妹妹，腳跟放下來！',
 21:'永遠為妳留著的位子',24:'兩村的藍旗',27:'泛黃的信封',30:'金燈下的擁抱',31:'椅子上多了一隻狐狸',
 32:'竹籃下的客人',33:'咾咕石牆邊的瓜田',34:'妹妹沒有拉繩子',35:'會移動的貝殼',36:'長椅上的惡夢',37:'照片裡消失的老路',
 38:'三次經過同一塊礁石',39:'一道光和三道光',40:'星盤裂成三條路',41:'十盞星燈的光箭',42:'小小的飯碗',43:'明天，換你當郵差了',
 44:'最甜的那一片',45:'快來，還少了你！',46:'沒有信的日子',47:'打開老照片',48:'小星號靠岸',49:'沿著浮球收網',50:'阿橘跑過星門長橋',51:'鏡子裡的假浪'
};
const extras=['deep','sand','shell','shell','shell','whale','watch','port','deep','deep','deep','deep','shell','port','port','shell','whale','port','sand','fog','watch'];
const clamp=x=>Math.max(0,Math.min(1,x)),pi=Math.PI;
const ease=x=>(1-Math.cos(pi*clamp(x)))/2;
const mix=(a,b,u)=>a+(b-a)*u;
const art=id=>'assets/baisha-battles-v1/'+id+'.webp';
const card=id=>id==='fog'?'assets/expedition/card-starwing-13a40496ca05.webp':zoneById(lampGuide(id)).human;
const durations={1:14,6:11,9:10,11:17,12:20,15:11,18:15,21:13,24:10,27:17,30:14,31:11,36:11,38:14,39:17,40:10,41:26,42:11,43:11,44:16,45:8,46:9,47:9};
const blue='#254354',tan='#824825',peach='#ffcd96',gold='#ffde84',cream='#fff8d8',green='#4d9a68',red='#d65543';
const loadImage=src=>new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=src;});
export function playStory(frame,n,complete,{el,action}){
 const id=n>=31?extras[n-31]:postRoute[Math.ceil(n/3)-1],l=LAMPS[id],intro=n===1,seal=n<31&&n%3===2,loan=n>1&&n<31&&n%3===1;
 const seconds=durations[n]||(loan?7:seal?12:8);
 const screen=el(frame,'div','lp-screen'),canvas=el(screen,'canvas'),sub=el(screen,'div','lp-sub','正在準備故事…'),ctrl=el(frame,'div','post-video-controls');
 canvas.width=1280;canvas.height=720;canvas.setAttribute('aria-label',storyTitles[n]||l.lamp+'的光芒');
 const ctx=canvas.getContext('2d'),meter=el(ctrl,'progress');meter.max=seconds;
 let token=0,live=true,t=0,last=0,paused=false,loaded=false;
 const play=action(ctrl,'暫停',()=>{paused=!paused;play.textContent=paused?'繼續播放':'暫停';last=0;});
 action(ctrl,'重新播放',()=>{t=0;last=0;paused=false;play.textContent='暫停';});
 action(ctrl,'略過動畫',finish,true);
 function dispose(){live=false;cancelAnimationFrame(token);}
 function finish(){if(live){dispose();complete();}}
 const cast={},images={},tasks=[];
 const prepare=(name,spec)=>tasks.push(prepareCastDrawing(spec).then(x=>cast[name]=x).catch(()=>null));
 const img=(name,src)=>tasks.push(loadImage(src).then(i=>images[name]=i));
 // The battle atlas evicts its seventh actor. Two groups of five keep all
 // ten resident for the combined spell without changing the shared renderer.
 const guard=k=>{
  if(n!==41||postRoute.indexOf(k)<5)return prepare(k,{kind:'guardian',id:lampGuide(k)});
  const source='assets/island-battle-cast-20261202-v2/islanders/index.js?lights=second';
  const name='guardian-'+lampGuide(k);
  tasks.push(import(new URL(source,document.baseURI).href).then(async mod=>{
   await mod.prepareIslander(name);
   cast[k]={draw:(c,{action,elapsed,clock,anchor,target})=>mod.drawIslander(c,name,{...anchor,action,clock:clock/1000,target,
     t:action==='idle'?clock%2300/2300:clamp(elapsed/1390),side:'enemy'})};
  }).catch(()=>null));
 };
 img('bg',n===31?'assets/baisha-post/counterview.jpg':art(id));
 if(intro||seal||loan)guard(id);
 if(seal||[35,36,38,40].includes(n)){
  const foe=plazaStory[id].actor;prepare('foe',foe?{kind:'plaza',id:foe}:{kind:'shore',id});
 }
 if(intro||n===41)for(const k of postRoute){img('card'+k,card(k));if(n===41){guard(k);img('coast'+k,art(k));}}
 if(!loan&&!seal&&!intro&&n!==41)prepare('fox',{kind:'hero',id:'fox',outfit:'fox-postman'});
 if(n===15)img('map','assets/exploration/baisha-shore-v1.webp');
 if(n===45)img('sunset','assets/baisha-post/sunset.webp');
 const save=fn=>{ctx.save();try{fn();}finally{ctx.restore();}};
 const at=(x,y,k,fn,a=0)=>save(()=>{ctx.translate(x,y);ctx.rotate(a);ctx.scale(k,k);fn();});
 const alpha=(f,fn)=>{if(f>0)save(()=>{ctx.globalAlpha*=clamp(f);fn();});};
 const ramp=(s,d=1)=>ease((t-s)/d);
 const fade=(a,b,d=.55)=>ramp(a,d)*(1-ramp(b-d,d));
 const sin=(speed=1,offset=0)=>Math.sin(speed*t+offset);
 const fill=(color,edge,w)=>{if(color){ctx.fillStyle=color;ctx.fill();}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w||4;ctx.stroke();}};
 const oval=(x,y,w,h,col,edge,sw)=>{ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,pi*2);fill(col,edge,sw);};
 const rect=(x,y,w,h,col,r=0,edge,sw)=>{ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);fill(col,edge,sw);};
 const path=(d,col,edge,w)=>{const a=new Path2D(d);if(col){ctx.fillStyle=col;ctx.fill(a);}if(edge){ctx.lineWidth=w;ctx.strokeStyle=edge;ctx.stroke(a);}};
 const line=(x,y,X,Y,col,w=5)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);fill(null,col,w);};
 const text=(x,y,v,z=32,col=blue)=>{ctx.textAlign='center';ctx.font='800 '+z+'px system-ui';ctx.fillStyle=col;ctx.fillText(v,x,y);};
 const caption=s=>{if(sub.textContent!==s)sub.textContent=s;};
 const cover=(i,z=1,x=.5,y=.5)=>{if(!i)return;const k=z*Math.max(1280/i.width,720/i.height);ctx.drawImage(i,(1280-k*i.width)*x,(720-k*i.height)*y,i.width*k,i.height*k);};
 function glow(x,y,r,col){
  const a=ctx.createRadialGradient(x,y,1,x,y,r);a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00');oval(x,y,r,r,a);
 }
 function fog(f){
  alpha(f,()=>{rect(0,0,1280,720,'#a4c6dae0');for(let i=0;i<11;i++)glow((i*471+37*t)%1760-240,100+380*(i%4)/3,310,'#fffaf1a1');});
 }
 function sparks(x,y,r,col,qty=42){
  for(let i=0;i<qty;i++){
   const a=i*2.4+.4*t,b=r*((i*13%67)/67+.11*sin(2,i)),X=x+Math.cos(a)*b,Y=y+Math.sin(a)*b*.73;
   const h=2+2*sin(4,i);oval(X,Y,h,h,col);if(i%4===0){line(X-h*3,Y,X+h*3,Y,cream,1.5);line(X,Y-h*3,X,Y+h*3,cream,1.5);}
  }
 }
 function symbol(k,x,y,size){
  const lamp=LAMPS[k];glow(x,y,size*1.65,lamp.hue+'bc');oval(x,y,size*.64,size*.64,'#193644',gold,4);
  at(x,y,size/40,()=>{ctx.translate(-20,-20);path(lamp.path,lamp.hue,cream,1);});
 }
 function act(name,x,y,h,move='idle',since=0,target={x:630,y:355}){
  const a=cast[name];if(!a){
   if(name==='fox')fox(x,y,h/275);
   else if(LAMPS[name])symbol(name,x,y-h*.5,h*.48);
   return;
  }
  try{save(()=>a.draw(ctx,{action:move,elapsed:Math.max(0,t-since)*1000,clock:t*1000,reduced:false,size:720,body:h,anchor:{x,y,height:h},target}));}
  catch{cast[name]=null;}
 }
 function cardFan(time){
  postRoute.forEach((k,i)=>{
   const f=ease((time-.32*i)/1.1);if(!f)return;
   const x=mix(640,190+225*(i%5),f),y=mix(563,170+274*Math.floor(i/5),f);
   at(x,y,.32+.68*f,()=>{
    rect(-94,-115,188,230,'#113e51',17,gold,4);rect(-85,-106,170,186,'#ecf1d9',12);
    const a=images['card'+k];if(a){const b=166/Math.max(a.width,a.height);ctx.drawImage(a,-a.width*b/2,-97,a.width*b,a.height*b);}
    text(0,105,LAMPS[k].guardian,21,cream);
    const on=ease((time-4-.37*i)/.65);if(on>0)symbol(k,62,-80,57*on);
   },(.5-i/10)*(1-f));
  });
 }
 function magic(){
  if(intro){
   alpha(1-ramp(3.3),()=>act('fog',640,615,472,t>2?'skill':'idle',2));
   alpha(ramp(2.6),()=>{rect(0,0,1280,720,'#082739c4');cardFan(t-3);});
   sparks(640,355,670,gold);caption(t<4?'星翼女帝輕輕展開雙翼。':t<10?'十張好友卡，一張接一張地亮了。':'看右上角！每一盞燈都有自己的顏色和圖案。');return;
  }
  if(loan){
   glow(493,318,354,l.hue+'b8');act(id,470,621,511,t<2||t>3.4?'idle':'skill',2,{x:869,y:315});
   alpha(ramp(2.5),()=>{symbol(id,870,315+8*sin(2),171);sparks(870,315,180,l.hue);});
   caption(l.guardian+'　·　'+l.color+l.icon+'　·　'+l.lamp);return;
  }
  const open=ramp(6.9,3.15);
  fog((1-open*.96)*.82);
  alpha(1-ramp(2.35,1.25),()=>{
   act('foe',595,567,410,t>.75?'defeat':'idle',.75);
   for(let i=0;i<4;i++)oval(595,518-i*92*ramp(.38,1.71),293-275*ramp(2.1,1.4),49,null,l.hue,7);
   sparks(595,380,345,l.hue);
  });
  const reveal=ramp(3.3,1.7);
  alpha(reveal,()=>{
   const X=843-158*reveal,Y=641-90*reveal;
   glow(X,Y-221,345,l.hue+'a9');
   if(id==='port')boat(X,Y-25,2,'暖港燈');
   if(id==='watch')for(let i=0;i<24;i++){
    const angle=i*2.4,radius=90+381*open;
    alpha(1-open,()=>at(360+Math.cos(angle)*radius,336+Math.sin(angle)*radius,.44,()=>path('M-12 -37L21 19L-45 22Z','#d9fbffa8',cream,3),angle+t));
   }
   if(id==='deep')for(let i=0;i<10;i++)oval(X+sin(2,i)*370,Y+25*sin(5,i),123,43,'#a1ecffe0');
   act(id,X,Y,413,t>=6.1&&t<7.5?'skill':t>9.3?'victory':'idle',t>9.3?9.3:6.1,{x:188,y:291});
   if(id==='sand'){
    const f=ramp(5.2,1.7),y=501-139*f;
    at(568,y,.75,()=>{oval(0,0,101,130,'#8e4834',gold,9);oval(0,0,76,105,'#416888',gold,4);
     for(let j=0;j<12;j++)oval(88*Math.cos(j*pi/6),118*Math.sin(j*pi/6),10,10,cream);
     oval(0,0,56,56,'#e34c4f',gold);oval(-17,-24,14,13,cream);});
    alpha(f*(1-open),()=>{line(100,0,566,y,gold,9);line(566,y,119,593-581*open,cream,21);glow(566,y,236,gold);});
   }
   if(id==='whale'&&open>.65)alpha(open,()=>{whale(323,417,1,1);child(193,592,1.16,6,{reach:open});});
   if(id==='sail'&&open>.62)alpha(open,()=>banner(296,629,red));
   alpha(1-open,()=>symbol(id,389,413,111));sparks(X,Y-242,365,l.hue);
   alpha(fade(6.2,10,.7),()=>{oval(X,Y-170,1030*open,816*open,null,l.hue,18);glow(X,Y-170,435,l.hue+'92');});
   for(let i=0;i<24;i++)at((i*327+140*t)%1400-60,(i*113+69*t)%794-42,.48+.32*sin(3,i),()=>path(l.path,l.hue,cream,2),i+t);
   if(id==='bud'&&open>.6)pot(328,603,.75,0,open);
   if(id==='sand'&&t>7)for(let i=0;i<4;i++)at(138+i*119,142+(391+i%2*23)*ease((t-7-i*.33)/1.4)+7*sin(3,i),1,()=>{oval(0,0,36,36,red,blue);rect(-36,-12,72,25,cream,6);});
   if(id==='stone'&&open>.9){alpha(ramp(10,1.4),()=>{letter(287,375,1.55);shipMark(287,380,.9);});}
  });
  caption(t<3.45?plazaStory[id].name+'被封印了。':t<7?l.lamp+'亮了，'+l.guardian+'從燈光裡現身！':id==='deep'?'濃霧退開，海岸露出來了。':id==='stone'?'潮水退了。咚、咚！木槌聲從哪裡傳來？':l.guardian+'揮開了毒霧。');
 }
 function ten(){
  if(t<8.5){rect(0,0,1280,720,'#09233bce');cardFan(t);sparks(630,358,673,gold);caption('十張好友卡，十盞星燈。');return;}
  if(t<18){
   rect(0,0,1280,720,'#123556b9');
   postRoute.forEach((k,i)=>{
    const start=8.5+i*.48,x=i===9?351:160+240*(i%5),y=i===9?617:273+283*Math.floor(i/5);
    if(i===9)return;
    alpha(ramp(start,.6),()=>{
     act(k,x,y,211,t<start+1.95?'skill':'idle',start+.55);
     const flight=ramp(start+1,1.2),end=313+(i-4)**2*7;
     alpha(ramp(start+.75),()=>{
      const xx=mix(x,end,flight),yy=mix(y-80,305+(i-4)*57,flight)-87*Math.sin(pi*flight);
      glow(xx,yy,53,LAMPS[k].hue);sparks(xx,yy,36,LAMPS[k].hue,11);
     });
    });
   });
   alpha(ramp(13,.7),()=>{
    rect(0,0,1280,720,'#041229ee');act('deep',861,599,448,t>14.8?'skill':'idle',14.8,{x:360,y:320});
    path('M426 68 Q60 326 426 556 Z',null,'#96eaff',10);const x=301+875*ramp(15.4,1.8);
    line(x-230,311,x,311,cream,11);line(x-35,277,x,311,cream,10);line(x-35,345,x,311,cream,10);glow(x,312,130,'#fffce2');
   });caption(t<13?'九道光，合成一道弓弦。':'幻潮龍皇舉起歸途燈，銀白的光箭穿過毒霧！');
   alpha(ramp(16.95),()=>rect(0,0,1280,720,cream));return;
  }
  const scenes=['bud','stone','sand','sail','shell','watch','port'],u=(t-18)*7/8,index=Math.min(6,Math.floor(u)),k=scenes[index];
  cover(images['coast'+k]);fog(.48*(1-(u-index)));
  if(k==='bud')pot(640,581,1.4,0,1);
  if(k==='stone')whale(640,355,2,1);
  if(k==='sand')boat(640,439,2);
  if(k==='sail'||k==='watch')for(const x of k==='watch'?[350,866]:[610])banner(x,592,k==='watch'?'#408ee2':red);
  if(k==='shell')chime(632,322,2,1);
  if(k==='port')light(636,322);
  caption(['新葉','小鯨魚','漁船','紅旗','貝鈴','兩村的藍旗','暖燈碼頭'][index]+'　·　月沙島的霧散了！');
 }
 function shipMark(x,y,k){
  at(x,y,k,()=>{path('M-67 18H70L43 46H-42Z M-6 -64V8H-55Z M5 -45V8H48Z',tan);});
 }
 function pot(x,y,k,turn,grow){
  at(x,y,k,()=>{
   oval(0,0,129,19,'#172f3259');path('M-106 -135H106L82 -15Q0 12 -82 -15Z','#d09559',tan,5);
   for(let i=-2;i<=2;i++){const h=((i+3+turn*2)%5-2.5)*36;line(h,-127,h*.8,-13,'#ab6e40',3);}
   oval(0,-137,107,25,'#743f2e','#e7ad65',10);alpha(turn,()=>shipMark((1-turn)*114,-64,.7));
   line(0,-135,0,-135-grow*84,green,9);
   for(const d of [-1,1])at(0,-125-grow*58,grow,()=>{ctx.scale(d,1);path('M0 0Q-7 -76 86 -60Q66 4 0 0Z','#82c85d','#377d52',4);line(0,0,64,-52,green,3);});
  });
 }
 function whale(x,y,k,f){
  at(x,y,k,()=>{
   path('M-70 13Q-80 -48 -5 -49Q37 -45 67 3Q110 35 147 -4Q119 62 -15 41Q-51 39 -70 13Z','#b47342',tan,5);
   path('M-68 12Q-1 27 30 18Q22 45 -31 38Q-59 35 -68 12Z','#f7cb82');
   oval(-28,-12,6,7,blue);
   at(144+76*(1-f),-4-46*(1-f),1,()=>path('M0 7Q-48 -16 -41 -49Q-18 -52 0 -27Q23 -49 42 -36Q44 -11 0 7Z','#c78349',tan,5),.4*(1-f));
  });
 }
 function letter(x,y,k,open=false){
  at(x,y,k,()=>{rect(-122,-76,244,152,'#fff4d4',11,tan,5);if(!open){path('M-118 -73L0 5L118 -73M-118 70L-36 -18M118 70L36 -18',null,'#c29164',4);oval(0,10,22,22,red);}});
 }
 function boat(x,y,k,name='小星號'){
  at(x,y+9*sin(2.2),k,()=>{path('M-146 0H130L86 57H-104Z','#785146',blue,5);line(-134,14,116,14,cream,7);rect(-77,-62,133,61,cream,9,blue);rect(-87,-80,153,23,red,6,blue);for(let i=0;i<3;i++)rect(-68+i*42,-49,33,31,'#458898',6);text(0,44,name,23,cream);},.046*sin(2.2));
 }
 function banner(x,y,col){
  at(x,y,1,()=>{line(0,0,0,-317,tan,11);oval(0,-320,10,10,gold);const v=sin(4)*18;path('M0 -309Q83 '+(-321+v)+' 169 -297L145 -256L169 -202Q88 '+(-222+v)+' 0 -216Z',col,cream,3);if(col===red)path('M83 -293Q32 -254 83 -227Z',null,gold,4);});
 }
 function chime(x,y,k,full){
  at(x,y,k,()=>{line(0,-300,0,0,tan,5);path('M-77 20Q-93 -13 -62 -36Q-27 -85 0 -54Q44 -82 62 -36Q91 -9 77 20Q0 55 -77 20Z','#f6b3a6',tan,4);
   for(let j=-2;j<=2;j++)line(j*13,-41,j*29,20,cream,4);
   if(full){line(0,28,0,78,tan);oval(0,78,25,25,cream,'#efb9d1');oval(-7,69,8,8,'white');path('M0 55L-25 41V65L25 41V65Z',red);}
  },full?.17*sin(3):0);
 }
 function light(x,y){line(x,y,x,643,blue,18);glow(x,y,195,'#ffdc74');rect(x-42,y-65,84,123,'#ffda67',9,blue,8);path('M'+(x-62)+' '+(y-65)+'l62 -56l62 56Z',blue);glow(x,y,55,'#fffbd2');}
 function wall(){
  for(let j=0;j<4;j++)for(let i=0;i<14;i++){
   const x=i*105-j%2*49,y=243+j*65,r=(i*37+j*71)%7;
   rect(x,y,102,63,['#bab7a5','#929d95','#9fa198','#c1b39a'][r%4],16,'#6c736a',3);
   for(let q=0;q<8;q++)oval(x+15+(q*39+r*32)%75,y+13+(q*16+r*51)%36,2+q%4,3,'#695f5666');
  }
 }
 function fox(x,y,k=1,reach=0,hat=true,bag=true){
  at(x,y,k,()=>{
   oval(-4,3,100,13,'#32252146');
   at(-36,-55,1,()=>{path('M0 15Q-112 42 -126 -74Q-48 -90 6 -23Z','#e1873c',tan,5);path('M-126 -74Q-95 -82 -69 -70L-96 -50L-85 -23L-112 -27Z',cream);},.28*sin(4));
   for(const d of [-1,1]){oval(28*d,-12,21,14,tan);line(27*d,-22,27*d,-54,'#c6773e',23);}
   rect(-49,-128,98,96,'#315985',27,blue,5);
   for(const d of [-1,1]){
    const X=68*d+reach*27,Y=-62-reach*39;
    line(36*d,-106,X,-91,'#356592',21);line(X,-91,X,Y,'#db802e',21);oval(X,Y,14,15,'#643720');
   }
   if(bag){line(-42,-118,44,-60,tan,10);
   rect(-65,-77,73,52,'#c97938',10,tan);rect(-33,-56,28,24,'#ffe4a5',3,tan,2);}
   at(0,-164+3*sin(2),1,()=>{
    path('M-66 1L-68 -85L-24 -61Q0 -69 28 -61L71 -85L67 0L81 14Q-5 98 -81 14Z','#ec883e',tan,5);
    path('M-79 12Q-37 -6 0 23Q34 -7 79 12Q-4 95 -79 12Z',cream);
    for(const d of [-1,1]){oval(30*d,-1,8,Math.abs(sin(.92))<.07?2:12,blue);oval(30*d-2,-6,3,3,cream);}
    oval(0,21,11,7,blue);path('M-13 32Q0 44 13 32',null,tan,3);
    if(hat){oval(0,-60,58,29,'#336793',blue);rect(-59,-56,119,15,'#224568',8);text(0,-50,'★',26,gold);}
   },.047*sin(1.5));
  });
 }
 // Separate hip/knee, shoulder/elbow, head and hand paths for walking,
 // reaching, squatting and standing on tiptoe. Feet stay on the baseline.
 function child(x,y,k,kind,opt={}){
  const {walk=0,bend=0,toe=0,reach=0,wave=0,face=1,sit=0,eyes=false}=opt;
  const hair=kind>=4?'#eee2cc':'#583e3c',dress=['#ca6152','#3f9993','#ed974b','#9558a2','#8d6a9e','#3f978c','#4b7788'][kind],stride=walk*sin(8,x*.002);
  at(x,y,k,()=>{
   ctx.scale(face,1);oval(0,0,78,11,'#262b3244');
   const hip=-84+51*bend+33*sit-9*toe-4*Math.abs(stride);
   for(const d of [-1,1]){
    const X=22*d+stride*39*d+17*sit,h=-11-Math.max(0,-stride*d)*21;
    const knee=X*.6+31*bend+22*sit;
    line(18*d,hip,knee,hip*.49,'#503f54',25);line(knee,hip*.49,X,h,peach,20);
    at(X,h-3*toe,1,()=>oval(6,0,20,11,blue),toe*.36);
   }
   at(0,hip,1,()=>{
    path('M-48 6L-36 -67Q0 -97 36 -67L48 6Q0 23 -48 6Z',dress,blue,4);
    path('M-26 -65L-19 -43H19L26 -65L32 1H-30Z','#ffedbc');
    for(const d of [-1,1]){
     const ex=d*(44+11*wave)+34*reach,ey=-32-37*wave+5*sin(5,d);
     const X=ex+d*(18-9*reach)+19*reach+wave*17*sin(9),Y=ey+27-60*wave-42*reach;
     line(31*d,-58,ex,ey,dress,21);line(ex,ey,X,Y,peach,16);oval(X,Y,12,13,peach,tan,2);
    }
    at(4,-119+2*sin(2,x),1,()=>{
     if(kind===1||kind===3)for(const d of [-1,1])for(let j=0;j<4;j++)oval(d*(55+3*sin(2,j)),j*17,12,14,hair,tan,2);
     oval(0,-2,61,64,hair,tan,4);oval(2,5,54,51,peach,tan,3);
     path('M-52 -6Q-69 -66 0 -63Q65 -67 55 -10Q21 -11 12 -36Q2 -13 -52 -6Z',hair);
     if(kind===5||kind===2){rect(-47,-79,94,36,gold,18,tan,3);oval(0,-52,75,11,'#f2be62',tan,3);}
     for(const d of [-1,1]){
      const X=22*d+6;
      if(kind===4)oval(X,5,17,16,null,blue,3);
      if(eyes||Math.abs(sin(.99,x*.01))<.069)line(X-6,6,X+6,6,blue,3);
      else{oval(X,5,6,10,blue);oval(X+1,1,2,3,cream);}
      oval(35*d,22,9,5,'#e49270');
     }
     path('M-6 27Q4 '+(eyes?21:38)+' 16 26',null,tan,3);
    },.04*sin(2,x)+.08*wave);
   },.27*bend+.05*stride);
  });
 }
 function bench(){
  rect(240,337,800,134,'#bb7944',18,tan,8);for(let j=0;j<3;j++)line(253,369+j*36,1027,369+j*36,tan,4);
  for(const x of [279,985])rect(x,495,27,114,tan);
  rect(226,462,828,39,'#dd9a5a',9,tan,6);
 }
 function flash(start){alpha(fade(start,start+.56,.18),()=>rect(0,0,1280,720,'#fffef2ef'));}
 function melon(x,y,k){at(x,y,k,()=>{path('M-71 0Q0 120 71 0Z','#ff7165','#457d47',12);for(let i=-2;i<=2;i++)oval(i*20,i%2?29:16,3,5,blue);});}
 function crab(x,y,k){
  at(x,y,k,()=>{for(const d of [-1,1]){line(33*d,0,63*d,-34,red,13);oval(63*d,-37+6*sin(6),d<0?27:14,d<0?24:14,red,tan);for(let j=0;j<3;j++)line(34*d,j*9-9,(77-j*5)*d,11+j*9+4*sin(7,j),red,8);}
   oval(0,0,50,31,'#f57349',tan);for(const d of [-1,1]){oval(15*d,-23,11,15,cream);oval(14*d,-22,5,8,blue);}});
 }
 function village(){
  const u=ramp(1.5,2.6),v=ramp(4,2.4),w=ramp(7,2);
  switch(n){
   case 48:case 49:{
    const ship=n===48,f=ramp(1,4.7);
    for(let j=0;j<3;j++)path('M0 '+(412+j*60)+'q80 '+(34*sin(3,j))+' 160 0t160 0t160 0t160 0t160 0t160 0t160 0t160 0V720H0Z',['#337e9ec1','#1c698fba','#154464b3'][j],cream,3);
    if(ship)light(1071,242);
    const x=177+561*f;
    if(!ship){
     const depth=148*(1-f),a=x+111,b=1146-174*f;
     for(let j=0;j<10;j++){
      const left=a+(b-a)*j/10;line(left,415,left-43*f,448+depth*Math.sin(pi*j/10),'#eef6c995',3);
     }
     for(let j=0;j<5;j++)path('M'+a+' '+(420+j*5)+' Q'+((a+b)/2)+' '+(419+j*76*(1-f))+' '+b+' '+(420+j*5),null,'#f0e3beaa',3);
     for(const X of [a,b]){oval(X,413+5*sin(4),34,34,red,blue);rect(X-33,397,66,33,cream,7);text(X,422,'27',23);}
    }
    child(x+92,401,.95,ship?6:5,{bend:ship?0:.4*(1-f),wave:f});
    boat(x,363,1.61,ship?'小星號':'27 號');
    rect(909,520,401,198,'#a67451',8,tan,5);for(let j=0;j<6;j++)line(928+j*66,524,928+j*66,709,tan,4);
    fox(1055,527,1,.3+.3*sin(6));alpha(v,()=>letter(863,430,.71));
    caption(ship?'金燈照亮水面，小星號終於靠岸了！':'兩顆 27 號浮球中間就是漁網。爺爺收網回港了！');break;
   }
   case 50:{
    const f=ramp(.4,5.5);
    act('fox',159+573*f,536-57*Math.sin(pi*f)+Math.abs(sin(8))*9*(1-f),206+83*f,t>5.6?'victory':'idle',5.6);
    for(let i=0;i<8;i++)alpha(fade(.6+i*.54,2.31+i*.54),()=>oval(145+i*73,523-56*Math.sin(pi*i/8),14,5,'#ffe0ac91'));
    caption(t<4?'橋上的霧散了。阿橘背起郵袋，跑過長橋。':'「等等我！接下來，一起送信吧！」');break;
   }
   case 51:{
    const f=ramp(1.4,2.3);glow(269,259,190,'#6195ff');symbol('watch',264,292,129);
    alpha(1-f,()=>{oval(818,338,229,246,'#b5e6faee',gold,11);path('M639 407Q716 92 971 290Q735 240 999 418Z','#468ead',cream,16);});
    alpha(fade(1,5),()=>{line(293,278,826,310,'#97caff',24);glow(826,310,277,'#dcf8ff');});
    for(let i=0;i<32;i++)alpha(fade(1.8,5),()=>at(821+Math.cos(i*2.4)*(105+437*f),323+Math.sin(i*2.4)*(140+441*f),1,()=>path('M0 0L36 -40L48 22Z','#d1eff9',cream,3),t+i));
    caption(t<3?'真潮燈照著不動的浪花。':'鏡子碎了！藏在假路後面的女爵現身了。');break;
   }
   case 6:
    child(518,601,1.85,2,{bend:u,reach:u});pot(648,610,1.42,v,1);
    fox(1036,602,1.24,w);alpha(w,()=>{letter(954,446,1.14,true);shipMark(954,449,.87);});
    caption(t<4?'孩子蹲下來，慢慢轉動木花盆。':'兩艘小帆船，一模一樣！');break;
   case 9:
   case 32:{
    const f=n===9;boat(860,304,1.25,'27 號');child(842,612,1.49,f?6:5,{bend:.34*u,wave:f?u:0});
    crab(504+143*u,521-38*v,1.13);if(!f)at(508-227*u+7*sin(12),501-145*u,1.21,()=>{rect(-101,-83,202,132,'#ce9551',29,tan);for(let j=0;j<6;j++)line(-92,-65+j*19,92,-65+j*19,gold,7);},-.59*u);
    if(f){alpha(1-v,()=>{letter(640,339,2.55,true);crab(565,359,1.53);shipMark(794,363,.72);});flash(7);}
    caption(f?'一邊大，一邊小。爺爺認出牠了！':t<3?'竹籃自己動了！':'原來是牠在幫我們找網。');break;
   }
   case 12:{
    child(842,598,1.98,6,{reach:u,bend:u*.23});fox(259,591,1.36,u);
    alpha(1-ramp(8),()=>{letter(572,423,1.97,true);shipMark(556,442,2);for(let i=0;i<2;i++)alpha(ramp(3+i*2),()=>child(566+60*i,474,.38-i*.09,i?2:6));});
    alpha(ramp(8),()=>{rect(0,500,1280,235,'#b8804c',12,tan);whale(534,443,2.34,ramp(11,3));sparks(866,461,104,gold,14);});
    caption(t<4?'阿公放下木槌，攤開孫子畫的巷港。':t<9?'船畫對了。再添上阿公和你！':t<14?'這條尾巴剛好接得上。':'把木雕小鯨魚送回老朋友的長椅吧。');break;
   }
   case 15:
    child(352,604,1.42,1,{wave:u});banner(512,651-167*u,red);
    alpha(v,()=>{cover(images.map,1.3-.3*w);rect(0,0,1280,720,'#09364c88');oval(630,349,272,273,'#135071',gold,9);path('M619 128Q210 350 619 564L438 564Q199 376 436 128Z','#79aa68','#eade91',7);});
    caption(t<4?'紅旗升起來了！':'從上往下看，找山腳和大海相接的地方。');break;
   case 18:
   case 33:case 34:case 35:case 46:{
    wall();for(let j=0;j<6;j++){if(n===18&&j<5)continue;oval(125+j*203,605,84,46,'#398351',blue);oval(105+j*203,593,34,23,'#78b252');}
    if(n===35){
     const k=ramp(.85,1.25);
     act('foe',642,701-165*k-91*Math.sin(k*pi),490,'idle');
     chime(234,316,1.59,1);alpha(v,()=>symbol('shell',851,277,99));
     caption('那顆珍珠上，還有妹妹綁的紅色蝴蝶結！');break;
    }
    if(n===33||n===34)chime(660,163,.98,0);
    const toe=n===18?fade(4,8,1.1):0,water=n===33?.5+.48*sin(2):0;
    child(515,582,1.72,1,{reach:water,bend:water*.5+(n===18?.3*w:0)});
    child(798,582,1.4,0,{toe,wave:n===46?v:0,reach:water*.7});
    if(n===33){
     at(377,458+17*water,1,()=>{rect(-62,-33,99,91,'#6895ad',14,blue);line(-49,21,-131,-32,blue,15);},-water);
     for(let i=0;i<18;i++)oval(272-41*water+sin(4,i)*14,453+(i*31+t*252)%139,4,8,'#d0f4ff');
    }else if(n===18){
     for(let i=0;i<2;i++)line(370+305*i,311+i*46,421+305*i,311+i*46,red,9);
     fox(197-124*w,610,1.29,v);rect(204,397,101,67,blue,9);oval(284,430,22,22,'#6eb4b1',gold);
     flash(9);alpha(ramp(10),()=>melon(711,493,1));
    }else if(n===46){fox(107+221*u,597+Math.abs(sin(6))*8*(1-u),1.15,0,true,false);melon(446,461,.83);}
    else {act('fox',243,580,281,t>2.1&&t<3.2?'defend':'idle',2.1);alpha(fade(2,5),()=>text(941,268,'叮！',56,cream));}
    caption(n===33?'兩姊妹在咾咕石牆邊提水、澆瓜。':n===34?'姊姊的手沒有碰到繩子。叮！':n===46?'幾天後，阿橘空著手，又來到了瓜田。':t<4?'石牆上，還留著外婆畫的身高記號。':t<8?'一、二……妹妹，腳跟放下來！':t<11?'喀嚓！':'咦，阿橘又跑到田口去了！');break;
   }
   case 21:case 36:case 37:case 47:{
    const dream=n===36;bench();if(!dream)whale(552,326,1.14,1);
    child(391,541,1.25,4,{sit:1,eyes:dream,wave:n===21?u:0});
    child(889,541,1.25,5,{sit:1,eyes:dream,wave:n===21?u:0});
    if(dream){
     fog(.45);alpha(1-v,()=>child(120+1020*ramp(.1,6),581,1.27,3,{walk:1}));alpha(v,()=>act('foe',639,524,439,'idle'));
    }else if(n===47||n===37){
     if(n===47)fox(201,605,1.18,u);
     alpha(n===37?1-v:u,()=>{letter(640,337,2.67,true);path('M343 285Q620 162 899 265',null,'#c49260',22);for(let j=0;j<3;j++)child(489+153*j,468,1,[4,3,5][j]);});
     if(n===37){fog(.62*v);alpha(v,()=>{act('fox',245+355*v,611,276,'defend',4.8);path('M0 623 Q540 221 1242 510',null,'#ddfffdab',41);});}
    }else {flash(4.7);alpha(v,()=>rect(0,0,1280,720,null,0,cream,62));
     alpha(w,()=>{letter(646,389,2.75,true);text(645,395,'妳的位子，我們一直都留著。',39,tan);});}
    caption(dream?'夢裡，綁辮子的老朋友走過去，卻沒有回頭。':n===37?'舊照片裡的路不見了。前面是礁石！':n===47?'阿橘送來了老朋友的信，還有一張照片。':'長椅中間，還是留著妳的位子。');break;
   }
   case 24:
    for(let i=0;i<2;i++){banner(i?1004:189,553,'#3586f7');child(i?1044-323*u:233+322*u,606,1.41,i?5:4,{face:i?-1:1,wave:v,walk:1-u});}
    caption('兩面藍旗，在老路的兩端迎風飄揚。');break;
   case 38:{
    const phase=(t%3.8)/3.8;
    oval(636,374,141,92,'#374957','#b2a582');if(t<11.4)boat(126+1020*phase,304,1.24);
    glow(322+t*72,205+36*sin(4),102,gold);
    fox(268,583,1.35,t<7.6?.65+.34*sin(7):.52*(1-ramp(8.5,1.8)));
    alpha(ramp(10.8),()=>{act('foe',867,576,347,'idle');symbol('port',641,295,91);});
    caption(t<3.8?'是小星號！':t<7.6?'怎麼又繞回這塊礁石？':t<11?'第三次了……':'原來是會游動的假燈！');break;
   }
   case 27:
    if(t<5.4){boat(1035-314*u,296,1.32);fox(321,614,1.38,u);child(713,601,1.62,4,{reach:u,face:-1});letter(421+140*u,432,1);alpha(v,()=>{letter(650,342,2.3,true);rect(481,229,335,218,'#ead398',7,tan);text(643,344,'給我最愛的女兒們',31,tan);});}
    else if(t<12.4){boat(840,299,1.45);for(let j=0;j<2;j++)child(130+211*j+575*ramp(5.6,6),596,1.24-.2*j,j?0:3,{walk:1});rect(0,0,1280,720,'#d69d4f3d');}
    else{bench();child(771,543,1.45,4,{sit:1});fox(495,527,1.22);letter(735,434,.6);}
    caption(t<5?'新信封裡，裝著爸爸寫的舊信。':t<12?'一聽到船聲，姊妹倆就往碼頭跑。':'阿橘坐了下來，陪阿婆再讀了一遍。');break;
   case 39:case 30:case 42:{
    const close=n===42,hug=n===30?ramp(5.5,5):0,phase=n===39?t%7:t;
    if(close){rect(319,58,633,593,'#995738',24,blue);rect(382,82,512*ramp(.9),540,'#48353b');fox(237,602,1.48,u);}
    else{light(167,213);child(302+193*hug,590,1.83,4,{bend:hug,reach:hug});}
    if(n===39){rect(732,104,486,485,'#544347',12,blue);rect(758,146,429,347,'#fce3b0',6,tan);fog(.31*(1-v));}
    if(!close&&phase<1.34&&t<14)glow(414,384,135,cream);
    for(let i=0;i<3;i++){
     const x=(close?509:834)+i*132-hug*(252+55*i),y=(n===39?474:591)+i*12;
     if(!close||t>1.65)child(x,y,1.32-.18*i,i===2?2:i,{face:-1,walk:hug>0&&hug<1?1:0,wave:hug>.9?0:1});
     if(!close&&phase>2.1+i*1.16&&phase<3+i*1.16&&t<14)glow(x-42,y-126,126,cream);
    }
    if(close||t>13.95&&n===39)alpha(close?v:1,()=>{letter(636,381,2.21,true);for(let i=0;i<3;i++)at(455+178*i,374,1.3-i*.26,()=>{path('M-62 0Q0 110 62 0Z','#6fa8b7',blue,5);oval(0,0,62,15,cream,blue);});});
    caption(close?'叩，叩，叩！弟弟一眼就認出了自己的小碗。':n===39?t<14?'阿婆閃一下，窗邊的孩子各閃一下。':'阿婆的信上，畫了三隻碗。':t<5.5?'這一次，我們看得見彼此了。':'三姊弟跑進了阿婆的懷裡。');break;
   }
   case 40:
    act('foe',667,517,418,t>1.55&&t<2.9?'skill':'idle',1.55);
    for(let i=-1;i<=1;i++)path('M121 556Q614 '+(551+283*i*u)+' 1142 556',null,gold,19);
    alpha(v,()=>symbol('deep',579,348,103));caption('迷途霧蛟甩了一下尾巴，星盤上的路變成了三條！');break;
   case 43:
    fox(462+774*v,591,1.42,0);alpha(1-v,()=>{rect(546,261,211,170,'#b77642',19,tan);rect(632,337,76,68,'#fee4a8',5,tan,4);oval(686,352,22,9,green);});
    alpha(v,()=>{child(686,575,1.67,0,{reach:w});letter(607,457,.68+.41*w);});
    caption(t<5?'郵袋裡，連最後一封信都送出去了。':'噓！這封信，明天再交給他。');break;
   case 31:
    at(647,342,1,()=>{oval(-184+50*sin(4),-52,56,158,'#da7931',tan);});
    fox(606,632,1.97,1);letter(640,419,2.48,true);
    alpha(u,()=>{rect(552,348,176,147,'#c58047',14,tan);text(646,378,'★',36,cream);});
    alpha(v,()=>fox(642,510,.64,0,false));caption('阿橘把自己畫進了那張空椅子。');break;
   case 44:case 45:{
    rect(0,0,1280,720,'#ff994a38');glow(938,179,287,'#ffdf9c');
    for(let i=0;i<6;i++)child(130+206*i,550,1.32,i,{wave:.38+.3*sin(3,i)});
    const dinner=n===44;
    fox(dinner?510+113*u:644,dinner?526+45*v:616-24*v,1.31,v,!dinner||t<4,!dinner||t<4);
    if(dinner){
     alpha(v,()=>{rect(878,343,77,84,'#b97841',9,tan);oval(917,323,52,24,'#385b91',blue);});
     rect(73,490,1140,164,'#a46844',31,tan);for(let i=0;i<5;i++)melon(173+226*i,546,1.04);
     melon(621,514-151*w,.9);alpha(ramp(9),()=>oval(675,382,9,11,'#ff6950'));
    }else alpha(ramp(5.8),()=>cover(images.sunset));
    caption(dinner?t<5?'阿橘送完回信，摘下帽子，掛好了郵袋。':t<10?'終於吃到那一片西瓜了！':'阿橘，你臉上還有瓜汁呢！':'大家往中間靠。咦，阿橘怎麼突然長高了？');break;
   }
  }
 }
 function paint(){
  ctx.lineJoin=ctx.lineCap='round';rect(0,0,1280,720,'#164a59');cover(images.bg,1+.035*t/seconds);
  if(intro||seal||loan)magic();else if(n===41)ten();else village();
  const shade=ctx.createRadialGradient(640,330,303,640,330,817);shade.addColorStop(0,'#06243500');shade.addColorStop(1,'#06243585');rect(0,0,1280,720,shade);
  meter.value=t;
 }
 function tick(now){
  if(!live)return;
  if(!paused&&!document.hidden&&loaded&&(!last||now-last>=32)){
   t+=last?Math.min(.12,(now-last)/1000):0;last=now;
   if(t>=seconds)return finish();
   paint();
  }
  token=requestAnimationFrame(tick);
 }
 Promise.all(tasks).then(()=>{if(!live)return;loaded=true;paint();token=requestAnimationFrame(tick);});
 return {finish,dispose};
}
