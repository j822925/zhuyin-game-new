function polygon(c,points,fill,stroke){
 c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();
 if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}
}
function plank(c,x,y,w,depth,color){
 polygon(c,[[x,y],[x+w,y],[x+w+11,y-depth],[x+11,y-depth]],color,'#63503c');
 c.fillStyle='#76523d';c.fillRect(x,y,w,4);
}
export function caseHeight(k){return k.id==='rack'?122:k.id==='window'?125:k.id==='main'?106:86;}
export function drawCase(c,k,placements,images,ghost){
 const h=caseHeight(k),x=k.x-k.w/2,y=k.y,w=k.w,d=18;
 c.save();c.lineWidth=1.25;
 const shadow=c.createRadialGradient(k.x,y+2,1,k.x,y+3,w*.62);
 shadow.addColorStop(0,'#46331763');shadow.addColorStop(1,'#46331700');
 c.save();c.translate(0,y*.68);c.scale(1,.32);c.fillStyle=shadow;c.fillRect(x-32,y-75,w+68,155);c.restore();
 const rack=k.id==='rack',baseH=rack?12:Math.round(h*.38),tip=y-h;
 const wood=c.createLinearGradient(x,y,x+w,y);wood.addColorStop(0,rack?'#73432d':'#73685d');wood.addColorStop(.5,rack?'#bd8750':'#c5b6a3');wood.addColorStop(1,rack?'#80523d':'#9c9080');
 c.fillStyle=wood;c.fillRect(x,y-baseH,w,baseH);
 polygon(c,[[x+w,y],[x+w+11,y-d],[x+w+11,y-d-baseH],[x+w,y-baseH]],rack?'#653b27':'#796e63','#61554d');
 plank(c,x,y-baseH,w,d,rack?'#b48458':'#285b4d');
 if(rack){c.fillStyle='#795337';c.fillRect(x+8,tip,8,h);c.fillRect(x+w-6,tip,8,h);}
 else{c.fillStyle='rgba(189,235,221,.1)';c.fillRect(x+10,tip-d,w,h-baseH);}
 for(let row=k.rows-1;row>=0;row--){
  const floor=y-baseH-row*(k.rows===1?0:39);
  if(row||rack)plank(c,x,floor,w,d,rack?'#b58a58':'#367163');
  for(const p of placements.filter(p=>p.caseId===k.id&&p.row===row)){
   const img=images.get(p.id);if(!img)continue;
   const cx=x+8+(p.slot+p.size/2)*(w-16)/k.size,iw=Math.min(p.size*(w-16)/k.size-4,k.rows===1?h*.56:42);
   c.save();c.globalAlpha=p===ghost ? .72 : 1;
   c.drawImage(img,cx-iw/2,floor-iw-6,iw,iw);c.restore();
  }
 }
 if(!rack){
  c.strokeStyle='#beded0';c.lineWidth=1.5;c.strokeRect(x,tip,w,h-baseH);
  polygon(c,[[x,tip],[x+11,tip-d],[x+w+11,tip-d],[x+w,tip]],'rgba(211,248,237,.15)','#def9eb');
  polygon(c,[[x+w,tip],[x+w+11,tip-d],[x+w+11,y-baseH-d],[x+w,y-baseH]],'rgba(146,202,194,.15)','#a4c9bb');
  c.fillStyle='#f7d69c';for(const at of [x+7,x+w-10]){c.fillRect(at,tip-2,4,4);}
  polygon(c,[[x+8,tip+2],[x+17,tip+2],[x+6,y-baseH-3],[x+4,y-baseH-3]],'#fffffc23');
 }
 c.restore();
}
