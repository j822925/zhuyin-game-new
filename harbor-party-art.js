import {oval,gradient,poly,noise} from './harbor-tiles.js';
import {star,sea} from './harbor-art.js';
import {character,facing} from './harbor-world-render.js';
import {colors,windAt,windEvery,post,dashPosition,dashTime} from './harbor-party-rules.js';

const fill=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function box(c,x,y,w,h,r,f,edge,l=2){
 r=Math.min(r,h/2,w/2);
 c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
 c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=f;c.fill();
 if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke();}
}
function line(c,x,y,x2,y2,w,tint){
 c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=tint;c.stroke();
}
const save=(c,x,y,k)=>{c.save();c.translate(x,y);c.scale(k,k);};
function cloud(c,x,y,k){
 save(c,x,y,k);oval(c,0,0,67,13,'#fffdf0ae');
 for(const [a,b,r] of [[-24,-8,23],[5,-20,29],[29,-8,18]])oval(c,a,b,r,r*.77,'#ffffefc9');
 box(c,-71,-11,142,19,10,'#fffef0');c.restore();
}
function blooms(c,x,y,k,t='#fff9dd'){
 save(c,x,y,k);
 for(let n=0;n<5;n++){c.rotate(Math.PI*.4);oval(c,0,-5,3.9,5.5,t);}
 oval(c,0,0,4,4,'#ffb542');c.restore();
}
function bush(c,x,y,k,floral=false){
 save(c,x,y,k);
 oval(c,1,4,57,13,'#305d4750');
 for(const [u,v,r] of [[-21,-9,27],[1,-20,34],[33,-6,21],[-5,-2,22]]){
  oval(c,u,v,r,r*.82,'#448557');oval(c,u,v-6,r,r*.75,'#74b852');oval(c,u-4,v-11,r*.85,r*.56,'#a6d656');
  oval(c,u-6,v-16,r*.37,3,'#c1e55c',-.38);
 }
 if(floral)for(let j=0;j<5;j++)blooms(c,j*16-32,-16-12*noise(j),.72,j%2?'#ffb4b1':'#fffbed');
 c.restore();
}
function tree(c,x,y,k,pink=false){
 save(c,x,y,k);
 oval(c,0,0,50,12,'#35573044');poly(c,[-9,2,-6,-87,4,-87,12,2], '#99603a');
 line(c,-1,-22,31,-71,7,'#935434');line(c,0,-42,-31,-74,8,'#844524');
 for(const [u,v,r] of [[-29,-75,33],[24,-81,42],[0,-102,49],[-6,-66,38]]){
  oval(c,u,v,r,r*.86,pink?'#df6683':'#347a54');
  oval(c,u,v-9,r,r*.78,pink?'#f98e9e':'#66aa54');
  oval(c,u-5,v-18,r*.83,r*.6,pink?'#ffbbc5':'#99cc59');
  oval(c,u-10,v-22,r*.37,5,pink?'#ffede1':'#d3eb72',-.33);
  if(pink)blooms(c,u+11,v-9,.8);
  else{oval(c,u+8,v+7,7,7,'#df5030');oval(c,u+6,v+5,4,3,'#ff974b');}
 }
 c.restore();
}
function cottage(c,x,y,k,tint){
 save(c,x,y,k);oval(c,0,1,72,13,'#37704352');
 box(c,-52,-62,104,62,4,'#ffe6a4','#935834');box(c,-46,-58,92,48,3,'#fff4bc');
 box(c,3,-104,19,44,3,'#bd6745');box(c,0,-107,26,9,4,'#ffae66');
 poly(c,[-62,-53,-44,-93,44,-93,62,-53],tint,'#8d542d');
 line(c,-56,-55,56,-55,7,'#9f623d');line(c,-39,-90,39,-90,5,'#ffe68d');
 for(let i=-43;i<=43;i+=12)line(c,i,-86,1.24*i,-59,3,'#fff6b355');
 box(c,-14,-43,28,43,12,'#995434');box(c,-10,-39,20,38,9,'#a35736');oval(c,5,-16,2,2,'#fecc57');
 for(const x of [-33,33]){
  box(c,x-10,-39,20,21,5,'#6ec3c6','#845635');line(c,x,-39,x,-18,2,'#fff');line(c,x-9,-28,x+10,-28,2,'#fffae5');
  box(c,x-13,-16,26,7,2,'#ed9964');for(let j=-1;j<=1;j++)blooms(c,x+7*j,-19,.47,'#ff859f');
 }
 c.restore();
}
function port(c,x,y,k){
 save(c,x,y,k);oval(c,0,1,99,14,'#286d723d');oval(c,0,-11,82,13,'#708e6f');
 poly(c,[-31,-13,-16,-130,16,-130,31,-13],'#fff3ce','#a56a4a');
 for(const j of [0,1]){const y=-113+51*j,x=19+6*j;poly(c,[-x,y,x,y,x+3,y+22,-x-3,y+22],'#ea6c50');}
 box(c,-23,-158,46,31,4,'#ffe873','#775142',4);
 poly(c,[-34,-156,0,-182,34,-156],'#cb5541','#714533',3);oval(c,0,-182,6,6,'#f4b548');
 for(const x of [-24,0,24])line(c,x,-153,x,-128,3,'#995b33');box(c,-30,-130,60,10,5,'#366c81');
 box(c,-8,-47,16,34,8,'#78523e');box(c,-6,-89,12,16,5,'#347282');
 bush(c,-47,-10,.77);bush(c,49,-9,.62);c.restore();
}
function pier(c,w,h){
 c.save();c.translate(w/2,h*.46);
 const p=11;
 poly(c,[-w*.32,0,w*.32,0,w*.74,h*.62,-w*.74,h*.62],'#935733');
 for(let i=0;i<p;i++){
  const u=i*h*.055,v=(i+1)*h*.055,s=w*.32+i*w*.038,t=s+w*.038;
  poly(c,[-s,u+1,s,u+1,t,v-1,-t,v-1],gradient(c,0,u,0,v,'#ffe3a1',i%2?'#f6be76':'#ebb16b'),'#b17644',1);
  for(let j=0;j<12;j++){
   const x=(noise(i*26+j+16)*2-1)*.86*s,y=u+(v-u)*(.18+.63*noise(i*13+j));
   line(c,x,y,x+3+noise(i*7+j)*.14*s,y,1.4,j%3?'#ac603529':'#fff0b778');
  }
  line(c,(i%2?-.25:.27)*s,u+1,(i%2?-.25:.27)*t,v-1,1.4,'#b5744399');
 }
 for(const d of [-1,1])for(let n=0;n<3;n++){
  const x=w*(.32+n*.084)*d,y=n*h*.135;
  save(c,x,y,Math.min(1,w/730));oval(c,0,3,26,9,'#76351f43');
  box(c,-16,-52,32,55,6,'#ab663e','#774124');box(c,-12,-50,6,48,3,'#e79a5c');
  box(c,-19,-34,38,13,6,'#f9dc93','#9d6841');oval(c,0,-51,17,8,'#ffd995');oval(c,0,-51,12,5,'#d99155');oval(c,0,-51,8,3,'#ffc977');c.restore();
 }
 c.restore();
}
function landscape(c,w,h,m){
 const ferry=m==='ferry',r=Math.min(w/950,h/480),k=Math.max(.5,r);
 const sky=gradient(c,0,0,0,h*.31,'#73d7fc','#b6f4f9','#fff7cd');
 fill(c,0,0,w,h,sky);
 oval(c,w*.82,h*.076,45*k,45*k,'#fffadba2');oval(c,w*.82,h*.076,33*k,33*k,'#fff7b2');
 cloud(c,w*.12,h*.081,.94*k);cloud(c,w*.63,h*.099,.64*k);cloud(c,w*.95,h*.144,.83*k);
 for(let i=-1;i<=10;i++){
  const x=w*i*.106,y=h*(.19+.015*noise(27+i));
  oval(c,x,y,w*.12,h*(.058+.105*noise(i+2)),i%2?'#76bbc2':'#94cfc3');
  oval(c,x+17*k,y+h*.024,w*.13,h*(.035+.082*noise(i+4)),i%2?'#8ccc8a':'#96d45e');
 }
 if(ferry){
  c.save();c.translate(0,h*.20);sea(c,w,h*.8);c.restore();
  port(c,w*.85,h*.26,.76*k);
  for(let i=0;i<4;i++)cottage(c,w*(.028+i*.07),h*(.201+i*.01),k*(.63-i*.04),i%2?'#ec7862':'#50bfae');
  for(let j=0;j<50;j++)oval(c,w*noise(j+69),h*(.22+noise(j+11)*.78),w*.02*noise(j+4)+3,2,'#ffffe571');
  pier(c,w,h);
 }else{
  fill(c,0,h*.21,w,h,gradient(c,0,h*.21,0,h,'#aada5a','#cbec80','#9cda5d'));
  for(let j=0;j<95;j++){
   const x=w*noise(j*5+1),y=h*(.26+.77*noise(j+4));
   oval(c,x,y,noise(j+100)*58*k+14,noise(j+7)*10*k+3,j%2?'#50aa4420':'#f8ffc03c');
  }
  for(const d of [-1,1]){
   cottage(c,w*(.5+d*.36),h*.268,k*.83,d>0?'#f28b50':'#e96d51');
   for(let j=0;j<4;j++)tree(c,w*(.5+d*(.216+.083*j)),h*(.232+noise(21+j*7)*.04),k*(.35+.25*(j%2)),j===0);
  }
  for(let i=0;i<18;i++){
   const x=w*i/17;
   if(Math.abs(x-w*.5)>w*.11){
    line(c,x,h*.25,x,h*.32,8*k,'#fff4d0');
    line(c,x,h*.279,x+w/17,h*.279,6*k,'#fbebc1');
    line(c,x,h*.304,x+w/17,h*.304,6*k,'#fffdde');
   }
  }
  for(let j=0;j<112;j++){
   const x=w*noise(j+1),y=h*(.32+.71*noise(j+76));
   if(Math.abs(x-w*.5)>.35*w||j%5===1){
    line(c,x,y,x-3,y-6,2.4,'#65a444');line(c,x,y,x+4,y-5,2,'#85bd35');
    if(j%4===0)blooms(c,x,y,Math.min(.86,k)*.65,j%8?'#ffc18e':'#fffef6');
   }
  }
  for(const d of [-1,1]){
   for(let j=0;j<6;j++)bush(c,w*(.5+d*(.45-j*.047)),h*(.32+.019*noise(j*3)),k*.58,j%2===0);
   tree(c,w*(.5+d*.492),h*.47,k*1.12,d===1);
   bush(c,w*(.5+d*.47),h*.49,k*.85,true);
   for(let j=0;j<6;j++)bush(c,w*(.5+d*(.5-j*.085)),h*(1+noise(j+3)*.04),k*1.35,true);
  }
  oval(c,w*.5,h*.37,w*.139,h*.069,'#94b04b');oval(c,w*.5,h*.363,w*.139,h*.069,'#e5c377');
  oval(c,w*.5,h*.355,w*.139,h*.065,'#ffe7a4');
 }
 const rope=w*.30;
 for(const d of [-1,1])for(let j=0;j<=8;j++){
  const a=j/9,b=(j+1)/9,x=w*(.5+d*.55)-d*rope*a,y=h*(.008+Math.sin(a*Math.PI)*.07);
  const u=w*(.5+d*.55)-d*rope*b,v=h*(.008+Math.sin(b*Math.PI)*.07);
  line(c,x,y,u,v,1.7,'#805137');
  poly(c,[x,y,u,v,(x+u)*.5,(y+v)*.5+23*k],['#f5654b','#fff5cc','#ffcd4a','#25aaae'][j%4]);
 }
}
function paper(c,x,y,k){
 save(c,x,y,k);c.rotate(-.11);
 box(c,-23,-16,46,32,5,'#fff7dc','#9b622e',2);
 poly(c,[-22,-13,0,4,22,-13],null,'#ba7943',2);oval(c,0,2,5,5,'#ff825e');c.restore();
}
function bunny(c,x,y,k){
 save(c,x,y,k);oval(c,0,-2,36,7,'#442f1735');
 for(const d of [-1,1]){
  oval(c,d*15,-93,12,32,'#fef8e8',d*.25);oval(c,d*16,-93,6,24,'#ffc0ae',d*.25);
  oval(c,d*13,-6,11,7,'#984b2c');
 }
 box(c,-22,-47,44,38,13,'#46845e','#f9e5b4',3);
 line(c,14,-44,-12,-11,5,'#db883d');
 oval(c,0,-65,35,31,'#fffdf4');
 for(const d of [-1,1]){
  oval(c,13*d,-63,5,6.5,'#583326');oval(c,13*d-1.3,-66,1.9,2.1,'white');
  oval(c,23*d,-54,7,4.6,'#f9bfaa');oval(c,d*23,-25,8,11,'#fffaf3');
 }
 oval(c,0,-55,3.6,2.8,'#da7d67');poly(c,[-4,-51,0,-48,4,-51],null,'#8b5438',1.4);
 paper(c,8,-23,.80);c.restore();
}
function mail(c,k){
 save(c,0,0,k);
 oval(c,0,1,58,11,'#74542c4a');
 box(c,-12,-56,24,60,6,'#c97b3e','#833c23',3);
 box(c,-36,-38,72,11,5,'#b04b2d','#843d20',2);
 box(c,-43,-123,86,88,20,gradient(c,-38,0,40,0,'#ff6352','#ef5345','#cb3829'),'#8e3e2f',3);
 box(c,-37,-119,50,78,15,'#ff7851','#ffb080',2);
 box(c,-29,-98,35,10,4,'#692419','#fff1be',2);
 paper(c,-11,-67,.68);
 box(c,21,-105,14,52,5,'#ce4234');
 line(c,30,-75,31,-133,6,'#823b24');
 poly(c,[30,-137,60,-137,55,-125,62,-111,30,-111],'#ffce46','#984d1b',2);
 oval(c,30,-74,6,6,'#ffe699');bunny(c,-80,2,.86);
 blooms(c,52,-6,1.15);blooms(c,65,-11,.78,'#ff9280');c.restore();
}
function vessel(c,k,target){
 save(c,0,0,k);
 oval(c,0,0,154,14,'#164d685c');
 box(c,-84,-94,136,72,11,'#ffe8b1','#90472f',3);
 box(c,-95,-108,158,19,6,'#db4334','#9c4830',3);
 box(c,-87,-106,140,6,3,'#ff8860');
 box(c,-35,-132,33,23,5,'#2a5970');box(c,-40,-136,43,8,3,'#fb8457');
 for(const x of [-60,-28,4]){box(c,x-11,-83,24,24,5,'#3987a0','#23556b');line(c,x-6,-66,x+6,-78,4,'#8bdae0');}
 line(c,73,-43,73,-120,5,'#75462b');
 poly(c,[74,-122,116,-110,74,-94],'#ffe477','#a95626',2);
 poly(c,[-140,-51,142,-51,107,-5,-103,-5],gradient(c,0,-47,0,0,'#308aab','#1f4668'),'#284453',3);
 line(c,-141,-48,142,-48,11,'#fff2c6');
 line(c,-142,-55,142,-55,8,'#d4573a');
 for(const x of [-77,-42,0,42,78]){oval(c,x,-28,10,10,'#ffd36b');oval(c,x,-28,7,7,'#194866');oval(c,x-2,-30,3,3,'#7fc4dc');}
 for(let i=-3;i<=3;i++){oval(c,i*38,1,22,3,'#d3fffdca');}
 if(target){
  box(c,-43,-101,86,60,14,'#fffbd0','#8a5330',4);
  box(c,-39,-97,78,52,10,'#fff6c3','#eaa23b',2);
  c.fillStyle='#163d54';c.textAlign='center';c.textBaseline='middle';
  c.font='900 45px system-ui,sans-serif';c.fillText(String(target),0,-72);
 }
 c.restore();
}
function twister(c,x,y,k,t){
 save(c,x,y,k);
 oval(c,0,6,37,10,'#316a6573');
 for(let j=0;j<4;j++){
  const l=j*7+13,z=Math.cos(t+j)*4;
  oval(c,z,-12-12*j,l,11,'#729cc4');oval(c,z,-15-12*j,l-1,10,'#d9f6f9');
  oval(c,z-2,-19-12*j,l-4,5,'white');
 }
 for(const d of [-1,1]){
  oval(c,d*10,-49,3,5,'#295171');oval(c,d*18,-42,5,3,'#f7b6cf');
  blooms(c,Math.sin(t)*43*d,-26+Math.cos(t)*29*d,.74,d>0?'#ff978f':'#ffc24a');
 }
 c.restore();
}
export function sprout(c,x,y,k){
 save(c,x,y,k);oval(c,0,0,29,8,'#435c3864');
 line(c,0,-8,0,-49,8,'#48a06c');oval(c,11,-16,19,8,'#67b946',-.6);oval(c,-12,-26,19,9,'#6dbe47',.53);
 blooms(c,0,-52,3.7,'#fa90b2');oval(c,0,-52,13,13,'#ffe17e');
 for(const d of [-1,1])oval(c,5*d,-53,1.8,2.8,'#724321');
 c.restore();
}
export function iconArt(which){
 const canvas=document.createElement('canvas');canvas.width=560;canvas.height=314;
 const c=canvas.getContext('2d');landscape(c,560,314,which);
 c.translate(280,144);
 if(which==='ferry')vessel(c,.98,7);else mail(c,1.03);
 if(which==='rescue'){twister(c,-142,85,.98,2);sprout(c,138,99,.94);paper(c,26,88,1.7);}
 else for(let n=0;n<3;n++){
  save(c,-86+n*86,80,.95);box(c,-34,-23,68,59,9,'#da8843','#81391c',3);
  for(let j=0;j<4;j++)oval(c,-22+16*j,-20-7*(j%2),12,12,['#eb694a','#81c139','#fabb35'][n]);
  box(c,-34,-11,68,42,4,'#fff1bf','#aa5d2d');
  c.fillStyle='#80341f';c.font='bold 32px sans-serif';c.textAlign='center';c.fillText([2,5,7][n],0,20);c.restore();
 }
 return canvas;
}
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function playground(canvas,state,cast,events){
 const base=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false}),people=new Map();
 const low=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const sprites=cast(redraw);
 let width=0,height=0,dpr=1,frame=0,dead=false,last=-80,spark=0,ship=false,wake;
 const local=()=>[state.me,...state.peers.filter(p=>p.team===state.me.team)];
 function redraw(){if(!dead&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
 function resize(){
  if(dead||!canvas.clientWidth||!canvas.clientHeight)return;
  if(width===canvas.clientWidth&&height===canvas.clientHeight)return;
  width=canvas.clientWidth;height=canvas.clientHeight;
  dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2550000/(width*height)));
  canvas.width=base.width=Math.floor(width*dpr);canvas.height=base.height=Math.floor(height*dpr);
  const c=base.getContext('2d',{alpha:false});c.scale(dpr,dpr);c.lineJoin='round';landscape(c,width,height,state.kind);
  // ResizeObserver runs after animation callbacks. Paint in the same frame
  // so toggling counters or rotating an iPad never shows a cleared canvas.
  cancelAnimationFrame(frame);frame=0;last=-90;draw(performance.now());
 }
 function run(who,x,y,duration){
  if(dead||!who)return;
  let p=people.get(who.id);
  if(!p){p={x:who.x,y:who.y,direction:0};people.set(who.id,p);}
  if(!duration)duration=dashTime(p,x,y);
  p.motion={x,y,ax:p.x,ay:p.y,from:performance.now(),ms:low?10:duration};
  who.x=x;who.y=y;redraw();
 }
 function draw(now){
  frame=0;if(dead||document.hidden||!width||!height)return;
  if(now-last<29){redraw();return;}
  last=now;
  const c=ctx,w=width,h=height,clock=Date.now()+state.skew,ferry=state.kind==='ferry';
  c.setTransform(1,0,0,1,0,0);c.drawImage(base,0,0);
  c.scale(dpr,dpr);
  if(!state.me)return;
  let active=false,delay=Infinity;
  const k=Math.min(w/980,h/550,1.45),actorSize=clamp(Math.min(w*.15,h*.205),48,132);
  const js=Math.min(1.5,Math.max(.42,k))*(ferry?1.19:1.11);
  const destX=w*post[0],destY=h*post[1];
  const elapsed=now-spark;
  const flying=ship&&elapsed<1180&&!low;
  const shift=flying?elapsed<710?Math.pow(elapsed/710,1.6)*w:-((1-(elapsed-710)/470)**2)*w:0;
  c.save();c.translate(destX+shift,destY);
  if(ferry)vessel(c,js,state.card?.target);else mail(c,js);c.restore();
  const group=local(),ids=new Set(group.map(a=>a.id));sprites.keep(group);sprites.get(state.me.avatar,true);
  for(const id of people.keys())if(!ids.has(id))people.delete(id);
  const figures=group.map(who=>{
   if(!people.has(who.id))people.set(who.id,{x:who.x,y:who.y,direction:0});
   const p=people.get(who.id),m=p.motion;
   let phase=0;
   if(m){
    const t=clamp((now-m.from)/m.ms,0,1);
    const at=dashPosition({x:m.x,y:m.y,motion:m},now);p.x=at.x;p.y=at.y;
    if(t>=1){p.motion=null;p.direction=0;}
    else{
     p.direction=facing((m.x-m.ax)*w,(m.y-m.ay)*h);phase=t*m.ms*.020+1;active=true;
    }
   }
   return {who,x:w*p.x,y:h*p.y,p,phase};
  }).sort((a,b)=>a.y-b.y||Number(a.who===state.me)-Number(b.who===state.me));

  for(const f of figures){
   const {who,phase,p}=f,me=who===state.me,height=actorSize*(.87+p.y*.22);
   let {x,y}=f;
   if(!phase&&!me&&who.flowerUntil<=clock){
    const near=figures.filter(g=>g!==f&&Math.abs(g.y-y)<height*.2&&Math.abs(g.x-x)<height*.3);
    if(near.length)x+=([-.58,-.24,.26,.58][who.seatNo]||0)*height;
   }
   x=clamp(x,height*.30,w-height*.30);
   if(who.flowerUntil>clock){
    sprout(c,x,y,height/92);delay=Math.min(delay,who.flowerUntil-clock+20);
   }else character(c,sprites,who,x,y,p.direction,phase,me,height);
   const carry=state.held!==null&&me&&state.card?.options[state.held];
   const minY=Math.max(16,y-height-9);
   if(carry!==false&&carry!=null){
    const s=clamp(height*.235,15,24);
    c.font='900 '+s+'px system-ui,"Microsoft JhengHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
    const bw=c.measureText(carry).width+27;
    const at=clamp(x,bw/2+1,w-bw/2-1);
    box(c,at-bw/2,minY-18,bw,34,11,'#fff8c6','#97612c');c.fillStyle='#743d28';c.fillText(carry,at,minY);
   }else if(me){
    poly(c,[x-9,minY-4,x+9,minY-4,x,minY+6],'#ffde36','#935125',2);
   }else if(who.flowerUntil<=clock){
    const dot=colors[who.team%colors.length];
    oval(c,x,minY,11,11,'#fffddf');oval(c,x,minY,8.5,8.5,dot);
   }
  }
  if(!ferry&&!state.done){
   const wind=windAt(state.start,clock,state.me.team);
   if(wind){
    twister(c,wind.x*w,wind.y*h,clamp(k,.55,1.18),now*.005);
    active=true;events.wind(wind,people.get(state.me.id));
   }else{
    const diff=windEvery-(clock-state.start+6000)%windEvery;
    delay=Math.min(delay,Math.max(90,diff));
   }
  }
  if(spark>0&&elapsed<1100&&!low){
   const v=elapsed/1100;c.globalAlpha=1-v;
   for(let j=0;j<24;j++){
    const a=j*2.63;
    star(c,destX+Math.cos(a)*v*w*.31,destY-h*.08+v*Math.sin(a)*h*.28+v*v*h*.16,
     4+9*(1-v),['#fff196','#fb7258','#fff','#44cddd'][j%4],j%3?5:4);
   }
   c.globalAlpha=1;active=true;
  }
  clearTimeout(wake);
  if(active||flying)redraw();else if(Number.isFinite(delay))wake=setTimeout(redraw,delay);
 }
 const obs=new ResizeObserver(resize);obs.observe(canvas);resize();
 function visible(){if(!document.hidden)redraw();}
 document.addEventListener('visibilitychange',visible);
 return {redraw,run,
  stopAt(who,x,y){
   who.x=x;who.y=y;people.set(who.id,{x,y,direction:0});redraw();
  },
  burst(done){
   ship=done&&state.kind==='ferry';spark=performance.now();redraw();
  },
  reset(){people.clear();spark=0;ship=false;redraw();},
  dispose(){
   dead=true;obs.disconnect();clearTimeout(wake);cancelAnimationFrame(frame);people.clear();sprites.dispose();
   document.removeEventListener('visibilitychange',visible);base.width=base.height=canvas.width=canvas.height=1;
  }};
}
