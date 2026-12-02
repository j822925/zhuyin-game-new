import {drawMesh} from '../mesh.js';
import {bounds} from './bounds.js';

// Coordinates refer to each tight original painting. Lead=attacking limb or snout,
// crown=second independently moving part, tail=trailing cloth, fin, flame or wing.
const [key,,,style,color,native,lead,crown,tail]=['village','蘑菇寶寶','暖陽村','spore','#f2b67d','front',[.22,.66],[.48,.28],[.77,.68],'擺臂頂帽','雙手掩面','金色孢子','張手跳躍','垂帽坐下'];
const defs=new Map([['village-mushroom',{key,style,color,native,lead,crown,tail}]]),images=new Map();
function load(key){
 if(images.has(key))return images.get(key).ready;
 const image=new Image();image.src=new URL('./art/'+key+'.webp',import.meta.url);
 const ready=image.decode().then(()=>image).catch(e=>{images.delete(key);throw e;});
 images.set(key,{image,ready});return ready;
}
export async function prepareShore(id){const d=defs.get(id);if(!d)throw Error('未知角色 '+id);await Promise.all((d.key==='shell'?['shell','shell-enemy']:[d.key]).map(load));}
const clamp=t=>Math.max(0,Math.min(1,t)),rise=t=>{t=clamp(t);return t*t*(3-2*t);};
const ease=(t,a,b)=>rise((t-a)/(b-a)),pulse=(t,a,m,b)=>ease(t,a,m)*(1-ease(t,m,b));
function spark(c,x,y,r,spin=0){
 c.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4+spin,rad=j%2?r*.32:r;c[j?'lineTo':'moveTo'](x+Math.cos(a)*rad,y+Math.sin(a)*rad);}c.closePath();c.fill();
}
function spell(c,d,start,end,t,h){
 const u=clamp((t-.29)/.53),life=pulse(t,.13,.30,1);if(life<.005)return;
 const dx=end.x-start.x,dy=end.y-start.y,angle=Math.atan2(dy,dx),dist=Math.hypot(dx,dy);
 c.save();c.translate(start.x,start.y);c.rotate(angle);c.scale(h,h);c.strokeStyle=d.color;c.fillStyle=d.color;c.lineCap='round';c.lineJoin='round';c.globalAlpha*=life;
 const travel=dist/h,scale=.7+.3*Math.sin(Math.PI*u);
 // Foreground effects are expressed in the actor-to-target coordinate system.
 const ray=u*travel,jitter=Math.sin(t*28);c.lineWidth=.015;
 if(d.style==='vine'||d.style==='dragon'||d.style==='mist'){
   for(let j=-1;j<=1;j++){c.globalAlpha=life*(j? .55:.85);c.beginPath();const length=Math.max(.04,Math.min(.7,ray));
    for(let k=0;k<=24;k++){const q=k/24,px=ray-length*(1-q);const y=Math.sin(q*7+u*9+j)*.065*Math.sin(q*Math.PI)+j*.03;
    c[k?'lineTo':'moveTo'](Math.max(0,px),y);}c.stroke();}
   if(d.style==='vine'){for(let j=0;j<5;j++){const x=Math.max(0,ray-j*.085);c.beginPath();c.ellipse(x,Math.sin(j*2)*.045,.044,.016,j*.7,0,Math.PI*2);c.fill();}}
 }else if(d.style==='tide'||d.style==='song'||d.style==='dream'){
   for(let j=0;j<4;j++){const x=ray-.12*j;if(x<0)continue;c.globalAlpha=life*(1-j*.17);c.beginPath();const size=(.075+.028*j)*scale;c.ellipse(x,0,size*.43,size,0,Math.PI*.62,Math.PI*1.38,true);c.stroke();}
 }else if(d.style==='stone'||d.style==='reef'||d.style==='feather'){
   for(let j=-1;j<=1;j++){const x=Math.max(0,ray-.10*Math.abs(j)),y=j*.085*Math.sin(u*Math.PI);c.beginPath();c.moveTo(x+.06,y);c.lineTo(x-.10,y-.025);c.lineTo(x-.065,y+.025);c.closePath();c.fill();}
 }else{
   for(let j=0;j<6;j++){const x=Math.max(0,ray-.07*j),y=Math.sin(j*2+u*6)*(.02+j*.012);spark(c,x,y,(.05-.004*j)*scale,t*4+j);}
 }
 if(t>.76){c.translate(travel,0);c.globalAlpha=clamp((1-t)/.24)*life;c.lineWidth=.013;
 for(let j=0;j<7;j++){const a=j*.898+angle,r=.07+(t-.76)*.7;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+.035),Math.sin(a)*(r+.035));c.stroke();}}
 c.restore();
}
export function drawShore(c,id,{x,y,height:h,side='enemy',action='idle',t=0,clock=0,target}){
 const d=defs.get(id),hero=side==='hero',sign=hero?-1:1,enemyShell=d.key==='shell'&&!hero;
 const key=enemyShell?'shell-enemy':d.key,img=images.get(key)?.image;if(!img?.naturalWidth)return;
 const src=bounds[key],w=h*src[2]/src[3],u=clamp(t),breath=Math.sin(clock*2.5),lift=Math.sin(clock*3.2);
 const flip=!hero&&d.native==='left'&&!enemyShell;
 const localSign=flip?-sign:sign;
 const aimY=hero?-1:1,a=pulse(u,0,.22,.43),hit=pulse(u,.21,.49,.92),cover=pulse(u,.02,.33,1),charge=pulse(u,0,.28,.57),release=pulse(u,.28,.51,.96),joy=Math.sin(u*Math.PI*3)*Math.sin(u*Math.PI),lost=ease(u,.10,.75);
 let advance=0,up=0,angle=0,pose=0,wing=0,trail=0,head=0,sink=0;
 switch(action){
 case 'attack':advance=-.055*a+.165*hit;up=.045*hit;angle=sign*(-.08*a+.13*hit);pose=-.09*a+.14*hit;wing=.08*a-.035*hit;trail=.09*a-.065*hit;head=aimY*.052*hit;break;
 case 'guard':advance=-.038*cover;up=-.042*cover;pose=.045*cover;wing=.105*cover;trail=-.10*cover;head=.06*cover;break;
 case 'skill':advance=-.06*charge+.08*release;up=.055*charge;angle=sign*(-.055*charge+.065*release);pose=.11*release-.06*charge;wing=-.11*charge-.05*release;trail=.10*charge-.095*release;head=-.08*charge+aimY*.055*release;break;
 case 'victory':up=.10*Math.max(0,joy);angle=.045*joy;wing=-.13*Math.abs(joy);pose=.04*joy;trail=.11*joy;head=-.045*Math.abs(joy);break;
 case 'defeat':advance=-.07*lost;angle=-sign*.17*lost;pose=-.09*lost;wing=.15*lost;trail=.12*lost;head=.13*lost;sink=.17*lost;break;
 default:up=.011*lift;wing=.024*breath;trail=.037*Math.sin(clock*2.5-.7);head=.013*breath;
 }
 const ax=x+sign*advance*h,ay=y-up*h;const points=[];
 function pin(x,y,rx,ry,dx,dy){points.push({x,y,rx,ry,dx,dy});}
 const facing=d.native==='front'?localSign:0;
 const transformPoint=p=>enemyShell?[1-p[0],p[1]]:p;
 const l=transformPoint(d.lead),k=transformPoint(d.crown),q=transformPoint(d.tail);
 pin(...l,.29,.31,localSign*pose+facing*.055,head+aimY*.018);
 pin(...k,.32,.36,-.35*localSign*pose+facing*.025,wing);
 pin(...q,.29,.33,trail,-.34*wing+Math.sin(clock*2)*.008);
 if(d.native==='front'){
  const face=d.key==='sand'?[.49,.37]:d.key==='village'?[.51,.51]:[.46,.49];pin(...face,.22,.24,facing*.066,head*.68+aimY*.023);
  if(d.key==='village'){
    // The original almond eyes face forward. Shape the inner eye area independently
    // of the hat and eyelids so each side looks toward the opposite elevation.
    const blink=action==='guard'?cover:action==='defeat'?lost:0;
    for(const ex of [.36,.585]){
      pin(ex,.506,.13,.09,facing*.041,aimY*.028);
      if(blink){pin(ex,.482,.082,.055,0,.022*blink);pin(ex,.532,.083,.054,0,-.020*blink);}
    }
  }
  if(d.key==='village'){pin(.78,.66,.18,.19,action==='guard'?-.08*cover:.04*joy,action==='guard'?-.15*cover:wing);pin(.21,.67,.17,.21,action==='guard'?.08*cover:0,action==='guard'?-.15*cover:wing);}
 }
 c.save();c.translate(ax,ay);c.rotate(angle);c.scale(flip?-1:1,1-sink);drawMesh(c,img,src,[-w/2,-h,w,h],points,d.native==='front'?{cols:18,rows:18}:{cols:10,rows:12});c.restore();
 const muzzle={x:ax+sign*w*(d.key==='shell'?.37:.24),y:ay-h*(.51-sink*.55)};
 const dst=target||{x:x+sign*h*1.6,y:y-h*.53+aimY*h*.42};
 if(action==='skill')spell(c,d,muzzle,dst,u,h);
 if(action==='guard'&&cover>.04){c.save();c.translate(ax+sign*w*.24,ay-h*.45);c.rotate(sign*(hero?.22:-.22));c.lineWidth=h*.012;c.strokeStyle=d.color;c.globalAlpha=.46*cover;c.beginPath();c.ellipse(0,0,w*.2,h*.29,0,sign===1?-1.23:1.91,sign===1?1.23:4.37);c.stroke();c.restore();}
 if(action==='attack'&&hit>.14){c.save();c.strokeStyle=d.color;c.globalAlpha=.63*hit;c.lineWidth=h*.013;c.beginPath();c.moveTo(muzzle.x,muzzle.y);c.quadraticCurveTo(muzzle.x+sign*w*.15,muzzle.y-h*.11,muzzle.x+sign*w*.27,muzzle.y+aimY*h*.11);c.stroke();c.restore();}
}
