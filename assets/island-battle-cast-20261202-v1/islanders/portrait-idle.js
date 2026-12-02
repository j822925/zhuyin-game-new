// As used by the released island. Adapted to the tightly cropped directional canvas.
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
  buffer.width=image.naturalWidth||image.width;
  buffer.height=image.naturalHeight||image.height;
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

// All four reference portraits have the same 512 × 494 canvas and an intact silhouette.
export const GUARDIAN_PORTRAITS = {
  bridge: {
    art: 'assets/expedition/guardian-portraits-v1/bridge.webp',
    inkWidth: 393, seed: 8,
    eyes: [[261,82,9,5], [278,82,10,5]],
    // Ribbon and sleeve on the outstretched arm. The braid and star staff stay still.
    cloth: [[292,408,470,155,375,4], [301,423,470,363,488,3]]
  },
  whale: {
    art: 'assets/expedition/guardian-portraits-v1/whale.webp',
    inkWidth: 477, seed: 5,
    eyes: [[271,50,9,5], [288,55,8,6]],
    cloth: [[363,453,510,141,342,4], [23,85,172,307,474,-3]]
  },
  watch: {
    art: 'assets/expedition/guardian-portraits-v1/watch.webp',
    inkWidth: 441, seed: 6,
    eyes: [[256,47,10,6], [275,51,9,6]],
    // The braid and loose cloth move independently of the shield and mace.
    cloth: [[82,126,177,82,238,-3], [195,225,256,303,461,2]]
  },
  deep: {
    art: 'assets/expedition/guardian-portraits-v1/deep.webp',
    inkWidth: 457, seed: 9,
    eyes: [[258,65,9,5], [275,71,8,4]],
    cloth: [[335,434,505,168,358,4], [17,91,172,318,480,-3]]
  }
};
