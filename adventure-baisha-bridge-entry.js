import {islandMapPoint,islandMapScale} from './data/island-map-space.js';
import {bridgeFoot} from './adventure-baisha-bridge-guard.js';
import {BRIDGE_END,BRIDGE_RETURN} from './adventure-chapter-model.js';

const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
export function bridgeSignPosition(end,span,w,h){
 // Attach the sign to the last span. Keep the touch target clear of the HUD.
 if(w<1||h<1||Math.max(end.x,span.x)<0||Math.min(end.x,span.x)>w||Math.max(end.y,span.y)<0||Math.min(end.y,span.y)>h)return null;
 return {x:clamp(span.x*.64+end.x*.36,66,w-66),y:clamp(span.y*.64+end.y*.36+24,w<540?127:102,h-78)};
}
export function bridgeLandingHit(at,scale){
 const r=clamp(26/Math.max(.01,scale),62,125);
 return Math.hypot(at.x-BRIDGE_END.x,at.y-BRIDGE_END.y)<=r;
}

// The district door is on the tower side of the path. The right sign leads
// only to the first span, so both routes use the regular collision checks.
const tower=islandMapPoint(1175,149),deck=islandMapPoint(1220,127);
const onSpan=s=>s.player.x>1197*islandMapScale;
const crown='<path d="m3 6 4.5 4L12 4l4.5 6L21 6l-2 11H5z" fill="currentColor"/><path d="M6 20h12"/>';
const bridge='<path d="M2 14Q12 5 22 14M2 17Q12 8 22 17M5 6v13M19 6v13M12 11v3M2 21h20"/>';
function direction(stage,label,way,art,run){
 const b=document.createElement('button');
 b.type='button';b.hidden=true;b.className='exploration-pin bs-crossing';
 b.dataset.branch=way;b.setAttribute('aria-label',label);
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>';
 b.append(document.createTextNode(label));b.onclick=()=>{if(!b.hidden)run();};stage.append(b);
 return b;
}
export function approachSigns(s){
 if(!s?.player||s.camera.scale<.32||s.width<260||s.height<145)return null;
 if(Math.hypot(tower.x-s.player.x,tower.y-s.player.y)>islandMapScale*115||onSpan(s))return null;
 const a=s.toScreen(tower.x,tower.y),b=s.toScreen(deck.x,deck.y);
 if(a.x<0||a.y<0||b.x>s.width||b.y>s.height-12)return null;
 const right=clamp(b.x,204,s.width-55);
 return {left:{x:clamp(a.x-74,74,right-130),y:clamp(a.y,50,s.height-56)},
  right:{x:right,y:clamp(b.y,50,s.height-56)}};
}
function mountDirections(stage,current,actions){
 const visit=()=>{if(current())actions.visit();};
 const cross=()=>{
  const s=current();if(!s?.player)return;
  actions.cross(onSpan(s)?{...bridgeFoot}:{...deck});
 };
 const left=direction(stage,'找星翼女帝','queen',crown,visit);
 const right=direction(stage,'過橋','bridge',bridge,cross);
 function position(s){
  const signs=approachSigns(s);
  stage.toggleAttribute('data-bridge-fork',!!signs);
  left.hidden=right.hidden=!signs;
  if(!signs)return;
  for(const [node,pt] of [[left,signs.left],[right,signs.right]]){
   node.style.left=pt.x+'px';node.style.top=pt.y+'px';
  }
 }
 return {position,tap(point){
  // Split the former 90 x 96 door hit box before the island's generic
  // destination pick. Tapping the painted bridge must never select the door.
  const x=point.x/islandMapScale,y=point.y/islandMapScale;
  if(y>163||y<115||x<1161||x>1212)return false;
  if(x<=1177&&y>=135){visit();return true;}
  if(x>1177){cross();return true;}
  return false;
 }};
}

export function mountBridgeEntry(stage,scene,allowed,enter){
 const sign=document.createElement('button');sign.type='button';sign.className='exploration-pin baisha-bridge-sign';
 sign.setAttribute('aria-label','前往月沙島');sign.textContent='前往月沙島 ↗';sign.hidden=true;stage.append(sign);
 function current(){const s=scene();return s?.area==='island'&&allowed()?s:null;}
 let fork=null;
 function near(s){return !!s.player&&Math.hypot(s.player.x-BRIDGE_END.x,s.player.y-BRIDGE_END.y)<=95;}
 function position(){
  const s=current(),pos=s&&near(s)&&bridgeSignPosition(s.toScreen(BRIDGE_END.x,BRIDGE_END.y),s.toScreen(BRIDGE_RETURN.x,BRIDGE_RETURN.y),s.width,s.height);
  fork?.position(s);
  sign.hidden=!pos;if(pos){sign.style.left=pos.x+'px';sign.style.top=pos.y+'px';}
 }
 sign.onclick=()=>{const s=current();if(s&&near(s)&&!sign.hidden)enter();};
 return {position,
  directions(actions){fork??=mountDirections(stage,current,actions);},
  tap(at){
   const s=current();if(!s)return false;
   if(fork?.tap(at))return true;
   if(!near(s)||!bridgeLandingHit(at,s.camera.scale))return false;
   enter();return true;
  }
 };
}
