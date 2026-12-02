import {conceptAttackEffect,drawConceptAttackEffect} from './projectiles.js';
function glyph(ctx,kind,x,y,size,angle,color){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
 if(['butterfly','moth'].includes(kind)){for(const d of [-1,1]){ctx.beginPath();ctx.ellipse(d*size*.55,0,size*.55,size*.8,d*.4,0,Math.PI*2);ctx.stroke();}ctx.beginPath();ctx.moveTo(0,-size*.65);ctx.lineTo(0,size*.65);ctx.stroke();}
 else if(['fire','lava','lantern'].includes(kind)){ctx.beginPath();ctx.moveTo(0,-size);ctx.quadraticCurveTo(size*1.3,size*.2,0,size);ctx.quadraticCurveTo(-size,size*.2,0,-size);ctx.fill();}
 else if(['ice','frost','crystal'].includes(kind)){ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.55,0);ctx.lineTo(0,size);ctx.lineTo(-size*.55,0);ctx.closePath();ctx.stroke();}
 else if(['lightning','spear'].includes(kind)){ctx.beginPath();ctx.moveTo(size*.2,-size);ctx.lineTo(-size*.6,size*.1);ctx.lineTo(size*.15,size*.1);ctx.lineTo(-size*.2,size);ctx.stroke();}
 else if(['notes','melody'].includes(kind)){ctx.beginPath();ctx.ellipse(-size*.3,size*.4,size*.4,size*.28,-.2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(0,size*.4);ctx.lineTo(0,-size);ctx.lineTo(size*.6,-size*.7);ctx.stroke();}
 else if(kind==='cards'){ctx.strokeRect(-size*.65,-size,size*1.3,size*2);ctx.fillRect(-size*.12,-size*.12,size*.24,size*.24);}
 else if(['forest','jade','leaf','spores'].includes(kind)){ctx.beginPath();ctx.moveTo(0,-size);ctx.quadraticCurveTo(size*1.2,0,0,size);ctx.quadraticCurveTo(-size*1.2,0,0,-size);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-size*.7);ctx.lineTo(0,size*.7);ctx.stroke();}
 else if(kind==='spider'){for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,0,size*(.3+i*.3),size*(.3+i*.3),0,0,Math.PI*2);ctx.stroke();}for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*size,Math.sin(a)*size);ctx.stroke();}}
 else if(kind==='moon'){ctx.beginPath();ctx.arc(0,0,size,-1.1,1.1);ctx.quadraticCurveTo(-size*.1,0,Math.cos(-1.1)*size,Math.sin(-1.1)*size);ctx.fill();}
 else if(kind==='ink'){ctx.beginPath();ctx.ellipse(0,0,size*.6,size,angle,0,Math.PI*2);ctx.fill();}
 else if(kind==='sugar'){ctx.beginPath();ctx.moveTo(0,size);ctx.bezierCurveTo(-size*1.4,0,-size,-size,0,-size*.25);ctx.bezierCurveTo(size,-size,size*1.4,0,0,size);ctx.fill();}
 else{ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.stroke();}ctx.restore();}
export function drawConceptEffects(ctx,meta,action,t,side,anchor,origin,target){if(action==='attack'&&['mirror-countess','spade-prince','ink-book-spirit','coin-mimic'].includes(meta.id)){drawConceptAttackEffect(ctx,conceptAttackEffect(meta,t,side,origin,target));return;}const d=side==='hero'?-1:1,x=anchor??(side==='hero'?690:270),color=meta.accent,kind=meta.fx;ctx.save();ctx.translate(x,470);ctx.scale(d,1);
 if(action==='attack'&&t>.43&&t<.78){const q=(t-.43)/.35;ctx.globalAlpha=Math.sin(q*Math.PI)*.8;ctx.shadowColor=color;ctx.shadowBlur=10;
  if(['slash','leaf','frost','crystal'].includes(kind)){ctx.strokeStyle=color;ctx.lineWidth=5*(1-q)+2;ctx.beginPath();ctx.ellipse(100,-170,110,132,-.4,-1.6+q*.2,.65+q*.4);ctx.stroke();}
  else if(kind==='spear'){ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(115,-160);ctx.lineTo(230+q*230,-160);ctx.stroke();}
  for(let i=0;i<3;i++){const px=target?140+(d*(target.x-x)-140)*q+i*12:140+q*270+i*24,py=(target?-175+(target.y-295)*q:-175)+Math.sin(q*4+i)*15;glyph(ctx,kind,px,py,kind==='wind'?17:10+i*2,q*2+i*.4,color);}
 }
 if(action==='hurt'&&t>.22&&t<.38){ctx.globalAlpha=(1-(t-.22)/.16)*.8;ctx.strokeStyle='#ffddbe';ctx.lineWidth=3;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(60+Math.cos(a)*10,-200+Math.sin(a)*10);ctx.lineTo(60+Math.cos(a)*25,-200+Math.sin(a)*25);ctx.stroke();}}
 ctx.restore();}
