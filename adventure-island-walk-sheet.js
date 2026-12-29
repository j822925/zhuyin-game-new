import {decodeSceneImage} from './adventure-image.js';
import {walkPose,shadedWalkTile,paintResidentTone} from './data/walk-retouch.js';
import {walkAssetUrl,strideScale} from './data/walk-assets.js';
import {walkFrame} from './adventure-animation.js';

// All published sheets use the same four rows and eight columns. Measurements
// are relative to a 400 × 500 art cell and apply at any export resolution.
export function walkSheetRequestUrl(url){
  const trial=walkAssetUrl(url);
  return trial===url?publishedWalkUrl(url):trial;
}
function publishedWalkUrl(url){
  const m=/^([^?#]*\/island-wardrobe-v81\/[\w-]+\/(?:base|a|b)\.webp)(?:\?([^#]*))?(#.*)?$/.exec(url);
  if(!m)return url;
  const query=new URLSearchParams(m[2]);query.set('v','20261210-fullwalk1');
  return m[1]+'?'+query+(m[3]||'');
}
async function decode(url){
  const image=new Image();image.decoding='async';image.src=url;await decodeSceneImage(image);
  return image;
}
// A visit supports four people. Even four native 3200 × 2000 sheets fit
// together in 100 MiB, so drawing the fourth guest cannot evict the first.
export function createWalkSheetCache(read=decode,maxBytes=100*1024*1024){
  const ready=new Map(),pending=new Map(),queue=[];
  let bytes=0,active=0,last=null,playerUrl=null;
  function peek(url){
    if(last?.url===url)return last.image;
    const image=ready.get(url);
    if(image){ready.delete(url);ready.set(url,image);last={url,image};}
    return image;
  }
  function pump(){
    while(active<2&&queue.length){
      active++;const job=queue.shift();
      (async()=>{
        const {url}=job,source=walkSheetRequestUrl(url);
        try{
          let im;
          try{im=await read(source);}catch(error){
            // A device going offline during an update may still have the
            // previous unversioned sheet in its media cache.
            if(source===url||error?.message==='image_timeout')throw error;
            const previous=publishedWalkUrl(url);
            if(previous!==source && previous!==url){
              try{im=await read(previous);}catch(previousError){if(previousError?.message==='image_timeout')throw previousError;im=await read(url);}
            }else im=await read(url);
          }
          const {naturalWidth:w,naturalHeight:h}=im;
          if(!w||!h||w%8||h%4||5*w!==8*h)throw Error('角色動圖尺寸錯誤');
          bytes+=w*h*4;ready.set(url,im);last={url,image:im};
          while(ready.size>1&&(bytes>maxBytes||ready.size>8)){
            const entries=ready.keys();
            let oldest=entries.next().value;
            if(oldest===playerUrl)oldest=entries.next().value;
            const old=ready.get(oldest);
            bytes-=old.naturalWidth*old.naturalHeight*4;
            ready.delete(oldest);
            if(last?.url===oldest)last=null;
          }
          job.resolve(im);
        }catch(error){job.reject(error);}
        finally{pending.delete(url);active--;pump();}
      })();
    }
  }
  return {peek,setPlayer(url){playerUrl=url;},load(url){
    const current=peek(url);if(current)return Promise.resolve(current);
    if(pending.has(url))return pending.get(url);
    const work=new Promise((resolve,reject)=>queue.push({url,resolve,reject}));
    pending.set(url,work);pump();return work;
  }};
}
const sheets=createWalkSheetCache();
export const setPlayerSheet=sheets.setPlayer;
export const loadIslandSheet=sheets.load;
export const findIslandSheet=sheets.peek;
export function sheetColumn(walking,phase) {
  return walking ? walkFrame(true,phase,8)-1 : 1;
}
export function drawIslandSheet(ctx,image,pose) {
  const {x,y,height=116,direction=0,walking=false,phase=0,shadow=true,frame}=pose;
  // Each character has its own supported stance. A browser may render the
  // first idle frame before the actor has taken a step, so bind the sheet now.
  if(!walking&&frame==null&&walkPose(image)===undefined)strideScale(image,direction,1);
  const idle=!walking?walkPose(image)?.data.rest?.[direction]:undefined;
  const col=frame??idle??sheetColumn(walking,phase),sw=image.naturalWidth/8,sh=image.naturalHeight/4;
  const base=height/.91,k=strideScale(image,direction,col);
  const art=walkPose(image),offset=art?.data.offset?.[direction]?.[col];
  const h=base*k,w=h*sw/sh;
  const left=x-w/2+(offset?offset[0]*base/500:0);
  const top=y-.945*h+(offset?offset[1]*base/500:0);
  ctx.save();
  if (shadow) {
    ctx.fillStyle='#3b4c2e36';ctx.beginPath();ctx.ellipse(x,y+1,height*.19,height*.04,0,0,Math.PI*2);ctx.fill();
  }
  const tile=shadedWalkTile(ctx,image,direction,col,art,left,top,w,h);
  if(tile)ctx.drawImage(tile.tile,tile.x,tile.y,tile.w,tile.h,left,top,w,h);
  else ctx.drawImage(image,col*sw,direction*sh,sw,sh,left,top,w,h);
  ctx.restore();
  return col;
}
export function paintResidentCell(node,row,col) {
  col??=walkPose(node)?.data.rest?.[row]??1;
  const k=strideScale(node,row,col);
  if(k!==1||node.style.scale){
    node.style.transformOrigin='50% 94.5%';
    node.style.scale=String(k);
  }
  const art=walkPose(node),offset=art?.data.offset?.[row]?.[col];
  // CSS translate is applied outside scale. Both use the unscaled box as
  // their basis, so turns and returns to the idle cell use the same pivot.
  if(offset||node.style.translate)node.style.translate=offset?offset[0]/4+'% '+offset[1]/5+'%':'';
  paintResidentTone(node,art,row,col);
  node.style.backgroundSize='800% 400%';
  node.style.backgroundPosition=(col*100/7)+'% '+(row*100/3)+'%';
}
