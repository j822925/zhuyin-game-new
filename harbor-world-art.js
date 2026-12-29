// Lightweight, reusable scenery. Each pictogram is drawn at most once per
// visit, and retired with the scene. No external texture requests.
import {gradient as grad,poly,oval,diamond,flower,paintBlock,color,tree} from './harbor-tiles.js';
import {star,boat} from './harbor-art.js';
import {seed} from './harbor-fields.js';
export const biomes={
 camp:['#acd760','#bf873f','#f7e29f'],cedar:['#72b761','#805039','#f3db9c'],bloom:['#b6d967','#a9734e','#ffe2ba'],
 lagoon:['#83cf8b','#9f7244','#eacc97'],meadow:['#d7db66','#af7941','#fae19b'],snow:['#e2f6fa','#6788a8','#bbd6e1'],
 canyon:['#e5a062','#9c5239','#f9d59c'],glow:['#51648a','#30334c','#817f9a'],amber:['#76536a','#342b48','#ac7b6d'],crystal:['#565788','#332e59','#8f8ecb']
};
function line(c,p,col,w=2){
 c.beginPath();c.moveTo(p[0],p[1]);
 for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
 c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
function glow(c,x,y,r,col,power='ae'){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,col+power);g.addColorStop(1,col+'00');oval(c,x,y,r,r,g);
}
function plank(c,x,y,w,h,shade=false){
 rect(c,x,y,w,h,shade?'#7a4325':'#9a5325');
 rect(c,x+1,y+1,w-2,h-3,shade?'#a65731':'#cc8144');
 rect(c,x+2,y+1,w-4,2,'#ffde88');rect(c,x+2,y+2,1.3,h-5,'#ffbd69');
}
function top(c,k,t,n){
 const [soil,,trail]=biomes[t],kind=k==='path'||k==='clearing'?'road':k==='deck'?'dock':k;
 const base=kind==='road'?trail:kind==='sand'?'#f6d89a':kind==='water'?'#48bbce':kind==='dock'?'#edb96e':soil;
 const delta=[-3,4,-5,2][n];
 const col=color(base,delta);
 diamond(c,1.034,grad(c,-24,-18,18,21,color(base,delta+7),col,color(base,delta-6)));
 if(kind==='dock'){
  for(let j=0;j<5;j++){
   const u=j*9.6,v=j*4.8;
   line(c,[-48+u,v,u,v-24],'#80512f',2);
   line(c,[-46+u,v+1,u+2,v-23],'#ffe4a5',1.8);
   oval(c,u+2,v-20,2.1,1,'#815637');
  }
  line(c,[-48,0,0,24,48,0],'#99532c',2);return;
 }
 if(kind==='water'){
  for(let j=0;j<3;j++){
   const u=seed(n,j)*30-19,v=seed(j,99,n)*18-9;
   line(c,[u-5,v,u,v+1,u+11,v-2],j?'#dcfff553':'#36a6ca99',1.8);
  }
  return;
 }
 const black=t==='glow'||t==='amber'||t==='crystal',detail=kind==='cave'||kind==='road'||kind==='canyon'||kind==='sand'||kind==='snow';
 if(detail){
  for(let j=0;j<9;j++){
   const a=seed(n,j,41)-.5,b=seed(j,6,n)-.5,v=(a+b)*20,u=(a-b)*40;
   oval(c,u,v,j%3+2,j%3*.45+.9,black?'#14142530':'#773d1b24');
   oval(c,u,v-1.3,j%3+1.6,j%3*.45+.65,black?'#c3cbf233':'#fff8c57f');
  }
 }else{
  for(let j=0;j<12;j++){
   const a=seed(n,j,11)-.5,b=seed(j,6,n)-.5,v=(a+b)*22,u=(a-b)*41;
   line(c,[u-2,v,u+2,v+1],j%2?'#f9ff9b64':'#41754538',1.65);
   if(j%6===0)poly(c,[u-5,v-5,u,v-2,u+2,v-8,u+3,v-3,u+8,v-5,u+2,v+1,u-1,v],j?'#4d962f7a':'#759d315a');
  }
  if(n===2){flower(c,-11,2,.39,'#fffadb');flower(c,1,-4,.3,'#ffea7d');}
 }
}
function soil(c,k,n){
 const [leaf,base]=biomes[k];
 for(const side of [-1,1]){
  c.save();c.transform(side,-.5,0,1,0,24);
  rect(c,-.5,-.5,49,90,grad(c,0,0,0,90,color(base,side===1?-27:3),color(base,side===1?-58:-23)));
  rect(c,0,0,48,5,color(leaf,side===1?-55:-30));
  for(let j=1;j<=6;j++){
   const u=seed(n,j,5)*33,v=seed(j,n,34)*52+10;
   rect(c,u,v,6+seed(j,n,81)*9,4,'#46293147');rect(c,u,v+.2,4,1.3,'#fdd88f61');
  }
  c.restore();
 }
}
function pine(c,snow=false){
 oval(c,6,-1,41,15,'#163f4e36');
 plank(c,-7,-63,14,66,true);
 const sets=snow?['#ddeefc','#8ac6d5','#427b9b']:['#aedf61','#4ab96a','#176e63'];
 for(let j=0;j<3;j++){
  const y=-31-j*25,w=43-j*7;
  poly(c,[-w,y+4,0,y-52,w,y+3,22,y+9,13,y+5,5,y+14,-11,y+8,-20,y+11],grad(c,-w*.86,y-29,w*.86,y+1,...sets),'#295e5d',1.5);
  poly(c,[-w,y+3,0,y-52,-9,y-11,-19,y-17,-20,y-10],snow?'#fff':'#d7ec6873');
  line(c,[w*.28,y-27,w*.49,y-10,w*.22,y-13,w*.31,y+1],'#244f5d60',2);
 }
}
function blossom(c){
 oval(c,4,0,41,15,'#405a3e42');
 line(c,[4,-1,-3,-34,-27,-55],'#6e4336',12);line(c,[-4,-28,26,-55],'#764031',10);
 line(c,[2,-1,-6,-31,-19,-49],'#ab6e40',4);
 for(const [x,y,r] of [[-19,-56,30],[13,-62,28],[1,-80,29],[-32,-48,15],[30,-49,18],[0,-49,21]]){
  oval(c,x,y,r*1.08,r,grad(c,x-5,y-r,x+3,y+r,'#fff4cc','#ffaeba','#cd5484'));
  for(let j=0;j<6;j++)flower(c,x+seed(x,j)*r*1.3-r*.7,y+seed(y,j)*r-r*.6,.43,j%2?'#ffe2e6':'#fff6d0');
 }
}
function shard(c,x,y,w,h,col,angle){
 c.save();c.translate(x,y);c.rotate(angle);
 const tip=-h*.75;
 poly(c,[-w,tip,0,-h,w,tip,w*.72,0,-w*.72,0],grad(c,0,-h,0,0,color(col,85),col,color(col,-50)),'#32295098',1.5);
 poly(c,[-w,tip,-.2*w,tip+4,-.1*w,-3,-w*.72,0],'#ffffff7e');
 poly(c,[-.2*w,tip+4,0,-h,w,tip],'#fffef594');poly(c,[w,tip,w*.72,0,w*.15,-1],'#30238b4c');
 line(c,[-w+1,tip,-1,-h,-w*.2,tip+4,w-1,tip],'#fff9e1ca',1.5);c.restore();
}
function rock(c,k,t){
 const wall=k==='wall'||k==='cliff',n=t==='snow'?'#afcad8':t==='canyon'?'#c97843':wall?biomes[t][1]:'#7d8498';
 oval(c,5,1,41,17,'#241c3e47');
 if(wall){
  for(const [x,y,w,h] of [[1,0,46,65],[-25,1,20,19],[19,9,26,32],[5,16,16,13]]){
   poly(c,[x-w,y,x-w*.77,y-h+7,x-w*.29,y-h-9,x+w*.79,y-h+4,x+w,y-5,x+w*.22,y+10],grad(c,x-w,y-h*.9,x+w,y-8,color(n,49),n,color(n,-33)),'#26223e66',1.8);
   poly(c,[x-w*.77,y-h+7,x-w*.29,y-h-9,x+w*.79,y-h+4,x+w*.18,y-h*.64],color(n,54));
  }
  if(k==='wall')line(c,[-19,-48,1,-39,10,-44,7,-31,20,-25],'#f7e5ff35',2.6);
  return;
 }
 for(const [x,y,s] of [[4,-8,1],[-16,0,.73],[19,3,.52],[0,8,.37]]){
  c.save();c.translate(x,y);c.scale(s,s);
  poly(c,[-26,-15,-18,-33,4,-45,23,-34,29,-6,8,6,-19,2],grad(c,-21,-28,12,1,color(n,44),n,color(n,-33)),'#392e4077',2);
  poly(c,[-23,-25,-18,-33,4,-45,23,-34,2,-23],color(n,48));poly(c,[2,-23,23,-34,29,-6,8,6],color(n,-12));
  line(c,[-22,-23,2,-23,22,-34],'#ffffff74',1.8);c.restore();
 }
 if(k==='stone')return;
 const col={cu:'#ff9553',gem:'#bc87ff',jade:'#42e5bd',gold:'#ffc33b'}[k];
 glow(c,-1,-23,51,col,'69');
 shard(c,5,0,12,42,col,.61);shard(c,-9,0,12,52,col,-.41);shard(c,1,-3,13,65,col,.12);
 star(c,-8,-49,6,'#ffffe6',4);star(c,24,-30,4,'#ffffef',4);
}
function shroom(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 glow(c,0,-24,52,'#69e1ff','77');
 oval(c,0,2,9,5,'#3c304c');rect(c,-4,-25,8,25,grad(c,-4,0,3,0,'#88bcea','#eeffcc','#48a7ca'));
 oval(c,0,-21,22,9,'#b1f8ff');oval(c,0,-26,21,15,grad(c,-5,-41,5,-21,'#e9fffb','#67e5ee','#5d93da'));
 for(const [u,v] of [[-11,-28],[0,-35],[9,-28],[-4,-25]])oval(c,u,v,3,2,'#fffdec');c.restore();
}
function flag(c,x,y){
 line(c,[x,y,x,y-55],'#a36039',4);
 poly(c,[x,y-52,x+31,y-47,x+21,y-37,x+31,y-28,x,y-33],'#f36842','#ae4429',1.6);
 star(c,x+10,y-41,7,'#ffefa5',5);oval(c,x,y-56,3.6,3.6,'#ffc343');
}
function landmark(c,k,t){
 const blue='#34687a',edge='#77402a';
 oval(c,4,1,64,20,'#16273f3a');
 if(k==='tent'){
  poly(c,[-70,-1,-25,-81,27,-96,66,-20,8,10],'#e08033',edge,2.2);
  poly(c,[-26,-80,27,-96,66,-21,8,10],grad(c,0,-88,20,-10,'#ffda61','#eda437','#dc5429'),edge,2);
  for(let j=0;j<2;j++)poly(c,[-20+22*j,-81-6*j,-11+22*j,-84-6*j,26+22*j,1-11*j,17+22*j,6-11*j],'#fff2c4');
  poly(c,[-70,-1,-25,-81,8,10],grad(c,-38,-70,-16,11,'#fffddd','#ffc657','#fb9d2c'),edge,2);
  poly(c,[-58,-1,-25,-61,-4,8],'#5e4130',edge,2);
  poly(c,[-26,-59,-18,-3,-6,5],'#ffe59a');
  line(c,[-71,2,-26,-83,11,10],'#fff5c6',4);
  star(c,-25,-65,10,'#fffce7',5);flag(c,25,-83);
  for(const [x,y] of [[20,11],[42,4],[-81,-8]]){
   plank(c,x,y-16,24,19);line(c,[x+1,y-15,x+20,y+1],'#fed784',2);
  }
  c.save();c.translate(-64,3);c.scale(.76,.76);paintBlock(c,'l');c.restore();
 }else if(k==='gate'){
  for(const [x,y,s] of [[-32,-9,1.07],[29,-5,1.03],[0,-39,1.09]]){
   c.save();c.translate(x,y);c.scale(s,s);rock(c,'wall',t);c.restore();
  }
  poly(c,[-41,0,-41,-63,41,-63,41,0],'#231e36');glow(c,1,-19,42,'#6bcfea','8f');
  for(const x of [-46,32])plank(c,x,-73,14,78,true);
  plank(c,-55,-78,110,15);
  for(const x of [-43,37])oval(c,x,-71,3,3,'#67302a');
  for(const x of [-17,17])line(c,[x,-14,x*1.4,21],'#cedae6',4);
  for(let j=0;j<4;j++)plank(c,-22-j*2,-15+j*10,44+4*j,6);
  shard(c,-51,4,8,42,'#4be8e6',-.43);shard(c,38,9,9,31,'#8d96ff',.24);
  c.save();c.translate(28,-23);c.scale(.54,.54);paintBlock(c,'l');c.restore();
 }else if(k==='ladder'){
  glow(c,0,-48,104,'#ffd372');
  for(const x of [-28,15])plank(c,x,-104,12,106);
  for(let j=0;j<6;j++)plank(c,-26,-18-15*j,52,7);
  for(const x of [-25,26])shroom(c,x+16,0,.65);
  poly(c,[-17,-106,0,-121,17,-106,7,-106,7,-96,-6,-96,-6,-106],'#fff8c6','#ba7630',2);
 }else if(k==='well'){
  glow(c,0,-44,115,'#6cfde6');
  oval(c,0,0,61,23,'#3e4880');oval(c,0,-10,61,24,'#829ed6');oval(c,0,-9,51,20,'#4bdeeb');
  for(const x of [-25,24,0])shard(c,x,-5,x?14:23,x?64:95,x?'#76fff2':'#b090ff',x/55);
 }else if(k==='boat')boat(c,0,0,.75);
 else{
  const clock=k==='tower',h=clock?117:77;
  poly(c,[-40,0,-28,-h,25,-h,39,0,0,12],grad(c,-30,-58,24,-15,'#fffdeb','#f6d18e','#bb7342'),edge,2.5);
  for(let n=0;n<3;n++)rect(c,-29,-h+n*22+7,58,6,'#a4542c51');
  plank(c,-13,-31,26,39,true);
  poly(c,[-46,-h+4,0,-h-39,44,-h+4,0,-h+12],grad(c,-12,-h-40,0,-h+7,'#ffab57','#f7733f','#a83728'),edge,2);
  if(clock){
   oval(c,0,-81,25,25,blue);oval(c,0,-81,21,21,'#fff8cd');line(c,[0,-96,0,-81,12,-77],blue,3);
  }else{
   c.save();c.translate(0,-66);c.rotate(.54);
   for(let j=0;j<4;j++){
    c.rotate(Math.PI/2);poly(c,[0,-8,2,-68,18,-68,10,-27],'#fff9cd',edge,1.7);
    line(c,[3,-19,3,-66],'#e7b35a',1.8);
   }
   oval(c,0,0,9,9,'#94502b');oval(c,0,0,6,6,'#ffcc4e');c.restore();
  }
 }
}
function drawProp(c,k,t,n){
 if(k==='log'){
  c.scale(.88+.06*n,.88+.06*n);
  if(t==='cedar'||t==='snow'||n===0)pine(c,t==='snow');
  else if(t==='bloom')blossom(c);
  else tree(c,0,0,1.2,n+4);
 }else if(['cliff','wall','stone','gem','jade','cu','gold'].includes(k))rock(c,k,t);
 else if(k==='petals')paintBlock(c,'c');
 else if(k==='pumpkin'){
  oval(c,0,0,23,8,'#76633264');for(const x of [-10,10,0])oval(c,x,-11,11,13,grad(c,-6,-20,3,-2,'#fddb46','#ff9734','#c46326'));
  line(c,[0,-21,-5,-26,3,-29],'#67812d',4);
 }else if(k==='banner')flag(c,0,0);
 else if(k==='mushroom'){shroom(c,3,0,.94);shroom(c,-14,1,.48);}
 else landmark(c,k,t);
}
export function drawBrick(c,k){
 const classic={p:'v',r:'r',d:'d',w:'f',b:'a',f:'c',s:'s',l:'w',a:'l'};
 if(classic[k])return paintBlock(c,classic[k]);
 const hue={g:'#a680f0',j:'#42c3a1',c:'#d87445'}[k];
 for(const side of [1,-1]){
  c.save();c.transform(side,-.5,0,1,0,24);
  rect(c,-.3,0,48.7,42.8,grad(c,0,0,42,40,color(hue,side>0?-18:17),color(hue,side>0?-54:-33)));
  line(c,[0,42,48,42,48,0],'#2830537a',2);line(c,[3,40,3,4,45,4],'#fff9ca7a',2);
  if(k==='c'){
   for(const x of [7,39])for(const y of [9,35])oval(c,x,y,2.5,2.5,'#ffd897');
  }else{
   poly(c,[11,21,22,8,36,21,23,34],color(hue,43),'#fffdd199',1.5);star(c,23,21,10,'#feffd9',4);
  }
  c.restore();
 }
 diamond(c,1,grad(c,0,-24,0,24,color(hue,75),color(hue,21)),color(hue,-42),1.7);
 line(c,[-43,0,0,22,44,0],'#fffbdee6',2);
}
export function brickImage(k){
 const cvs=document.createElement('canvas');cvs.width=132;cvs.height=108;cvs.ariaHidden='true';
 const c=cvs.getContext('2d');c.translate(66,['a','f'].includes(k)?98:30);c.scale(1.08,1.08);
 drawBrick(c,k);return cvs;
}
const typeKey=(k,t)=>k==='wall'||k==='cliff'||k==='gate'||k==='log'||k==='stone'?t:'';
export function scenery(){
 const cache=new Map();
 function render(c,key,x,y,left,up,w,h,paint){
  let image=cache.get(key);
  if(!image){
   image=document.createElement('canvas');image.width=w;image.height=h;
   const p=image.getContext('2d');p.translate(left,up);p.lineJoin=p.lineCap='round';
   paint(p);cache.set(key,image);
  }
  c.drawImage(image,x-left,y-up);
 }
 return {
  floor(c,x,y,t,base){
   const k=t.ground,type=t.type,n=t.shade;
   if(base)render(c,'face'+type,x,y,50,25,100,143,g=>soil(g,type,0));
   render(c,k+type+n,x,y,51,27,102,54,g=>top(g,k,type,n));
  },
  thing(c,x,y,k,t,n=0){
   const large=['tent','gate','boat','tower','ladder','well','wind','mill'].includes(k);
   const a=large?100:64,b=large?178:k==='log'?147:90;
   render(c,'_'+k+typeKey(k,t)+(k==='log'?n:0),x,y,a,b,a*2,b+34,g=>drawProp(g,k,t,n));
  },
  brick(c,x,y,k){render(c,'b'+k,x,y,53,92,106,166,g=>drawBrick(g,k));},
  dispose(){for(const e of cache.values())e.width=e.height=1;cache.clear();}
 };
}
