import {bounds} from '../../island-battle-cast-20261202-v1/village/bounds.js';

// Coordinates refer to each tight original painting. Lead=attacking limb or snout,
// crown=second independently moving part, tail=trailing cloth, fin, flame or wing.
const designs=[
 ['village','蘑菇寶寶','暖陽村','spore','#f2b67d','front',[.22,.66],[.48,.28],[.77,.68],'擺臂頂帽','雙手掩面','金色孢子','張手跳躍','垂帽坐下'],
];
const defs=new Map(),images=new Map();
export const shore=designs.map(([key,name,place,style,color,native,lead,crown,tail,attack,guard,skill,victory,defeat])=>{
 const id=key==='village'?'village-mushroom':'baisha-'+key;
 defs.set(id,{key,style,color,native,lead,crown,tail});
 return {id,name,kind:key==='village'?'暖陽村小怪':'白沙霧怪',place,
  source:key==='village'?'assets/adventure-lite/forest-atlas-v1.c2eefcffd021.webp，右下角色格；戰場同造型 mushroom-spar-v1.webp':'assets/baisha-minions/'+key+'.webp',
  walk:key==='village'?'沿用巡邏分腳踏步':'地圖使用定點插畫',
  facing:key==='shell'?'我方原圖朝左；敵方另畫朝右圖，兩面皆直接播放':native==='front'?'正面原畫與持物原側保留；身姿及釋招對準對手':'原圖朝左；播放器內部依站位轉向，無單側手持武器',
  actions:{attack,guard,skill,idle:key==='village'?'呼吸與帽緣起伏':'依原部位呼吸與擺動',victory,defeat}};
});
function load(key){
 if(images.has(key))return images.get(key).ready;
 const image=new Image();image.src=new URL('../../island-battle-cast-20261202-v1/village/art/'+key+'.webp',import.meta.url);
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
export function drawShore(c,id,{x,y,height:h,side='enemy',action='idle',t=0,clock=0,target,effects=true,reducedMotion=false,reduced=false}){
 const d=defs.get(id),hero=side==='hero',sign=hero?-1:1,enemyShell=d.key==='shell'&&!hero;
 const key=enemyShell?'shell-enemy':d.key,img=images.get(key)?.image;if(!img?.naturalWidth)return;
 if(reduced||reducedMotion){clock=0;t=action==='defeat'?1:action==='idle'?0:.53;effects=false;}
 const src=bounds[key],w=h*src[2]/src[3],u=clamp(t),breath=Math.sin(clock*2.5),lift=Math.sin(clock*3.2);
 const flip=!hero&&d.native==='left'&&!enemyShell;
 const aimY=hero?-1:1,a=pulse(u,0,.22,.43),hit=pulse(u,.21,.49,.92),cover=pulse(u,.02,.33,1),charge=pulse(u,0,.28,.57),release=pulse(u,.28,.51,.96),joy=Math.sin(Math.PI*u),lost=ease(u,.10,.75);
 const flight=['feather','dream','lantern'].includes(d.style);
 let advance=0,up=0,angle=0;
 switch(action){
 case 'attack':advance=-.037*a+.131*hit;up=(flight?.051:.022)*hit-sign*.028*hit;angle=sign*(-.067*a+.106*hit);break;
 case 'guard':advance=-.043*cover;up=-.014*cover;angle=-sign*.081*cover;break;
 case 'skill':advance=-.035*charge+.069*release;up=(flight?.041:.019)*charge;angle=sign*(-.049*charge+.055*release);break;
 case 'victory':
  if(d.style==='spore'||d.style==='tide')up=.083*Math.abs(Math.sin(2*Math.PI*u))*joy;
  else if(flight){up=.084*joy;angle=sign*.077*joy;}
  else{up=.021*joy;angle=sign*(d.style==='stone'?-.073:.087)*joy;}
  break;
 case 'defeat':advance=-.058*lost;angle=sign*(.114*lost-.071*a);up=flight?-.032*lost:0;break;
 default:up=(flight?.009:.003)*(1-Math.cos(clock*2.5));
 }
 const ax=x+sign*advance*h,ay=y-up*h;
 c.save();c.translate(ax,ay);c.rotate(angle);if(flip)c.scale(-1,1);
 c.drawImage(img,...src,-w/2,-h,w,h);c.restore();
 const sx=sign*w*(d.key==='shell'?.37:.24),sy=-h*.51;
 const muzzle={x:ax+sx*Math.cos(angle)-sy*Math.sin(angle),y:ay+sx*Math.sin(angle)+sy*Math.cos(angle)};
 if(!effects)return true;
 const dst=target||{x:x+sign*h*1.6,y:y-h*.53+aimY*h*.42};
 if(action==='skill')spell(c,d,muzzle,dst,u,h);
 if(action==='guard'&&cover>.04){c.save();c.translate(ax+sign*w*.24,ay-h*.45);c.rotate(sign*(hero?.22:-.22));c.lineWidth=h*.012;c.strokeStyle=d.color;c.globalAlpha=.46*cover;c.beginPath();c.ellipse(0,0,w*.2,h*.29,0,sign===1?-1.23:1.91,sign===1?1.23:4.37);c.stroke();c.restore();}
 if(action==='attack'&&hit>.14){c.save();c.strokeStyle=d.color;c.globalAlpha=.63*hit;c.lineWidth=h*.013;c.beginPath();c.moveTo(muzzle.x,muzzle.y);c.quadraticCurveTo(muzzle.x+sign*w*.15,muzzle.y-h*.11,muzzle.x+sign*w*.27,muzzle.y+aimY*h*.11);c.stroke();c.restore();}
}
