import {battleAssetPath} from '../../../data/battle-asset-url.js?v=20261123-starenvoys1';
import {registerStrike} from '../registration.js';
import {roles} from './roles.js';
import {drawConceptEffects} from './effects.js';

const durations={idle:2400,attack:1800,guard:1400,skill:1950,victory:1700,defeat:1800};
const skillNames=['鹿角引霧','藤蔓纏繞','珊瑚刀光','岩甲震波','暴風振翼','珍珠光波','夢境星塵','鏡面射光','深海燈波','月刃斬霧'];
export const plaza=roles.map((r,i)=>({id:'plaza-'+r.id,name:r.name,kind:'白沙循序試玩反派',place:r.place,mission:r.mission,source:r.source,walk:'白沙任務定點相遇',durations,
 facing:'學習廣場原戰鬥格已面向右方，白沙任務直接在左上出招。',
 actions:{idle:'沿用原待機姿勢',attack:r.attackLabel,guard:r.guardLabel,skill:skillNames[i],victory:r.victoryLabel,defeat:'使用原敗北分鏡'}}));
const data=new Map(roles.map(r=>['plaza-'+r.id,r])),images=new Map();
export async function preparePlaza(id){
 if(images.has(id))return images.get(id).ready;
 const role=data.get(id);if(!role)throw Error('Unknown Baisha opponent '+id);
 const img=new Image(),record={img};
 img.src=new URL(battleAssetPath(role.id),new URL('../../../',import.meta.url)).href;
 record.ready=img.decode().catch(error=>{if(images.get(id)===record)images.delete(id);throw error;});images.set(id,record);
 while(images.size>4)images.delete(images.keys().next().value);
 return record.ready;
}
const poses={
 idle:[[0,0]],attack:[[0,0],[.1,1],[.28,2],[.43,3],[.58,4],[.74,5],[.94,0]],
 guard:[[0,0],[.12,6],[.83,8],[.96,0]],skill:[[0,0],[.08,1],[.21,2],[.43,3],[.58,4],[.74,5],[.95,0]],
 hurt:[[0,6],[.22,7],[.65,8],[.94,0]],victory:[[0,8],[.18,9]],defeat:[[0,7],[.28,11]]
};
export function drawPlaza(ctx,id,{x,y,height,side='enemy',action='idle',t=0,clock=0,target,reducedMotion=false,reduced=false,effects=true}){
 if(action==='defeated')action='defeat';if(action==='defend')action='guard';if(!Object.hasOwn(poses,action))action='idle';
 const r=data.get(id),img=images.get(id)?.img;
 if(!r||!img?.naturalWidth)return false;
 const dir=side==='hero'?-1:1,still=reduced||reducedMotion;
 const phase=still?(action==='defeat'?1:action==='idle'?0:.53):t;
 let fi=0;for(const [at,i] of poses[action]){if(at>phase)break;fi=i;}
 const f=r.frames[fi],ref=r.frames[0];
 const unit=height/(ref.rect[3]*ref.scale),s=f.scale*unit;
 const progress=Math.max(0,Math.min(1,(phase-.27)/.63));
 const strike=action==='attack'&&!still?Math.sin(Math.PI*progress):0;
 const settle=['attack','skill'].includes(action)?registerStrike(r.id,poses[action],phase):{x:0,y:0};
 const bx=x+dir*height*(.077*strike+settle.x),by=y+height*(dir*.019*strike+settle.y)+(action==='idle'&&!still?Math.sin(clock*1.7)*height*.003:0);
 const [sx,sy,w,h]=f.rect;
 ctx.save();ctx.translate(bx,by);if(dir<0)ctx.scale(-1,1);
 ctx.drawImage(img,sx,sy,w,h,-f.pivot[0]*s,-f.pivot[1]*s,w*s,h*s);ctx.restore();
 const goal=target??{x:x+dir*height*1.5,y:y-height*.54+dir*height*.4};
 // Original effects are authored on a 960×540 stage, with feet at y=470.
 // Transform the target and calibrated mirror-face anchor into that space exactly once.
 if(effects&&!still&&(action==='attack'||action==='skill')){
  const pos=r.effectAnchors?.[fi],src=f.sourceScale??r.sourceScale??1;
  const origin=pos?{x:dir*(pos[0]*src-f.pivot[0])*f.scale,y:470+(pos[1]*src-f.pivot[1])*f.scale}:null;
  const dest={x:(goal.x-bx)/unit,y:470+(goal.y-by)/unit};
  ctx.save();ctx.translate(bx,by);ctx.scale(unit,unit);ctx.translate(0,-470);
  if(action==='skill'&&phase>.12&&phase<.43){
   const k=(phase-.12)/.31;ctx.save();ctx.translate(dir*55,313);ctx.strokeStyle=r.accent;ctx.lineWidth=3;ctx.globalAlpha=.7*Math.sin(Math.PI*k);
   ctx.beginPath();ctx.arc(0,0,12+25*k,.3+k,Math.PI*1.94+k);ctx.stroke();ctx.restore();
  }
  drawConceptEffects(ctx,r,'attack',phase,side,0,origin,dest);ctx.restore();
 }
 return true;
}
