import {islandMapPoint} from './data/island-map-space.js';
import {loadIslandSheet,drawIslandSheet} from './adventure-island-walk-sheet.js';
import {outfitAsset} from './data/island-wardrobe.js';
import {ZONE_STOREFRONTS} from './data/zone-storefront-art.js';
export const POST_HOME=islandMapPoint(536,551),POST_LETTERS=[
 {id:'leaf',...islandMapPoint(687,474),bit:1,hint:'家具行門前的石路'},
 {id:'mud',...islandMapPoint(745,655),bit:2,hint:'暖沙灣入口西邊的海邊小路'}
];
const HOME=POST_HOME,letters=POST_LETTERS;
export function createPost(chapter,walkTo){
 let house=null,fox=null;
 function available(){const m=chapter.mail();return letters.filter(l=>m.stage==='search'&&!(m.letters&l.bit));}
 function tag(ctx,x,y,label){
   ctx.save();ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#293b39';ctx.strokeText(label,x,y);ctx.fillStyle='#fff5ce';ctx.fillText(label,x,y);ctx.restore();
 }
 return {
   draw(ctx,art,scene,things,time){
     const p=scene.player,m=chapter.mail();
     if(!house){house=new Image();house.src=ZONE_STOREFRONTS.bud.src;void loadIslandSheet(outfitAsset('fox','resident')).then(image=>{fox=image;}).catch(()=>{});}
     if(m.partner&&fox)things.push({y:p.y+3,draw:()=>drawIslandSheet(ctx,fox,{x:p.x-43,y:p.y+3,height:68,direction:p.direction,phase:p.phase,walking:p.moving,outfit:'fox-postman'})});
     for(const l of available())if(Math.hypot(p.x-l.x,p.y-l.y)<1350)things.push({y:l.y,draw:()=>tag(ctx,l.x,l.y,'💌')});
     if(Math.hypot(p.x-HOME.x,p.y-HOME.y)>1350)return;
     const near=Math.hypot(p.x-HOME.x,p.y-HOME.y)<105,nx=HOME.x+(near?12:Math.sin(time*.7)*18);
     things.push({y:HOME.y-12,draw:()=>{if(house.complete&&house.naturalWidth)ctx.drawImage(house,HOME.x-72,HOME.y-138,144,126);tag(ctx,HOME.x,HOME.y-106,'送信小屋');}});
     if(!m.partner)things.push({y:HOME.y+8,draw:()=>{if(fox)drawIslandSheet(ctx,fox,{x:nx,y:HOME.y+8,height:69,direction:near?(p.x>nx?1:3):(Math.cos(time*.7)>0?1:3),phase:time*4,walking:!near,outfit:'fox-postman'});tag(ctx,nx,HOME.y-62,'✉ 阿橘');}});
   },
   tap(at){
     const l=available().find(l=>Math.hypot(at.x-l.x,at.y-l.y+7)<39);
     const home=Math.abs(at.x-HOME.x)<70&&at.y>HOME.y-135&&at.y<HOME.y+18;
     if(!l&&!home)return false;
     const dest=l||HOME;return walkTo({x:dest.x,y:dest.y+12},()=>chapter.visitMail(l?.id||'home'));
   }
 };
}
