import {islandMapPoint} from './data/island-map-space.js';

// Approach from the two star pillars. The Empress's own entrance is west
// of this bend, at (1175,149), and must still be reachable to borrow a lamp.
export const bridgeFoot=islandMapPoint(1185,157);
export const stagFoot=islandMapPoint(1204,130);
const edge=islandMapPoint(1198,159),west=islandMapPoint(1178,187);
const doorway=islandMapPoint(1181,154);
export function bridgeBlocked(c,before,after,goal){
 if(c.bridgeReady||c.phase==='clear'||c.island!=='xiyu')return false;
 if(after.x<west.x||after.y>west.y)return false;
 // Without the lamp there is still room to visit the Empress's doorway.
 // With the lamp, stop on the approach, before the first plank.
 const visiting=goal&&Math.hypot(goal.x-doorway.x,goal.y-doorway.y)<10;
 const approaching=c.phase==='star'&&!visiting&&after.y<=edge.y&&after.y<before.y;
 const crossing=after.x>=edge.x&&after.x>before.x;
 return approaching||crossing;
}

// Project the stag's feet onto the same painted map and camera as the player.
// Begin counting the reveal only once its art has actually loaded.
export function guardScene(body,scene,opponent,proceed){
 const stag=document.createElement('img');
 stag.className='post-bridge-stag';stag.alt=opponent.name+'擋住了橋頭';
 let timer,live=true;
 const place=()=>{
  const rect=scene?.canvas?.getBoundingClientRect();
  const point=scene?.toScreen(stagFoot.x,stagFoot.y);
  const x=rect&&point?rect.left+point.x:innerWidth*.55;
  const y=rect&&point?rect.top+point.y:innerHeight*.52;
  const size=Math.min(Math.max(116,222*(scene?.camera.scale||1)),innerHeight*.44,innerWidth*.5,Math.max(80,y-6));
  Object.assign(stag.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
 };
 const advance=()=>{if(live&&body.isConnected)proceed();};
 const ready=()=>{
  if(!live)return;
  place();stag.dataset.ready='true';timer=setTimeout(advance,2000);
 };
 stag.onload=ready;
 stag.onerror=()=>{stag.hidden=true;ready();};
 stag.src=opponent.image;
 place();body.append(stag);
 window.addEventListener('resize',place);
 return ()=>{live=false;clearTimeout(timer);stag.onload=stag.onerror=null;window.removeEventListener('resize',place);};
}
