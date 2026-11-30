import {blinkAmount,guardianPose} from './data/expedition-motion.js';

const fieldRigs = new WeakMap();
const inkHeight = 431, foot = 439, frameHeight = 448;

// Sample the original eyelids and keep a thin lash along the closing eye.
export function drawGuardianBlink(context, image, eyes, amount) {
  if (amount <= 0) return;
  for (const [x,y,width,height] of eyes) {
    context.save();
    context.beginPath();
    context.ellipse(x+width/2, y+height/2, width/2, height/2+.6, 0, 0, Math.PI*2);
    context.clip();
    const lid = height*amount*.52, opening = Math.max(.8, height-lid*2);
    context.drawImage(image,x,y-2,width,2,x,y,width,lid+.5);
    context.drawImage(image,x,y+height,width,2,x,y+height-lid,width,lid+.5);
    context.drawImage(image,x,y,width,height,x,y+lid,width,opening);
    context.restore();
  }
}

// Only the painted cloth inside each rectangle moves. Its four edges stay anchored.
// Adjacent rows with the same one-pixel shift can be drawn together without seams.
function bendCloth(context, image, patch, wave) {
  const [left,middle,right,top,bottom,reach] = patch;
  let start = top, previous = 0;
  for (let y=top+1; y<=bottom; y++) {
    const t = (y-top)/(bottom-top);
    const shift = Math.round(Math.sin(Math.PI*t)**2 * Math.sin(wave+t*.9) * reach);
    if (shift===previous && y<bottom) continue;
    if (previous!==0) {
      const h = y-start;
      context.clearRect(left,start,right-left,h);
      context.drawImage(image,left,start,middle-left,h,left,start,middle-left+previous,h);
      context.drawImage(image,middle,start,right-middle,h,middle+previous,start,right-middle-previous,h);
    }
    start=y;
    previous=shift;
  }
}

export function createPortraitCloth(image, profile) {
  const buffer = document.createElement('canvas');
  buffer.width=image.naturalWidth;
  buffer.height=image.naturalHeight;
  const ctx=buffer.getContext('2d');
  let last=-1;
  return clock=>{
    if (clock===0) return image;
    const cycles=clock/(4.6+profile.seed*.08)+profile.seed*.13;
    const phase=Math.floor((cycles%1)*54);
    if (phase!==last) {
      last=phase;
      ctx.clearRect(0,0,buffer.width,buffer.height);
      ctx.drawImage(image,0,0);
      profile.cloth.forEach((patch,index)=>bendCloth(ctx,image,patch,phase*2*Math.PI/54+index*1.5));
    }
    return buffer;
  };
}

export function paintGuardianPortrait(host,seconds,faceRight,profile) {
  const image=host.firstElementChild, canvas=host.lastElementChild;
  if (!image.complete || !image.naturalWidth) return;
  // A still pose for reduced motion. Otherwise draw at most 24 times per second.
  const tick=Math.floor(seconds*24), key='portrait/'+tick+'/'+faceRight;
  if (canvas.dataset.pose===key) return;
  let cloth=fieldRigs.get(canvas);
  const scale=inkHeight/image.naturalHeight;
  if (!cloth) {
    canvas.width=Math.ceil(profile.inkWidth*scale)+16;
    canvas.height=frameHeight;
    host.style.aspectRatio=canvas.width+'/'+frameHeight;
    cloth=createPortraitCloth(image,profile);
    fieldRigs.set(canvas,cloth);
  }
  const clock=tick/24, still=seconds===0;
  const pose=guardianPose('idle',0,clock,still);
  const blink=still?0:blinkAmount(clock,profile.seed);
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.translate(canvas.width/2,foot);
  ctx.scale(faceRight?-scale:scale,scale*pose.stretch);
  ctx.translate(-image.naturalWidth/2,-image.naturalHeight);
  ctx.drawImage(cloth(clock),0,0);
  drawGuardianBlink(ctx,image,profile.eyes,blink);
  ctx.restore();
  canvas.dataset.pose=key;
  canvas.dataset.blink=blink>.75?'closed':'open';
  host.classList.add('painted-ready');
}
