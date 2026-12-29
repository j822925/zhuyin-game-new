import {SIDE,PLANE,MARKS,terrain,coord,valid} from './harbor-fields.js';
import {biomes} from './harbor-world-art.js';
const painted=[];
function base(z){
 if(painted[z])return painted[z];
 const tile=document.createElement('canvas');tile.width=tile.height=SIDE;
 const c=tile.getContext('2d');
 for(let n=0;n<PLANE;n++){
  const t=terrain(n+z*PLANE);
  c.fillStyle=t.water?'#50bfdb':t.pier||t.bridge?'#b07e48':t.edge?'#32494b':t.ground==='path'?biomes[t.type][2]:
   t.ground==='sand'?'#ffd78c':t.prop==='wall'||t.wall?'#39324b':t.node==='log'?t.type==='bloom'?'#e3789d':'#348069':
   t.node==='gem'?'#ddadff':t.node==='jade'?'#47eab7':t.node==='gold'?'#ffdb46':biomes[t.type][0];
  c.fillRect(t.x,t.y,1,1);
 }
 return painted[z]=tile;
}
export function atlas(ui,state,travel){
 const {tag,button,sheet,hideSheet}=ui;
 const frame=tag('section','fr-atlas'),chart=tag('div','fr-chart'),menu=tag('div','fr-routes');
 const tab=tag('nav','fr-tabs'),path=tag('div','fr-stops'),legend=tag('p','fr-legend','🔴 我　🔵 夥伴　▣ 建築');
 const surface=button('地面','mountain',()=>open(0)),lower=button('地下','gem',()=>open(1));
 const found=tag('strong','fr-log');
 tab.append(surface,lower);
 frame.append(chart,menu);menu.append(tab,path,found);
 function go(m){hideSheet();travel(m);}
 function open(z){
  surface.setAttribute('aria-pressed',String(z===0));lower.setAttribute('aria-pressed',String(z===1));
  const canvas=tag('canvas');canvas.width=canvas.height=SIDE*3;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  c.scale(3,3);c.drawImage(base(z),0,0);chart.replaceChildren(canvas,legend);path.replaceChildren();
  for(const [i] of Object.entries(state.world.cells)){
   const [x,y,d]=coord(+i);if(d!==z)continue;
   c.fillStyle='#803827';c.fillRect(x,y,1.5,1.5);
  }
  for(const actor of [...state.peers,state.me]){
   const [x,y,d]=coord(actor.cell);if(d!==z)continue;
   c.beginPath();c.arc(x+.5,y+.5,actor===state.me?4.3:2.7,0,Math.PI*2);
   c.fillStyle=actor===state.me?'#f65440':'#92f4ff';c.fill();c.strokeStyle='#fff';c.lineWidth=1.4;c.stroke();
  }
  let n=0;
  for(const m of MARKS){
   if(m.z!==z)continue;
   const hit=!!(state.pack.marks&(1<<m.n)),pin=tag('button','fr-pin',String(++n));
   pin.type='button';pin.setAttribute('aria-label','飛到'+m.name);
   const shift=m.key==='camp'?-25:m.key==='quarry'?25:0;
   pin.style.left='calc('+((m.x+.5)/SIDE*100)+'% + '+shift+'px)';pin.style.top=(m.y+.5)/SIDE*100+'%';
   pin.onclick=()=>go(m.key);pin.dataset.seen=String(hit);chart.append(pin);
   const row=tag('button','fr-stop');row.type='button';row.onclick=pin.onclick;
   row.append(tag('span','fr-num',String(n)),tag('span','',m.name));
   if(hit)row.append(tag('b','fr-check','✓'));
   row.setAttribute('aria-label',m.name);path.append(row);
  }
  if(valid(state.pack.flag)&&(state.pack.flag>=PLANE)===!!z)path.append(button('找我的作品','home',()=>go('flag'),'fr-home'));
  found.textContent='走過 '+MARKS.filter(m=>state.pack.marks&1<<m.n).length+' / '+MARKS.length+' 個地方';
 }
 open(state.me.cell>=PLANE?1:0);
 sheet('選地方，乘風出發',[frame]).classList.add('fr-map-box');
}
// Continuous control for little hands. Input is only sent on a cell transition.
export function controlPad(host,move,valid){
 const disc=document.createElement('div'),knob=document.createElement('div');
 disc.className='fr-disc';knob.className='fr-knob';disc.append(knob);host.append(disc);
 let timer,pointer,dx=0,dy=0;
 const key=new Set();
 function stop(){clearTimeout(timer);pointer=null;dx=dy=0;knob.style.transform='';key.clear();}
 function tick(){
  clearTimeout(timer);
  if(!valid()){stop();return;}
  if(dx||dy)move(dx,dy);
  timer=setTimeout(tick,94);
 }
 function update(e){
  const r=disc.getBoundingClientRect();
  const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y),s=Math.min(1,r.width*.3/Math.max(1,d));
  knob.style.transform='translate('+(x*s)+'px,'+(y*s)+'px)';
  dx=Math.abs(x)>d*.36&&d>6?Math.sign(x):0;dy=Math.abs(y)>d*.36&&d>6?Math.sign(y):0;
 }
 disc.onpointerdown=e=>{
  if(pointer!=null||e.button!==0||!valid())return;
  e.preventDefault();pointer=e.pointerId;disc.setPointerCapture(pointer);update(e);tick();
 };
 disc.onpointermove=e=>{if(e.pointerId===pointer)update(e);};
 disc.onpointercancel=disc.onpointerup=disc.onlostpointercapture=e=>{if(e.pointerId===pointer)stop();};
 const arrows=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 function arrow(e){
  if(!arrows.includes(e.key)||!valid()||e.metaKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();
  if(e.type==='keydown'){if(e.repeat)return;key.add(e.key);}
  else key.delete(e.key);
  dx=Number(key.has('ArrowRight'))-Number(key.has('ArrowLeft'));
  dy=Number(key.has('ArrowDown'))-Number(key.has('ArrowUp'));
  if(!key.size)stop();else tick();
 }
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
 window.addEventListener('keydown',arrow,true);window.addEventListener('keyup',arrow,true);
 return ()=>{stop();window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);window.removeEventListener('keydown',arrow,true);window.removeEventListener('keyup',arrow,true);};
}
