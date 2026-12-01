// The dictionary's other characters use the same Taiwan Kai forms as their tracing guides.
// Compare coverage in both directions: extra ink and missing parts each matter.
const GRID=32;
function raster(strokes,bounds){
  const [left,top,right,bottom]=bounds,scale=27/Math.max(right-left,bottom-top);
  const x=p=>15.5+(p.x-(right+left)/2)*scale,y=p=>15.5+(p.y-(top+bottom)/2)*scale;
  const mask=new Uint8Array(GRID*GRID);
  for(const stroke of strokes){
    let last=stroke[0];
    for(const p of stroke){
      const dx=x(p)-x(last),dy=y(p)-y(last),steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)*1.5));
      for(let k=0;k<=steps;k++)mask[Math.round(y(last)+dy*k/steps)*GRID+Math.round(x(last)+dx*k/steps)]=1;
      last=p;
    }
  }
  return mask;
}
function distances(mask){
  const field=Uint8Array.from(mask,x=>x?0:80);
  for(let y=0;y<GRID;y++)for(let x=0;x<GRID;x++){
    const i=y*GRID+x;
    if(x)field[i]=Math.min(field[i],field[i-1]+3);
    if(y)field[i]=Math.min(field[i],field[i-GRID]+3,x?field[i-GRID-1]+4:80,x+1<GRID?field[i-GRID+1]+4:80);
  }
  for(let y=GRID-1;y>=0;y--)for(let x=GRID-1;x>=0;x--){
    const i=y*GRID+x;
    if(x+1<GRID)field[i]=Math.min(field[i],field[i+1]+3);
    if(y+1<GRID)field[i]=Math.min(field[i],field[i+GRID]+3,x?field[i+GRID-1]+4:80,x+1<GRID?field[i+GRID+1]+4:80);
  }
  return field;
}
function coverage(mask,field){
  let count=0,near=0,sum=0;
  for(let i=0;i<mask.length;i++)if(mask[i]){count++;near+=Number(field[i]<=6);sum+=field[i];}
  return {within:near/count,mean:sum/count};
}
function matchesType(stroke,type){
  const first=stroke[0],last=stroke.at(-1),dx=last.x-first.x,dy=last.y-first.y;
  const span=Math.hypot(dx,dy);let length=0,turn=0,minX=first.x,maxX=first.x,minY=first.y,maxY=first.y;
  for(let i=1;i<stroke.length;i++){
    const p=stroke[i];length+=Math.hypot(p.x-stroke[i-1].x,p.y-stroke[i-1].y);
    if(span)turn=Math.max(turn,Math.abs((p.x-first.x)*dy-(p.y-first.y)*dx)/span);
    minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
  }
  if(length<.018)return type==='4';
  const bent=turn>Math.max(.024,span*.18)||length>span*1.26;
  if(type==='5')return bent&&(maxX-first.x>.02||maxY-first.y>.025);
  if(type==='1')return dx>.014&&Math.abs(dy)<dx*.95;
  if(type==='2')return dy>.022&&Math.abs(dx)<dy*.70;
  if(type==='3')return dy>0&&dx<.018&&(-dx)>.08*dy;
  return length<.16||(dy>.01&&dx>-.045&&dy>.10*dx);
}
export function validFragmentInk(strokes){
  if(!Array.isArray(strokes)||!strokes.length||strokes.length>64)return false;
  let points=0;
  return strokes.every(s=>Array.isArray(s)&&s.length>0&&(points+=s.length)<=2000&&s.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1));
}
export function checkKaiShape(strokes,model){
  if(!model||!validFragmentInk(strokes))return false;
  const [order,ratio,encoded,peers=[]]=model;
  if(order.length!==strokes.length)return false;
  let left=1,right=0,top=1,bottom=0;
  for(const s of strokes)for(const p of s){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);}
  const w=right-left,h=bottom-top;
  if(Math.max(w,h)<.38||Math.abs((left+right)/2-.5)>.26||Math.abs((top+bottom)/2-.5)>.26)return false;
  if(Math.abs(Math.log((w+.035)/(h+.035)/(ratio/100)))>.57)return false;
  if(!strokes.every((s,i)=>matchesType(s,order[i])))return false;
  const ink=raster(strokes,[left,top,right,bottom]);
  const inkDistance=distances(ink),aspect=(w+.035)/(h+.035);
  function compare(encoded,aspect100){
    const packed=atob(encoded),shape=new Uint8Array(GRID*GRID);
    for(let i=0;i<shape.length;i++)shape[i]=(packed.charCodeAt(i>>3)>>(7-(i%8)))&1;
    const drawn=coverage(ink,distances(shape)),expected=coverage(shape,inkDistance);
    return {drawn,expected,cost:drawn.mean+expected.mean+2*Math.abs(Math.log(aspect/(aspect100/100)))};
  }
  const {drawn,expected,cost}=compare(encoded,ratio);
  if(drawn.within<.89||expected.within<.85||drawn.mean>3.3||expected.mean>4.1)return false;
  return peers.every(([otherRatio,otherMask])=>cost<=compare(otherMask,otherRatio).cost+.03);
}
