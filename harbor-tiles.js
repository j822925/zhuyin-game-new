import {MATERIAL,isDecoration} from './harbor-model.js';
// Isometric world units. A block has a 96×48 diamond lid and 42-unit walls.
export const X=48,Y=24,Z=42;
export const noise=i=>{const v=Math.sin(i*13.918+24.19)*43517.94;return v-Math.floor(v);};
export function color(hex,delta=0){
 const n=parseInt(hex.slice(1),16);
 return 'rgb('+[16,8,0].map(s=>Math.max(0,Math.min(255,((n>>s)&255)+delta))).join(',')+')';
}
export function gradient(c,x,y,u,v,...stops){
 const g=c.createLinearGradient(x,y,u,v);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
}
export function poly(c,p,fill,edge,width=1){
 c.beginPath();c.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill();}
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke();}
}
export function oval(c,x,y,rx,ry,fill,rot=0){
 c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
const line=(c,p,s,w=1)=>poly(c,p,null,s,w);
export function diamond(c,r=1,fill,edge,w=1){poly(c,[0,-Y*r,X*r,0,0,Y*r,-X*r,0],fill,edge,w);}
function foliage(c,x,y,r,light,mid,dark,seed=2){
 c.save();c.translate(x,y);
 oval(c,1,2,r,r*.94,gradient(c,-r/2,-r,r/3,r,light,mid,dark));
 for(let i=0;i<15;i++){
  const a=i*Math.PI*2/15,d=r*(.66+noise(seed*3+i)*.16),size=r*(.23+noise(seed*43+i)*.2),v=Math.sin(a);
  oval(c,Math.cos(a)*d,v*d,size,size*.93,gradient(c,0,-r,0,r,light,mid,dark));
 }
 for(let i=0;i<15;i++){
  const u=noise(seed*7+i)-.5,v=noise(seed*3+2*i)-.5;
  if(u*u+v*v>.21)continue;
  oval(c,u*r*1.8,v*r*1.7-3,r*.09,r*.045,v<.06?'#fffab981':'#0c6c624d',-.45);
 }
 c.restore();
}
export function tree(c,x,y,s=1,seed=1){
 c.save();c.translate(x,y);c.scale(s,s);
 oval(c,5,0,31,11,'#31574445');
 poly(c,[-7,0,-4,-32,-15,-51,-1,-39,8,-67,7,-40,21,-53,6,-28,9,0],'#8a5237');
 poly(c,[-5,-2,-2,-35,1,-25,1,0],'#dfa361');line(c,[6,-4,4,-20],'#573926',2);
 foliage(c,1,-60,29,'#caed70','#56b85b','#147965',seed);
 foliage(c,19,-37,18,'#a9db72','#50b46a','#227562',seed+1);
 foliage(c,-15,-44,22,'#d6ee85','#70c24d','#218352',seed+5);
 for(const [x,y] of [[-19,-47],[-5,-41],[13,-57],[17,-35]]){
  oval(c,x,y,3.6,4,'#c44b2d');oval(c,x-.8,y-1.2,2.9,2.5,'#ff945b');oval(c,x-1,y-2,1,1,'#fff8cf');
 }
 c.restore();
}
export function flower(c,x,y,s,col){
 c.save();c.translate(x,y);c.scale(s,s);
 for(let k=0;k<5;k++){c.rotate(2*Math.PI/5);oval(c,0,-4,3.5,4.2,col);}
 oval(c,0,0,3,3,'#ffa533');oval(c,-.5,-1,2,1.7,'#fff39b');
 c.restore();
}
function decor(c,key){
 if(key==='h'){tree(c,0,0,.94);return;}
 oval(c,4,2,28,9,'#3057374b');
 if(key==='c'){
  for(const [x,y,s,k] of [[-8,-6,.97,0],[13,-4,.95,1],[-16,2,.84,2],[3,5,1,3],[19,1,.64,4]]){
   oval(c,x,y,11,4,'#397a47');oval(c,x-5,y-3,8,3,'#91c944',.4);oval(c,x+5,y-4,8,3.5,'#67bb42',-.7);
   line(c,[x,y-2,x,y-18*s],'#3c7d34',2);
   flower(c,x,y-18*s,s,['#fff6ce','#ff8568','#ffb32f','#ff8d99','#fffbe2'][k]);
  }
  return;
 }
 c.fillStyle='#91613c';c.fillRect(-5,-49,10,50);c.fillStyle='#f0c787';c.fillRect(-4,-49,4,50);
 oval(c,0,0,6,3,'#875032');oval(c,0,-49,5,3,'#eff0b0');
 if(key==='k'){
  poly(c,[2,-48,31,-42,24,-34,32,-23,3,-26],'#f45656','#a93438',1.8);
  poly(c,[13,-42,16,-37,21,-37,17,-33,19,-28,13,-31,9,-29,10,-34,7,-38,12,-38],'#ffef9d');
  line(c,[4,-47,28,-42],'#ffb291',2);
  oval(c,0,-49,4.6,5,'#ffc943');return;
 }
 const glow=c.createRadialGradient(0,-45,5,0,-45,39);
 glow.addColorStop(0,'#ffea6aee');glow.addColorStop(1,'#ffdb3800');oval(c,0,-45,39,39,glow);
 poly(c,[-12,-53,12,-53,10,-32,0,-29,-10,-32],gradient(c,0,-51,0,-32,'#fffcd3','#ffe762','#ffac3a'),'#695235',2.3);
 poly(c,[-15,-53,0,-65,15,-53,0,-49],'#245b72','#24485c',2);
 poly(c,[-15,-53,0,-65,0,-49],'#57a398');line(c,[0,-49,0,-30],'#855939',2);
 oval(c,0,-65,4,4,'#ecd079');
}
function face(c,key,dir,height){
 const {color:base,kind}=MATERIAL[key],side=dir>0;
 c.save();c.transform(dir,-.5,0,1,0,Y);
 c.fillStyle=gradient(c,0,0,X*.5,height,color(base,side?-24:0),color(base,side?-45:-17));
 c.fillRect(-.3,-.2,X+.75,height+.7);
 const light='#ffffd56e',shade='#66352355',seam='#4a31242c';
 if(kind==='plank'||kind==='beam'){
  for(let n=1;n<4;n++){
   const p=n*X/4,q=n*height/4;
   line(c,kind==='plank'?[0,q,X,q]:[p,0,p,height],shade,1.5);
   line(c,kind==='plank'?[0,q+1.6,X,q+1.6]:[p+1.5,0,p+1.5,height],light,1);
  }
  for(let n=0;n<6;n++){
   const p=3+noise(n+4)*31,q=noise(45+n)*33+3;
   line(c,kind==='plank'?[p,q,p+9,q+1]:[p,q-2,p+1,q+4],seam,1.4);
  }
 }else if(kind==='brick'||kind==='roof'){
  const rows=kind==='brick'?3:4;
  for(let n=0;n<rows;n++){
   const y=n*height/rows,hh=height/rows;
   if(n)line(c,[0,y,X,y],shade,1.5);
   line(c,[0,y+1.7,X,y+1.7],light,1.8);
   for(let x=n%2?12:24;x<X;x+=24)line(c,[x,y,x,y+hh],shade,1.7);
   if(kind==='roof')line(c,[0,y+hh-2,X,y+hh-2],shade,2.2);
  }
 }else if(kind==='door'){
  c.fillStyle='#663e2a';c.fillRect(3,1,42,height);
  c.fillStyle=side?'#8e4727':'#bb6734';c.fillRect(7,4,34,height-4);
  for(let x=13;x<41;x+=7)line(c,[x,5,x,height-1],shade,1.9);
  line(c,[6,6,40,6],light,2);line(c,[6,height-6,40,height-6],shade,3);
  oval(c,33,22,4,4,'#723d25');oval(c,32,21,3.9,3.9,'#ffcd42');oval(c,31,20,1,1,'#fffcb3');
 }else if(kind==='window'||kind==='glass'){
  const t=kind==='window'?5:1;
  c.fillStyle=kind==='window'?'#995a35':'#4389ae';c.fillRect(t,t,48-2*t,height-2*t);
  c.fillStyle=gradient(c,0,t,0,height-t,'#3486aa','#81d8e6','#e2fff5');c.fillRect(t+3,t+3,42-2*t,height-2*t-6);
  line(c,[t+6,22,t+13,11],light,3);line(c,[24,height-11,34,14],light,4);
  if(kind==='window'){
   line(c,[24,t,24,height-t],'#8d492b',3.5);
   line(c,[t,21,48-t,21],'#955731',3.2);
   line(c,[3,height-6,45,height-6],'#653f2e',4);
   line(c,[3,height-8,45,height-8],'#fff0af',3);
  }
 }else if(kind==='turf'){
  c.fillStyle=side?'#986d45':'#c79057';c.fillRect(0,10,48,height-9);
  poly(c,[0,1,48,1,48,12,34,12,31,19,24,15,15,21,13,11,0,15],side?'#59974b':'#7ebe42');
 }else if(kind==='pond'){
  c.fillStyle='#3487b499';c.fillRect(0,9,48,height-9);
  line(c,[0,6,13,7,26,4,39,8,48,6],'#b3f3f8',3);
 }else if(kind==='plaster'){
  line(c,[0,3,48,3],'#70482735',4);line(c,[2,0,2,height],light,2);
  c.fillStyle='#7d562432';c.fillRect(33,24,10,4);c.fillRect(30,31,6,3);
 }
 line(c,[0,height,48,height,48,0],seam,1.8);c.restore();
}
export function paintBlock(c,key){
 const {color:base,kind}=MATERIAL[key];
 c.save();c.lineJoin=c.lineCap='round';
 if(isDecoration(key)){decor(c,key);c.restore();return;}
 face(c,key,1,Z);face(c,key,-1,Z);
 diamond(c,1.003,gradient(c,-17,-24,8,24,color(base,33),color(base,5),color(base,-6)),'#59391e33',1.7);
 line(c,[-46,0,0,23,46,0],'#fff7c784',2.6);
 if(kind==='plank'||kind==='brick'||kind==='roof'||kind==='beam'){
  for(let n=1;n<4;n++){
   const x=12*n,y=6*n;
   line(c,[-48+x,y,x,-24+y],kind==='roof'?'#631d2055':'#65472252',1.8);
   line(c,[-48+x,y-2,x,-26+y],'#fff4d560',1.1);
  }
 }else if(kind==='pond'||kind==='glass'){
  line(c,[-22,0,-8,-6,4,-6,19,-12],'#e5ffffce',3.5);
  line(c,[0,11,18,3],'#e5ffffd3',3);
 }else if(kind==='turf'){
  line(c,[-6,-1,-6,-7,-2,-1,3,-8,2,-2],'#66a32c',2.2);
 }
 c.restore();
}
export function materialIcon(key){
 const box=document.createElement('canvas');box.width=144;box.height=130;
 const c=box.getContext('2d');const item=isDecoration(key);c.translate(72,item?108:37);c.scale(item?1.17:1.28,item?1.17:1.28);
 paintBlock(c,key);return box;
}
