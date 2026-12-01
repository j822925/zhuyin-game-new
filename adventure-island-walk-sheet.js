import {walkFrame} from './adventure-animation.js';

// All published sheets use the same four rows and eight columns. Measurements
// are relative to a 400 × 500 art cell and apply at any export resolution.
const loaded = new Map();
export function loadIslandSheet(url) {
  if (loaded.has(url)) return loaded.get(url);
  const image = new Image();
  image.src = url;
  const job = image.decode().then(() => {
    if (!image.naturalWidth || image.naturalWidth / 8 !== image.naturalHeight / 4 * .8)
      throw Error('角色動圖尺寸錯誤');
    return image;
  }).catch(error => { if (loaded.get(url)===job) loaded.delete(url); throw error; });
  loaded.set(url,job);
  if (loaded.size>8) loaded.delete(loaded.keys().next().value);
  return job;
}
export function sheetColumn(walking,phase) {
  return walking ? walkFrame(true,phase,8)-1 : 1;
}
export function drawIslandSheet(ctx,image,{x,y,height=116,direction=0,walking=false,phase=0,shadow=true,frame}) {
  const col=frame??sheetColumn(walking,phase),sw=image.naturalWidth/8,sh=image.naturalHeight/4;
  const h=height/.91,w=h*sw/sh;
  ctx.save();
  if (shadow) {
    ctx.fillStyle='#3b4c2e36';ctx.beginPath();ctx.ellipse(x,y+1,height*.19,height*.04,0,0,Math.PI*2);ctx.fill();
  }
  ctx.drawImage(image,col*sw,direction*sh,sw,sh,x-w/2,y-.945*h,w,h);
  ctx.restore();
  return col;
}
export function paintResidentCell(node,row,col) {
  node.style.backgroundSize='800% 400%';
  node.style.backgroundPosition=(col*100/7)+'% '+(row*100/3)+'%';
}
