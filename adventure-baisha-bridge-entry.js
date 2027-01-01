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
export function mountBridgeEntry(stage,scene,allowed,enter){
 const sign=document.createElement('button');sign.type='button';sign.className='exploration-pin baisha-bridge-sign';
 sign.setAttribute('aria-label','前往月沙島');sign.textContent='前往月沙島 ↗';sign.hidden=true;stage.append(sign);
 function current(){const s=scene();return s?.area==='island'&&allowed()?s:null;}
 function near(s){return !!s.player&&Math.hypot(s.player.x-BRIDGE_END.x,s.player.y-BRIDGE_END.y)<=95;}
 function position(){
  const s=current(),pos=s&&near(s)&&bridgeSignPosition(s.toScreen(BRIDGE_END.x,BRIDGE_END.y),s.toScreen(BRIDGE_RETURN.x,BRIDGE_RETURN.y),s.width,s.height);
  sign.hidden=!pos;if(pos){sign.style.left=pos.x+'px';sign.style.top=pos.y+'px';}
 }
 sign.onclick=()=>{const s=current();if(s&&near(s)&&!sign.hidden)enter();};
 return {position,tap(at){const s=current();if(!s||!near(s)||!bridgeLandingHit(at,s.camera.scale))return false;enter();return true;}};
}
