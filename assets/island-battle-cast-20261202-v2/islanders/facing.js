// Turn a complete source cell only. A frontal portrait keeps its original face and handedness.
export function facingImage(image,row,profile,side,guard=false,atlas=false){
 const native=profile.native;
 if(native==='native')return {image,anchorsFlipped:side==='hero'};
 const flip=(native==='left'&&side==='enemy')||(native==='right'&&side==='hero');
 if(!flip)return {image,anchorsFlipped:false};
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d'),cols=atlas?4:1,rows=atlas?2:1,sw=w/cols,sh=h/rows;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  ctx.save();ctx.translate((col+1)*sw,row*sh);ctx.scale(-1,1);
  ctx.drawImage(image,col*sw,row*sh,sw,sh,0,0,sw,sh);ctx.restore();
 }
 return {image:c,anchorsFlipped:true};
}
