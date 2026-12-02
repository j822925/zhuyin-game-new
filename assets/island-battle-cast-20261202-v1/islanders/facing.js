const canvasFor=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const texSize=image=>[image.naturalWidth||image.width,image.naturalHeight||image.height];
export function facingImage(image,row,profile,side,guard=false,atlas=false){
 const direction=side==='enemy'?1:-1, [w,h]=texSize(image);
 const flipped=profile.native==='left'&&direction>0||profile.native==='right'&&direction<0;
 const native=profile.native==='native';
 // The grove has four actually drawn views. The hero uses rear-left,
 // enemies use front-right; no horizontal reflection is applied to either.
 if(native)return {image,anchorsFlipped:side!=='enemy'};
 const result=canvasFor(w,h),ctx=result.getContext('2d',{willReadFrequently:true});
 const cols=atlas?4:1,rows=atlas?2:1,sw=w/cols,sh=h/rows;
 if(flipped){
  for(let i=0;i<cols*rows;i++){
   const dx=i%cols*sw,dy=Math.floor(i/cols)*sh;
   ctx.save();ctx.translate(dx+sw,dy);ctx.scale(-1,1);ctx.drawImage(image,dx,dy,sw,sh,0,0,sw,sh);ctx.restore();
  }
  return {image:result,anchorsFlipped:true};
 }
 ctx.drawImage(image,0,0);
 if(profile.native!=='front')return {image,anchorsFlipped:false};
 if(row.id==='guardian-bud-beast'&&direction<0){
  // Turn the rabbit head and ears only. Its staff and the holding paw stay at their
  // original anatomical side, clear of the upper-head mask.
  const top=canvasFor(w,h),tc=top.getContext('2d');
  tc.drawImage(image,0,0);tc.globalCompositeOperation='destination-in';
  tc.beginPath();tc.moveTo(w*.035,0);tc.lineTo(w*.714,0);tc.lineTo(w*.710,h*.351);
  tc.lineTo(w*.663,h*.428);tc.lineTo(w*.425,h*.449);tc.lineTo(w*.22,h*.415);tc.closePath();tc.fill();
  ctx.globalCompositeOperation='destination-out';ctx.drawImage(top,0,0);ctx.globalCompositeOperation='source-over';
  ctx.save();ctx.translate(w*1.075,0);ctx.scale(-1,1);ctx.drawImage(top,0,0);ctx.restore();
  return {image:result,anchorsFlipped:false};
 }
 // The human references have mostly frontal shoulders but recognisable three-quarter
 // faces. Turn only the inner facial plane on the reverse side; the weapon hand,
 // braid, crown, shield, embroidered panels and silhouette stay attached as drawn.
 const nativeHead={bud:-1,stone:1,sand:-1,sail:-1,shell:-1,whale:-1,watch:1,port:1,bridge:-1,deep:-1};
 const turnFace=profile.sector==='human'&&nativeHead[row.id.slice(9)]!==direction;
 const human=profile.sector==='human', center=profile.head;
 for(let i=0;i<cols*rows;i++){
  const ox=i%cols*sw,oy=Math.floor(i/cols)*sh;
  const offsetX=human?(profile.eyes[0][0]+profile.eyes[1][0])*.5:0,offsetY=human?(profile.eyes[0][1]+profile.eyes[1][1])*.5+4:0; const faceX=Math.round(center[0]*sw+offsetX),faceY=Math.round(center[1]*sh+offsetY);
  const rx=human?Math.min(sw*.125,sh*.082):sw*.235,ry=human?sh*.074:sh*.125;
  const x1=Math.max(0,Math.floor(faceX-rx)),y1=Math.max(0,Math.floor(faceY-ry));
  const x2=Math.min(sw,Math.ceil(faceX+rx)),y2=Math.min(sh,Math.ceil(faceY+ry));
  const cw=x2-x1,ch=y2-y1,px=ctx.getImageData(ox+x1,oy+y1,cw,ch),output=ctx.createImageData(cw,ch);output.data.set(px.data);
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const nx=(x+x1-faceX)/rx,ny=(y+y1-faceY)/ry;
   const d=Math.max(0,1-nx*nx-ny*ny),g=d*d;
   if(!g)continue;
   // Map facial planes toward the opponent without reflecting braids, jewels or clothes.
   let sx=x-direction*rx*.21*g,sy=y-direction*ry*.092*g;
   if(human){
    for(const [ex,ey]of profile.eyes){
     const ax=(x+x1-faceX-ex+offsetX)/7.8,ay=(y+y1-faceY-ey+offsetY)/4.6;
     const zone=Math.max(0,1-ax*ax-ay*ay);
     sx-=direction*1.45*zone;sy-=direction*.74*zone;
     if(guard&&zone>.12)sy-=3*zone;
    }
   }
   sx=Math.min(cw-1,Math.max(0,sx));sy=Math.min(ch-1,Math.max(0,sy));
   const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
   const a=(iy*cw+ix)*4,b=(iy*cw+Math.min(cw-1,ix+1))*4,c=(Math.min(ch-1,iy+1)*cw+ix)*4,e=(Math.min(ch-1,iy+1)*cw+Math.min(cw-1,ix+1))*4;
   const faceWeight=turnFace?Math.min(1,Math.max(0,(.91-Math.hypot(nx,ny))/.14)):0;
   const mx=Math.max(0,Math.min(cw-1,2*(faceX-x1)-sx)),mi=Math.floor(mx),mf=mx-mi;
   const ma=(iy*cw+mi)*4,mb=(iy*cw+Math.min(cw-1,mi+1))*4,mc=(Math.min(ch-1,iy+1)*cw+mi)*4,md=(Math.min(ch-1,iy+1)*cw+Math.min(cw-1,mi+1))*4;
   const mix=faceWeight*Math.min(1,px.data[ma+3]/180,px.data[a+3]/180);
   for(let k=0;k<4;k++){
    const raw=(px.data[a+k]*(1-fx)+px.data[b+k]*fx)*(1-fy)+(px.data[c+k]*(1-fx)+px.data[e+k]*fx)*fy;
    const reverse=(px.data[ma+k]*(1-mf)+px.data[mb+k]*mf)*(1-fy)+(px.data[mc+k]*(1-mf)+px.data[md+k]*mf)*fy;
    output.data[(y*cw+x)*4+k]=k===3?raw:raw+(reverse-raw)*mix;
   }
  }
  ctx.putImageData(output,ox+x1,oy+y1);
 }
 return {image:result,anchorsFlipped:false,faceFlipped:turnFace};
}
