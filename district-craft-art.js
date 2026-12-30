// Only installed for a school district street. Never add these to the starter
// inventory, default saved home or warm village price table.
import {crafts,craftShape,craftSurfaces} from './district-crafts.js';
import {views} from './district-craft-frames.js';

const editions=crafts.map(f=>({...f,footprint:t=>craftShape(f,t),deckView:t=>craftSurfaces(f,t)}));
const diagonal=new Set(['glass','pavilion','tail','palm','scallop','skiff','scope','signal','pearl','lightbed','shade',
 'rosebed','tilebed','beaconbed','orbitbed','tulip','hammock','trunk','compass','jelly','whaletable',
 'seahorse','royal','rampart','sickle','violet','lotus','globe']);
const byId=new Map(editions.map(f=>[f.id,f]));
const local=id=>typeof id==='string'&&byId.get(id.replace(/__(?:[2-9]|[1-9][0-9]+)$/,''));

export function installCrafts(art){
 const product=id=>local(id)||art.product(id);
 const original=art.withBook({catalog:[...editions,...art.catalog],product});
 const loaded=new Map(),pending=new Map();
 const frame=(f,p)=>{
  const t=art.effectiveTurn(p),{scale,frames}=views[f.key];
  const [left,top,width,height,dx,dy]=frames[t],foot=f.footprint(t);
  return {left,top,width,height,foot,x:p.x+dx,y:p.y+dy+(p.on?foot.height/2:0),w:width/scale,h:height/scale};
 };
 function load(p,turns){
  const f=local(p.id);
  if(!f)return original.load(p,turns);
  if(loaded.has(f.key))return Promise.resolve();
  if(!pending.has(f.key)){
   const im=new Image();
   im.src='assets/district-crafts-v1/'+f.key+'.webp';
   const task=im.decode().then(()=>{loaded.set(f.key,im);}).finally(()=>pending.delete(f.key));
   pending.set(f.key,task);
  }
  return pending.get(f.key);
 }
 return {
  ...original,load,
  turnKind:f=>f?.localCraft?'angles':original.turnKind(f),
  coveredShelf(f,host,item){
   if(!f.localCraft)return original.coveredShelf(f,host,item);
   const angle=art.effectiveTurn(host);
   // Only the top of an unobstructed shelf can carry decorations through a full turn.
   if(f.key==='glass'&&item.surface>0||f.levels&&(item.surface>0||!['bamboo','turret','celestial'].includes(f.key)))return angle>=2&&angle<=6;
   if(['oyster','sequin'].includes(f.key))return angle>=3&&angle<=5;
   return f.deck?.[3]==='座墊'&&angle>=3&&angle<=5;
  },
  bounds(p){
   const f=local(p.id);
   if(!f)return original.bounds(p);
   const {x,y,w,h}=frame(f,p);
   return {x,y,w,h};
  },
  paint(ctx,p){
   const f=local(p.id);
   if(!f)return original.paint(ctx,p);
   const sheet=loaded.get(f.key);
   if(!sheet)return;
   const {left,top,width,height,foot,x,y,w,h}=frame(f,p);
   ctx.save();
   if(!p.on&&!f.flat){
    ctx.translate(p.x,p.y-foot.height*.43);ctx.scale(foot.width*.61,foot.height*.73);
    const fade=ctx.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,'#46230657');fade.addColorStop(.6,'#46230631');fade.addColorStop(1,'#46230600');
    ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);
   }
   ctx.restore();
   ctx.drawImage(sheet,left,top,width,height,x,y,w,h);
  },
  previewAngle:id=>diagonal.has(local(id)?.key)?1:0,
  thumb(canvas,id,angle){
   const f=local(id);
   if(!f)return original.thumb(canvas,id);
   const sheet=loaded.get(f.key);if(!sheet)return;
   const [x,y,w,h]=views[f.key].frames[angle??(diagonal.has(f.key)?1:0)];
   const ctx=canvas.getContext('2d'),ratio=.94*Math.min(canvas.width/w,canvas.height/h);
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(sheet,x,y,w,h,(canvas.width-w*ratio)/2,(canvas.height-h*ratio)/2,w*ratio,h*ratio);
  }
 };
}
