import {frames as baseFrames} from './frames.js';
import {trialFrames} from './trial-frames.js';
import {trialRoster} from './trial-roster.js';
const frames={...baseFrames,...trialFrames};
import {directions} from './directions.js';
import {roster} from './roster.js';
import {paintEffects,techniqueFamily} from './effects.js';
import {drawMesh} from '../mesh.js';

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
const times={idle:2000,attack:1120,guard:1100,skill:1670,victory:1450,defeat:1350};
export const companions=[...roster,...trialRoster].map(([id,name,fx,battleAtlas,outfits,resident,trialSheet])=>{
 const [native,tool,celebration,spell,salute]=directions[id];
 return {id,name,trialWalk:!!trialSheet,kind:trialSheet?'試走反派':id.startsWith('star-')?'注音星使':'一般夥伴',fx,tool,native,celebration,
  source:{walk:trialSheet||'assets/island-wardrobe-v81/'+id+'/base.webp',battle:native==='directional'?null:battleAtlas,
   nativeDirection:native,heroRow:trialSheet?null:3,enemyRow:trialSheet?null:1,mirror:false,
   battleDecision:trialSheet?'舊試走未核准；朝右沿用正式敵人原畫，朝左另製同服轉向、抬臂防禦及專屬進攻。':native==='directional'?'舊劍士比例與星杖不合，全套採走路原畫':'本側出招使用原戰鬥分鏡，另一側與換裝採各自朝向的走路原畫'},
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
export async function prepareCompanion(id,{outfit='base'}={}){
 const role=byId.get(id);if(!role)throw Error('Unknown island companion '+id);outfit=normalizeOutfit(role,outfit);
 const key=keyFor(id,outfit);let entry=cache.get(key);
 if(entry){cache.delete(key);cache.set(key,entry);return entry.job;}
 const image=new Image();const url=new URL('./art/'+id+'/'+outfit+'.webp',import.meta.url);image.src=url.href;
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
const toolGroup=role=>techniqueFamily(role.tool);
function choreography(role,action,t,clock,dir){
 const family=toolGroup(role),jump=role.celebration==='soft-hop',float=role.celebration==='float';
 const breathing=Math.sin(clock*2.9+Number(role.id.charCodeAt(0))*.1);
 const p={col:0,frame:0,lunge:0,lift:0,lean:0,arm:0,reach:0,offhand:0,head:0,knee:0,step:0,breath:breathing};
 if(action==='idle'){
  p.head=.014*breathing;p.arm=.018*breathing;
  if(float)p.lift=.009*(1+breathing);
 }else if(action==='attack'){
  const aim=envelope(t,.02,.21,.25,.38),hit=envelope(t,.25,.42,.60,.9),snap=turn(t,.27,.75);
  p.frame=t<.06?0:t<.22?1:t<.61?2:t<.77?3:t<.90?5:0;
  p.arm=-.28*aim+.78*hit;p.offhand=.31*aim+.26*hit;p.reach=-.30*aim+.88*hit;p.head=.09*hit-.08*aim;
  p.lean=-.065*aim+.092*hit;p.knee=.32*aim+.13*hit;p.lunge=-.04*aim+(['edge','power'].includes(family)?.19:.08)*hit;
  p.lift=(['kick','board','wing','runner'].includes(role.tool)?.078:.018)*snap;p.step=hit;p.col=t>.28&&t<.62?2:t>.12&&t<.8?1:0;
  if(role.tool==='kick'){p.knee=-.62*hit;p.offhand=-.37*hit;}
 }else if(action==='skill'){
  const gather=envelope(t,.02,.26,.34,.55),release=envelope(t,.32,.48,.7,.95);
  p.arm=.82*gather+.66*release;p.offhand=.78*gather+.39*release;p.reach=-.50*gather+.94*release;p.knee=.26*gather-.16*release;
  p.head=-.07*gather+.1*release;p.lean=-.06*gather+.055*release;p.lunge=.052*release;p.lift=(float?.052:.024)*turn(t,.29,.79);
  if(['harp','drum','baton','fan','brush'].includes(role.tool)){p.arm+=.16*Math.sin(t*22)*gather;p.offhand-=.2*Math.sin(t*22)*gather;}
 }else if(action==='guard'){
  const cover=envelope(t,0,.17,.74,1),hit=turn(t,.32,.62);
  p.frame=t<.06?0:t<.76?4:t<.91?5:0;p.arm=.92*cover;p.offhand=.96*cover;p.reach=.25*cover;
  p.head=.30*cover+.16*hit;p.lean=-.12*cover;p.knee=.54*cover+.15*hit;p.lunge=-.066*hit;p.col=cover>.58?1:0;
 }else if(action==='victory'){
  const hold=envelope(t,.02,.3,.80,1),rise=turn(t,.18,.82);
  p.frame=t<.15?5:6;p.arm=.84*hold;p.offhand=.32*hold;p.reach=.25*hold;p.head=-.11*hold;
  if(jump){p.lift=.09*Math.abs(Math.sin(clamp(t)*Math.PI*2))*Math.sin(t*Math.PI);p.knee=-.15*rise;}
  else if(role.celebration==='bow'||role.celebration==='curtsy'){p.lean=.14*rise;p.knee=.44*rise;p.head=.24*rise;}
  else if(role.celebration==='slide'){p.lunge=.08*hold;p.lean=-.08*rise;p.knee=.35*rise;p.col=rise>.45?2:0;}
  else if(float){p.lift=.054*rise;p.offhand=.64*hold;}
  else{p.reach=-.37*hold;p.offhand=.47*hold;p.lean=-.035*hold;}
 }else if(action==='defeat'){
  const recoil=envelope(t,0,.12,.16,.48),sink=step(t,.19,.77);
  p.frame=t<.08?0:4;p.arm=.76*recoil-.28*sink;p.offhand=.66*recoil-.20*sink;p.head=.35*sink;
  p.knee=.23*recoil+.9*sink;p.lean=-.12*recoil+.62*sink;p.lunge=-.105*step(t,.03,.18);p.lift=0;p.col=sink>.55?1:0;
 }
 return p;
}
function pinsFor(p,dir,sourceFace,tool){
 // Coordinates refer to the actual painted orientation. No horizontal scale or texture reversal.
 const front=dir<0?.30:.70,back=1-front,face=dir<0?.43:.57;
 const pins=[
  {x:face,y:.26,rx:.49,ry:.32,dx:dir*(p.head*.075+p.breath*.0015),dy:p.head*.12-p.breath*.002},
  {x:.50,y:.51,rx:.44,ry:.28,dx:dir*p.head*.025,dy:p.knee*.027},
  {x:front,y:.62,rx:.33,ry:.24,dx:dir*p.reach*.13,dy:-p.arm*.15+p.knee*.008},
  {x:back,y:.64,rx:.31,ry:.23,dx:-dir*p.offhand*.047,dy:-p.offhand*.12},
  {x:.51,y:.80,rx:.46,ry:.20,dx:-dir*p.knee*.046,dy:p.knee*.071},
  {x:front,y:.89,rx:.32,ry:.14,dx:dir*p.step*(tool==='kick'?.18:.045),dy:tool==='kick'?-p.step*.12:0}
 ];
 if(sourceFace==='native'){for(const a of pins){a.dx*=.32;a.dy*=.34;}}
 return pins;
}
function trialTip(id,pose){
 const native=pose.startsWith('B')||pose.startsWith('R');
 if(id==='frost-fox')return native?[.85,.23]:pose==='LA'?[.12,.11]:[.80,.28];
 if(id==='rose-knight')return native?(pose==='B2'?[.94,.49]:[.84,.48]):[.80,.49];
 if(id==='raven-masquerade')return native?(pose==='B2'?[.94,.46]:[.17,.54]):[.15,.47];
 return native?[.81,.56]:[.13,.48];
}
// (x,y) is the planted foot. The released atlas is always sampled in its actual visual direction.
// target, when supplied in the same coordinate space, is the enemy's torso, not its ground point.
export function drawCompanion(ctx,id,{x=0,y=0,height=180,side='hero',action='idle',t=0,clock=0,outfit='base',target,reducedMotion=false}={}){
 const role=byId.get(id);if(!role)return false;outfit=normalizeOutfit(role,outfit);const entry=cache.get(keyFor(id,outfit));if(!entry?.ready)return false;
 const dir=side==='enemy'?1:-1,face=dir>0?'right':'left',m=frames[id][outfit];
 if(!Object.hasOwn(times,action))action='idle';
 t=clamp(t);const phase=reducedMotion?(action==='defeat'?1:action==='idle'?0:.53):t;
 const p=choreography(role,action,phase,reducedMotion?0:clock,dir);
 const native=outfit==='base'&&role.native===face&&m.B0&&['attack','guard','victory','defeat'].includes(action);
 const contact=target||{x:x+dir*height*1.25,y:y-height*(dir<0?.92:.25)};
 const aimY=contact.y-(y-height*.62),aimX=contact.x-x;
 const verticalAim=Math.max(-.8,Math.min(.8,aimY/Math.max(height*.3,Math.hypot(aimX,aimY))));
 if(action==='attack'||action==='skill')p.arm-=p.reach*verticalAim*.23;
 const useNative=!!native;
 let label=useNative?'B'+p.frame:(dir<0?'L':'R')+p.col;
 if(role.trialWalk){
  if(dir>0&&action==='defeat'&&phase>.32){label='B7';p.lean*=.18;p.knee*=.28;}
  if(dir<0&&(action==='guard'&&phase>.1&&phase<.88||action==='defeat'&&phase>.19)){label='LG';p.lean*=action==='guard'?.48:.66;}
  if(dir<0&&action==='attack'&&phase>.22&&phase<.72&&m.LA)label='LA';
 }
 const frame=m[label];
 const scale=height/255,fw=frame.rect[2]*scale,fh=frame.rect[3]*scale;
 const landX=x+dir*p.lunge*height,baseY=y-p.lift*height;
 ctx.save();ctx.translate(landX,baseY);
 ctx.rotate(dir*p.lean);
 const dst=[-frame.pivot[0]*scale,-frame.pivot[1]*scale,fw,fh];
 const pins=pinsFor(p,dir,useNative?'native':'directional',role.tool);
 // The face pitches around the neck. Raise the near eye to the hero's high
 // target and lower it for an enemy looking downhill without changing handedness.
 if(action!=='defeat'){
   const sight=verticalAim*(action==='victory'?.38:1);
   pins.push({x:dir<0?.26:.74,y:.29,rx:.31,ry:.25,dx:0,dy:sight*.034});
   pins.push({x:dir<0?.68:.32,y:.28,rx:.24,ry:.25,dx:0,dy:-sight*.017});
 }
 drawMesh(ctx,entry.image,frame.rect,dst,pins);
 ctx.restore();
 let origin={x:landX+dir*height*(.19+.095*p.reach),y:baseY-height*(.46+.12*p.arm)};
 // The moon wand and cane stay on the avatar's anatomical left hand when its head turns left.
 // In the neutral view those tips are across the body from the opponent; use the real tip.
 const grip=role.trialWalk?trialTip(id,label):null;
 if(grip){const ox=dst[0]+fw*grip[0],oy=dst[1]+fh*grip[1],angle=dir*p.lean;origin={x:landX+ox*Math.cos(angle)-oy*Math.sin(angle),y:baseY+ox*Math.sin(angle)+oy*Math.cos(angle)};}
 if(!reducedMotion)paintEffects(ctx,role,action,t,origin,contact,height,dir);
 return true;
}
