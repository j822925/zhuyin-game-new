import {costumeFrames} from './costume-frames.js';

const standingHeight = 225;
const cache = new Map();
const actions = new Set(['idle','attack','guard','skill','victory','defeat']);
const close = new Set(['blade','hammer','palm','paw','kick','runner','wing','shield','board']);
const leaps = new Set(['soft-hop','hop','kick','dive','punch']);
const clamp = value => Math.max(0,Math.min(1,value));
const smooth = value => { const t=clamp(value);return t*t*(3-2*t); };
const step = (t,a,b) => smooth((t-a)/(b-a));
const beat = (t,a,b,c,d) => step(t,a,b)*(1-step(t,c,d));
const arc = (t,a,b) => Math.sin(Math.PI*clamp((t-a)/(b-a)));
let football=null,footballJob=null;
function trimCache(current){
  while(cache.size>10){
    let oldest=null;
    for(const [key,entry] of cache){
      if(key!==current&&entry.image&&(!oldest||entry.used<oldest[1].used))oldest=[key,entry];
    }
    if(!oldest)break;
    cache.delete(oldest[0]);
  }
}

function loadImage(url){
  const image=new Image();image.src=url.href;
  return image.decode().then(()=>image);
}

function prepareFacing(id,outfit,facing){
  const key=id+'/'+outfit+'-'+facing,frames=costumeFrames[id+'/'+outfit]?.[facing];
  if(!frames)return Promise.reject(Error('Missing painted outfit '+key));
  const previous=cache.get(key);
  if(previous){previous.used=performance.now();return previous.job;}
  const entry={image:null,frames,used:performance.now()};
  const extras=[];
  if(id==='footballer'&&outfit==='resident'){
    if(!footballJob)footballJob=loadImage(new URL('../../island-battle-cast-20261202-v2/residents/sheets/football.webp',import.meta.url))
      .then(image=>{football=image;}).catch(error=>{footballJob=null;throw error;});
    extras.push(footballJob);
  }
  const texture=loadImage(new URL('./poses/'+key+'.webp',import.meta.url));
  entry.job=Promise.all([texture,...extras]).then(([image])=>{
    entry.image=image;trimCache(key);return {image,outfit,frames};
  }).catch(error=>{if(cache.get(key)===entry)cache.delete(key);throw error;});
  cache.set(key,entry);
  trimCache(key);
  return entry.job;
}
export async function prepareCostume(id,outfit,side){
  if(side==='hero'||side==='enemy')return prepareFacing(id,outfit,side==='hero'?'L':'R');
  const [left,right]=await Promise.all([prepareFacing(id,outfit,'L'),prepareFacing(id,outfit,'R')]);
  return {image:left.image,outfit,facings:{L:left,R:right}};
}

function motionAt(role,action,t,clock,still){
  let pose='idle',advance=0,lift=0,lean=0;
  if(action==='attack'){
    const load=beat(t,0,.16,.21,.37),strike=beat(t,.215,.43,.56,.94);
    const melee=close.has(role.tool);
    advance=(melee?.14:.078)*strike-.039*load;lift=(melee?.036:.015)*arc(t,.23,.68);
    lean=(melee?.063:.041)*strike-.057*load;
    if(t>=.235&&t<.77)pose='attack';
  }else if(action==='guard'){
    const block=beat(t,0,.19,.76,.99),impact=arc(t,.29,.60);
    advance=-.047*impact;lean=.023*block-.065*impact;
    if(t>=.085&&t<.88)pose='guard';
  }else if(action==='skill'){
    const gather=beat(t,0,.23,.37,.55),release=beat(t,.37,.55,.72,.96);
    advance=.051*release-.026*gather;lift=.032*gather+.012*release;
    lean=-.042*gather+.033*release;
    if(t>=.185&&t<.865)pose='skill';
  }else if(action==='victory'){
    const show=beat(t,.02,.28,.79,.98);
    if(t>=.13&&t<.88)pose='victory';
    const style=role.celebration;
    if(leaps.has(style))lift=.106*arc(t,.135,.48)+.072*arc(t,.51,.83);
    else if(style==='float'||style==='wave')lift=.051*arc(t,.12,.88);
    else if(style==='bow'||style==='curtsy')lean=.081*show;
    else if(['slide','spin','roll'].includes(style)){advance=.065*show;lean=-.04*show;}
    else{lift=.014*show;lean=-.033*show;}
  }else if(action==='defeat'){
    const hit=arc(t,0,.32),drop=step(t,.17,.63);
    advance=-.076*step(t,.015,.23)+.012*drop;
    lean=-.075*hit+.051*drop;
    pose=t<.055?'idle':t<.235?'guard':'defeat';
  }else if(!still)lift=.0033*(1-Math.cos(clock*2.5));
  return {pose,advance,lift,lean};
}

// Each action is a separately painted whole body. The camera applies only a
// rigid rotation and one scale; neither face, clothing nor limb is interpolated.
export function drawCostume(ctx,id,outfit,role,options){
  const {x=0,y=0,height=180,side='hero',t=0,clock=0,target,reducedMotion=false}=options;
  const entry=cache.get(id+'/'+outfit+'-'+(side==='enemy'?'R':'L'));if(!entry?.image)return null;
  entry.used=performance.now();
  const requested=options.action;
  const action=actions.has(requested)?requested:requested==='defeated'?'defeat':['hurt','defend'].includes(requested)?'guard':'idle';
  const phase=requested==='defeated'?1:reducedMotion?(action==='idle'?0:action==='defeat'?1:.53):clamp(t);
  const enemy=side==='enemy',direction=enemy?1:-1;
  const motion=motionAt(role,action,phase,clock,reducedMotion);
  const frame=entry.frames[motion.pose],scale=height/standingHeight;
  const cx=x+direction*height*motion.advance,cy=y+height*(direction*motion.advance*.22-motion.lift);
  const angle=direction*motion.lean,cos=Math.cos(angle),sin=Math.sin(angle);
  const [sx,sy,w,h,px,py,gripX,gripY]=frame;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  ctx.drawImage(entry.image,sx,sy,w,h,-px*scale,-py*scale,w*scale,h*scale);
  ctx.restore();
  const gx=(gripX-px)*scale,gy=(gripY-py)*scale;
  const origin={x:cx+gx*cos-gy*sin,y:cy+gx*sin+gy*cos};
  const targetPoint=target||{x:x+direction*height*1.25,y:y-height*(enemy?.25:.92)};
  if(id==='footballer'&&outfit==='resident'&&football){
    const r=height*.077,start={x:x+direction*height*.21,y:y-r};
    const progress=action==='attack'?beat(phase,.285,.68,.73,.95):0;
    ctx.save();ctx.translate(start.x+(targetPoint.x-start.x)*progress,start.y+(targetPoint.y-start.y)*progress-.1*height*Math.sin(Math.PI*progress));ctx.rotate(direction*progress*3.4);
    ctx.drawImage(football,-r,-r,r*2,r*2);ctx.restore();
  }
  return {origin,target:targetPoint};
}

