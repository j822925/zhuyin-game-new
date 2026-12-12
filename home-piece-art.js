import {adventureMediaUrl} from './adventure-media.js';
import {effectiveTurn} from './home-spatial-model.js';
import {loungeBox,counterBox} from './home-floor-space.js';
import {furnitureFor} from './data/home-furniture.js';

// The plate is reference material only. Every painted piece below has its own
// alpha, ground anchor and product identity. No room-completion condition.
const sheets={
 accents:[[17,162,590,290],[695,127,490,376],[216,794,201,267],[811,663,244,556]],
 sofa:[[35,36,564,402],[647,116,593,272],[39,451,560,381],[639,529,604,229],[100,870,438,357]],
 living:[[84,1,281,413],[447,12,326,402],[827,137,414,231],[41,441,349,390],[434,508,390,267],[913,443,254,359],[43,881,353,328],[412,895,425,289],[864,855,352,354]],
 kitchen:[[80,23,543,412],[710,50,403,333],[232,441,207,406],[684,504,491,283],[85,865,501,330],[716,878,423,336]]
};
const defs={
 'collection-port-6':['accents',0,306,'all'],
 'collection-port-1':['accents',1,198,'left'],
 'collection-port-5':['accents',2,40,'pair'],
 'honey-complete-lamp':['accents',3,79,'all'],
 'collection-moon-display-cabinet':['living',0,246,'front'],
 'collection-moon-bookcase':['living',1,192,'right'],
 'collection-moon-tv-stand':['living',2,305,'left'],
 'album-armchair':['living',3,173,'left'],
 'moon-table':['living',4,204,'all'],
 'album-side-table':['living',5,108,'all'],
 'collection-bud-8':['living',6,104,'all'],
 'moon-rug':['living',7,480,'front'],
 'collection-bud-6':['living',8,75,'all'],
 'spatial-moon-corner-kitchen':['kitchen',0,460,'corner'],
 'collection-moon-kitchen-wall':['kitchen',1,238,'wall'],
 'moon-complete-fridge':['kitchen',2,152,'front'],
 'collection-moon-appliance-counter':['kitchen',3,221,'front'],
 'honey-pot-shelf':['kitchen',4,190,'wall'],
 'collection-moon-dining-table':['kitchen',5,214,'front']
};
const tasks=new Map();
function sheet(key){
 if(!tasks.has(key)){
  const img=new Image();img.src=adventureMediaUrl('assets/home-pieces-v2/'+key+'.webp');
  tasks.set(key,img.decode().then(()=>img).catch(()=>{tasks.delete(key);return null;}));
 }
 return tasks.get(key);
}
export async function preparePieces(art,items){
 const needed=new Set(items.map(p=>{const id=furnitureFor(p.id)?.id;return id==='moon-sofa'?'sofa':defs[id]?.[0];}));
 await Promise.all([...needed].filter(Boolean).map(async k=>{const image=await sheet(k);if(image)(art.pieces??={})[k]=image;}));
}
export function pieceBounds(art,f,p){
 const t=effectiveTurn(p);
 if(f.id==='moon-sofa'){
  const image=art.pieces?.sofa;if(!image)return null;
  const [x,y,w,h]=sheets.sofa[[1,0,4,2,3,2,4,0][t]];
  return {...loungeBox(p),sprite:{image,x,y,w,h,mirror:[3,6,7].includes(t)}};
 }
 const def=defs[f.id];if(!def)return null;
 const [sheetId,cell,width,mode]=def,image=art.pieces?.[sheetId];if(!image)return null;
 if(mode==='wall'&&['left','right'].includes(p.mount))return null;
 if(mode==='front'&&t!==0)return null;
 if((mode==='right'||mode==='left')&&![1,7].includes(t))return null;
 const [x,y,w,h]=sheets[sheetId][cell],mirror=mode==='right'?t===7:mode==='left'?t===1:mode==='corner'?p.facing==='right':false;
 if(mode==='pair'&&![1,7].includes(t))return null;
 const height=f.id==='moon-rug'?216:width*h/w;
 const box=mode==='corner'?counterBox(p):{x:p.x-width/2,y:p.y-height,w:width,h:height};
 if(f.ceiling){box.h=128;box.y=Math.max(0,p.y-95);}
 const paired=p.on&&/tv-stand/.test(p.on);
 if(paired&&(mode==='pair'||f.id==='collection-port-1')){
   const offset=p.offsetX||0,sign=t===1?-1:1;
   const midX=p.x-offset*Math.SQRT1_2,base=p.y-offset*sign*.24+4;
   if(mode==='pair'){
     const cx=midX+(offset-58)*.33;
     const speakers=[-1,1].map(side=>({x:cx+side*111-20,y:base+side*sign*21-height,w:width,h:height,sprite:{image,x,y,w,h,mirror:t===1}}));
     return {x:cx-131,y:base-height-21,w:262,h:height+42,parts:speakers};
   }
   box.x=midX-width/2+(offset+52)*.33;box.y=base-height;
 }else if(mode==='pair')return {x:p.x-46,y:p.y-height,w:92,h:height,parts:[-1,1].map(side=>({x:p.x+side*25-width/2,y:p.y-height,w:width,h:height,sprite:{image,x,y,w,h,mirror:t===1}}))};
 if(f.id==='collection-moon-kitchen-wall'){box.x=Math.max(92,box.x-36);box.y=Math.max(58,box.y);}
 if(f.id==='collection-bud-8'&&!p.on){box.w=116;box.h=108;box.x=p.x-58;box.y=p.y-108;}
 return {...box,sprite:{image,x,y,w,h,mirror}};
}
export function paintPiece(c,r){
 if(r.parts){for(const part of r.parts)paintPiece(c,part);return;}
 const {sprite:s,x,y,w,h}=r;
 c.save();c.translate(s.mirror?x+w:x,y);if(s.mirror)c.scale(-1,1);
 c.drawImage(s.image,s.x,s.y,s.w,s.h,0,0,w,h);c.restore();
}
// Check the painted pixel, not the transparent rectangle above a low armrest.
let probe;
export function hasPaint(r,at){
 if(at.x<r.x||at.x>=r.x+r.w||at.y<r.y||at.y>=r.y+r.h)return false;
 if(r.parts)return r.parts.some(part=>hasPaint(part,at));
 if(!r.sprite)return true;
 if(!probe){const canvas=document.createElement('canvas');canvas.width=canvas.height=1;probe=canvas.getContext('2d',{willReadFrequently:true});}
 probe.clearRect(0,0,1,1);
 paintPiece(probe,{...r,x:r.x-at.x,y:r.y-at.y});
 try{return probe.getImageData(0,0,1,1).data[3]>35;}catch{return true;}
}
