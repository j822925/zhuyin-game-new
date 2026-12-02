import {registerStrike} from '../../island-battle-cast-20261202-v2/registration.js';
import {frames as baseFrames} from '../../island-battle-cast-20261202-v1/companions/frames.js';
import {trialFrames} from '../../island-battle-cast-20261202-v1/companions/trial-frames.js';
import {trialRoster} from '../../island-battle-cast-20261202-v1/companions/trial-roster.js';
const frames={...baseFrames,...trialFrames};
import {directions} from '../../island-battle-cast-20261202-v1/companions/directions.js';
import {roster} from '../../island-battle-cast-20261202-v1/companions/roster.js';
import {paintEffects,techniqueFamily} from '../../island-battle-cast-20261202-v1/companions/effects.js';
import {drawCostume,hasCostume,prepareCostume} from './wardrobe.js';

const attackGestures={
  wand:'持杖先蓄勢，再朝敵方點放',lantern:'托燈蓄光，向敵方送出光束',spray:'雙臂穩住水管，向敵方噴出水束',leaf:'抬起枝葉，順勢拋向敵方',
  ribbon:'手腕帶出絲帶弧線',fan:'展扇並向前揮開',basket:'從籃中取出果實向前送出',palm:'弓步推掌',paw:'縮肩抬爪再向前拍擊',
  runner:'壓低身體踏步切入',roar:'挺胸向前送出聲浪',wing:'展翼前突再將翼尖收回',kick:'後腳支撐，前腳向對手踢出',
  blade:'上身後收再向前斬出',shield:'前臂架盾再向前推出',hammer:'肩部抬錘向前落擊',board:'踏板壓低後向前滑出',brush:'手腕蘸色揮出筆跡',
  bowshot:'引弓停頓，放箭後回收',rope:'手腕向後繞，再向前拋出繩圈',cards:'翻腕向前送出光牌',book:'前手翻書、書頁向前飛出',
  drum:'雙手交替落槌擊鼓',boomerang:'扭腰擲出回旋鏢',harp:'撥弦送出音符',letter:'彈指送出信封',baton:'抬起指揮棒向前落拍',
  planet:'捧星轉腕，釋放軌道光環',wheel:'肩臂轉動舵輪再推進'
};
const guardGestures={shield:'盾面迎向來襲一側',blade:'收肘並將劍架在身前',hammer:'橫錘守住身前',book:'舉書遮護頭胸',wing:'收翼護身',basket:'提籃護住身前',bowshot:'側身架弓防守',lantern:'收燈後以空出的手臂護臉',board:'屈膝穩住板面並收臂',wand:'側身架杖護在胸前'};
const attackKeys=[[0,0],[.06,1],[.25,2],[.57,3],[.72,5],[.91,0]];
const skillKeys=[[0,0],[.09,1],[.39,2],[.69,3],[.79,5],[.94,0]];
const times={idle:2000,attack:1120,guard:1100,skill:1670,victory:1450,defeat:1350};
export const companions=[...roster,...trialRoster].map(([id,name,fx,battleAtlas,outfits,resident,trialSheet])=>{
 const [native,tool,celebration,spell,salute]=directions[id];
 return {id,name,trialWalk:!!trialSheet,kind:trialSheet?'試走反派':id.startsWith('star-')?'注音星使':'一般夥伴',fx,tool,native,celebration,
  source:{walk:trialSheet||'assets/island-wardrobe-v81/'+id+'/base.webp',battle:native==='directional'?null:battleAtlas,
   nativeDirection:native,heroRow:trialSheet?null:3,enemyRow:trialSheet?null:1,mirror:false,
   battleDecision:trialSheet?'朝右使用原敵人戰鬥圖，朝左使用同服轉向、抬臂防禦及進攻圖。':native==='directional'?'原服使用定稿方向圖，換裝使用該套服飾的雙向全身戰鬥分鏡。':'原服本側出招使用原戰鬥分鏡，換裝使用該套服飾的雙向全身戰鬥分鏡。'},
  outfits:{base:'原服',...outfits,...(resident?{resident:'居民服'}:{})},durations:times,
  actions:{idle:'朝對手站定，隨呼吸微動',attack:attackGestures[tool],guard:guardGestures[tool]||'收肘掩護頭胸，雙膝吸收衝力',skill:spell,victory:salute,defeat:'先承受衝擊，腿軟低頭落敗'}};
});
const byId=new Map(companions.map(r=>[r.id,r]));
const cache=new Map();
function keyFor(id,outfit){return id+'::'+outfit;}
function normalizeOutfit(role,outfit='base'){
 if(outfit===role.id+'-a')return 'a';if(outfit===role.id+'-b')return 'b';
 return Object.hasOwn(role.outfits,outfit)?outfit:'base';
}
export async function prepareCompanion(id,{outfit='base',side}={}){
 const role=byId.get(id);if(!role)throw Error('Unknown island companion '+id);outfit=normalizeOutfit(role,outfit);
 if(hasCostume(id,outfit))return {...await prepareCostume(id,outfit,side),role};
 const key=keyFor(id,outfit);let entry=cache.get(key);
 if(entry){cache.delete(key);cache.set(key,entry);return entry.job;}
 const image=new Image();const url=new URL('../../island-battle-cast-20261202-v1/companions/art/'+id+'/'+outfit+'.webp',import.meta.url);image.src=url.href;
 entry={image,ready:false};entry.job=image.decode().then(()=>{entry.ready=true;return {role,image,outfit,frames:frames[id][outfit]};}).catch(e=>{cache.delete(key);throw e;});cache.set(key,entry);
 // A class may preview all 67 companions on the same iPad. Keep only recent textures.
 while(cache.size>8)cache.delete(cache.keys().next().value);
 return entry.job;
}
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const step=(t,a,b)=>smooth((t-a)/(b-a));
const envelope=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d));
const turn=(t,a,b)=>Math.sin(clamp((t-a)/(b-a))*Math.PI);
function trialTip(id,pose){
 const native=pose.startsWith('B')||pose.startsWith('R');
 if(id==='frost-fox')return native?[.85,.23]:pose==='LA'?[.12,.11]:[.80,.28];
 if(id==='rose-knight')return native?(pose==='B2'?[.94,.49]:[.84,.48]):[.80,.49];
 if(id==='raven-masquerade')return native?(pose==='B2'?[.94,.46]:[.17,.54]):[.15,.47];
 return native?[.81,.56]:[.13,.48];
}
// A take has one painted view and one body scale, including the first and last frame.
export function drawCompanion(ctx,id,{x=0,y=0,height=180,side='hero',action='idle',t=0,clock=0,outfit='base',target,reducedMotion=false,effects=true}={}){
 const role=byId.get(id);if(!role)return false;
 outfit=normalizeOutfit(role,outfit);
 if(hasCostume(id,outfit)){
   const painted=drawCostume(ctx,id,outfit,role,{x,y,height,side,action,t,clock,target,reducedMotion});
   if(!painted)return false;
   if(effects&&!reducedMotion)paintEffects(ctx,role,action,t,painted.origin,painted.target,height,side==='enemy'?1:-1);
   return true;
 }
 const entry=cache.get(keyFor(id,outfit));if(!entry?.ready)return false;
 const dir=side==='enemy'?1:-1,face=dir>0?'right':'left',map=frames[id][outfit];
 const native=outfit==='base'&&role.native===face&&!!map.B0;
 const prefix=dir<0?'L':'R';
 if(!Object.hasOwn(times,action))action='idle';
 t=reducedMotion?(action==='defeat'?1:action==='idle'?0:.53):clamp(t);
 let phase=0,stepFrame=0,move=0,lift=0,lean=0;
 const close=['edge','power'].includes(techniqueFamily(role.tool)),air=['float','soft-hop'].includes(role.celebration);
 if(action==='attack'){
   const aim=envelope(t,.01,.20,.24,.38),strike=envelope(t,.25,.43,.59,.9);
   move=(close?.155:.073)*strike-.029*aim;lift=(close?.028:.012)*strike;
   lean=.073*strike-.047*aim;
   phase=t<.06?0:t<.25?1:t<.57?2:t<.72?3:t<.91?5:0;
   stepFrame=t<.12||t>.88?0:t<.29||t>.66?1:2;
 }else if(action==='guard'){
   const cover=envelope(t,.01,.20,.73,.99),hit=turn(t,.29,.62);
   move=-.047*hit;lean=-.079*cover;phase=t<.06||t>.94?0:t<.81?4:5;stepFrame=cover>.54?1:0;
 }else if(action==='skill'){
   const gather=envelope(t,.02,.25,.34,.56),release=envelope(t,.33,.49,.71,.96);
   move=.055*release-.027*gather;lift=(air?.046:.016)*gather;lean=.048*release-.04*gather;
   phase=t<.09||t>.94?0:t<.39?1:t<.69?2:t<.79?3:5;
   stepFrame=t<.10||t>.86?0:t<.37||t>.69?1:2;
 }else if(action==='defeat'){
   const recoil=envelope(t,.01,.14,.18,.49),rest=step(t,.22,.78);
   move=-.063*step(t,.025,.22);lean=-.09*recoil+.145*rest;phase=t<.07?0:4;
   stepFrame=t<.1?0:t<.3?2:1;
 }else if(action==='victory'){
   const bow=turn(t,.10,.85),hold=envelope(t,.02,.29,.80,.99);
   const celebration=role.celebration;
   if(celebration==='soft-hop')lift=.085*Math.abs(Math.sin(t*Math.PI*2))*Math.sin(t*Math.PI);
   else if(celebration==='bow'||celebration==='curtsy')lean=.125*bow;
   else if(celebration==='slide'){move=.073*hold;lean=-.054*bow;}
   else if(celebration==='float')lift=.053*bow;
   else{lean=-.039*hold;lift=.016*bow;}
   phase=t<.1?0:t<.24?5:6;stepFrame=bow>.7?2:hold>.3?1:0;
 }else if(!reducedMotion){
   lift=(air?.009:.0035)*(1-Math.cos(clock*2.5));
 }
 let label=native?'B'+phase:prefix+stepFrame;
 if(role.trialWalk){
   if(dir>0&&action==='defeat'&&t>.32){label='B7';lean*=.28;}
   if(dir<0&&((action==='guard'&&t>.1&&t<.88)||(action==='defeat'&&t>.19)))label='LG';
   if(dir<0&&['attack','skill'].includes(action)&&t>.25&&t<.7&&map.LA)label='LA';
 }
 const frame=map[label],scale=height/255;
 const settle=native&&['attack','skill'].includes(action)?registerStrike(id,action==='attack'?attackKeys:skillKeys,t):{x:0,y:0};
 const baseX=x+(dir*move+settle.x)*height,baseY=y+(settle.y-lift+dir*move*.22)*height;
 const angle=dir*lean*(native?.46:1),left=-frame.pivot[0]*scale,top=-frame.pivot[1]*scale;
 const fw=frame.rect[2]*scale,fh=frame.rect[3]*scale;
 ctx.save();ctx.translate(baseX,baseY);ctx.rotate(angle);
 ctx.drawImage(entry.image,...frame.rect,left,top,fw,fh);ctx.restore();
 const targetPoint=target||{x:x+dir*height*1.25,y:y-height*(dir<0?.92:.25)};
 const grip=role.trialWalk?trialTip(id,label):null;
 const ox=grip?left+fw*grip[0]:dir*height*.23,oy=grip?top+fh*grip[1]:-height*.51;
 const origin={x:baseX+ox*Math.cos(angle)-oy*Math.sin(angle),y:baseY+ox*Math.sin(angle)+oy*Math.cos(angle)};
 if(effects&&!reducedMotion)paintEffects(ctx,role,action,t,origin,targetPoint,height,dir);
 return true;
}
