import {MINIONS} from './data/adventure-zones.js';
import {summons,waveHP} from './adventure-baisha-encounter.js';

// All six footprints are in the same coordinate system as the battle canvas.
// On a phone the keyboard may take the right half or the bottom of the screen.
export function waveLayout(w,h,card){
 const beside=w-card.right<75&&card.left>=205;
 const above=!beside&&(card.top>=Math.min(h*.4,205)||card.left<115&&w-card.right<115);
 const bottom=above?card.top:h;
 const width=beside?card.left:w;
 const left=above||beside?width/2:card.left;
 const right=above||beside?width/2:w-card.right;
 const lane=Math.min(left,right),stacked=lane<bottom*.47;
 const size=Math.max(16,Math.min(lane*(stacked?.69:.45),bottom*(stacked?.245:.36),198));
 const rows=stacked?[.65,.36,.93]:[.72,.50,.92];
 const line=(n,flip)=>rows.slice(0,n).map((row,i)=>{
  const x=lane*(i===0?(stacked?.59:.72):(stacked?.405:.29));
  const y=n===1?bottom*.73:Math.min(bottom-15,bottom*row);
  return {x:flip?width-x:x,y,size};
 });
 return {line,above,bottom,boss:{x:lane*.51,y:bottom*.79,size:Math.min(lane*.8,bottom*.68,300)}};
}
export function setupWave(body,b,slot,hero,team,portrait,summoning){
 const rows=[];
 body.dataset.wave='true';body.dataset.target=slot;
 for(let i=0;i<3;i++){
  if(!b.wave[i])continue;
  const art=summons[b.id][i],name=MINIONS[art].name;
  const img=new Image();img.className='bs-wave-mob';img.src='assets/expedition/minions-'+art+'.webp';
  img.dataset.mob=art;img.dataset.slot=i;img.alt=name;
  const label=document.createElement('span');label.className='bs-mob-life';
  label.setAttribute('aria-label',name+'，生命 '+b.wave[i]+'／'+waveHP(b.id));
  label.textContent=(i===slot?'◆ ':'')+'♥ '+b.wave[i];
  label.toggleAttribute('data-current',i===slot);body.append(img,label);
  rows.push({img,label,i});
 }
 const party=[hero,...team?.querySelectorAll('.party-fighter')||[]];
 portrait.hidden=!summoning;
 function put(node,p,centre){
  Object.assign(node.style,{left:(centre?p.x:p.x-p.size/2)+'px',top:(centre?p.y:p.y-p.size)+'px',width:p.size+'px',height:p.size+'px'});
 }
 function fit(w,h,card){
  const {line,above,bottom,boss}=waveLayout(w,h,card),foes=line(3,false),friends=line(party.length,true);
  body.toggleAttribute('data-top-stage',above);
  body.style.setProperty('--baisha-stage-height',bottom+'px');
  put(portrait,boss,false);
  for(const {img,label,i} of rows){
   const p=foes[i];put(img,p,false);
   label.style.left=p.x+'px';label.style.top=Math.min(bottom-13,p.y)+'px';
  }
  party.forEach((node,i)=>put(node,friends[i],true));
 }
 return {fit};
}
