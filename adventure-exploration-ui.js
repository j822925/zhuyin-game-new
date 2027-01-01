import {hideIf,updateData} from './adventure-frames.js';
import {PAINTED_ISLAND} from './adventure-island-pilot.js';
import {STUDY_BEASTS,beastPosition} from './adventure-island-actors.js';
import {DESTINATIONS,GROVE_ENTRY,GROVE_EXIT,modeIcon,destinationOpen} from './adventure-exploration-model.js';
import {SHIP_STOP,districtGates,atDistrictGate} from './adventure-exits.js';
import {zoneById} from './data/adventure-zones.js';
import {markWaypoint} from './adventure-wayfinding.js';
import {islandMapScale} from './data/island-map-space.js';

// The sail and the wooden jetty are both visible targets on the 1536 × 1024 painting.
export function hitsPierArt(point){
 const x=point.x/islandMapScale,y=point.y/islandMapScale;
 return (x>=390&&x<=477&&y>=826&&y<=921)||(x>=469&&x<=522&&y>=832&&y<=900);
}
export function createExplorationUI(api){
 const stage=document.getElementById('map-stage'),buttons=[];
 let offer=null,selectedGate=null;
 const invitation=document.createElement('aside');invitation.id='island-invitation';invitation.hidden=true;invitation.setAttribute('aria-label','附近地點');invitation.innerHTML='<button class="invitation-close" aria-label="略過這個地點">✕</button><strong class="invitation-title"></strong><p class="invitation-info" aria-live="polite"></p><small class="invitation-note">可以繼續走，想去再進入</small><button class="invitation-enter primary">🚪 進入</button>';stage.append(invitation);
 const boats=PAINTED_ISLAND&&globalThis.IslandHarbor;
 const pier=boats&&SHIP_STOP;
 const atPier=s=>!!pier&&s?.area==='island'&&Math.hypot(s.player.x-pier.x,s.player.y-pier.y)<=pier.radius;
 function canBoard(){return offer?.id===pier?.id&&atPier(api.scene())&&!api.blocked();}
 function showRoutes(){
  const routes=document.createElement('div');routes.className='pier-routes';
  const add=(label,workshop)=>{
   const b=document.createElement('button');b.type='button';b.className=workshop?'quiet':'primary';b.textContent=label;
   b.onclick=()=>{
    if(!canBoard())return;
    api.stop();
    void boats.board(b,canBoard,workshop);
   };
   routes.append(b);
  };
  if(boats.play)add('⛵ 星砂方塊島',false);
  if(boats.studio)add('🧱 方塊工坊',true);
  invitation.append(routes);
 }
 function clearGateName(){if(selectedGate)delete selectedGate.dataset.waySelected;selectedGate=null;}
 function hideOffer(){clearGateName();offer=null;invitation.hidden=true;invitation.querySelector('.pier-routes')?.remove();}
 function selectDestination(id){
  const s=api.scene();
  if(s?.area!=='island'||api.blocked())return;
  const gate=districtGates.get(id);
  if(PAINTED_ISLAND){api.stop();hideOffer();selectedGate=document.getElementById('world-'+id);if(selectedGate)selectedGate.dataset.waySelected='true';}
  const dock=id===pier?.id;
  if(dock?atPier(s):!gate||atDistrictGate(s.player,gate)){offerDestination(id);return;}
  const target=dock?{x:pier.x,y:pier.y}:gate.approach;
  if(!api.walkTo(target,()=>offerDestination(id))){clearGateName();api.toast('從這裡走不到門口，先回到小路吧。');}
 }
 function offerDestination(id,nearby=false){
  const d=DESTINATIONS.find(d=>d.id===id),s=api.scene(),gate=districtGates.get(id);
  if(!d||s?.area!=='island'||api.blocked()||nearby&&offer&&!offer.nearby)return;
  const dock=id===pier?.id;
  if((dock&&!atPier(s))||(gate&&!atDistrictGate(s.player,gate)))return;
  if(dock&&offer?.id===id)return; // Arrival and proximity may fire on consecutive frames.
  invitation.querySelector('.pier-routes')?.remove();
  invitation.toggleAttribute('data-pier',dock);
  clearGateName();offer={id,nearby};invitation.hidden=false;invitation.dataset.destination=id;invitation.querySelector('strong').textContent=d.icon+' '+d.name;
  const z=d.zone&&zoneById(d.zone),level=api.state().expedition.level;let info=z?`建議 Lv.${z.level}–${z.maxLevel}　你是 Lv.${level}`:d.kind==='shop'?destinationOpen(api.state(),id)?'店門開著，歡迎來逛逛！':`首次開放 ✦ ${d.price} 星幣`:d.kind==='visits'?'搭船拜訪同班同學；島主不在也能參觀。':'沿著小路，回到星光林地。';
  if(z&&level+2<z.level)info+='　⚠ 敵人很強；不點怪就能安心散步。';invitation.querySelector('p').textContent=info;const enter=invitation.querySelector('.invitation-enter');enter.disabled=!d.ready;enter.textContent=d.kind==='route'?'🌲 前往':d.kind==='visits'?'⛵ 搭船':'🚪 進入';enter.setAttribute('aria-label','進入'+d.name);
  if(typeof __BAISHA_BUILD__!=='undefined'&&__BAISHA_BUILD__&&d.zone==='bridge'){
   invitation.querySelector('strong').textContent='星翼女帝';
   enter.textContent='進去找女帝';enter.setAttribute('aria-label','進去找女帝');
  }
  if(dock){
   invitation.querySelector('strong').textContent='碼頭';
   enter.textContent='⛵ 搭船訪友';enter.setAttribute('aria-label','搭船拜訪同學');
   showRoutes();
  }
 }
 invitation.querySelector('.invitation-close').onclick=hideOffer;
 invitation.querySelector('.invitation-enter').onclick=()=>{
  if(!offer||api.blocked())return;
  if(offer.id===pier?.id){
   if(canBoard())showHarbor();else hideOffer();
   return;
  }
  const id=offer.id;hideOffer();api.enter(id);
 };
 function button(id,label,icon,action){const b=document.createElement('button');b.id=id;b.className='exploration-pin';b.setAttribute('aria-label',label);b.innerHTML=icon;b.hidden=true;b.onclick=()=>{if(!api.blocked())action();};stage.append(b);buttons.push(b);return b;}
 const back=button('grove-return','走到路口回暖陽村','🏡 <small>回暖陽村</small>',()=>api.enter('village'));
 const onward=button('grove-world','走到森林盡頭前往探險島地圖','🗺️ <small>探險島地圖</small>',()=>api.enter('island'));
 markWaypoint(back,'暖陽村','out');markWaypoint(onward,'西嶼大地圖');
 const nodes=DESTINATIONS.map(d=>{
  const b=button('world-'+d.id,d.name,PAINTED_ISLAND?'':d.icon+'<small>'+d.name+'</small>',()=>selectDestination(d.id));
  if(pier?.id===d.id)b.setAttribute('aria-label','碼頭');
  markWaypoint(b,pier?.id===d.id?'碼頭':d.name,'map');
  if(PAINTED_ISLAND){
   b.classList.add('painted-gate');b.title=pier?.id===d.id?'碼頭':d.name;
   if(typeof __BAISHA_BUILD__!=='undefined'&&__BAISHA_BUILD__&&d.zone==='bridge'){
    b.title='找星翼女帝';b.dataset.wayName=b.title;b.setAttribute('aria-label',b.title);
   }
   const step=document.createElement('span');step.className='gate-marker';step.ariaHidden='true';step.textContent='⌃';
   const name=document.createElement('small');name.textContent=b.title;b.append(step,name);
  }return b;
 });
 const challenges=(PAINTED_ISLAND?STUDY_BEASTS:[]).map(beast=>button('challenge-'+beast.id,'挑戰'+beast.name,'⚔',()=>api.study(beast)));
 const enemies=Array.from({length:3},(_,i)=>button('encounter-'+i,'森林小怪','⚔',()=>api.battle(api.scene().encounters[i])));
 const harbor=document.createElement('dialog');harbor.id='island-harbor';harbor.setAttribute('aria-label','搭船拜訪注音島');harbor.innerHTML='<button class="close" aria-label="離開碼頭">✕</button><div class="harbor-boat">⛵</div><h2>搭船拜訪注音島</h2><p>航線準備中</p><p class="muted">之後從這裡出發，拜訪班上朋友的小屋。</p><button class="quiet" id="harbor-back">↩ 回島上</button>';document.body.append(harbor);harbor.querySelectorAll('button').forEach(b=>b.onclick=()=>harbor.close());
 if(PAINTED_ISLAND)for(const b of [...challenges,...enemies])b.classList.add('near-challenge');
 function showHarbor(){hideOffer();api.stop();void api.visits();}
 const bar=document.querySelector('.topbar');let safeTop=60;
 function measureBar(){safeTop=Math.max(48,(bar?.getBoundingClientRect().bottom||0)-stage.getBoundingClientRect().top+32);}
 const layoutObserver=new ResizeObserver(measureBar);layoutObserver.observe(stage);if(bar)layoutObserver.observe(bar);
 function pin(b,p,visible,edge=false){
  if(!visible||api.blocked()){hideIf(b,true);return;}
  const s=api.scene(),at=s.toScreen(p.x,p.y),w=s.width,h=s.height;
  if(hideIf(b,!edge&&(at.x<45||at.x>w-45||at.y<150||at.y>h-100)))return;
  const top=Math.min(safeTop,h*.42),bottom=Math.max(top,h-Math.min(145,h*.20));
  b.style.left=(edge?Math.max(48,Math.min(w-48,at.x)):at.x)+'px';
  b.style.top=(edge?Math.max(top,Math.min(bottom,at.y)):at.y)+'px';
  updateData(b,'offscreen',edge&&(at.x<48||at.x>w-48||at.y<top||at.y>bottom));
 }
 function position(){const s=api.scene();if(!s)return;if(stage.scrollLeft||stage.scrollTop){stage.scrollLeft=0;stage.scrollTop=0;}
  if(offer){
   const d=DESTINATIONS.find(d=>d.id===offer.id),gate=districtGates.get(d.id);
   const walkedAway=d.id===pier?.id?!atPier(s):gate?!atDistrictGate(s.player,gate):offer.nearby&&Math.hypot(s.player.x-d.entry.x,s.player.y-d.entry.y)>160;
   if(s.area!=='island'||api.blocked()||walkedAway)hideOffer();
  }
  pin(back,GROVE_ENTRY,s.area==='grove',true);pin(onward,GROVE_EXIT,s.area==='grove',true);if(!PAINTED_ISLAND){DESTINATIONS.forEach((d,i)=>{pin(nodes[i],{x:d.x,y:d.y+22},s.area==='island');const locked=d.kind==='shop'&&!destinationOpen(api.state(),d.id);updateData(nodes[i],'locked',locked);const html=`${d.icon}<small>${d.name}${locked?` · 🔒 ${d.price}`:d.ready?'':' · ⋯'}</small>`;if(nodes[i].dataset.label!==html){nodes[i].dataset.label=html;nodes[i].innerHTML=html;}});
  enemies.forEach((b,i)=>{const m=s.encounters?.[i];if(!m){hideIf(b,true);return;}const p=s.toScreen(m.x,m.y);pin(b,{x:m.x,y:m.y-118},s.area==='grove'&&m.visible&&p.x>50&&p.x<s.width-50&&p.y>240&&p.y<s.height-60);const label='挑戰'+m.name;if(b.getAttribute('aria-label')!==label){b.setAttribute('aria-label',label);b.innerHTML=modeIcon(m.mode)+' <small>挑戰</small>';}});
   return;
  }
  const active=s.area==='island'&&!api.blocked();
  DESTINATIONS.forEach((d,i)=>{
   const node=nodes[i];
   if(!active){hideIf(node,true);return;}
   // Leave the player's landing spot visible, including at full-map zoom.
   const marker=d.id===pier?.id?d:d.threshold||d.entry,pt=s.toScreen(marker.x,marker.y);
   if(hideIf(node,pt.x<0||pt.y<0||pt.x>s.width||pt.y>s.height))return;
   const gate=districtGates.get(d.id);
   updateData(node,'near',gate?atDistrictGate(s.player,gate):Math.hypot(s.player.x-d.entry.x,s.player.y-d.entry.y)<190);
   const size=Math.max(36,Math.min(48,72*s.camera.scale));
   node.style.width=size+'px';node.style.height=size+'px';
   node.style.left=pt.x+'px';node.style.top=pt.y+'px';
  });
  function overhead(button,actor,height,available){
   const visible=available&&Math.hypot(actor.x-s.player.x,actor.y-s.player.y)<=145;
   if(!visible){hideIf(button,true);return;}
   const pt=s.toScreen(actor.x,actor.y-height);
   if(hideIf(button,pt.x<18||pt.x>s.width-18||pt.y<38||pt.y>s.height))return;
   button.style.left=pt.x+'px';button.style.top=pt.y+'px';
  }
  const t=s.reduced.matches?0:performance.now()/1000;
  challenges.forEach((button,i)=>{
   if(!active){hideIf(button,true);return;}
   const beast=STUDY_BEASTS[i];
   overhead(button,beastPosition(beast,t),94,active&&!s.studyBeastCooldown?.has(beast.id));
  });
  enemies.forEach((button,i)=>{
   const actor=s.encounters?.[i];if(!actor){hideIf(button,true);return;}
   const label='挑戰'+actor.name;if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
   overhead(button,actor,actor.level===2?128:104,s.area==='grove'&&actor.visible&&!api.blocked());
  });
 }
 return {position,selectDestination,offerDestination,hideOffer,openDestination:id=>{const d=DESTINATIONS.find(d=>d.id===id);if(d?.kind==='shop')api.shop(id);else if(d?.kind==='adventure')api.expedition(d.zone,{approved:true});else if(d?.kind==='visits')showHarbor();},close:()=>{hideOffer();harbor.close();},get busy(){return harbor.open;}};
}
