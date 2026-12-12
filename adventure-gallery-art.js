import {DISPLAY_TYPES,DISPLAY_PITCH,DISPLAY_FRAME} from './data/home-displays.js';
import {DISPLAY_ATLASES} from './data/home-display-atlases.js';
import {cabinets} from './adventure-gallery-model.js';

export async function loadCasePictures(){
 const pictures=new Map();
 await Promise.allSettled([...new Set(cabinets.map(k=>k.art))].map(async id=>{
   for(let attempt=0;attempt<2;attempt++){
     const img=new Image();img.src=DISPLAY_ATLASES[id].src;
     try{await img.decode();pictures.set(id,img);break;}catch{/* Use the shelf outline if offline. */}
   }
 }));
 return pictures;
}
const shape=k=>DISPLAY_TYPES[k.art.split('-').at(-1)];
export function caseHeight(k){
 const f=shape(k),scale=k.w/f.width;
 return (f.height+DISPLAY_PITCH*f.depth+(k.rows===1?67:0))*scale;
}
export function drawCase(c,k,placements,images,ghost,cases){
 const f=shape(k),scale=k.w/f.width,back=k.y-DISPLAY_PITCH*f.depth*scale/2;
 const image=cases?.get(k.art),cell=DISPLAY_ATLASES[k.art].cells[0];
 const glass=k.rows===1,left=k.x-k.w/2,usable=k.w-18*scale;
 c.save();
 if(!k.approach){
   const shadow=c.createRadialGradient(0,0,0,0,0,1);
   shadow.addColorStop(0,'rgba(83,47,21,.36)');shadow.addColorStop(1,'rgba(83,47,21,0)');
   c.save();c.translate(k.x,k.y-3);c.scale(k.w*.68,15*scale);
   c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
 }
 if(k.approach){c.shadowColor='#48301e70';c.shadowOffsetY=5;c.shadowBlur=8;}
 if(image)c.drawImage(image,cell.x,cell.y,cell.w,cell.h,k.x-DISPLAY_FRAME.w*scale/2,k.y-(DISPLAY_FRAME.h-5)*scale,DISPLAY_FRAME.w*scale,DISPLAY_FRAME.h*scale);
 else{
   c.fillStyle='#98704d';c.fillRect(left,back-f.height*scale,k.w,f.height*scale);
   c.fillStyle='#f4d7a7';
   for(let row=0;row<=k.rows;row++)c.fillRect(left,back-f.height*scale*row/k.rows,k.w,4);
 }
 c.shadowColor='transparent';c.shadowOffsetY=0;c.shadowBlur=0;
 if(glass){
   const bottom=back-f.height*scale,top=bottom-60*scale;
   const glaze=c.createLinearGradient(left,top,left+k.w,bottom);
   for(const [pos,col] of [[0,'#72afb747'],[.13,'#fffef7a5'],[.22,'#b8e1e72a'],[.79,'#cff2ef3a'],[1,'#7fa4a54a']])glaze.addColorStop(pos,col);
   c.fillStyle=glaze;c.strokeStyle='rgba(124,148,133,.76)';c.lineWidth=1.2;
   c.fillRect(left+4*scale,top,k.w-8*scale,bottom-top);c.strokeRect(left+4*scale,top,k.w-8*scale,bottom-top);
   c.strokeStyle='rgba(255,249,224,.9)';c.beginPath();c.moveTo(left+8*scale,top+3);c.lineTo(left+19*scale,top+3);c.lineTo(left+8*scale,top+24*scale);c.stroke();
   c.fillStyle='#956a42';c.fillRect(left+2*scale,top-2*scale,k.w-4*scale,5*scale);
   c.fillStyle='#f8d592';c.fillRect(left+3*scale,top-scale,k.w-6*scale,2*scale);
   for(const x of [left+4*scale,left+k.w-4*scale]){
     c.fillStyle='#a97342';c.beginPath();c.arc(x,top,4*scale,0,Math.PI*2);c.fill();
     c.fillStyle='#ffe3a9';c.beginPath();c.arc(x-scale,top-scale,2*scale,0,Math.PI*2);c.fill();
   }
 }else if(image){
   for(const level of f.levels){
     const y=k.y-level*scale;
     c.fillStyle='#73451f88';c.fillRect(left,y+4*scale,k.w,1.6*scale);
     c.fillStyle='#fff0cdba';c.fillRect(left+scale,y,k.w-2*scale,1.4*scale);
   }
 }
 for(const p of placements.filter(p=>p.caseId===k.id)){
   const im=images.get(p.id);if(!im)continue;
   const y=back-(glass?f.height:f.levels[f.levels.length-1-p.row])*scale;
   const width=Math.min(p.size*usable/k.size-2,scale*(glass?64:57));
   const cx=k.x-usable/2+(p.slot+p.size/2)*usable/k.size;
   c.globalAlpha=p===ghost?.72:1;c.drawImage(im,cx-width/2,y-width+1,width,width);
 }
 c.restore();
}
