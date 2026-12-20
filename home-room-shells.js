import {decodeSceneImage} from './adventure-image.js';
import {HOME_ROOM_SHELLS} from './data/home-room-shells.js';
import {adventureMediaUrl} from './adventure-media.js';
const pending=new WeakMap();
const normalizeStyle=style=>style==='original'?'daisy':style;
const keyFor=(style,area)=>normalizeStyle(style)+':'+area;

export function roomShell(art,style,area){
  return art?.roomShells?.[keyFor(style,area)]||null;
}

export function ensureRoomShell(art,style,area){
  const theme=normalizeStyle(style),meta=HOME_ROOM_SHELLS[theme]?.[area];
  if(!meta)return Promise.resolve(null);
  const key=keyFor(theme,area),ready=roomShell(art,theme,area);if(ready)return Promise.resolve(ready);
  let jobs=pending.get(art);if(!jobs){jobs=new Map();pending.set(art,jobs);}
  if(jobs.has(key))return jobs.get(key);
  const task=(async()=>{
    const image=new Image();image.src=adventureMediaUrl(meta.src);await decodeSceneImage(image);
    art.roomShells??={};art.roomShells[key]=image;return image;
  })();
  jobs.set(key,task);task.catch(()=>jobs.delete(key));return task;
}

// Recompose just the window bay. Keep the painted door frames, floor and all
// saved wall/furniture coordinates in the original 1280 x 800 camera.
const centered=new WeakMap();
function centerWindow(image){
 if(typeof document==='undefined'||image.naturalWidth!==1280)return image;
 if(centered.has(image))return centered.get(image);
 const wall=document.createElement('canvas');wall.width=1280;wall.height=800;
 const c=wall.getContext('2d');c.drawImage(image,0,0);
 const bay=document.createElement('canvas');bay.width=606;bay.height=292;
 const b=bay.getContext('2d');
 // Repeat a clean run of wallpaper beside the curtains, outside the trim.
 b.drawImage(image,669,68,187,292,0,0,187,292);
 b.drawImage(image,338,68,320,226,187,0,419,292);
 b.globalCompositeOperation='destination-in';
 for(const [w,h] of [[606,0],[0,292]]){
   const blend=b.createLinearGradient(0,0,w,h);
   blend.addColorStop(0,'transparent');blend.addColorStop(w ? .12 : .03,'black');
   blend.addColorStop(w ? .91 : .94,'black');blend.addColorStop(1,'transparent');
   b.fillStyle=blend;b.fillRect(0,0,606,292);
 }
 c.drawImage(bay,268,68);centered.set(image,wall);return wall;
}
export function drawRoomShell(ctx,art,style,area){
  const image=roomShell(art,style,area);if(!image)return false;
  const meta=HOME_ROOM_SHELLS[normalizeStyle(style)]?.[area];if(!meta)return false;
  // All skins preserve the same camera and wall corners. Draw one complete
  // image; splitting the wall and floor introduced a visible perspective seam.
  ctx.drawImage(area==='room'||area==='bedroom'?centerWindow(image):image,0,0,1280,800);return true;
}

// Door frames are painted into these backgrounds. These bounds are interaction
// geometry only; drawing another doorway over them would reintroduce pasted art.
export function roomShellDoorGeometry(area,side){
  const visible=area==='room'||area==='bedroom'?[-1,1]:area==='kitchen'?[-1,1]:area==='bathroom'?[1]:[];
  if(!visible.includes(side))return null;
  return {x:side<0?80:1200,y:680,width:75,height:410,rise:0,flare:0,entryY:650};
}
