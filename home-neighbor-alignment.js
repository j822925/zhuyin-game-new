import {furnitureFor} from './data/home-furniture.js';
import {displayProjection} from './data/home-displays.js';
import {effectiveTurn,canonicalMountedPosition,HOME_FLOOR} from './home-spatial-model.js';

function baseline(f,p){
 if(f.displayModel){const q=displayProjection(f,p);return {...q.axis,foot:q.halfY};}
 if(p.mount==='left'||p.mount==='right')return {x:p.mount==='left'?HOME_FLOOR.sideSlope:-HOME_FLOOR.sideSlope,y:-1,foot:0};
 const a=effectiveTurn(p)*Math.PI/4;
 return {x:Math.cos(a),y:-.42*Math.sin(a),foot:(Math.abs(Math.cos(a))*f.fh+Math.abs(Math.sin(a))*f.fw*.42)/2};
}
// Snap only during a drag, and only to a neighbouring piece on the same plane.
export function alignNeighbor(id,pos,layout,area){
 const f=furnitureFor(id);
 if(!f||f.flat||f.small||f.wall||f.corner||pos.on)return null;
 const u=baseline(f,pos);let best=19,result=null;
 for(const p of layout){
   const other=furnitureFor(p.id);
   if(p.id===id||!other||other.flat||other.small||other.wall||other.corner||p.on||p.mount!==pos.mount||effectiveTurn(p)!==effectiveTurn(pos))continue;
   const v=baseline(other,p);
   if(Math.abs(u.x-v.x)+Math.abs(u.y-v.y)>.12)continue;
   const width=item=>item.displayModel?item.fw:(item.surfaceWidth||item.fw);
   const span=(width(other)+width(f))/2+4;
   for(const sign of [-1,1]){
     const x=p.x+sign*u.x*span,y=p.y+sign*u.y*span+u.foot-v.foot;
     const distance=Math.hypot(pos.x-x,pos.y-y);
     if(distance>=best)continue;
     const target={...pos,x:Math.round(x/5)*5,y:Math.round(y/5)*5};
     const aligned=canonicalMountedPosition(target,f,area);
     if(target.mount&&!aligned)continue;
     best=distance;result={...target,...aligned};
   }
 }
 return result;
}
