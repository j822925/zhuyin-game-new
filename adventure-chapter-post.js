import {islandMapPoint} from './data/island-map-space.js';
import {loadIslandSheet,drawIslandSheet} from './adventure-island-walk-sheet.js';
import {outfitAsset} from './data/island-wardrobe.js';
import {ZONE_STOREFRONTS} from './data/zone-storefront-art.js';
export const POST_HOME=islandMapPoint(536,551),POST_LETTERS=[
 {id:'leaf',...islandMapPoint(687,474),bit:1},
 {id:'mud',...islandMapPoint(745,655),bit:2}
];
const HOME=POST_HOME;
// Ephemeral, per trip. Give time to explore and never interrupt a child
// following the path home (including a few bends in the road).
export function homeThought(){
 let nearest=Infinity,walked=0,shown=false;
 return (mail,before,feet)=>{
  if(mail.stage!=='search'||mail.letters!==3){
   nearest=Infinity;walked=0;shown=false;return false;
  }
  if(shown)return false;
  const distance=p=>Math.hypot(p.x-HOME.x,p.y-HOME.y);
  const now=distance(feet);
  nearest=Math.min(nearest,distance(before),now);
  walked+=Math.min(18,Math.hypot(feet.x-before.x,feet.y-before.y));
  if(now<240||walked<480||now-nearest<185&&walked<2100)return false;
  shown=true;return true;
 };
}
function onGround(mail,l){return mail.stage==='search'&&!(mail.letters&l.bit);}
export function letterAtFeet(mail,feet){
 return POST_LETTERS.find(l=>onGround(mail,l)&&Math.hypot(feet.x-l.x,feet.y-l.y)<=36);
}

// The envelope shares the path's coordinates and zoom. Paint a folded sheet
// under the walking sprites, without a screen-space label or a map shortcut.
export function groundLetter(c,l){
 c.save();c.translate(l.x,l.y);c.rotate(l.bit===1?-.24:.22);c.scale(1,.8);
 c.shadowColor='rgba(68,39,14,.42)';c.shadowBlur=3;c.shadowOffsetY=2;
 c.fillStyle='#ffefc4';c.fillRect(-23,-15,46,30);
 c.shadowColor='transparent';c.strokeStyle='#825830';c.lineWidth=1.6;
 c.strokeRect(-23,-15,46,30);
 c.beginPath();c.moveTo(-23,15);c.lineTo(0,-3);c.lineTo(23,15);c.stroke();
 c.fillStyle='#fff8df';c.beginPath();c.moveTo(-23,-15);c.lineTo(0,4);c.lineTo(23,-15);c.closePath();c.fill();c.stroke();
 if(l.bit===1){
  c.fillStyle='#47763b';c.beginPath();c.moveTo(-5,6);c.quadraticCurveTo(-8,-4,7,-6);c.quadraticCurveTo(7,6,-5,6);c.fill();
  c.strokeStyle='#b1ce69';c.beginPath();c.moveTo(-5,6);c.lineTo(3,-2);c.stroke();
 }else{
  c.fillStyle=c.strokeStyle='#b54022';c.beginPath();c.ellipse(0,2,6,4,0,0,Math.PI*2);c.fill();
  for(const sign of [-1,1]){
   c.beginPath();c.arc(8*sign,-3,2.7,0,Math.PI*2);c.fill();
   for(const y of [0,4]){c.beginPath();c.moveTo(4*sign,y);c.lineTo(8*sign,y+2);c.stroke();}
  }
 }
 c.restore();
}
export function createPost(chapter,walkTo){
 let house=null,fox=null;
 function tag(ctx,x,y,label){
   ctx.save();ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#293b39';ctx.strokeText(label,x,y);ctx.fillStyle='#fff5ce';ctx.fillText(label,x,y);ctx.restore();
 }
 return {
   draw(ctx,art,scene,things,time){
     const p=scene.player,m=chapter.mail();
     if(!house){house=new Image();house.src=ZONE_STOREFRONTS.bud.src;void loadIslandSheet(outfitAsset('fox','resident')).then(image=>{fox=image;}).catch(()=>{});}
     if(m.partner&&fox)things.push({y:p.y+3,draw:()=>drawIslandSheet(ctx,fox,{x:p.x-43,y:p.y+3,height:68,direction:p.direction,phase:p.phase,walking:p.moving,outfit:'fox-postman'})});
     for(const l of POST_LETTERS)if(onGround(m,l))groundLetter(ctx,l);
     if(Math.hypot(p.x-HOME.x,p.y-HOME.y)>1350)return;
     const near=Math.hypot(p.x-HOME.x,p.y-HOME.y)<105,nx=HOME.x+(near?54:Math.sin(time*.7)*18);
     things.push({y:HOME.y-12,draw:()=>{if(house.complete&&house.naturalWidth)ctx.drawImage(house,HOME.x-72,HOME.y-138,144,126);tag(ctx,HOME.x,HOME.y-106,'送信小屋');}});
     if(!m.partner&&chapter.outside?.())things.push({y:HOME.y+8,draw:()=>{if(fox)drawIslandSheet(ctx,fox,{x:nx,y:HOME.y+8,height:69,direction:near?(p.x>nx?1:3):(Math.cos(time*.7)>0?1:3),phase:time*4,walking:!near,outfit:'fox-postman'});tag(ctx,nx,HOME.y-62,'✉ 阿橘');}});
   },
   tap(at){
     const home=Math.abs(at.x-HOME.x)<70&&at.y>HOME.y-135&&at.y<HOME.y+18;
     if(!home)return false;
     const dest=HOME;const greet=()=>chapter.visitMail('home');
     walkTo({x:dest.x,y:dest.y+12},greet);return true;
   }
 };
}
