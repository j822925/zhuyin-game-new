// Source images share a 1536 x 1024 camera, but NOT a common shelf grid.
// Each row is measured on the glass interior [left,right,base,clear height,slope,front post x].
// Cabinet IDs stay fixed so switching styles never changes the saved collection.
const rooms={
 jade:{
  main:[[614,405,937,554],[774,598],[660,894,477,43]],
  rack:[[213,405,567,537],[428,585],[308,532,491,29],[257,530,453,25]],
  window:[[980,405,1335,537],[1110,585],[1019,1255,491,29],[1019,1292,453,25]],
  left:[[157,475,307,670],[350,617],[174,294,601,27,-39,239]],
  right:[[1256,475,1416,670],[1205,618],[1272,1401,562,27,39,1333]],
  acorn:[[252,638,646,869],[440,916],[300,592,783,42],[300,592,727,35]],
  berry:[[908,638,1317,869],[1110,916],[960,1256,783,42],[960,1256,727,35]],
  'wall-left':[[238,132,540,392],[417,582],[275,497,352,51],[275,497,290,49],[275,497,232,44]],
  'wall-right':[[1014,132,1311,392],[1120,582],[1055,1274,352,51],[1055,1274,290,49],[1055,1274,232,44]]
 },
 lavender:{
  main:[[614,430,927,581],[772,617],[662,882,517,50]],
  rack:[[235,430,594,570],[415,615],[273,557,524,30],[278,557,485,30]],
  window:[[943,430,1296,570],[1125,615],[978,1255,524,30],[981,1257,485,30]],
  left:[[108,483,271,696],[320,626],[173,255,631,32,-44]],
  right:[[1269,483,1459,716],[1205,629],[1282,1377,589,32,56]],
  acorn:[[171,679,620,915],[410,958],[224,563,837,39],[224,563,786,37]],
  berry:[[922,679,1372,915],[1130,958],[977,1312,837,39],[977,1312,786,37]],
  'wall-left':[[220,128,548,411],[413,612],[270,502,391,55],[270,502,320,57],[270,502,253,49]],
  'wall-right':[[992,128,1314,411],[1117,612],[1041,1268,391,55],[1041,1268,320,57],[1041,1268,253,49]]
 },
 pearl:{
  main:[[594,426,953,573],[771,608],[644,898,502,32]],
  rack:[[269,420,570,547],[433,593],[309,537,505,28],[309,537,467,26]],
  window:[[971,420,1278,547],[1104,593],[1007,1245,505,28],[1007,1245,467,26]],
  left:[[171,523,327,693],[374,621],[197,315,640,27,-36,264]],
  right:[[1225,523,1404,693],[1178,621],[1240,1378,604,27,36,1305]],
  acorn:[[308,639,666,850],[482,899],[340,624,771,28],[340,624,731,30]],
  berry:[[889,639,1253,850],[1068,899],[935,1215,771,28],[935,1215,731,30]],
  'wall-left':[[249,110,552,398],[425,599],[295,507,372,47],[295,507,316,44],[295,507,259,44]],
  'wall-right':[[989,110,1294,398],[1108,599],[1037,1248,372,47],[1037,1248,316,44],[1037,1248,259,44]]
 }
};
export const galleryGeometry=(style,id)=>(rooms[style]||rooms.jade)[id];
// Render a crop of the same room: the displayed shelf and the saved slot
// always share coordinates, including the receding glass on the side cases.
export function caseCamera(style,k,aspect=1.5){
 if(!k)return {x:0,y:0,w:1536,h:1024};
 const [l,t,r,b]=galleryGeometry(style,k.id)[0];
 const h=Math.max((r-l+44)/aspect,(b-t)+88),w=h*aspect;
 return {x:Math.max(0,Math.min(1536-w,(l+r-w)/2)),y:Math.max(0,Math.min(1024-h,(t+b-h)/2)),w,h};
}
export function exhibitAt(style,k,items,x,y){
 if(!k)return;
 return items.find(p=>{
  if(p.caseId!==k.id)return false;
  const box=exhibitBox(style,k,p);
  return Math.abs(x-box.cx)<=box.width/2+2 && y>=box.bottom-box.height-3 && y<=box.bottom+3;
 });
}
// A corner post splits the two visible panes. Keep the saved slot order,
// but fit the silhouette inside a single pane, even for a two-slot exhibit.
function shelfSpan(k,shelf,slot,size){
 const [a,b,,,,post]=shelf;
 if(!post){
   const pitch=(b-a)/k.size;
   return [a+slot*pitch,a+(slot+size)*pitch];
 }
 const split=k.id==='left'?2:1;
 const panes=[[0,split,a,post-7],[split,k.size,post+7,b]];
 let best;
 for(const [start,end,l,r] of panes){
   const lo=Math.max(start,slot),hi=Math.min(end,slot+size);
   if(hi<=lo)continue;
   const pitch=(r-l)/(end-start);
   const span=[l+(lo-start)*pitch,l+(hi-start)*pitch];
   if(!best||span[1]-span[0]>best[1]-best[0])best=span;
 }
 return best;
}
export function exhibitBox(style,k,p){
 const shelf=galleryGeometry(style,k.id)[p.row+2], [a,b,y,height,slope=0]=shelf;
 const [left,right]=shelfSpan(k,shelf,p.slot,p.size),cx=(left+right)/2;
 const tilt=slope/(b-a);
 const width=Math.min(right-left-5,tilt?14/Math.abs(tilt):Infinity);
 return {cx,bottom:y+tilt*(cx-a),width,height,tilt};
}
export function cabinetTarget(style,k){
 const [x,y]=galleryGeometry(style,k.id)[1];
 return {x:x/1.5,y:Math.max(600,y)/1.5};
}
export function cabinetAt(style,k,x,y){
 const [l,t,r,b]=galleryGeometry(style,k.id)[0];
 return x*1.5>=l&&x*1.5<=r&&y*1.5>=t&&y*1.5<=b;
}
// Cache actual opaque bounds. Many thumbnails contain padding, long tails or
// handles. Fit to glass on both axes, align the bottom pixel with the shelf.
const bounds=new WeakMap();
export function imageContent(image){
 if(bounds.has(image))return bounds.get(image);
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
 let box=[0,0,w,h];
 try{
  const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
  const c=tmp.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
  const pixels=c.getImageData(0,0,w,h).data;
  let x0=w,x1=-1,y0=h,y1=-1;
  for(let i=0;i<w*h;i++)if(pixels[i*4+3]>48){
   const x=i%w,y=Math.floor(i/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(x1>=x0)box=[x0,y0,x1-x0+1,y1-y0+1];
 }catch{/* Browser cross-origin restrictions: the complete sprite still fits. */}
 bounds.set(image,box);return box;
}
export function exhibitRect(box,source){
 const [, ,sw,sh]=source,scale=Math.min(box.width/sw,box.height/sh);
 const w=sw*scale,h=sh*scale;
 return {x:box.cx-w/2,y:box.bottom-h,w,h};
}
export function drawCase(ctx,k,placed,images,preview,style,selected){
 const [l,t,r,b]=galleryGeometry(style,k.id)[0];
 if(selected===k.id){
   ctx.save();ctx.lineWidth=4;ctx.strokeStyle='#ffefae';ctx.shadowBlur=8;ctx.shadowColor='#76521a';
   ctx.beginPath();ctx.roundRect(l-2,t-2,r-l+4,b-t+4,18);ctx.stroke();ctx.restore();
 }
 for(const p of placed)if(p.caseId===k.id){
   const box=exhibitBox(style,k,p),image=images.get(p.id);if(!image)continue;
   const source=imageContent(image),{x,y,w,h}=exhibitRect(box,source);
   ctx.save();
   ctx.fillStyle='rgba(85,43,18,.29)';ctx.beginPath();ctx.ellipse(box.cx,box.bottom,w*.46,1.9,Math.atan(box.tilt),0,2*Math.PI);ctx.fill();
   if(p===preview){ctx.shadowBlur=9;ctx.shadowColor='#ffffa3';ctx.strokeStyle='#f9ffad';ctx.lineWidth=2;ctx.strokeRect(x-2,y-2,w+4,h+4);}
   ctx.drawImage(image,...source,x,y,w,h);
   ctx.restore();
 }
}
// Front showcases occlude a player walking behind them. Retrace their counter
// and feet rather than clipping the entire lower half of the screen.
export function maskCounter(ctx,style,k,bg){
 const [l,t,r,b]=galleryGeometry(style,k.id)[0],inset=(r-l)*.13;
 ctx.save();ctx.beginPath();ctx.moveTo(l+inset,t+2);ctx.lineTo(r-inset,t+2);
 ctx.quadraticCurveTo(r-11,t+2,r-7,t+40);
 ctx.lineTo(r-7,b-27);ctx.lineTo(r-inset,b-5);ctx.lineTo(l+inset,b-5);
 ctx.lineTo(l+7,b-27);ctx.lineTo(l+7,t+40);ctx.quadraticCurveTo(l+11,t+2,l+inset,t+2);ctx.clip();
 ctx.drawImage(bg,0,0,1536,1024);ctx.restore();
}
