import {cleanLayout} from './district-house-model.js';

const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
export const roomState=(items,layout)=>({furnitureOwned:items,layout,wallpaper:'daisy',bedroomLayout:[],kitchenLayout:[],bathroomLayout:[]});
export function supports(art,s,id,point){
 const f=art.product(id),spots=[];
 if(!f?.small)return spots;
 const layout=art.supports(s),previous=layout.find(p=>p.id===id);
 const angle=f.localCraft&&previous?art.effectiveTurn(previous):null;
 for(const host of layout){
  if(host.id===id||host.on)continue;
  const base=art.product(host.id);
  if(!art.canRestOn(f,base))continue;
  const levels=art.surfaces(base,host);
  levels.forEach((surface,i)=>{
   if(art.coveredShelf(base,host,{surface:i}))return;
   const distance=point?art.surfaceDistance(host,surface,point):0;
   if(distance>48)return;
   spots.push({host,base,surface,i,distance,multiple:levels.length>1});
  });
 }
 const found=[];
 for(const {host,base,surface,i,distance,multiple} of spots.sort((a,b)=>a.distance-b.distance)){
  const facing=host.facing||'front';
  // For the first ornament, aim for the centre of a handcrafted surface.
  const at=point||base.localCraft&&{x:host.x+(surface.dx||0),y:host.y+surface.dy}||undefined;
  const plan=art.rest(id,host,i,layout,at,facing),rotation=angle??host.turn;
  if(!plan.ok||!plan.position)continue;
  found.push({host:host.id,i,name:base.name,levelName:base.localCraft?surface.name:null,distance,multiple,
    position:{...plan.position,facing,...(Number.isInteger(rotation)?{turn:rotation}:{})}});
  if(point)break;
 }
 return found;
}
export function ground(art,f,p,wall){
 const pos={x:clamp(p.x,110,1170),y:clamp(p.y,wall+12,724)};
 if(p.facing)pos.facing=p.facing;
 if(Number.isInteger(p.turn))pos.turn=p.turn;
 const foot=art.spatialFootprint(f,pos);
 // Leave the skirting board and far wall clear of chair legs. The ten
 // illustrated rooms vary a little in the height of their back wall.
 const side=Math.ceil((163+foot.w/2)/5)*5;
 pos.x=clamp(Math.round(pos.x/5)*5,side,1280-side);
 const back=Math.ceil((wall+Math.min(106,foot.h*(f.flat?.98:.74)))/5)*5;
 const near=Math.floor((727-(foot.h+foot.y-pos.y))/5)*5;
 pos.y=clamp(Math.round(pos.y/5)*5,back,near);
 return art.floorPosition(pos,f,{auto:false,area:'room'});
}
export function propose(art,s,id,pos){
 if(!art.valid(s,id,pos))return null;
 const next=art.put(s,id,pos);
 if(next===s)return null;
 const items=next.layout;
 for(const p of items){
  if(p.on!==id)continue;
  const parent=items.find(v=>v.id===id);
  if(art.coveredShelf(art.product(id),parent,p))return null;
 }
 return cleanLayout(items,s.furnitureOwned);
}
export function turn(art,p,step){
 const type=art.turnKind(art.product(p.id)),n=art.effectiveTurn(p);
 if(type==='fixed'||type==='wall')return null;
 const angle=type==='coffee'?([1,2,5,6].includes(n)?0:1):type==='armchair'?(n===1?7:1):(n+step+8)%8;
 const value={...p,turn:angle};
 delete value.facing;delete value.mount;
 return value;
}
export function hitTest(art,visible,point,scale=1){
 const reach=Math.min(75,24/scale);
 const hits=[];
 for(const p of [...visible].reverse()){
  const f=art.product(p.id),r=art.bounds(p);
  if(!r)continue;
  const x=r.x+r.w/2,y=r.y+r.h/2,dx=Math.abs(point.x-x),dy=Math.abs(point.y-y);
  const pad=f.small?reach:0;
  if(dx<=Math.max(r.w/2,pad)&&dy<=Math.max(r.h/2,pad)){
   const direct=dx<=r.w/2&&dy<=r.h/2;
   const score=f.small?Math.hypot(dx,dy)+(direct?0:160):f.flat?1e4:1e3;
   hits.push({id:p.id,score});
  }
 }
 return hits.sort((a,b)=>a.score-b.score)[0]?.id;
}
