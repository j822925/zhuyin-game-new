// Keep moving controls responsive on 60/90/120/144 Hz screens. Schedule against
// elapsed time, not the number of callbacks (90 Hz must not be capped at 45).
export function islandFrameClock(){
 let due=0,previous=null,interval=0;
 return (now,rate)=>{
  const step=1000/rate;
  if(step<interval||previous===null||now-previous>250)due=now;
  interval=step;
  if(now+.5<due)return 0;
  due=Math.max(now,due+step);
  const elapsed=previous===null?step:now-previous;
  previous=now;
  // Never make up a background tab's missed movement in a single step.
  const limit=rate>=60?.035:Math.min(.1,1.5/rate);
  return Math.min(limit,Math.max(0,elapsed/1000));
 };
}

// Setting hidden and data attributes to their existing value still notifies
// MutationObservers and can invalidate styles throughout the island.
export function hideIf(node,hidden){
 const next=!!hidden;
 if(node.hidden!==next)node.hidden=next;
 return next;
}
export function updateData(node,key,value){
 const next=String(value);
 if(node.dataset[key]!==next)node.dataset[key]=next;
}
