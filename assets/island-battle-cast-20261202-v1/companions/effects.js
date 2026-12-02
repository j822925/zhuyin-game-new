const TAU=Math.PI*2;
const colors={
  petal:['#fff3d2','#f08c9d'],honey:['#fff5ba','#e39a29'],leaf:['#e5ffc3','#65ab58'],moon:['#fff4c9','#ad9de5'],
  bubble:['#dcffff','#55b7d8'],sun:['#fff4ac','#e9a236'],slash:['#feefbd','#77c2b0'],star:['#fff3bb','#80a2ed'],
  dash:['#fcf7c5','#e7aa60'],electric:['#fff8ba','#6d9df0'],cloud:['#f2f8ff','#95abda'],ice:['#f2ffff','#76bed9'],
  rainbow:['#fff0d1','#b98fdc'],berry:['#ffd0cf','#c75e88'],wind:['#e2fcdf','#88c4ba'],arrow:['#f3ffeb','#849fda'],
  music:['#ffedba','#d487ac'],rock:['#ffdfa9','#b1875c'],heart:['#ffe0dd','#d77498']
};
const sets={
  edge:['blade','shield','hammer','boomerang'],power:['palm','paw','roar','kick','runner','board','wing'],
  spray:['spray','lantern','planet','wand','basket'],thread:['rope','ribbon','brush','fan','leaf'],
  note:['harp','baton','drum','wheel'],missile:['bowshot','cards','letter','book']
};
export const techniqueFamily=tool=>Object.keys(sets).find(k=>sets[k].includes(tool))||'spray';
function star(c,x,y,r,a=0){
 c.beginPath();for(let j=0;j<8;j++){const k=a+j*Math.PI/4,rad=j%2?r*.25:r;const px=x+Math.cos(k)*rad,py=y+Math.sin(k)*rad;if(j)c.lineTo(px,py);else c.moveTo(px,py);}c.closePath();c.fill();
}
function sigil(c,tool,r,phase){
 c.lineWidth=Math.max(1,r*.11);c.beginPath();
 switch(tool){
 case 'bowshot':case 'boomerang':c.moveTo(-r,-r*.5);c.lineTo(r,0);c.lineTo(-r,r*.5);c.stroke();break;
 case 'cards':case 'letter':case 'book':c.roundRect(-r,-r*.64,r*2,r*1.28,r*.12);c.fill();c.stroke();c.beginPath();c.moveTo(-r,-r*.54);c.lineTo(0,r*.16);c.lineTo(r,-r*.54);c.stroke();break;
 case 'leaf':case 'fan':c.moveTo(-r,0);c.quadraticCurveTo(0,-r,r,0);c.quadraticCurveTo(0,r,-r,0);c.fill();c.stroke();break;
 case 'harp':case 'baton':case 'drum':c.ellipse(-r*.28,r*.42,r*.46,r*.3,-.4,0,TAU);c.fill();c.beginPath();c.moveTo(r*.08,r*.4);c.lineTo(r*.08,-r*.7);c.quadraticCurveTo(r*.5,-r*.55,r*.67,-r*.17);c.stroke();break;
 case 'shield':c.moveTo(0,-r);c.lineTo(r*.85,-r*.57);c.lineTo(r*.7,r*.42);c.lineTo(0,r);c.lineTo(-r*.7,r*.42);c.lineTo(-r*.85,-r*.57);c.closePath();c.fill();c.stroke();break;
 case 'planet':case 'wheel':case 'lantern':case 'spray':c.ellipse(0,0,r,r,0,0,TAU);c.stroke();c.beginPath();c.ellipse(0,0,r*1.35,r*.42,-.45,0,TAU);c.stroke();break;
 default:star(c,0,0,r,phase);
 }
}
export function paintEffects(c,role,action,t,origin,target,h,dir){
 if(!['attack','skill','guard'].includes(action))return;
 const palette=colors[role.fx]||colors.star,[light,accent]=palette;
 const family=techniqueFamily(role.tool),q=Math.max(0,Math.min(1,(t-.4)/.47)),fade=Math.min(1,(1-t)*10);
 const dx=target.x-origin.x,dy=target.y-origin.y;
 c.save();c.lineJoin='round';c.lineCap='round';c.fillStyle=light;c.strokeStyle=accent;
 if(action==='guard'){
   const g=Math.max(0,Math.min(1,t*5,(1-t)*5));c.globalAlpha=.58*g;c.lineWidth=h*.014;
   c.beginPath();c.moveTo(origin.x-dir*.05*h,origin.y-.21*h);c.quadraticCurveTo(origin.x+dir*.17*h,origin.y-.03*h,origin.x-dir*.01*h,origin.y+.2*h);c.stroke();c.restore();return;
 }
 if(action==='attack'&&family==='edge'&&t>.29&&t<.69){
   const a=(t-.29)/.4;c.globalAlpha=Math.sin(a*Math.PI)*.76;
   c.lineWidth=h*.018;c.beginPath();c.moveTo(origin.x-dir*.09*h,origin.y-.18*h);
   c.quadraticCurveTo(origin.x+dir*.37*h,origin.y-.05*h,origin.x+dir*.16*h,origin.y+.12*h);c.stroke();
 }
 if(action==='skill'&&t<.49){
   const charge=Math.min(1,t/.31),r=h*.092;c.globalAlpha=charge*.72;c.lineWidth=h*.008;
   for(let i=0;i<3;i++){const a=t*8+i*TAU/3,x=origin.x+Math.cos(a)*r,y=origin.y+Math.sin(a)*r*.72;star(c,x,y,h*(.012+.012*charge),a);}
   c.beginPath();c.ellipse(origin.x,origin.y,r*(.33+charge*.67),r*.68,dir*-.3,0,TAU);c.stroke();
 }
 if(t>=.4&&t<.94&&(action==='skill'||['missile','spray','note','thread'].includes(family))){
   const size=action==='skill'?1:.64;
   const bends={edge:.08,power:.12,spray:.02,thread:.14,note:.1,missile:.04};const curve=h*(bends[family]||.06);
   const pt=u=>({x:origin.x+dx*u,y:origin.y+dy*u-Math.sin(Math.PI*u)*curve});
   c.globalAlpha=fade*(action==='skill'?.83:.65);
   const count=action==='skill'&&['note','thread','spray'].includes(family)?3:1;
   for(let i=0;i<count;i++){
     const v=q-i*.075;if(v<0)continue;
     const point=pt(v),prior=pt(Math.max(0,v-.12)),a=Math.atan2(dy-Math.cos(v*Math.PI)*curve*Math.PI,dx);
     c.strokeStyle=accent;c.lineWidth=h*.018*size;c.beginPath();c.moveTo(prior.x,prior.y);c.lineTo(point.x,point.y);c.stroke();
     c.save();c.translate(point.x,point.y);c.rotate(a);c.strokeStyle=light;c.fillStyle=accent;sigil(c,role.tool,h*.045*size,i+v*2);c.restore();
   }
 }
 if(action==='skill'&&t>.82){const r=(t-.82)/.18;c.globalAlpha=(1-r)*.82;for(let i=0;i<6;i++){const a=i*TAU/6+.2;star(c,target.x+Math.cos(a)*r*h*.18,target.y+Math.sin(a)*r*h*.15,h*.025*(1-r),a);}}
 c.restore();
}
