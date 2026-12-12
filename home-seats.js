import {furnitureVisualBounds} from './home-spatial-art.js';
import {paintPiece} from './home-piece-art.js';
import {effectiveTurn} from './home-spatial-model.js';
import {isSeat,isSectional,homeHeight,loungeBox} from './home-floor-space.js';
import {furnitureFor} from './data/home-furniture.js';
import {layoutFor,roomWalkable,findPath} from './adventure-model.js';

// Sitting is a temporary pose. The last reachable floor position remains the
// player's navigation anchor. No seat state is persisted to a child's save.
// A cushion's centre in each painted view, as a fraction of the image height
// above its feet. Matching paired seats share the same painting. Use the same
// frame as the renderer so a wide, rotated sofa keeps its true visual anchor.
const cushions={
 // front, diagonal, side, diagonal rear, rear
 'sofa':[.34,.36,.43,.60,.60],
 'fox-sofa':[.34,.36,.43,.60,.60],
 'honey-sofa':[.32,.36,.43,.57,.61],
 'berry-sofa':[.36,.39,.43,.56,.60],
 'ocean-complete-sofa':[.34,.36,.44,.57,.61],
 'ocean-chair':[.37,.39,.45,.54,.56],
 'watch-chair':[.35,.34,.42,.55,.55],
 'collection-watch-1':[.36,.36,.44,.54,.57],
 'collection-watch-2':[.41,.41,.42,.48,.51],
 'collection-watch-4':[.41,.41,.43,.47,.5],
 'album-armchair':[.38,.4,.38,.38,.38],
 'moon-complete-chair':[.4,.4,.41,.5,.49],
 'fox-complete-chair':[.43,.43,.42,.48,.48],
 'honey-complete-chair':[.43,.43,.43,.49,.5],
 'berry-complete-chair':[.43,.43,.44,.49,.5],
 'daisy-stool':[.76,.76,.78,.77,.77],
 'ocean-complete-chair':[.79,.79,.81,.81,.81],
 'classdecor-pencil-stool':[.8,.8,.81,.82,.82],
 'classdecor-checker-footstool':[.7,.7,.72,.73,.73],
 'collection-bud-10':[.7,.71,.74,.76,.76],
 'collection-stone-3':[.5,.52,.55,.57,.6],
 'collection-watch-7':[.75,.75,.77,.78,.78],
 'workshop-velvet-stool':[.84,.84,.84,.84,.84]
};
const dining=[.41,.42,.43,.48,.5];
const armrests={
 // Boundary of the nearer armrest when looking across the seat, measured
 // from the top of the painting. Mirror this line with the artwork.
 'sofa':[.41,.47,.88],'fox-sofa':[.41,.47,.88],
 'honey-sofa':[.42,.47,.87],'ocean-chair':[.42,.48,.86],
 'ocean-complete-sofa':[.44,.49,.86],'watch-chair':[.44,.45,.87],
 'collection-watch-1':[.47,.48,.80],'collection-watch-2':[.45,.50,.60],
 'moon-sofa':[.53,.54,.6]
};

// Projected silhouettes leave the inside of the L available for walking and
// for tapping a low table. Generate both orientations once, not on each frame.
const sectionalShapes=[
 [[0,26],[8,7],[40,6],[52,0],[94,5],[100,25],[100,84],[36,84],[36,98],[0,98]],
 [[0,46],[20,31],[76,1],[89,0],[100,19],[100,50],[56,69],[56,89],[29,100],[0,86]],
 [[0,33],[12,5],[33,0],[52,22],[98,25],[100,63],[61,63],[61,99],[0,99]],
 [[0,22],[29,0],[49,23],[76,45],[86,38],[100,49],[99,83],[79,100],[0,58]],
 [[0,29],[10,3],[94,3],[100,29],[100,99],[0,99]]
];
const sectionalTargets=Array.from({length:8},(_,turn)=>{
 const points=sectionalShapes[Math.min(turn,8-turn)];
 return 'polygon('+points.map(([x,y])=>(turn>4?100-x:x)+'% '+y+'%').join(',')+')';
});
export function seatHitPath(f,item){
 return isSectional(f)?sectionalTargets[effectiveTurn(item)]:'ellipse(48% 49% at 50% 50%)';
}
export function seatPose(item,art){
 const f=furnitureFor(item.id);
 if(!isSeat(f)||item.on)return null;
 const turn=effectiveTurn(item),view=Math.min(turn,8-turn),sign=turn>4?-1:1;
 const rear=view>=3,side=view===2,wide=isSectional(f);
 const b=art?furnitureVisualBounds(art,f,item):wide?loungeBox(item):{x:item.x-f.fw/2,y:item.y-f.height,w:f.fw,h:f.height};
 const stool=/凳/.test(f.name),horse=f.id==='collection-stone-3';
 // This armchair currently has a front and two diagonal paintings only.
 const frontOnly=f.id==='album-armchair'&&view!==1;
 let direction=frontOnly?0:[0,1,1,2,2,2,3,3][turn];
 const height=(cushions[f.id]||dining)[view];
 let x=b.x+b.w/2,y=b.y+b.h*(1-height);
 if(wide){
   x+=b.w*[.06,.055,-.032,.035,0][view]*sign;
   y=b.y+b.h*[.54,.47,.49,.5,.46][view];
 }else if(horse){
   if(!turn)direction=3;
   x+=turn===0?b.w*.06:-sign*(turn===4?0:b.w*.08);
 }else if(!frontOnly&&!stool){
   const couch=/沙發|躺椅|扶手椅|抱枕椅/.test(f.name);
   x+=sign*b.w*(couch?[0,.036,.036,.07,0]:[0,.066,.115,.10,0])[view];
 }
 const back=rear&&!frontOnly&&!stool&&!horse;
 const cover=side&&armrests[f.id];
 return {id:item.id,x,y,direction,turn,depth:item.y+.2,
   height:homeHeight(item.y)*(horse?.82:.9),
   back,cover,frame:b.sprite&&(back||cover)?b:null};
}
// A trunk can occupy the bed's foot, even in an approved reference layout.
// Try the front and both sides instead of walking through the trunk.
export function restApproach(state,area,item,player){
 const f=furnitureFor(item.id);
 if(!f)return null;
 const x=Math.max(190,Math.min(1090,item.x)),y=Math.max(area==='bathroom'?445:385,Math.min(715,item.y+38));
 const ok=(x,y)=>roomWalkable(x,y,state,area);
 // A trunk can occupy the entire foot of a bed. Include both long sides
 // beyond the new quilt footprint instead of sampling under it.
 const dx=Math.max(f.rest==='sleep'?151:f.rest==='bath'&&!f.wall?171:58,f.fw/2+26),dy=Math.max(35,f.fh/2);
 const tries=[{x,y}];
 for(const side of [-1,1]){
   tries.push({x:x+side*dx,y:item.y-dy},{x:x+side*dx,y:item.y},{x:x+side*dx*.65,y});
   if(f.wall)tries.push({x:x+side*64,y:y+40});
 }
 tries.push({x,y:y+40},{x,y:item.y-dy*2-24});
 return tries.find(p=>ok(p.x,p.y)&&findPath(player,p,ok,{width:1280,height:800,cell:16}))||null;
}
export function seatApproach(state,area,item,player,art){
 const pose=seatPose(item,art);
 if(!pose)return null;
 const ok=(x,y)=>roomWalkable(x,y,state,area);
 const a=pose.turn*Math.PI/4,wide=isSectional(furnitureFor(item.id));
 const tries=[];
 for(const offset of [0,-1,1,-2,2,-3,3,4]){
  const angle=a+offset*Math.PI/4;
  for(const r of (wide?[104,136,165,195]:[56,80,104,127])){
   const x=Math.round(pose.x+r*Math.sin(angle)),y=Math.round((wide?pose.y+58:item.y-20)+r*Math.cos(angle)*.68);
   if(!ok(x,y))continue;
   tries.push({x,y,score:r+Math.abs(offset)*23+Math.hypot(x-player.x,y-player.y)*.12});break;
  }
 }
 for(const {x,y} of tries.sort((u,v)=>u.score-v.score)){
   if(findPath(player,{x,y},ok,{width:1280,height:800,cell:16}))return {x,y};
 }
 return null;
}
export function useSeat(api,item){
 const scene=api.scene(),area=scene.area;
 if(scene.seated?.id===item.id){api.stop();return;}
 const at=seatApproach(api.state(),area,item,scene.player,scene.art);
 if(!at){api.toast('椅子旁邊要留一點空間，才走得過去喔。');return;}
 if(!api.walkTo(at,()=>{
   if(scene.area!==area||api.blocked())return;
   const current=layoutFor(api.state(),area).find(p=>p.id===item.id);
   if(!current||current.x!==item.x||current.y!==item.y)return;
   const pose=seatPose(current,scene.art);
   if(!pose)return;
   api.stop();
   scene.seated={...pose,area,start:performance.now()};
   scene.player.direction=scene.seated.direction;
 }))api.toast('椅子旁邊要留一點空間，才走得過去喔。');
}
const poses=new WeakMap();
// Restore the near part of the actual painted seat over the sitter. Slats,
// carved scrolls and the gaps between them retain their original alpha.
function foreground(c,s){
 const b=s.frame;
 if(!b)return;
 c.save();
 if(s.cover){
   const [from,to,edge]=s.cover,right=s.turn===2;
   const x=n=>b.x+b.w*(right?n:1-n);
   c.beginPath();
   c.moveTo(x(0),b.y+from*b.h);
   c.lineTo(x(edge),b.y+to*b.h);
   c.lineTo(x(edge),b.y+b.h);
   c.lineTo(x(0),b.y+b.h);c.clip();
 }
 paintPiece(c,b);c.restore();
}
export function drawSeatedPlayer(c,scene,state,now){
 const s=scene.seated;if(!s||scene.area!==s.area)return false;
 const t=scene.reduced.matches?1:Math.max(0,Math.min(1,(now-s.start)/300));
 const u=t*t*(3-2*t),standing=homeHeight(scene.player.y),h=standing+(s.height-standing)*u;
 const x=scene.player.x+(s.x-scene.player.x)*u,y=scene.player.y+(s.y+h*.18-scene.player.y)*u-12*Math.sin(Math.PI*u);
 let canvas=poses.get(scene);
 if(!canvas){canvas=document.createElement('canvas');canvas.width=canvas.height=480;poses.set(scene,canvas);}
 const ctx=canvas.getContext('2d');ctx.setTransform(2,0,0,2,240,436);ctx.clearRect(-120,-218,240,240);
 scene.drawPlayer(ctx,scene.art,{x:0,y:0,height:h,direction:s.direction,walking:false,phase:0,wand:false,shadow:false,outfit:state.outfit});
 c.save();c.translate(x,y);
 c.fillStyle='rgba(68,41,23,'+(.18*u)+')';c.beginPath();c.ellipse(0,-.18*h,h*.17,5,0,0,Math.PI*2);c.fill();
 // Keep the torso intact, pivoting boots around the hem without a lateral
 // gap. In rear views, tuck them behind the cushion.
 const cut=Math.round(h*.18*2),side=s.direction===1?1:s.direction===3?-1:0;
 c.drawImage(canvas,0,0,480,436-cut,-120,-218,240,(436-cut)/2);
 if(s.direction!==2||u<.75){
   c.translate(0,-cut/2-1);
   const angle=-side*.31*u,cos=Math.cos(angle),sin=Math.sin(angle);
   const scale=1-(side?.05:.11)*u;
   c.transform(scale*cos,scale*sin,-scale*sin,scale*cos,side*h*.038*u,-h*.013*u);
   c.drawImage(canvas,0,436-cut,480,cut,-120,0,240,cut/2+1);
 }
 c.restore();
 if(u>.45)foreground(c,s);
 return true;
}
