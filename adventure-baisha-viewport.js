const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// Coordinates remain in painted map pixels. At 100% the short screen axis may
// see only part of the painting. The camera can reach both ends of that axis.
export function initialMapZoom(w,h,artW,artH,desired){
 const x=w/artW,y=h/artH;
 return clamp(desired*Math.min(x,y)/Math.max(x,y),1,4);
}
export function paintedView(w,h,artW,artH,zoom,x,y,anchorY=.5){
 const scale=Math.max(w/artW,h/artH)*Math.max(1,zoom);
 return {scale,left:clamp(x-w/(2*scale),0,artW-w/scale),top:clamp(y-h*anchorY/scale,0,artH-h/scale)};
}

// On a wide screen a square field only shows a shallow strip. Frame the
// approach so the enemy and the child can both be seen before they meet.
export function missionFraming(w,h,artW,artH,zoom,nominalHeight,footY,foeY){
 const base=Math.max(w/artW,h/artH),span=h/(base*zoom);
 const actor=Math.min(nominalHeight,.145*h/base,.21*w/base);
 const anchor=Number.isFinite(foeY)?clamp((footY-foeY+actor*1.62)/span+.09,.64,.92):.74;
 return {actor,anchor};
}
