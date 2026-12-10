// The tidal path is the last stop in Baisha. Reserve the real keyboard and
// party lanes before fitting the dragon, including on a landscape phone.
export function dragonBox({foe,player},panel,width,height,topStage){
 const beside=player.x<panel.left;
 const lane=topStage?width*.47:beside?player.x-player.width*.63:panel.left;
 const ceiling=topStage?panel.top:height;
 const size=Math.max(1,Math.min(352,lane-14,ceiling-18,height*.61));
 const bottom=topStage?ceiling-10:Math.min(ceiling-8,Math.max(foe.y+foe.height,size+10));
 return {x:(lane-size)/2,y:bottom-size,width:size,height:size};
}

const tau=2*Math.PI;
const ease=t=>t*t*(3-2*t);
// The panel remains in the layout while it is hidden. Move both the painters
// and their aim points to full-stage positions, then ease back before input.
export function focusDragon(actors,w,h,elapsed,remaining){
 const amount=ease(Math.max(0,Math.min(1,elapsed/285,remaining/255)));
 const heroSize=Math.min(w*.27,h*.29,184);
 for(const [i,p] of actors.entries()){
  if(!p.anchor){p.focus=null;continue;}
  const size=i===0?Math.min(w*.405,h*.54,352):i===1?heroSize:heroSize*.54;
  const x=i===0?w*.26:w*.735+(i===2?.49:i===3?-.48:0)*heroSize;
  const y=i===0?h*.63:h*.80-(i>1?heroSize*(i===2?.55:.78):0);
  const a=p.anchor;
  p.focus={x:a.x+amount*(x-a.x),y:a.y+amount*(y-a.y),height:a.height+amount*(size-a.height)};
 }
}

function star(ctx,x,y,r){
 ctx.beginPath();
 for(let i=0;i<8;i++){
  const a=i*tau/8,d=i%2?r*.24:r;
  ctx[i?'lineTo':'moveTo'](x+Math.cos(a)*d,y+Math.sin(a)*d);
 }
 ctx.closePath();ctx.fill();
}

// A crest travels with the existing shore animation's casting phase.
function mistCrest(ctx,anchor,target,elapsed){
 const t=(elapsed/1390-.29)/.53;
 if(t<=0||t>=1.17)return;
 const h=anchor.height,u=Math.min(t,1),wave=Math.sin(Math.PI*u);
 const fromX=anchor.x+h*.34,fromY=anchor.y-h*.64;
 const dx=target.x-fromX,dy=target.y-fromY;
 const x=fromX+dx*u,y=fromY+dy*u-h*.14*wave;
 ctx.save();
 ctx.translate(x,y);ctx.rotate(Math.atan2(dy-h*.14*Math.PI*Math.cos(u*Math.PI),dx));
 ctx.scale(h,h);ctx.globalAlpha=Math.min(1,t*5,(1.17-t)*5);
 const glow=ctx.createRadialGradient(0,0,0,0,0,.19);
 glow.addColorStop(0,'#fffde1');glow.addColorStop(.28,'#96faff');glow.addColorStop(1,'rgba(2,88,184,0)');
 ctx.fillStyle=glow;ctx.fillRect(-.19,-.19,.38,.38);
 ctx.lineCap='round';
 for(let i=0;i<3;i++){
  const tail=Math.min(.67,Math.hypot(dx,dy)*u/h)*(.68+i*.14);
  ctx.beginPath();ctx.moveTo(-tail,.07*(i-1));
  ctx.bezierCurveTo(-tail*.58,-.24+i*.22,-.12,.18-i*.15,0,0);
  ctx.strokeStyle=['#40cfe7','#e2fdff','#a5e7ff'][i];ctx.lineWidth=i===1?.023:.012;ctx.stroke();
 }
 ctx.fillStyle='#fffce3';star(ctx,0,0,.116);ctx.restore();
}

// Draw behind the existing animated portrait. All distances are relative to
// its on-screen height, so rotating the device never stretches the illustration.
export function drawTide(ctx,{anchor,clock,reduced,action,elapsed,target},progress){
 const {x,y,height:h}=anchor;
 const time=reduced?0:clock/1000, reveal=ease(progress);
 const surge=!reduced&&action==='skill'?Math.sin(Math.PI*Math.min(1,elapsed/1000)):0;
 const seal=action==='defeated'?(reduced?1:ease(Math.min(1,elapsed/970))):0;
 ctx.save();
 ctx.translate(x,y-h*.48);
 ctx.scale(h,h);
 const fog=ctx.createRadialGradient(0,0,.17,0,0,.76);
 fog.addColorStop(0,'rgba(14,34,76,.9)');
 fog.addColorStop(.50,'rgba(21,61,98,.75)');
 fog.addColorStop(.78,'rgba(55,154,197,.24)');
 fog.addColorStop(1,'rgba(182,234,255,0)');
 ctx.fillStyle=fog;ctx.fillRect(-.76,-.76,1.52,1.52);

 // The eight compass bearings match the star compass on the causeway.
 ctx.save();
 ctx.rotate(-time*.045+(1-reveal)*.66);
 const rim=.467+.045*surge+.10*(1-reveal);
 ctx.strokeStyle='#fff0bb';ctx.fillStyle='#fff3c2';ctx.lineWidth=.005;
 ctx.globalAlpha=.78+.17*surge;
 ctx.beginPath();ctx.arc(0,0,rim,0,tau);ctx.stroke();
 for(let i=0;i<8;i++){
  ctx.rotate(tau/8);
  ctx.beginPath();ctx.arc(0,0,rim-.023,.079,tau/8-.079);ctx.stroke();
  star(ctx,rim,0,i%2?.022:.041);
 }
 ctx.restore();

 // Two foam crests peel away from the coils on arrival and on a counter.
 const wave=1-reveal+surge*.48;
 ctx.lineCap='round';
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  for(let i=0;i<3;i++){
   const drift=.015*Math.sin(time*1.8+i+side);
   const dx=.39+i*.039,dy=.26+i*.061+drift;
   ctx.lineWidth=.008+wave*.014;
   ctx.globalAlpha=.68-i*.13;
   ctx.strokeStyle=i?'#a2edff':'#fffcee';
   ctx.beginPath();ctx.moveTo(-.055,.445);
   ctx.bezierCurveTo(.2,.545,dx+.21,dy+.066,dx,dy-wave*.27);
   ctx.bezierCurveTo(dx-.12,dy-.105-wave*.27,dx-.146,dy+.04-wave*.27,dx-.057,dy+.01-wave*.27);
   ctx.stroke();
  }
  ctx.restore();
 }
 ctx.fillStyle='#effdff';
 for(let i=0;i<18;i++){
  const phase=(i*.618+time*.17)%1;
  const a=i*2.4+phase*.77;
  const radius=.34+phase*.22+.16*wave;
  ctx.globalAlpha=Math.sin(phase*Math.PI);
  star(ctx,Math.cos(a)*radius,Math.sin(a)*radius,.008+.011*(i%3)+wave*.008);
 }
 ctx.restore();
 if(action==='skill'&&target&&!reduced)mistCrest(ctx,anchor,target,elapsed);
 // The renderer restores drawing state after painting this actor.
 ctx.globalAlpha*=(.18+.82*reveal)*(1-.8*seal);
}
