const PI=Math.PI,TAU=PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
function star(c,x,y,r,n=4){c.beginPath();for(let i=0;i<n*2;i++){const a=i*PI/n-PI/2,k=i%2?r*.35:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*k,y+Math.sin(a)*k);}c.closePath();c.fill();}
function leaf(c,s){
 c.beginPath();c.moveTo(-s,0);c.bezierCurveTo(-s*.15,-s*.83,s*.72,-s*.68,s,0);c.bezierCurveTo(s*.5,s*.66,-s*.55,s*.65,-s,0);c.fill();
 c.beginPath();c.moveTo(-s*.83,0);c.lineTo(s*.82,0);c.stroke();
}
function motif(c,style,s,spin){
 c.save();c.rotate(spin);
 if(style==='vine'){leaf(c,s);}
 else if(style==='rune'){c.beginPath();c.moveTo(s,0);c.lineTo(-.2*s,.62*s);c.lineTo(-s,0);c.lineTo(-.2*s,-.62*s);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(-.2*s,-.55*s);c.lineTo(.15*s,.12*s);c.lineTo(-.2*s,.54*s);c.stroke();}
 else if(style==='lantern'){c.beginPath();c.moveTo(s,0);c.quadraticCurveTo(-s*.25,-s*1.2,-s*.6,-s*.12);c.quadraticCurveTo(-s*.63,s*.93,s,0);c.fill();c.stroke();}
 else if(style==='ink'||style==='tide'){c.beginPath();c.moveTo(s,0);c.quadraticCurveTo(-s*.95,-s*.9,-s*.7,.03*s);c.quadraticCurveTo(-s*.62,.85*s,s,0);c.fill();c.stroke();}
 else if(style==='wind'){c.beginPath();c.moveTo(-s,-s*.17);c.quadraticCurveTo(s*.2,-s*.85,s,0);c.quadraticCurveTo(-s*.20,-s*.11,-s,.32*s);c.stroke();}
 else if(style==='pearl'){c.beginPath();c.arc(0,0,s*.64,0,TAU);c.fill();c.stroke();c.fillStyle='#fff';c.globalAlpha*=.74;c.beginPath();c.arc(-s*.18,-s*.25,s*.12,0,TAU);c.fill();}
 else if(style==='shield'){c.rotate(PI/4);c.strokeRect(-s*.48,-s*.48,s*.96,s*.96);}
 else{star(c,0,0,s,5);}
 c.restore();
}
export function drawEffects(ctx,p,action,t,{origin,target,feet,height,side,focus}){
 const dir=side==='enemy'?1:-1,tx=target.x-origin.x,ty=target.y-origin.y,len=Math.hypot(tx,ty)||1;
 const ux=tx/len,uy=ty/len,px=-uy,py=ux,s=height;
 const point=(u,arc=0)=>[origin.x+tx*u+px*arc,origin.y+ty*u+py*arc];
 ctx.save();ctx.strokeStyle=p.color;ctx.fillStyle=p.shadow;ctx.lineJoin='round';ctx.lineCap='round';
 const arc=(x,y,r,a,b,lineWidth)=>{ctx.lineWidth=lineWidth;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();};
 if(action==='skill'){
  const charge=clamp(t/.45)*(1-clamp((t-.45)/.25));
  if(charge>.025){ctx.globalAlpha=charge*.82;ctx.lineWidth=s*.008;const rad=s*(.035+charge*.06);arc(origin.x,origin.y,rad,-t*5,t*8+.7,s*.009);
   for(let n=0;n<4;n++){const a=n*PI/2+t*7;ctx.save();ctx.translate(origin.x+Math.cos(a)*rad,origin.y+Math.sin(a)*rad);motif(ctx,p.style,s*.022,a);ctx.restore();}}
  if(t>=.48&&t<.94){
   const u=clamp((t-.48)/.44);ctx.globalAlpha=Math.min(1,(t-.48)/.06,Math.max(0,(.94-t)/.08));
   ctx.lineWidth=s*.012;
   if(p.style==='vine'){ctx.beginPath();const start=Math.max(0,u-.32);for(let k=0;k<=12;k++){const q=start+(u-start)*k/12;const [xx,yy]=point(q,Math.sin(q*23)*s*.017);ctx[k?'lineTo':'moveTo'](xx,yy);}ctx.stroke();}
   for(let n=0;n<4;n++){
    const at=u-.055*n;if(at<0)continue;
    const offset=Math.sin(at*PI*2+n*.6)*Math.sin(at*PI)*s*(p.style==='ink'?.075:.037);
    const [xx,yy]=point(at,offset);ctx.save();ctx.translate(xx,yy);
    ctx.fillStyle=n%2?p.color:p.shadow;ctx.strokeStyle=n%2?'#ffedc2':p.color;
    ctx.lineWidth=s*.006;motif(ctx,p.style,s*(.06-n*.010),Math.atan2(ty,tx)+(p.style==='star'?at*4:0));ctx.restore();
   }
  }
 }else if(action==='attack'&&t>.28&&t<.69){
  const o=clamp((t-.28)/.41);ctx.globalAlpha=Math.sin(o*PI)*.82;ctx.lineWidth=s*.013;
  const end=point(Math.min(.43,o*.54));ctx.beginPath();ctx.moveTo(origin.x,origin.y);
  ctx.quadraticCurveTo((origin.x+end[0])*.5+px*s*.08,(origin.y+end[1])*.5+py*s*.08,...end);ctx.stroke();
 }else if(action==='guard'&&t>.11&&t<.88){
  const guard=Math.min(1,(t-.11)/.13,(.88-t)/.12),fx=focus.x,fy=focus.y;
  ctx.globalAlpha=.18*guard;ctx.fillStyle=p.color;
  ctx.save();ctx.translate(fx,fy);ctx.rotate(Math.atan2(uy,ux));ctx.beginPath();ctx.ellipse(0,0,s*.046,s*.17,0,0,TAU);ctx.fill();ctx.globalAlpha=.8*guard;ctx.lineWidth=s*.012;ctx.stroke();ctx.restore();
 }else if(action==='victory'&&t>.22&&t<.9){
  const v=(t-.22)/.68;ctx.globalAlpha=Math.sin(PI*v)*.8;
  for(let n=0;n<3;n++){const a=-PI*.85+n*PI*.34,x=feet.x+Math.cos(a)*s*(.30+.09*v),y=feet.y-s*.65+Math.sin(a)*s*(.29+.16*v);ctx.save();ctx.translate(x,y);ctx.lineWidth=s*.006;motif(ctx,p.style,s*(.028+.01*(n%2)),dir*v*.9);ctx.restore();}
 }
 ctx.restore();
}
