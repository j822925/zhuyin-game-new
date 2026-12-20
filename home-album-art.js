import {decodeSceneImage} from './adventure-image.js';
import {adventureMediaUrl} from './adventure-media.js';

const divisions={moon:[793,486,958],fox:[798,476,953],daisy:[792,478,963],
 honey:[790,480,963],ocean:[792,486,965],berry:[790,490,961]};
export const albumStyle=style=>!style||style==='original'?'daisy':style;
export function albumSrc(style){return adventureMediaUrl('assets/home-album-v1/'+albumStyle(style)+'.webp');}
export function frameFor(style,room){
 const [x,y,end]=divisions[albumStyle(style)],right=room==='kitchen'||room==='bathroom',lower=room==='bedroom'||room==='bathroom';
 return [right?x:0,lower?y:0,right?1584-x:x,lower?end-y:y];
}
const pictures=new Map();
export function albumImage(style){
 style=albumStyle(style);
 if(!pictures.has(style)){
  const img=new Image();img.src=albumSrc(style);
  const pending=decodeSceneImage(img).then(()=>img).catch(err=>{if(pictures.get(style)===pending)pictures.delete(style);throw err;});
  pictures.set(style,pending);
  if(pictures.size>2)pictures.delete(pictures.keys().next().value);
 }
 return pictures.get(style);
}

export function albumScale(frame){return Math.min(1280/frame[2],800/frame[3]);}
