import {effectiveTurn,spatialFootprint,HOME_FLOOR} from './home-spatial-model.js';
import {furnitureFor} from './data/home-furniture.js';

// The player's feet are the contact point. Heights, handles and pillows never
// block a route. Keep an independent strip along the front edge for door access.
export const homeHeight=y=>Math.round(166+Math.max(0,Math.min(1,(y-385)/340))*40);
export const isSeat=f=>!!f&&(!f.wall&&!f.flat&&/沙發|椅|凳/.test(f.name));
export const isSectional=f=>f?.id==='moon-sofa';
export const loungeWidths=[450,414,251,414,450,414,251,414];
export function loungeBox(p){
 const t=effectiveTurn(p),w=loungeWidths[t],h=[200,292,203,276,164,276,203,292][t];
 const x=Math.max(85,Math.min(1195-w,p.x-w/2)),bottom=Math.max(456,p.y);
 return {x,y:bottom-h,w,h};
}
export function counterBox(p){
 const right=p.mount==='corner-right'||p.facing==='right';
 return {x:right?720:100,y:222,w:460,h:344};
}
function rect(x,y,w,h){return {x,y,w,h};}
export function footprint(f,p){
 if(!f||p.on||f.flat||f.wall||f.ceiling)return [];
 if(f.corner){
   const right=p.mount==='corner-right'||p.facing==='right',moon=f.style==='moon';
   const x=moon?100:125,w=moon?460:400;
   const ox=right?1280-x-w:x;
   return [rect(ox,HOME_FLOOR.back,w,69),rect(right?1280-x-110:x,438,110,moon?128:62)];
 }
 if(isSectional(f)){
   const b=loungeBox(p),t=effectiveTurn(p);
   // Floor silhouette under the cushions, including the chaise but excluding
   // the open notch in front. Coordinates are relative to the actual painting.
   let points;
   if(t===1||t===7)points=[[.03,.56],[.91,.19],[.99,.49],[.54,.66],[.55,.87],[.31,.99],[.03,.83]];
   else if(t===3||t===5)points=[[.03,.48],[.38,.33],[.64,.43],[.87,.25],[.98,.36],[.94,.64],[.22,.99],[.02,.82]];
   else if(t===2||t===6)points=[[.02,.42],[.97,.32],[.97,.60],[.62,.63],[.62,.98],[.02,.98]];
   else if(t===0)points=[[.02,.42],[.98,.42],[.98,.82],[.37,.82],[.37,.99],[.02,.99]];
   else points=[[.02,.39],[.98,.39],[.98,.99],[.02,.99]];
   return [{polygon:points.map(([x,y])=>[b.x+b.w*([5,6,7].includes(t)?1-x:x),b.y+b.h*y])}];
 }
 const r=spatialFootprint(f,p);
 if(isSeat(f)){
   const width=f.id==='album-armchair'?135:Math.max(58,f.fw);
   const depth=Math.max(40,f.fh);
   return [rect(p.x-width/2,p.y-depth,width,depth)];
 }
 if(f.id==='bed'||f.id.endsWith('-bed')){
   const t=effectiveTurn(p),half=t%2?134:120,depth=t%4===0?171:145;
   return [rect(p.x-half,p.y-depth,2*half,depth-3)];
 }
 if(f.id.endsWith('-tub')&&effectiveTurn(p)===0)return [rect(p.x-144,p.y-91,288,90)];
 if(f.small&&f.height<25)return [];
 if(f.id==='moon-table')return [rect(p.x-91,p.y-64,182,62)];
 if(f.id==='collection-moon-display-cabinet'&&p.mount==='back')return [rect(p.x-113,p.y-62,226,62)];
 if(f.id==='collection-moon-tv-stand'&&[1,7].includes(p.turn))return [rect(p.x-138,p.y-84,276,83)];
 if(f.id==='collection-moon-bookcase'&&[1,7].includes(p.turn))return [rect(p.x-73,p.y-90,146,90)];
 if(p.turn===2||p.turn===6){
   const w=Math.max(f.fh,Math.min(f.fw,52)),h=Math.max(f.fh,f.fw*.45);
   return [rect(p.x-w/2,p.y-h,w,h)];
 }
 return [r];
}
function contains(b,x,y){
 if(!b.polygon)return x>b.x-10&&x<b.x+b.w+10&&y>b.y-6&&y<b.y+b.h+6;
 let inside=false;
 const a=b.polygon;
 for(let i=0,j=a.length-1;i<a.length;j=i++){
   const [x1,y1]=a[i],[x2,y2]=a[j];
   if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)inside=!inside;
   const dx=x2-x1,dy=y2-y1,u=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));
   if((x-x1-u*dx)**2+(y-y1-u*dy)**2<49)return true;
 }
 return inside;
}
const cached=new WeakMap();
export function blockedByFurniture(layout,x,y){
 // Gameplay replaces a room array on a committed edit. Drafts have their own
 // array; never cache an item by product id (several copies can be placed).
 let entry=cached.get(layout);
 if(!entry||entry.length!==layout.length){
  entry={length:layout.length,boxes:layout.flatMap(p=>footprint(furnitureFor(p.id),p))};cached.set(layout,entry);
 }
 return entry.boxes.some(b=>contains(b,x,y));
}
export function nearbyFloor(point,ok,limit=160){
 if(ok(point.x,point.y))return point;
 for(let r=10;r<=limit;r+=10)for(let i=0;i<24;i++){
  const t=i*Math.PI/12,x=point.x+Math.round(Math.sin(t)*r),y=point.y+Math.round(Math.cos(t)*r);
  if(ok(x,y))return {x,y};
 }
 return null;
}
