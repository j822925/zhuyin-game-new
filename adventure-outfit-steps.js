import {decodeSceneImage} from './adventure-image.js';
import {walkFrame} from './adventure-animation.js';

// Original art is four poses per direction. New half-steps share its foot anchor.
// The optional sheet must never delay the existing outfit or its thumbnail.
const stable=typeof __BAISHA_BUILD__==='undefined'||!__BAISHA_BUILD__;
export const legacyLooks=new Set(['gardener','rabbit-strawberry','rabbit-wedding','fox-postman','fox-stars','fox-suit','bear-baker','bear-orchard','bear-gentleman']);
const sheets=new Map();
const tracks=new WeakMap();
const slotSize=Math.PI/4;
const settleMs=76;
const staleMs=240;

function getSheet(id,now){
  let entry=sheets.get(id);
  if(entry&&now<entry.retry){entry.seen=now;return entry;}
  // A visiting party may need several looks together. Evict only unused ones.
  if(sheets.size>=4){
    for(const [key,other] of sheets){
      if(sheets.size<4)break;
      if(other.image&&now-other.seen>1500)sheets.delete(key);
    }
  }
  entry={seen:now,retry:Infinity,image:null};
  sheets.set(id,entry);
  entry.ready=(async()=>{
    try{
      const im=new Image();
      im.decoding='async';
      im.src='assets/walk-steps-20261213/'+id+'.webp';
      await decodeSceneImage(im);
      const {naturalWidth:w,naturalHeight:h}=im;
      if(w>0&&h>0&&w%4===0&&h%4===0&&w*5===h*4){
        entry.image=im;
        return true;
      }
    }catch{}
    entry.retry=performance.now()+30000;
    return false;
  })();
  return entry;
}

export function warmOutfitSteps(id){
  if(!stable||!legacyLooks.has(id))return Promise.resolve(false);
  return getSheet(id,performance.now()).ready;
}

// An on-demand host must draw once past the deadline, to replace the closing
// half-step by the actual standing pose. Continuous animation loops need no timer.
export function outfitNeedsPaint(context,actor){
  return !!tracks.get(context)?.has(actor);
}

// No mutable frame state is kept on shared clothing art. Both the destination
// context and the actor key must match, even for two children in identical outfits.
export function outfitPose(context,actor,id,direction,phase,walking,now){
  let group=tracks.get(context);
  if(!group){
    if(!walking)return null;
    group=new Map();tracks.set(context,group);
  }
  let state=group.get(actor);
  if(state&&(state.id!==id||now<state.time||now-state.time>staleMs)){
    group.delete(actor);state=null;
  }
  if(!walking){
    if(!state)return null;
    if(state.direction!==direction||state.slot===3||state.slot===7){
      group.delete(actor);return null;
    }
    // A full stride lands through the corresponding closing drawing. When
    // a half-step is already visible just finish its hold, never stride again.
    if(state.stopAt===undefined){
      if(state.slot%2===1){
        state.slot++;state.since=now;
      }
      state.stopAt=state.since+settleMs;
    }
    if(now>=state.stopAt){group.delete(actor);return null;}
    state.time=now;
    return state;
  }
  const sheet=getSheet(id,performance.now()).image;
  if(!sheet){group.delete(actor);return null;}
  if(!state||state.stopAt!==undefined){
    for(const [key,old] of group)if(now-old.time>staleMs)group.delete(key);
    // The map resets its phase on stop. Other hosts (shop, visits, clothing
    // try-on) have free-running clocks; give them the same first half-step.
    const base=phase>=0&&phase<slotSize?0:phase;
    state={id,base,direction,time:now,since:now,slot:0,sheet};
    group.set(actor,state);
  }
  // Subtracting a long-running host clock can round an exact slot boundary
  // a few ULPs down. Do not hold the preceding footfall for an extra tick.
  const phaseError=4*Number.EPSILON*Math.max(1,Math.abs(phase),Math.abs(state.base));
  const slot=walkFrame(true,phase-state.base+phaseError,8)-1;
  if(state.slot!==slot)state.since=now;
  state.slot=slot;state.time=now;state.direction=direction;
  return state;
}

export function drawHalfStep(c,pose,x,y,height){
  const im=pose.sheet,w=im.naturalWidth/4,h=im.naturalHeight/4;
  c.drawImage(im,(pose.slot/2)*w,pose.direction*h,w,h,x-height/2,y-height*470/400,height,height*500/400);
}

// Match the existing checked fabric recipe at native resolution once on load.
// Keep only the four affected 400x500 cells. No extra download or per-tick reads.
const cloth={
  'rabbit-strawberry':[[0,-15,-15],[1,-24,-22],[0,-10,-11],[1,-19,-19]],
  'bear-orchard':[[-9,-9,-8],[-10,-10,-9],[-7,-7,-7],[-8,-8,-8]]
};
const ramp=(v,a,b)=>{const k=Math.min(1,Math.max(0,(v-a)/(b-a)));return k*k*(3-2*k)};
function fabric(red,y,r,g,b){
  if(red)return ramp(y,280,303)*ramp(y,405,385)*ramp(r-g,49,88)*ramp(r-b,54,94)*ramp(r,137,205)
    *ramp(g,46,80)*ramp(g-b,37,15)*ramp(b-g,33,14);
  return ramp(y,239,267)*ramp(y,389,367)*ramp(g-b,13,27)*ramp(r-g,22,11)
    *ramp(g-r,19,8)*ramp(g,163,126)*ramp(g,30,58);
}

export function prepareFabric(id,image){
  const offsets=cloth[id];
  if(!offsets)return null;
  try{
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=1000;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    for(let i=0;i<4;i++){
      const x=(i%2)*400,y=(i>>1)*500,delta=offsets[i];
      c.drawImage(image,x*2,y*2+500,400,500,x,y,400,500);
      const strip=c.getImageData(x,y+239,400,167),px=strip.data;
      for(let k=0;k<px.length;k+=4){
        if(!px[k+3])continue;
        const amount=fabric(id==='rabbit-strawberry',239+Math.floor(k/1600),px[k],px[k+1],px[k+2]);
        if(amount>0)for(let j=0;j<3;j++)px[k+j]+=amount*delta[j];
      }
      c.putImageData(strip,x,y+239);
    }
    return canvas;
  }catch{return null;}
}
