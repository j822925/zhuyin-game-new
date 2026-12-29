import {projectedDeck} from './home-turn-profile.js';
import {albumShape,collectibleCell} from './home-staging.js';
import {effectiveTurn} from './home-spatial-model.js';
import {lookupFurniture} from './furniture-instance.js';
import {canRestOn,displayWidth} from './class-prize-display.js';
import {displayProjection,DISPLAY_TYPES} from './data/home-displays.js';
import {surfaceVector,spatialFields,spatialRole,furnitureWallDepth,HOME_FLOOR} from './home-spatial-model.js';
import {nativeCabinetGeometry,nativeBookcaseGeometry,NATIVE_CABINET_LANDMARKS_BY_STYLE} from './home-native-cabinet-geometry.js';
// Coordinates are room units, shared by drawing, hit testing and durable saves.
export function scaleHomeFurniture(f){
 let height=f.height,small=false;
 if(f.id==='collection-port-1')height=122;
 // Keep reachability and the footprint of purchased pieces. These are visual
 // heights for stand-alone objects, without the catalogue's attached cushions.
 if(f.role==='display-cabinet')height=258;
 if(f.id==='sofa'||f.id.endsWith('-sofa'))height=Math.max(height,198);
 if(f.id==='lamp'||f.role==='lamp'||f.id==='fox-lamp')height=206;
 // The illustration covers the seating area. The floor anchor stays unchanged
 // so an older rug placed close to a wall is still a valid placement.
 if(f.flat&&f.fw>=200&&/(^|-)rug$/.test(f.id))height=Math.max(248,height);
 if(f.id.startsWith('plush-')){height=48;small=true;}
 const sizes={'moon-lamp':62,'ocean-play':56,'honey-play':50,'deep-lamp':64,'port-radio':54,'port-toaster':45,'gift-port':65,'gift-sand':48,'gift-stone':45,'gift-bud':58,'gift-shell':46,'gift-deep':62,'bud-daisies':62};
 if(sizes[f.id]){height=sizes[f.id];small=true;}
 if(!small&&!f.wall){if(f.id==='plant'||f.id.endsWith('-plant'))height=139;if(f.id.endsWith('-bed')||f.id==='bed')height=f.id==='moon-bed'?356:303;}
 if(f.id.endsWith('-tub'))height=f.style==='moon'?241:203;
 if(f.id.endsWith('-toilet'))height=f.style==='moon'?186:162;
 if(f.id.endsWith('-glass-door'))height=314;
 if(f.id.endsWith('-shower'))height=222;
 if(f.id.endsWith('-sink')||f.id==='ocean-vanity')height=186;
 if(f.id==='moon-complete-fridge')height=279;
 if(f.role==='display-cabinet')height=350;
 if(f.id==='album-trunk')height=112;
 if(f.id==='collection-watch-12')height=195;
 const ratio=height/f.height;
 return {...f,height,...(small?{small:true,fw:Math.max(20,Math.round(f.fw*ratio)),fh:Math.max(12,Math.round(f.fh*ratio))}:{})};
}
// Top lip measured in room units from the painted cabinet's upper edge.
// Fixed books, flowers and the carved pediment extend above the usable deck.
const counterLip={
 'honey-cabinet':20,'ocean-cabinet':21,'berry-cabinet':46,
 'daisy-complete-cabinet':17,'moon-complete-cabinet':17,'fox-complete-cabinet':39,
 'display-honey-low-cabinet':19,'honey-pantry':16
};
// Measured centre lines on the clear tabletop and shelf cells. Widths stay
// in furniture units. The projection changes only how the row appears on screen.
function openSurfaces(f,host){
 const shape=albumShape(f),turn=effectiveTurn(host||{});
 const plane=(name,dy,width,x=1,y=0,dx=0)=>({name,dy,width,kind:'table',dx,deck:{x,y}});
 const cell=collectibleCell(f.id);
 if(cell>=4&&(!turn||Number.isInteger(host?.turn))){
   const depth=[.87,.86,.70,.75,.92,.59,.89,.756,.565,.72,.544][cell];
   const width=f.surfaceWidth??Math.max(40,f.fw*.72);
   const levels=({4:[depth,.55,.33],5:[depth,.38,.18],6:[depth,.55,.15],7:[depth,.29],8:[depth,.39,.21],10:[depth,.34]})[cell]||[depth];
   return levels.map((ratio,i)=>{
     const dx=cell===6?[.13,-.21,0][i]*f.height:cell===10?f.height*.096:0;
     const span=cell===10?[40,61][i]:width;
     const label=cell===4?['櫃頂','上層','下層'][i]:levels.length===1?'檯面':(levels.length===2?['上層','下層']:['上層','中層','下層'])[i];
     return plane(label,-Math.round(f.height*ratio),span,1,0,dx);
   });
 }
 if(f.id==='album-trunk')return [plane('箱頂',-82,130)];
 switch(shape){
  case 'coffee':return [plane('茶几',-84,146,1,[1,2,5,6].includes(turn)?.2:-.2)];
  case 'side':return [plane('圓桌',-98,70)];
  case 'ledge':{
   const wide=f.id==='honey-pot-shelf';
   if(['left','right'].includes(host?.mount))return null;
   return [plane('上層',wide?-96:-72,wide?165:128),plane('下層',wide?-33:-24,wide?165:128)];
  }
  case 'desk':return [plane('書桌',-101,108)];
  case 'nightstand':if(!turn||Number.isInteger(host?.turn))return [plane('櫃頂',-81,f.surfaceWidth||69)];break;
  case 'dining-table':return [plane('餐桌',-140,150)];
  case 'wash':if(host?.mount&&!Number.isInteger(host.turn))return null;return [plane('洗手台左邊',-135,50,.6,0,-70),plane('洗手台右邊',-135,50,.6,0,70)];
  case 'tub':return [plane('浴缸邊',-142,58,1,0,89)];
  case 'toilet':return [plane('水箱頂',-148,56)];
 }
 return null;
}
export function furnitureSurfaces(f,host){
 if(f?.deckView)return f.deckView(effectiveTurn(host||{}));
 const shelves=physicalSurfaces(f,host);
 return host&&shelves.length?shelves.map((s,i)=>projectedDeck(f,host,s,i)):shelves;
}
function physicalSurfaces(f,host){
 if(!f||f.small||f.flat||f.cooking)return [];
 if(f.displayModel)return DISPLAY_TYPES[f.displayModel].levels.map((level,index)=>({
   name:['櫃頂','中層','下層'][index],kind:f.surfaceKind,width:f.surfaceWidth,
   displayPiece:f,dy:-level
 }));
 // Native L artwork: right-hand workspace clears the sink; the short return
 // has its own painted axis, rather than borrowing a skewed rectangular cabinet.
 if(f.corner)return [{name:'水槽旁短檯',dx:165,dy:-190,width:56,kind:'cabinet'},{name:'轉角檯面',dx:-132,dy:-160,width:48,kind:'cabinet',wing:true,axis:{x:1.18,y:-1}},{name:'水槽左檯',dx:-52,dy:-190,width:78,kind:'cabinet'}];
 const staged=openSurfaces(f,host);if(staged)return staged;
 const kind=f.surfaceKind||(/bookcase|plant-stand/.test(f.id)?'shelf':/cabinet|pantry/.test(f.id)?'cabinet':f.id==='sofa'||f.id.endsWith('-sofa')?'sofa':f.id==='table'||/-table$|-desk$|-tea-cart$/.test(f.id)?'table':null);
 if(!kind)return [];
 const levels=f.surfaceLevels||(kind==='shelf'?[.72,.45,.18]:kind==='cabinet'?[.82]:kind==='sofa'?[.27]:[.6]);
 return levels.map((level,i)=>{
  const surface={name:kind==='shelf'?['上層','中層','下層'][i]:kind==='sofa'?'座墊':'檯面',dy:-Math.round(f.height*level),width:f.surfaceWidth??Math.max(40,f.fw*(kind==='sofa'?.6:.72)),kind,depth:kind==='cabinet'?furnitureWallDepth(f):0};
  // These fronts are still painted horizontally against either side wall.
  // Their tops are centered; retreating half a cabinet depth puts the first
  // ornament beyond the lip on the narrower units.
  if(['tv-stand','nightstand','bath-cabinet'].includes(f.role)||f.id==='honey-pantry')surface.depth=0;
  const lip=f.role==='bath-cabinet'?13:counterLip[f.id];
  if(lip){surface.turnDy=surface.dy;surface.dy=-f.height+lip;}
  if(spatialRole(f)==='base'){const scale=f.height/125,length=f.surfaceWidth||f.fw;surface.nativeSide={dx:-HOME_FLOOR.sideSlope*length/2+12.2*scale,dy:length/2-171.1*scale,width:80*scale,axis:{x:.914,y:-1}};if(NATIVE_CABINET_LANDMARKS_BY_STYLE[f.style])surface.nativeCabinet=f;}
  if(spatialRole(f)==='bookcase')surface.nativeShelf={f,index:i};
  return host?surfaceForHost(host,surface):surface;
 });
}
export function surfaceForHost(host,surface){
 if(surface.deck)return surface;
 if(Number.isInteger(host?.turn))return surface;
 const shelf=surface?.nativeShelf&&nativeBookcaseGeometry(surface.nativeShelf.f,host)?.shelves[surface.nativeShelf.index];
 if(shelf)return {...surface,dx:shelf.x-host.x,dy:shelf.y-host.y,width:shelf.physicalWidth,physicalWidth:shelf.physicalWidth,projectedSpan:shelf.projectedSpan,axis:shelf.axis,nativeCabinetProjection:true,nativeSideSurface:true,depth:0};
 if(!surface?.nativeSide)return surface;
 const geometry=surface.nativeCabinet&&nativeCabinetGeometry(surface.nativeCabinet,host);
 if(geometry){
  // Painting and attachment use the same pose even when automatic wall mounting
  // is disabled. The visible projection never changes physical item capacity.
  const ratio=geometry.top.width/geometry.physicalWidth;
  return {...surface,dx:geometry.top.x-host.x,dy:geometry.top.y-host.y,width:geometry.physicalWidth,axis:{x:geometry.axis.x*ratio,y:geometry.axis.y*ratio},physicalWidth:geometry.physicalWidth,projectedSpan:geometry.top.width,nativeCabinetProjection:true,depth:0,nativeSideSurface:true};
 }
 if(!['left','right'].includes(host.mount))return surface;
 const sign=host.mount==='left'?1:-1;
 return {...surface,...surface.nativeSide,dx:surface.nativeSide.dx*sign,physicalWidth:surface.physicalWidth||surface.width,projectedSpan:surface.nativeSide.width,depth:0,nativeSideSurface:true};
}
export function surfaceItemWidth(f,item,host,surface){const effective=surfaceForHost(host,surface),facing=item?.facing??host.facing;if(effective.nativeCabinetProjection)return displayWidth(f);return displayWidth(f)*(effective.nativeSideSurface&&['left','right'].includes(facing)?.45:1);}
// The end-on view shows a shallow horizontal strip of worktop. Project the
// available length across that strip rather than stacking all props on one x.
function endOnCounter(host,surface){
 return (host.turn===2||host.turn===6)&&surface.kind==='cabinet'&&surface.width>=160&&!surface.displayPiece;
}
export function surfaceAnchor(host,surface){
 if(surface.deck)return {x:host.x+(surface.dx||0),y:host.y+surface.dy};
 if(endOnCounter(host,surface))return {x:host.x,y:host.y+surface.dy-10};
 if(surface.displayPiece){const {halfY}=displayProjection(surface.displayPiece,host);return {x:host.x,y:host.y-halfY+surface.dy};}
 if(Number.isInteger(host.turn)){const a=host.turn*Math.PI/4,x=surface.dx||0,z=surface.wing?14:0;return {x:host.x+x*Math.cos(a)+z*Math.sin(a),y:host.y+(host.turn&&surface.turnDy!=null?surface.turnDy:surface.dy)-.34*x*Math.sin(a)+.34*z*Math.cos(a)};}surface=surfaceForHost(host,surface);const mirror=host.mount==='corner-right'?-1:1,sign=host.mount==='left'||(surface.wing&&host.mount==='corner-left')?1:host.mount==='right'||(surface.wing&&host.mount==='corner-right')?-1:0;return {x:host.x+(surface.dx||0)*mirror-sign*(surface.depth||0)/2,y:host.y+surface.dy};}
function surfaceAxis(host,surface){
 if(surface.deck)return surface.deck;
 if(surface.displayPiece)return displayProjection(surface.displayPiece,host).axis;
 if(Number.isInteger(host.turn)){
  const a=host.turn*Math.PI/4+(surface.wing?Math.PI/2:0);
  if(endOnCounter(host,surface)){
   const sign=host.turn===2?1:-1;
   return {x:.42*sign,y:-.045*sign};
  }
  return {x:Math.cos(a),y:-.34*Math.sin(a)};
 }
 surface=surfaceForHost(host,surface);
 if(surface.axis)return {x:surface.axis.x*((surface.nativeCabinetProjection?host.facing==='right':['right','corner-right'].includes(host.mount))?-1:1),y:surface.axis.y};
 if(surface.wing)return {x:host.mount==='corner-right'?-HOME_FLOOR.sideSlope:HOME_FLOOR.sideSlope,y:-1};
 if(host.mount==='corner-left')return {x:1,y:0};
 if(host.mount==='corner-right')return {x:-1,y:0};
 // No calibrated side painting: the visible counter still runs horizontally.
 // Preserve the left/right order of old placements as seen on screen.
 if(surface.kind==='cabinet'&&['left','right'].includes(host.mount))return {x:host.mount==='right'?-1:1,y:0};
 return surfaceVector(host);
}
export function surfaceOffsetAt(host,surface,point){const v=surfaceAxis(host,surface),a=surfaceAnchor(host,surface);return ((point.x-a.x)*v.x+(point.y-a.y)*v.y)/(v.x*v.x+v.y*v.y);}
export function surfaceDistance(host,surface,point){surface=surfaceForHost(host,surface);const v=surfaceAxis(host,surface),a=surfaceAnchor(host,surface),offset=Math.max(-surface.width/2,Math.min(surface.width/2,surfaceOffsetAt(host,surface,point)));return Math.hypot(point.x-a.x-offset*v.x,point.y-a.y-offset*v.y);}
export function attachedPosition(item,layout,catalog){
 if(!item?.on)return null;
 const f=lookupFurniture(catalog,item.id),host=layout.find(p=>p.id===item.on),base=lookupFurniture(catalog,host?.id),surface=furnitureSurfaces(base,host)[item.surface];
 if(!canRestOn(f,base)||!host||host.on||host.id===item.id||!surface||!Number.isFinite(item.offsetX)||Math.abs(item.offsetX)+surfaceItemWidth(f,item,host,surface)/2>surface.width/2+1)return null;
 const v=surfaceAxis(host,surface),a=surfaceAnchor(host,surface),facing=item.facing??(surface.nativeSideSurface?host.facing:undefined);return {x:a.x+item.offsetX*v.x,y:a.y+item.offsetX*v.y,on:host.id,surface:item.surface,offsetX:item.offsetX,...spatialFields({...item,facing})};
}
export function freeSurfacePosition(id,host,index,layout,catalog,preferredPoint,options={}){
 const f=lookupFurniture(catalog,id),base=lookupFurniture(catalog,host.id),surface=furnitureSurfaces(base,host)[index];
 if(!canRestOn(f,base)||!surface||host.on||host.id===id||layout.some(p=>p.on===id))return null;
 const facing=options.facing??layout.find(p=>p.id===id)?.facing??(surface.nativeSideSurface?host.facing:undefined),itemWidth=surfaceItemWidth(f,{facing},host,surface);
 const limit=surface.width/2-itemWidth/2;if(limit<0)return null;
 const peers=layout.filter(p=>p.id!==id&&p.on===host.id&&p.surface===index);
 // Search actual free intervals. Sampling three positions skipped the narrow
 // but valid gap between an oven and a blender, making a cooker look unplaceable.
 let intervals=[[-limit,limit]];
 for(const peer of peers){
  if(!Number.isFinite(peer.offsetX))continue;
  const clearance=(itemWidth+surfaceItemWidth(lookupFurniture(catalog,peer.id),peer,host,surface))/2+3;
  const from=peer.offsetX-clearance,to=peer.offsetX+clearance;
  intervals=intervals.flatMap(([a,b])=>to<a||from>b?[[a,b]]:[...(from>=a?[[a,Math.min(b,from)]]:[]),...(to<=b?[[Math.max(a,to),b]]:[])]);
 }
 if(!intervals.length)return null;
 const target=preferredPoint&&Number.isFinite(preferredPoint.x)&&Number.isFinite(preferredPoint.y)?surfaceOffsetAt(host,surface,preferredPoint):peers.length===0?-limit:peers.length===1?limit:0;
 const offsetX=intervals.map(([a,b])=>Math.max(a,Math.min(b,target))).sort((a,b)=>Math.abs(a-target)-Math.abs(b-target)||a-b)[0];
 const v=surfaceAxis(host,surface),a=surfaceAnchor(host,surface);return {x:a.x+offsetX*v.x,y:a.y+offsetX*v.y,on:host.id,surface:index,offsetX,...(facing?{facing}:{})};
}

export const SURFACE_GAP=3;
const epsilon=1e-7;
function surfaceContext(id,host,index,layout,catalog,options={}){
 const f=lookupFurniture(catalog,id),base=host&&lookupFurniture(catalog,host.id),surface=host&&furnitureSurfaces(base,host)[index];
 if(!canRestOn(f,base)||!surface||host.on||host.id===id||layout.some(p=>p.on===id))return null;
 const facing=options.facing??layout.find(p=>p.id===id)?.facing??(surface.nativeSideSurface?host.facing:undefined);
 const peers=layout.filter(p=>p.id!==id&&p.on===host.id&&p.surface===index).map(p=>({...p,width:surfaceItemWidth(lookupFurniture(catalog,p.id),p,host,surface)})).sort((a,b)=>a.offsetX-b.offsetX||a.id.localeCompare(b.id));
 return {f,surface,facing,peers,itemWidth:surfaceItemWidth(f,{facing},host,surface)};
}
// Capacity is measured in physical tabletop units; the painted axis converts
// those units to screen coordinates without changing item size or capacity.
export function surfaceCapacity(id,host,index,layout,catalog,options={}){
 const data=surfaceContext(id,host,index,layout,catalog,options);if(!data)return {fits:false,reason:'invalid-surface'};
 const {surface,peers,itemWidth}=data,occupied=peers.reduce((sum,p)=>sum+p.width,0)+Math.max(0,peers.length-1)*SURFACE_GAP;
 const required=occupied+itemWidth+(peers.length?SURFACE_GAP:0),remaining=Math.max(0,surface.width-occupied-(peers.length?SURFACE_GAP:0));
 const physicalWidth=surface.physicalWidth||surface.width,physicalRequired=displayWidth(data.f)+peers.reduce((sum,p)=>sum+displayWidth(lookupFurniture(catalog,p.id)),0)+peers.length*SURFACE_GAP,physicalFits=physicalRequired<=physicalWidth+epsilon;
 const fits=required<=surface.width+epsilon,projectionLimited=!!surface.projectionLimited&&!fits&&physicalFits;
 return {width:surface.width,itemWidth,occupied,remaining,required,count:peers.length,fits,physicalWidth,physicalRequired,physicalFits,projectionLimited,reason:projectionLimited?'projection-limited':itemWidth>surface.width+epsilon?'item-too-wide':!fits?'surface-full':null};
}
function rowFits(items,width){
 let edge=-width/2-SURFACE_GAP;
 for(const p of items){if(!Number.isFinite(p.offsetX)||p.offsetX-p.width/2<edge+SURFACE_GAP-epsilon||p.offsetX+p.width/2>width/2+epsilon)return false;edge=p.offsetX+p.width/2;}
 return true;
}
// Weighted bounded isotonic regression gives the least squared displacement
// for a fixed left-to-right order, after removing every physical item span.
function packedOffsets(items,width,targetId){
 let used=0;const starts=items.map(p=>{const start=used+p.width/2;used+=p.width+SURFACE_GAP;return start;});
 const slack=Math.max(0,width-(used-SURFACE_GAP)),blocks=[];
 items.forEach((p,i)=>{
  const weight=p.id===targetId?1e-6:1,value=p.offsetX+width/2-starts[i];blocks.push({from:i,to:i,weight,sum:value*weight});
  while(blocks.length>1){const a=blocks.at(-2),b=blocks.at(-1);if(a.sum/a.weight<=b.sum/b.weight)break;blocks.splice(-2,2,{from:a.from,to:b.to,weight:a.weight+b.weight,sum:a.sum+b.sum});}
 });
 const offsets=[];for(const b of blocks){const shift=Math.max(0,Math.min(slack,b.sum/b.weight));for(let i=b.from;i<=b.to;i++)offsets[i]=-width/2+starts[i]+shift;}return offsets;
}
export function planSurfacePlacement(id,host,index,layout,catalog,preferredPoint,options={}){
 const data=surfaceContext(id,host,index,layout,catalog,options),capacity=surfaceCapacity(id,host,index,layout,catalog,options);
 if(!data)return {ok:false,reason:capacity.reason,capacity,changes:[]};
 const {surface,facing,peers,itemWidth}=data,a=surfaceAnchor(host,surface),axis=surfaceAxis(host,surface);
 const target=Number.isFinite(options.offsetX)?options.offsetX:preferredPoint&&Number.isFinite(preferredPoint.x)&&Number.isFinite(preferredPoint.y)?surfaceOffsetAt(host,surface,preferredPoint):peers.length===0?(-surface.width+itemWidth)/2:peers.length===1?(surface.width-itemWidth)/2:0;
 const positionAt=offsetX=>({x:a.x+axis.x*offsetX,y:a.y+axis.y*offsetX,on:host.id,surface:index,offsetX,...(facing?{facing}:{})});
 const fallback=positionAt(Math.max(-Math.max(0,(surface.width-itemWidth)/2),Math.min(Math.max(0,(surface.width-itemWidth)/2),target)));
 if(!capacity.fits||peers.some(p=>!Number.isFinite(p.offsetX)))return {ok:false,reason:capacity.reason||'invalid-surface',capacity,position:fallback,changes:[]};
 const pointed=Number.isFinite(options.offsetX)||!!preferredPoint,pointedSlot=peers.filter(p=>p.offsetX<target).length;
 // With a saved physical offset, avoid a screen projection and a second
 // inverse projection on every rotation. Keep valid offsets bit-for-bit.
 if(Number.isFinite(options.offsetX)&&rowFits([...peers.slice(0,pointedSlot),{width:itemWidth,offsetX:target},...peers.slice(pointedSlot)],surface.width)){
  const position=positionAt(target);
  return {ok:true,capacity,position,changes:[{id,...position}],moved:0};
 }
 const point={x:a.x+axis.x*target,y:a.y+axis.y*target},direct=freeSurfacePosition(id,host,index,layout,catalog,point,{facing});
 if(direct&&rowFits(peers,surface.width)&&(!pointed||peers.filter(p=>p.offsetX<direct.offsetX).length===pointedSlot))return {ok:true,capacity,position:direct,changes:[{id,...direct}],moved:0};
 let best=null;
 for(let slot=0;slot<=peers.length;slot++){
  if(pointed&&slot!==pointedSlot)continue;
  const row=[...peers.slice(0,slot),{id,offsetX:target,width:itemWidth},...peers.slice(slot)],offsets=packedOffsets(row,surface.width,id);
  const score=row.reduce((sum,p,i)=>sum+(p.id===id?1e-6:1)*(offsets[i]-p.offsetX)**2,0);
  if(!best||score<best.score-epsilon)best={row,offsets,score};
 }
 const changes=best.row.map((p,i)=>({id:p.id,...(p.id===id?positionAt(best.offsets[i]):{...attachedPosition({...p,offsetX:best.offsets[i]},layout,catalog)})}));
 if(changes.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return {ok:false,reason:'invalid-surface',capacity,position:fallback,changes:[]};
 return {ok:true,capacity,position:changes.find(p=>p.id===id),changes,moved:changes.filter(p=>p.id!==id&&Math.abs(p.offsetX-peers.find(q=>q.id===p.id).offsetX)>epsilon).length};
}

export function surfaceCapacityText(plan){
 if(!plan?.ok)return plan?.reason==='projection-limited'?'這個角度會擋住物品，請改用正面或另一段檯面。':plan?.reason==='item-too-wide'?'這件物品比檯面寬，請換大一點的檯面。':plan?.reason==='surface-full'?'檯面空間不足，請先移走一件或換較大的檯面。':'請選擇可擺放的檯面。';
 const c=plan.capacity,after=Math.max(0,c.width-c.required),extra=Math.floor((after+epsilon)/(c.itemWidth+SURFACE_GAP));
 return `${plan.moved?'已預覽整理位置，確認才會一起保存。':'位置放得下，確認後保存。'}${extra?`還能放約 ${extra} 件同樣大小的物品。`:'放好後只剩小空隙。'}`;
}

// Authoring/QA data: each actual host surface gets its own capacity rather than
// a universal slot count. The mixed example is the requested three appliances.
export function surfaceCapacityReport(catalog){
 const samples=[['small','collection-port-8'],['medium','collection-port-4'],['large','collection-port-3']],rows=[];
 for(const f of catalog){if(!furnitureSurfaces(f).length)continue;
  for(const view of f.corner?['left','right']:['front','left','right']){
   const host={id:f.id,x:640,y:500,facing:view,...(f.corner?{mount:'corner-'+view}:view==='front'?{}:{mount:view})};
   for(const [index,surface] of furnitureSurfaces(f,host).entries()){
    const facing=surface.wing?(view==='right'?'right':'left'):f.corner?'front':view,footprints=samples.map(([size,id])=>{const item=lookupFurniture(catalog,id),width=surfaceItemWidth(item,{facing},host,surface);return {size,id,width,count:Math.floor((surface.width+SURFACE_GAP)/(width+SURFACE_GAP))};}),mixedWidth=footprints.reduce((n,p)=>n+p.width,0)+2*SURFACE_GAP;
    const physicalWidth=surface.physicalWidth||surface.width,physicalRequired=samples.reduce((sum,[,id])=>sum+(lookupFurniture(catalog,id)?.fw||20),0)+2*SURFACE_GAP;
    rows.push({id:f.id,name:f.name,view,surface:index,surfaceName:surface.name,width:surface.width,physicalWidth,projectedSpan:surface.projectedSpan??surface.width,axis:surfaceAxis(host,surface),projectionLimited:!!surface.projectionLimited,gap:SURFACE_GAP,examples:footprints,mixed:{ids:samples.map(p=>p[1]),required:mixedWidth,fits:mixedWidth<=surface.width+epsilon,physicalRequired,physicalFits:physicalRequired<=physicalWidth+epsilon}});
   }
  }
 }return rows;
}
