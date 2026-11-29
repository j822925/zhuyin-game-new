import {PAINTED_ISLAND} from './adventure-island-pilot.js';
// Screen-space bounds: never inherit the cropped, cover-sized world rectangle.
export function battleStageLayout(width,height,panelTop,headerBottom,panel){
 if(PAINTED_ISLAND&&panel){
  const margin=12, left=panel.left-margin, right=width-panel.right-margin;
  // Tall keyboards leave two usable wings. On a short phone the keyboard
  // docks to the right and both fighters share the open ground on its left.
  const wings=Math.min(left,right)>=110;
  const beside=right<48&&left>=185;
  if(wings||beside){
   const top=headerBottom+margin;
   const foeFoot=Math.max(top+40, height*.63),heroFoot=Math.max(foeFoot+16,height*.82);
   const foeLane=wings?left:left*.50,heroLane=wings?right:left*.50;
   const foeSize=Math.min(foeLane-margin,foeFoot-top,height*.34,310);
   const heroSize=Math.min(heroLane-margin,heroFoot-top,height*.29,222);
   const foeCentre=wings?left*.54:foeLane*.53;
   const heroCentre=wings?width-right*.54:left-heroLane*.53;
   return {foe:{x:foeCentre-foeSize/2,y:foeFoot-foeSize,width:foeSize,height:foeSize},
    player:{x:heroCentre,y:heroFoot,width:heroSize,height:heroSize}};
  }
 }
 const top=Math.max(12,headerBottom+12),bottom=Math.max(top+16,Math.min(height-12,panelTop-14));
 const available=Math.max(16,bottom-top),foeHeight=Math.min(460,available),foeWidth=Math.min(width*.42,foeHeight*1.5);
 if(PAINTED_ISLAND){
  const farFoot=bottom-available*.25;
  const farHeight=Math.min(350,farFoot-top),farWidth=Math.min(width*.41,farHeight*1.45);
  const nearSize=Math.min(215,available*.68,width*.33);
  return {foe:{x:width*.28-farWidth/2,y:farFoot-farHeight,width:farWidth,height:farHeight},player:{x:width*.73,y:bottom,width:nearSize,height:nearSize}};
 }
 const playerHeight=Math.min(210,available*.9),playerWidth=playerHeight;
 return {foe:{x:width*.71-foeWidth/2,y:bottom-foeHeight,width:foeWidth,height:foeHeight},player:{x:width*.27,y:bottom,width:playerWidth,height:playerHeight}};
}

// The same apparent body height is used on the bridge, in conversation and in combat.
export const empressHeight=(width,height)=>Math.min(310,height*.30,width*.36);
export function empressBattleLayout(width,height,panel,headerBottom,beast=false){
 const wide=width>height;
 const lane=wide?Math.max(1,panel.left-10):width;
 const top=headerBottom+8,bottom=wide?height-8:panel.top-8;
 // The guardian animation adds 40px vertically and 80px horizontally for motion.
 // The field atlas has 431 painted rows in a 448px frame. Match visible ink.
 const artHeight=beast?512:494,desired=empressHeight(width,height)*431/448;
 const canvasRatio=592/(artHeight+40);
 const bodyBox=Math.max(1,Math.min(desired*(artHeight+40)/artHeight,(lane*.62-8)/canvasRatio,bottom-top-12));
 const foeWidth=bodyBox*canvasRatio,foeFoot=Math.min(bottom-8,Math.max(top+bodyBox,height*.60));
 const foeX=Math.max(4,(lane*.60-foeWidth)/2);
 const heroSize=Math.max(1,Math.min(214,height*.22,lane*.34,bottom-top));
 const heroFoot=Math.min(bottom,Math.max(top+heroSize,foeFoot+20,height*.81));
 return {foe:{x:foeX,y:foeFoot-bodyBox,width:foeWidth,height:bodyBox},
  player:{x:lane*.80,y:heroFoot,width:heroSize,height:heroSize}};
}
