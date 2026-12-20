// Only the six farm plots and their owner are used by learning pages. Do not
// deserialize the rest of the world through a potentially older asset catalog.
export function farmSnapshot(raw,crops){
 const farmUnlocked=raw?.farmUnlocked===true;
 const learningOwner=typeof raw?.learningOwner==='string'&&raw.learningOwner.length<200?raw.learningOwner:null;
 const plots=Array(6).fill(null);
 if(farmUnlocked)for(let i=0;i<plots.length;i++){
  const plot=raw.plots?.[i];
  if(!plot||!Object.hasOwn(crops,plot.crop))continue;
  const watered=plot.watered===true||(Number.isFinite(plot.readyAt)&&plot.readyAt>0);
  plots[i]={
   crop:plot.crop,plantId:typeof plot.plantId==='string'&&plot.plantId?plot.plantId:crypto.randomUUID(),
   watered,ready:watered&&plot.ready===true,...(plot.growthSeen===true?{growthSeen:true}:{})
  };
 }
 return {farmUnlocked,learningOwner,plots};
}
