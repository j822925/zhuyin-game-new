import {effectiveTurn} from './home-spatial-model.js';
import {isSeat,isSectional,homeHeight,loungeBox} from './home-floor-space.js';
import {furnitureFor} from './data/home-furniture.js';
import {layoutFor,roomWalkable,findPath} from './adventure-model.js';

// Sitting is a temporary pose. The last reachable floor position remains the
// player's navigation anchor. No seat state is persisted to a child's save.
export function seatPose(item){
 const f=furnitureFor(item.id);
 if(!isSeat(f)||item.on)return null;
 const turn=effectiveTurn(item),direction=[0,1,1,1,2,3,3,3][turn];
 let x=item.x,y=item.y-f.height*(/凳/.test(f.name)?.73:.42);
 if(isSectional(f)){
   const r=loungeBox(item);
   x=r.x+r.w*[.5,.53,.52,.5,.5,.5,.48,.47][turn];
   y=r.y+r.h*[.57,.48,.56,.56,.5,.56,.56,.48][turn];
 }else if(f.id==='album-armchair'&&(turn===1||turn===7)){
   x+=turn===1?8:-8;y=item.y-86;
 }
 return {id:item.id,x,y,direction,turn,depth:item.y+.2,height:homeHeight(item.y)*.85};
}
// A trunk can occupy the bed's foot, even in an approved reference layout.
// Try the front and both sides instead of walking through the trunk.
export function restApproach(state,area,item,player){
 const f=furnitureFor(item.id);
 if(!f)return null;
 const x=Math.max(190,Math.min(1090,item.x)),y=Math.max(area==='bathroom'?445:385,Math.min(715,item.y+38));
 const ok=(x,y)=>roomWalkable(x,y,state,area);
 const dx=Math.max(58,f.fw/2+26),dy=Math.max(35,f.fh/2);
 const tries=[{x,y}];
 for(const side of [-1,1]){
   tries.push({x:x+side*dx,y:item.y-dy},{x:x+side*dx,y:item.y},{x:x+side*dx*.65,y});
   if(f.wall)tries.push({x:x+side*64,y:y+40});
 }
 tries.push({x,y:y+40},{x,y:item.y-dy*2-24});
 return tries.find(p=>ok(p.x,p.y)&&findPath(player,p,ok,{width:1280,height:800,cell:16}))||null;
}
export function seatApproach(state,area,item,player){
 const pose=seatPose(item);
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
 const at=seatApproach(api.state(),area,item,scene.player);
 if(!at){api.toast('椅子旁邊要留一點空間，才走得過去喔。');return;}
 if(!api.walkTo(at,()=>{
   if(scene.area!==area||api.blocked())return;
   const current=layoutFor(api.state(),area).find(p=>p.id===item.id);
   if(!current||current.x!==item.x||current.y!==item.y)return;
   api.stop();
   scene.seated={...seatPose(current),area,start:performance.now()};
   scene.player.direction=scene.seated.direction;
 }))api.toast('椅子旁邊要留一點空間，才走得過去喔。');
}
const poses=new WeakMap();
export function drawSeatedPlayer(c,scene,state,now){
 const s=scene.seated;if(!s||scene.area!==s.area)return false;
 const t=scene.reduced.matches?1:Math.max(0,Math.min(1,(now-s.start)/250));
 const u=t*t*(3-2*t),h=s.height;
 const x=scene.player.x+(s.x-scene.player.x)*u,y=scene.player.y+(s.y+h*.18-scene.player.y)*u-12*Math.sin(Math.PI*u);
 const rear=s.turn>=3&&s.turn<=5;
 let canvas=poses.get(scene);
 if(!canvas){canvas=document.createElement('canvas');canvas.width=canvas.height=480;poses.set(scene,canvas);}
 const ctx=canvas.getContext('2d');ctx.setTransform(2,0,0,2,240,436);ctx.clearRect(-120,-218,240,240);
 scene.drawPlayer(ctx,scene.art,{x:0,y:0,height:h,direction:s.direction,walking:false,phase:0,wand:false,shadow:false,outfit:state.outfit});
 c.save();c.translate(x,y);
 c.fillStyle='rgba(68,41,23,.16)';c.beginPath();c.ellipse(0,-.18*h,h*.19,5,0,0,Math.PI*2);c.fill();
 // Keep the head and torso at native proportions. Tuck the feet forward at
 // cushion height; when facing away the backrest hides the legs.
 const cut=Math.round(h*.18*2),side=s.direction===1?1:s.direction===3?-1:0;
 c.drawImage(canvas,0,0,480,436-cut,-120,-218,240,(436-cut)/2);
 if(!rear||u<.75){
   c.translate(0,-cut/2-1);
   // Pivot the boots as a unit around the hem without stretching the toes.
   const angle=-side*.27*u,cos=Math.cos(angle),sin=Math.sin(angle);
   const scale=1-(side?.09:.18)*u;
   c.transform(scale*cos,scale*sin,-scale*sin,scale*cos,side*h*.066*u,-h*.017*u);
   c.drawImage(canvas,0,436-cut,480,cut,-120,0,240,cut/2+1);
 }
 c.restore();return true;
}
