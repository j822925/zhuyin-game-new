// One turn of the minute hand is 60 minutes. Twelve o'clock is minute zero.
export const cycle=m=>((m%720)+720)%720;
export const digital=m=>(Math.floor(cycle(m)/60)||12)+':'+String(cycle(m)%60).padStart(2,'0');
const digits='零一二三四五六七八九';
function number(n){return n<10?digits[n]:(n>=20?digits[Math.floor(n/10)]:'')+'十'+(n%10?digits[n%10]:'');}
export function words(m){
 const v=cycle(m),n=v%60;
 return number(Math.floor(v/60)||12)+'點'+(n===30?'半':n?number(n)+'分':'整');
}
export const theta=(x,y)=>Math.atan2(x,-y)*30/Math.PI;
export const circularDelta=(from,to)=>(to-from+90)%60-30;
export function minuteHit(m,x,y){
 const r=Math.hypot(x,y);
 if(r<33||r>199)return false;
 const a=m*Math.PI/30;
 return Math.abs(x*Math.cos(a)+y*Math.sin(a))<=24 && x*Math.sin(a)-y*Math.cos(a)>28;
}
// Keep the most advanced position until the finger catches up, even at 12.
// Small reverse movements never accumulate extra minutes.
export function beginTurn(m,x,y){
 if(!minuteHit(m,x,y))return null;
 let last=theta(x,y),position=0,peak=0;
 return (dx,dy)=>{
  if(Math.hypot(dx,dy)<25){last=null;return cycle(m+peak);}
  const angle=theta(dx,dy);
  if(last!==null){
   const step=circularDelta(last,angle);
   if(Math.abs(step)<=15)position+=step;
  }
  last=angle;peak=Math.max(peak,Math.round(position));
  return cycle(m+peak);
 };
}
export function drawClock(canvas,minutes,{seconds=null,marks=false,active=false}={}){
 const c=canvas.getContext('2d'),s=canvas.width/400;
 c.setTransform(s,0,0,s,canvas.width/2,canvas.height/2);c.clearRect(-200,-200,400,400);
 c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
 const disc=(r,color,y=0)=>{c.beginPath();c.arc(0,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();};
 const ring=(r,w,color)=>{c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.lineWidth=w;c.strokeStyle=color;c.stroke();};
 const rim=c.createLinearGradient(0,-190,0,190);rim.addColorStop(0,'#54b8a6');rim.addColorStop(.62,'#238679');rim.addColorStop(1,'#21685f');
 disc(194,'#174e4a',4);disc(194,rim);ring(191,2,'#86cec1');disc(181,'#165c59');disc(178,'#ffdb85');disc(174,'#fffdf4');
 ring(170,1.4,'#f6e9cc');
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30,b=i%5===0;
  c.save();c.rotate(a);c.beginPath();c.moveTo(0,-165);c.lineTo(0,b?-152:-159);c.lineWidth=b?4:2;c.strokeStyle=b?'#26534e':'#829991';c.stroke();c.restore();
  if(!b)continue;
  const r=marks?108:126;
  c.font='800 '+(marks?28:33)+'px "Trebuchet MS",Arial,sans-serif';c.fillStyle='#193f40';
  c.fillText(String(i/5||12),Math.sin(a)*r,-Math.cos(a)*r+2);
  if(marks){c.font='bold 16px Arial,sans-serif';c.fillStyle='#b4412f';c.fillText(String(i).padStart(2,'0'),Math.sin(a)*139,-Math.cos(a)*139+1);}
 }
 if(minutes==null){c.font='bold 55px system-ui';c.fillStyle='#73928d';c.fillText('?',0,0);return;}
 function hand(angle,len,width,color,arrow){
  c.save();c.rotate(angle);c.shadowColor='#12393935';c.shadowOffsetY=2*s;c.shadowBlur=2*s;
  c.fillStyle=color;c.strokeStyle='#fffdf6';c.lineWidth=2.8;
  c.beginPath();c.moveTo(-width,12);c.lineTo(-width,-len+22);
  if(arrow)c.lineTo(-width*2.1,-len+24);
  c.lineTo(0,-len);if(arrow)c.lineTo(width*2.1,-len+24);
  c.lineTo(width,-len+22);c.lineTo(width,12);c.closePath();c.stroke();c.fill();c.restore();
 }
 hand(minutes*Math.PI/360,marks?65:78,10,'#2268b4',false);
 const red=active?'#c33417':'#de4c32';
 hand(minutes*Math.PI/30,marks?92:108,5,red,true);
 // Mark the precise outer tick without covering the numeral.
 c.save();c.rotate(minutes*Math.PI/30);disc(6.5,'#fffdf4',-160);disc(5,red,-160);c.restore();
 if(seconds!==null){
  c.save();c.rotate(seconds*Math.PI/30);c.beginPath();c.moveTo(0,32);c.lineTo(0,-158);
  c.lineWidth=2.2;c.strokeStyle='#8c52b4';c.stroke();disc(5,'#9657bf',27);c.restore();
 }
 disc(13,'#224944');disc(9,'#f1af39');disc(5,'#fff2b4');
}
