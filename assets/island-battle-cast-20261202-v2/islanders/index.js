const updatedPlates=new Set(["field-crab-idle.webp", "field-crab.webp", "field-pebble-idle.webp", "field-pebble.webp", "field-snail-idle.webp", "field-snail.webp", "field-sprout-idle.webp", "field-sprout.webp", "grove-acorn-ally-idle.webp", "grove-acorn-ally.webp", "grove-acorn-chief-ally-idle.webp", "grove-acorn-chief-ally.webp", "grove-acorn-chief-idle.webp", "grove-acorn-chief.webp", "grove-acorn-idle.webp", "grove-acorn.webp", "grove-mushroom-ally-idle.webp", "grove-mushroom-ally.webp", "grove-mushroom-chief-ally-idle.webp", "grove-mushroom-chief-ally.webp", "grove-mushroom-chief-idle.webp", "grove-mushroom-chief.webp", "grove-mushroom-idle.webp", "grove-mushroom.webp", "study-bead-armadillo-idle.webp", "study-bead-armadillo.webp", "study-ink-cuttle-idle.webp", "study-ink-cuttle.webp"]);
function plateURL(name){return new URL((updatedPlates.has(name)?'./plates/':'../../island-battle-cast-20261202-v1/islanders/plates/')+name,import.meta.url).href;}
import {sources} from './sources.js';
import {profiles} from '../../island-battle-cast-20261202-v1/islanders/profiles.js';
import {facingImage} from './facing.js';
import {motion} from './motion.js';
import {drawEffects} from '../../island-battle-cast-20261202-v1/islanders/effects.js';
import {GUARDIAN_PORTRAITS,createPortraitCloth} from '../../island-battle-cast-20261202-v1/islanders/portrait-idle.js';

export const islanderActions=Object.freeze(['idle','attack','guard','skill','victory','defeat']);
const seconds={idle:2.4,attack:1.20,guard:1.15,skill:1.78,victory:1.95,defeat:1.48};
const registry=new Map(),buffers=new Map(),pending=new Map();
export const islanders=sources.map(row=>{
 const p=profiles[row.id],native=p.native;
 const actions=Object.fromEntries(islanderActions.map(k=>[k,{duration:seconds[k],durationMs:seconds[k]*1000,
  loop:k==='idle',hold:k==='defeat',status:k==='idle'&&(row.idleAtlas||row.cropOrigin)?'reused':'authored',
  technique:k==='idle'&&row.idleAtlas?'approved-field-cycle':k==='idle'&&row.cropOrigin?'approved-portrait-rail':k==='skill'?p.style:k==='victory'?p.celebration:p.sector}]));
 const entry={...row,actions,nativeFacing:native,directions:native==='native'?'separate-front-right/rear-left':native==='front'?'original-frontal-painting':'body-side-reference',
  noExternalFlip:true,sourceWalk:row.walk,plate:plateURL(row.image.split('/').pop())};registry.set(row.id,entry);return entry;
});
const decode=async url=>{const img=new Image();img.decoding='async';img.src=url;await img.decode();return img;};
const fileURL=(id,suffix='')=>plateURL(id+suffix+'.webp');
function idleFace(row,plate){
 const origin=row.cropOrigin,old=GUARDIAN_PORTRAITS[row.id.slice(9)];if(!origin||!old)return null;
 const [cx,cy]=origin,portrait={...old,cloth:old.cloth.map(([l,m,r,t,b,k])=>[l-cx,m-cx,r-cx,t-cy,b-cy,k]),eyes:old.eyes.map(([x,y,w,h])=>[x-cx,y-cy,w,h])};
 return {portrait,cloth:createPortraitCloth(plate,portrait)};
}
export async function prepareIslander(id){
 id=typeof id==='object'?id.id:id;
 if(buffers.has(id)){const data=buffers.get(id);buffers.delete(id);buffers.set(id,data);return data;}
 if(pending.has(id))return pending.get(id);
 const row=registry.get(id);if(!row)throw Error('Unknown island character '+id);
 const load=(async()=>{
  const p=profiles[id],native=p.native==='native';
  const [base,back,idle,backIdle]=await Promise.all([decode(fileURL(id)),native?decode(fileURL(id,'-ally')):null,
   row.idleAtlas?decode(fileURL(id,'-idle')):null,row.idleAtlas&&native?decode(fileURL(id,'-ally-idle')):null]);
  const views={};
  for(const side of ['enemy','hero']){
   const plate=side==='hero'&&back?back:base,cycle=side==='hero'&&backIdle?backIdle:idle;
   const face=facingImage(plate,row,p,side);
   views[side]={normal:face.image,mirror:face.anchorsFlipped,cycle:cycle?facingImage(cycle,row,p,side,false,true).image:null,officialIdle:idleFace(row,face.image)};
  }
  const data={id,views};buffers.set(id,data);
  // A fight only uses its two sides. Bound memory when browsing an entire class roster.
  while(buffers.size>6)buffers.delete(buffers.keys().next().value);
  return data;
 })();
 pending.set(id,load);try{return await load;}finally{pending.delete(id);}
}
const clamp=x=>Math.max(0,Math.min(1,x));
const size=img=>[img.naturalWidth||img.width,img.naturalHeight||img.height];
const isHero=s=>s==='hero'||s==='ally'||s==='player';
export function drawIslander(ctx,id,{x,y,height,side='enemy',action='idle',t=0,clock=0,target=null,targetX,targetY,maxWidth=height*1.52,effects=true,reduced=false}={}){
 id=typeof id==='object'?id.id:id;
 const data=buffers.get(id),row=registry.get(id);
 if(!row)return false;
 if(!data){void prepareIslander(id).catch(()=>{});return false;}
 const slot=isHero(side)?'hero':'enemy',dir=slot==='hero'?-1:1,p=profiles[id],v=data.views[slot];
 t=clamp(t);if(!row.actions[action])action='idle';
 const pose=motion(p,action,reduced?(action==='defeat'?1:.55):t,reduced?0:clock,dir,v.mirror);
 const image=v.normal,[iw,ih]=size(image);
 const h=Math.min(height,maxWidth*ih/iw),w=h*iw/ih;
 const aspectLimits=p.sector==='human'?1:.88;
 const stance=p.native==='front'?dir*.023:0; const roll=stance+(reduced?0:pose.roll*aspectLimits);
 const airPivot=p.mass<.91?.49*h:0;
 const dx=x+h*pose.x-airPivot*Math.sin(roll),dy=y+h*pose.y+airPivot*(Math.cos(roll)-1);
 const project=(nx,ny)=>{
  const rx=(nx-.5)*w,ry=(ny-1)*h,c=Math.cos(roll),s=Math.sin(roll);
  return {x:dx+rx*c-ry*s,y:dy+rx*s+ry*c};
 };
 ctx.save();ctx.translate(dx,dy);ctx.rotate(roll);
 if(v.cycle){
  let idx=pose.frame;
  if(reduced&&action==='idle')idx=0;
  // The original sprout has a single deliberately flattened cartoon landing.
  // Keep the matching upright drawings when it appears in a battle take.
  if(id==='field-sprout')idx=[0,1,2,3,4,3,2,1][idx];
  const [aw,ah]=size(v.cycle),sw=aw/4,sh=ah/2;
  ctx.drawImage(v.cycle,(idx%4)*sw,Math.floor(idx/4)*sh,sw,sh,-w/2,-h,w,h);
 }else{
  const painted=v.officialIdle&&!reduced?v.officialIdle.cloth(clock):image;
  ctx.drawImage(painted,0,0,iw,ih,-w/2,-h,w,h);
 }
 ctx.restore();
 // Keep screen-space projectile direction independent of all source-image transformations.
 const at=p.sector==='human'?p.tip:p.nose;
 const nx=v.mirror?1-at[0]:at[0],ny=at[1];
 let origin=project(nx,ny);
 const goal=target&&Number.isFinite(target.x)&&Number.isFinite(target.y)?target:{
  x:Number.isFinite(targetX)?targetX:x+dir*h*1.38,y:Number.isFinite(targetY)?targetY:y-h*.61+dir*h*.40};
 // With a tall raised wand, the original tip can already sit above a left-hand
 // opponent's chest. Release from the lower hand on the same staff in that pose.
 if(dir*(goal.y-origin.y)<h*.055){
  const hand=project(v.mirror?1-p.hand[0]:p.hand[0],p.hand[1]);
  if(dir*(goal.y-hand.y)>dir*(goal.y-origin.y))origin=hand;
 }
 const vector={x:goal.x-origin.x,y:goal.y-origin.y},mag=Math.hypot(vector.x,vector.y)||1;
 const front=project(.50+.32*dir,.42);
 const focus={x:front.x+.045*h*vector.x/mag,y:front.y+.045*h*vector.y/mag};
 if(effects&&!reduced)drawEffects(ctx,p,action,t,{origin,target:goal,feet:{x:dx,y:dy},height:h,side:slot,focus});
 return {id,action,side:slot,direction:dir,origin,target:goal,focus,feet:{x:dx,y:dy},flippedSource:v.mirror&&p.native!=='native',usesDrawnView:p.native==='native'};
}
