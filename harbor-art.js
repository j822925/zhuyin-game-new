import {noise,gradient,poly,oval,tree,flower,paintBlock} from './harbor-tiles.js';
import {starter,xy,isDecoration} from './harbor-model.js';
export function star(c,x,y,r,fill='#ffe490',n=5){
 const p=[];
 for(let j=0;j<n*2;j++){
  const ang=Math.PI*(j/n-.5),size=(j%2?.47:1)*r;
  p.push(x+Math.cos(ang)*size,y+Math.sin(ang)*size);
 }
 poly(c,p,fill);
}
const wave=(c,x,y,s,stroke)=>{
 c.beginPath();c.moveTo(x-13*s,y);c.quadraticCurveTo(x-9*s,y+4*s,x-2*s,y);
 c.quadraticCurveTo(x+4*s,y-3*s,x+12*s,y);c.strokeStyle=stroke;c.lineWidth=2*s;c.lineCap='round';c.stroke();
};
export function sea(c,w,h,pale=false){
 c.fillStyle=gradient(c,0,0,w*.18,h,...(pale?['#7de4de','#5dcfd7','#42b7d1']:['#54c6d9','#60dddb','#34bac8','#2399c4']));c.fillRect(0,0,w,h);
 for(let i=0;i<w*h/2700;i++){
  const x=noise(i*7)*w,y=noise(i*4+42)*h;
  if(i%7===0)oval(c,x,y,18+noise(i)*57,4+noise(i)*9,'#1478a711');
  if(i%11===0)star(c,x,y,2+noise(i)*6,'#ffffffb8',4);
  else wave(c,x,y,.24+noise(i)*.93,i%3?'#ffffff5c':'#11679529');
 }
}
export function boat(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);c.lineJoin=c.lineCap='round';
 oval(c,0,1,94,14,'#115e8845');
 for(let i=0;i<4;i++)wave(c,-70-15*i,3+4*i,2-i*.29,'#e1ffffda');
 poly(c,[-71,-52,-83,-68,-91,-60,-85,-54,-88,-46,-73,-43],'#46aaab','#215369',3);
 line(c,[-78,-48,-78,-37],'#6a402a',4);
 poly(c,[-42,-30,-39,-52,-8,-52,-4,-26],gradient(c,0,-52,0,-23,'#fff9e0','#ffc26e'),'#73422c',3);
 poly(c,[-48,-51,-39,-60,-7,-60,-1,-51],'#e36952','#873f2c',2);
 oval(c,-25,-41,7,7,'#20778c');oval(c,-27,-43,3,3,'#b2fff9');
 line(c,[1,-38,1,-144],'#593922',7);line(c,[0,-38,0,-144],'#d58c43',3);
 poly(c,[1,-146,-35,-139,-25,-134,-37,-126,1,-130],'#dc4e43','#b5343b',2);
 star(c,-12,-137,6,'#ffeb7c');
 c.beginPath();c.moveTo(6,-129);c.quadraticCurveTo(64,-107,74,-54);c.lineTo(6,-42);c.closePath();c.fillStyle=gradient(c,0,-107,57,-52,'#fff5c7','#ffffea','#ffdc97');c.fill();c.strokeStyle='#a86537';c.lineWidth=2.8;c.stroke();
 poly(c,[8,-128,25,-117,44,-101,56,-86,7,-105],'#ec6952');
 poly(c,[7,-49,71,-61,73,-54,7,-42],'#ed7763');star(c,30,-76,17,'#23aaa7');star(c,29,-78,10,'#f9de7d');
 c.beginPath();c.moveTo(-5,-126);c.quadraticCurveTo(-42,-109,-55,-68);c.lineTo(-5,-62);c.closePath();c.fillStyle=gradient(c,-15,-125,-8,-59,'#5bcfbe','#159aa3');c.fill();c.strokeStyle='#286671';c.lineWidth=2;c.stroke();
 poly(c,[-5,-93,-43,-88,-48,-80,-5,-82],'#fff2cb');
 line(c,[-7,-130,-77,-38],'#92613b',1.5);
 poly(c,[-86,-39,-31,-35,26,-35,95,-48,72,-13,45,0,-55,0,-75,-14],gradient(c,-20,-47,-20,0,'#ebaf59','#c2723d','#833f34'),'#63392c',3.6);
 poly(c,[-74,-28,15,-25,83,-36,76,-25,15,-16,-70,-20],'#286375');
 line(c,[-84,-39,-32,-35,27,-35,94,-48],'#fff2ae',5.3);
 for(let i=0;i<3;i++){oval(c,-45+30*i,-24,6,6,'#ffe59c');oval(c,-45+30*i,-24,4,4,'#335667');}
 oval(c,53,-24,14,14,'#fff6df');oval(c,53,-24,8,8,'#af6638');
 for(let k=0;k<4;k++){c.save();c.translate(53,-24);c.rotate(k*Math.PI/2);c.fillStyle='#f15b4d';c.fillRect(-3,-14,6,6);c.restore();}
 wave(c,69,1,1.9,'#e7ffff');wave(c,43,5,.9,'#fbffff');wave(c,-27,2,2.3,'#ecffff');
 c.restore();
}
function line(c,p,s,w=1){poly(c,p,null,s,w);}
function cloud(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 oval(c,0,0,58,10,'#fffde7bc');
 for(const [x,y,w] of [[-33,-6,18],[26,-6,22],[-9,-15,24]])oval(c,x,y,w,w*.88,'#fffef0c2');
 c.restore();
}
export function islet(c,x,y,s,style='cove'){
 c.save();c.translate(x,y);c.scale(s,s);
 oval(c,2,4,169,61,'#ccffeb7d');oval(c,0,0,156,58,'#d9ffef');
 oval(c,-2,-6,150,57,gradient(c,0,-50,0,54,'#f8bb61','#efaa4e','#ffdf82'));
 oval(c,-3,-10,149,52,'#ffe49f');
 oval(c,-6,-19,136,48,'#71a453');oval(c,-6,-23,134,45,gradient(c,0,-59,0,14,'#b0c954','#b5db64','#96c947'));
 const cells=starter(style);
 c.save();c.translate(0,-28);c.scale(.19,.19);
 for(const [index,col] of Object.entries(cells).sort((a,b)=>{const [x,y]=xy(+a[0]),[i,j]=xy(+b[0]);return x+y-i-j;})){
  const [x,y]=xy(+index);
  for(let n=0;n<col.length;n++){
   c.save();c.translate((x-y-1)*48,(x+y-16)*24-42*(n+(isDecoration(col[n])?0:1)));paintBlock(c,col[n]);c.restore();
  }
 }
 c.restore();
 tree(c,-91,-22,.68);tree(c,-122,-15,.47);tree(c,99,-34,.59);
 for(let i=0;i<13;i++)flower(c,i%2?55+noise(i)*47:-60-noise(i)*47,noise(i*8)*14-12,.4+noise(i)*.26,i%3?'#fff8cb':'#ff8179');
 c.restore();
}
export function sky(c,w,h,style='sea'){
 const gold=style==='house',violet=style==='book';
 const t=gold?['#ffb677','#ffe39e','#fff0c4']:violet?['#968cd8','#eabbe0','#ffe0b5']:['#5ab9f0','#91e3f8','#fff3c5'];
 c.fillStyle=gradient(c,0,0,0,h*.65,...t);c.fillRect(0,0,w,h);
 const x=w*(gold?.22:.75),y=h*.3,r=Math.min(w,h)*.16;
 for(let k=3;k>=1;k--)oval(c,x,y,r*k*.66,r*k*.66,'#ffeeb346');oval(c,x,y,r,r,'#fff9dc');
 for(let i=0;i<6;i++)cloud(c,w*(i/5+.07),h*(.14+noise(56+i)*.32),.38+noise(i)*.6);
 for(let i=0;i<3;i++){
  const p=[];
  for(let n=0;n<=20;n++)p.push(n*w/20,h*(.55+.07*i-.21*noise(n+15*i)));
  poly(c,p.concat([w,h,0,h]),(gold?['#f4bb77','#a1c869','#6cad67']:violet?['#b58ac3','#9878ad','#6878af']:['#80ccd4','#69b9bc','#5badac'])[i]);
 }
 const level=gold?.69:.59;
 c.save();c.translate(0,h*level);sea(c,w,h*(1-level)+1,true);c.restore();
 for(let i=0;i<3;i++){
  const x=w*.22+i*24,y=h*.23+(i%2)*13;
  c.beginPath();c.moveTo(x-8,y-4);c.quadraticCurveTo(x-4,y-4,x,y);c.quadraticCurveTo(x+4,y-6,x+9,y-5);c.strokeStyle='#476976a6';c.lineWidth=2.1;c.stroke();
 }
}
export function storyArt(type){
 const canvas=document.createElement('canvas');canvas.width=720;canvas.height=470;canvas.setAttribute('aria-hidden','true');
 const c=canvas.getContext('2d');c.scale(2,2);sky(c,360,235,type);
 if(type==='sea'){
  islet(c,262,144,.54,'lighthouse');boat(c,135,201,1.08);
 }else if(type==='house')islet(c,180,175,1.09,'cottage');
 else if(type==='book'){
  islet(c,71,156,.48,'park');islet(c,310,139,.43,'cove');
  c.save();c.translate(174,131);c.rotate(-.2);c.fillStyle='#b66745';c.fillRect(-83,-47,177,123);
  c.fillStyle='#723e3c';c.fillRect(-82,-50,172,115);
  for(const i of [-1,1]){
   c.save();c.scale(i,1);
   poly(c,[0,-42,24,-51,79,-54,79,53,24,59,0,63],gradient(c,0,0,80,0,'#ecbe7e','#fff8cf','#fff4cb'),'#bb8552',2);c.restore();
  }
  c.setLineDash([4,6]);line(c,[-55,20,-21,-14,31,22,52,-22],'#c47743',3);c.setLineDash([]);
  for(const [x,y,k] of [[-55,20,0],[-21,-14,1],[30,22,2],[52,-23,3]]){
   oval(c,x,y,14,14,['#39b795','#57a8dc','#e68054','#9359c0'][k]);star(c,x,y,10,'#fff7c3');
  }
  c.restore();star(c,265,62,22,'#fff2ab',4);star(c,289,48,9,'#fffef3',4);
 }else if(type==='common'){
  islet(c,190,158,.88,'lighthouse');boat(c,70,187,.58);
 }else islet(c,175,167,1.07,'cove');
 return canvas;
}
