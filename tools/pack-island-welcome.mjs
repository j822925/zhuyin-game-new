// Run packWelcome() in a browser serving this checkout, then save its WebP
// payload to assets/island-lobby-v1/welcome-walk-1.webp. No student data.
// Only the eight strides in the actual approach direction and one front pose
// are needed per character. Use the same feet and tint as the island itself.
import {drawIslandSheet} from '../adventure-island-walk-sheet.js';
import {walkFile,welcomeParty} from '../island-lobby-scene.js';

export async function packWelcome(){
  const canvas=document.createElement('canvas'),w=240,h=312,foot=288,height=250;
  canvas.width=9*w;canvas.height=welcomeParty.length*h;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingQuality='high';
  for(const [row,{id,dir}] of welcomeParty.entries()){
    const image=new Image();
    image.src=new URL('../'+walkFile(id),import.meta.url);
    await image.decode();
    if(image.naturalWidth*5!==image.naturalHeight*8)throw Error(id);
    const strides=new Set();
    for(let col=0;col<9;col++){
      const idle=col===8;
      drawIslandSheet(c,image,{x:w*(col+.5),y:h*row+foot,height,
        direction:idle?0:dir,walking:!idle,shadow:false,
        frame:idle?(id==='rabbit'?2:undefined):col});
      const pixels=c.getImageData(col*w,row*h,w,h).data;
      let check=0,ink=0;
      for(let i=0;i<w*h;i++){
        const alpha=pixels[4*i+3];
        if(alpha>50){
          if(i<w||i>=w*(h-1)||!(i%w)||i%w===w-1)throw Error('clipped '+id+' '+col);
          ink++;
        }
        check=Math.imul(31,check)+alpha|0;
      }
      if(ink<500)throw Error('empty '+id+' '+col);
      if(!idle)strides.add(check);
    }
    if(strides.size!==8)throw Error('incomplete '+id);
    image.removeAttribute('src');
  }
  return canvas.toDataURL('image/webp',.89);
}
