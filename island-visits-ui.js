import {speakDialogue,stopDialogueVoice} from './adventure-dialogue-voice.js';
import {furnitureFor} from './data/home-furniture.js';
import {drawItemPicture} from './adventure-item-picture.js';
import {ForestScene} from './adventure-art.js';
import {freshState,FURNITURE,layoutFor,isInterior,roomWalkable,walkable,findPath,equippedOutfit} from './adventure-model.js';
import {ensureHomeArt,furnitureArtKeys} from './adventure-home-art.js';
import {ensureWallpapers,WALLPAPERS} from './adventure-wallpaper.js';
import {ensureWardrobeArt} from './adventure-wardrobe-art.js';
import {ensureBathroom} from './adventure-bathroom.js';
import {preparePieces} from './home-piece-art.js';
import {homeHeight,nearbyFloor} from './home-floor-space.js';
import {ensureRoomShell} from './home-room-shells.js';
import {canonicalMountedPosition,spatialFloorValid} from './home-spatial-model.js';
import {wallSide,wallPosition,wallPlacementValid} from './data/home-wall-furniture.js';
import {attachedPosition} from './furniture-surfaces.js';
import {decodeHomeSurfaceState} from './home-surface-storage.js';
import {ensureClothingArt,drawClothing} from './adventure-clothing.js';
import {loadWalker,drawWalker} from './adventure-characters.js';
import {companionById,companionReady} from './adventure-companions-model.js';
import {createJoystick} from './adventure-joystick.js';
import {inventoryItems} from './adventure-trade-inventory.js';
import {VISIT_LAYOUTS,giftBlocked} from './island-visits-model.js';
import catalog from './data/island-gift-catalog.json' with {type:'json'};
import {openVisitPeer} from './island-visits-peer.js';
import {SOCIAL_ACTIONS,createSocialSession,canPair,socialPlacement} from './social-motion-model.js';
import {ensureSocialArt,drawSocialMotion} from './social-motion-art.js';
import {markWaypoint} from './adventure-wayfinding.js';
import {roomShellDoorGeometry} from './home-room-shells.js';
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
const names={forest:'庭院',room:'客廳',bedroom:'臥室',kitchen:'廚房',bathroom:'衛浴'};
export function visitingDoorways(area){
 const connections={forest:[['room','house']],room:[['bedroom',-1],['kitchen',1],['forest','front']],bedroom:[['bathroom',-1],['room',1]],kitchen:[['room',-1]],bathroom:[['bedroom',1]]};
 return (connections[area]||[]).map(([to,side])=>{
  const door=roomShellDoorGeometry(area,side);
  const point=side==='house'?{x:259,y:329}:side==='front'?{x:640,y:740}:{x:door.x,y:door.y-door.height/2};
  return {to,...point,back:to==='forest'||area!=='forest'&&to==='room'||area==='bathroom'};
 });
}
const errors={visit_closed:'島主暫時不開放參觀。',visit_not_ready:'這座小島還沒保存，等同學玩過再來！',visit_unavailable:'暫時無法拜訪這位同學。',gift_owned:'已經擁有這件物品，禮物仍保留在收禮箱。',gift_claimed:'這份禮物已經領取。',gift_quantity:'物品數量已改變，請重新選擇。',gift_mail_full:'對方收禮箱滿了，等朋友領取後再送。',gift_protected:'先收納或換下這件物品，再送給朋友。',forest_conflict:'另一個分頁已更新進度，請重新整理後再試。',authentication_required:'請回學習廣場重新登入。',forest_closed:'老師暫時關閉探險島。'};
export function availableVisitGifts(state,owner=globalThis.ForestStudent?.currentState){
 // The adventure layout is sanitized separately from the owner's gallery.
 // Read the live reservation once per selection, without copying it into the save.
 if(owner)state={...state,gallery:owner.gallery??{items:[]}};
 // Current starter status can be newer than the server's shared gift catalog.
 // Keep complimentary furnishings and friendship keepsakes in the child's home.
 return inventoryItems(state).filter(item=>{
  const supported=catalog.find(c=>c.kind===item.kind&&c.id===item.id);
  return (item.kind!=='furniture'||state.furnitureOwned.includes(item.id))&&!!supported&&!item.starter&&!item.giftOnly&&!giftBlocked(state,supported);
 }).map(item=>item.kind==='furniture'?{...item,quantity:1}:item);
}
// A visitor only projects the public snapshot onto the current painted room.
// Do not run the owner/save sanitizer here: it can grant starter furnishings or
// migrate ownership. Nothing from this display copy is written to either player.
export function normalizeVisitRoomLayouts(snapshot){
 snapshot=decodeHomeSurfaceState(snapshot,FURNITURE);
 const next={...snapshot},areas=['room','bedroom','kitchen','bathroom'];
 for(let index=0;index<VISIT_LAYOUTS.length;index++){
  const key=VISIT_LAYOUTS[index],area=areas[index];
  const layout=(Array.isArray(snapshot[key])?snapshot[key]:[]).filter(item=>item&&Number.isFinite(item.x)&&Number.isFinite(item.y)&&furnitureFor(item.id)).map(item=>{
   if(item.on)return {...item};
   const f=furnitureFor(item.id),aligned=f.wall&&!f.ceiling&&wallSide(item)!==0?wallPosition(item,f,area):canonicalMountedPosition(item,f,area);
   const valid=aligned&&(!f.areas||f.areas.includes(area))&&(f.wall?wallPlacementValid(f,aligned,area):spatialFloorValid(f,aligned));
   return valid?{...item,...aligned}:{...item};
  });
  next[key]=layout.map(item=>{if(!item.on)return item;const pos=attachedPosition(item,layout,FURNITURE);return pos?{...item,...pos}:item;});
 }
 return next;
}
export function createIslandVisits(api){
 const css=el('link');css.rel='stylesheet';css.href=new URL('./island-visits.css?v=20261127-giftart1',import.meta.url).href;document.head.append(css);
 const dialog=el('dialog');dialog.id='island-visits';dialog.setAttribute('aria-label','搭船拜訪同學');
 const head=el('header'),title=el('h2','⛵ 搭船拜訪'),mail=button('🎁 收禮箱',showMail),lobbyButton=button('⛵ 碼頭',lobby),close=button('✕ 返回',leave),note=el('div');note.className='visit-message';note.setAttribute('role','status');
 const bagButton=el('button','🎒 背包');bagButton.type='button';bagButton.hidden=!api.openBag;
 bagButton.onclick=()=>{
  if(!canTravel()){message('請先完成目前的互動。');return;}
  route=[];keys.clear();joystick.reset();
  api.openBag({home:inOwnHouse(),embedded:true,browseOnly:true});
 };
 head.append(title,mail,bagButton,lobbyButton,close);
 addTravelButton(head,api.travel);
 const canvas=el('canvas');canvas.className='visit-world';canvas.tabIndex=0;canvas.setAttribute('aria-label','點地面走動，也可用方向鍵與左下搖桿');
 const list=el('section');list.className='visit-lobby';const nav=el('nav');nav.className='visit-nav';const stick=el('button');stick.className='visit-stick';stick.setAttribute('aria-label','移動角色');
 const drawer=el('section');drawer.className='visit-drawer';drawer.hidden=true;
 const request=el('aside');request.className='visit-request';request.hidden=true;
 const socialRequest=el('aside');socialRequest.className='visit-request visit-social-request';socialRequest.hidden=true;socialRequest.setAttribute('aria-live','polite');
 dialog.append(canvas,head,note,list,nav,stick,drawer,request,socialRequest);document.body.append(dialog);
 const doors=el('div');doors.className='visit-spatial-doors';canvas.after(doors);
 let mountedArea=null,mountedDoors=[];
 function positionDoors(){
  if(mountedArea!==scene.area){
   mountedArea=scene.area;
   mountedDoors=visitingDoorways(scene.area).map(d=>{
    const node=button(names[d.to],()=>room(d.to));markWaypoint(node,names[d.to],d.back?'out':'in');
    return {...d,node};
   });
   doors.replaceChildren(...mountedDoors.map(d=>d.node));
  }
  for(const {node,x,y} of mountedDoors){
   const at=scene.toScreen(x,y);node.hidden=at.x<0||at.x>scene.width||at.y<0||at.y>scene.height;
   if(!node.hidden){node.style.left=at.x+'px';node.style.top='min('+at.y+'px, calc(100% - var(--visit-controls-height, 92px)))';}
  }
 }
 new ResizeObserver(()=>doors.style.setProperty('--visit-controls-height',Math.ceil(nav.offsetHeight+52)+'px')).observe(nav);
 let owner=null,snapshot=null,scene=null,connection=null,working=false,generation=0,last=0,frameId,route=[],ownPose=null,open=true;
 const peers=new Map(),walkers=new Map(),loading=new Set(),keys=new Set();
 // Load only the pictures near the visible part of a child's inventory.
 const pictures=new WeakMap();
 const giftObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   giftObserver.unobserve(entry.target);
   void pictures.get(entry.target)?.();
  }
 },{root:drawer,rootMargin:'100px'});
 function giftPicture(item){
  const picture=el('span');picture.className='visit-gift-picture';picture.setAttribute('aria-hidden','true');
  if(item.kind==='bait'){picture.textContent=item.icon;return picture;}
  const cv=el('canvas');cv.width=200;cv.height=170;picture.append(cv);
  pictures.set(picture,async()=>{
   pictures.delete(picture);
   try{
    await drawItemPicture(cv,api.art(),item);
    picture.replaceChildren(cv);
    if(item.kind==='seeds'||item.kind==='harvest'){
     const badge=el('span',item.kind==='seeds'?'🌱':'🧺');badge.className='visit-gift-badge';picture.append(badge);
    }
   }catch{picture.textContent='圖片暫時無法載入';}
  });
  giftObserver.observe(picture);return picture;
 }
 // A practice visitor gets only a local read-only sample. There is no class
 // directory, publishing, host mode, gifting or live connection in the tour.
 const practice=globalThis.ForestStudent?.guideVisits;
 const store=()=>practice||globalThis.ForestStudent;
 if(practice){mail.remove();bagButton.remove();dialog.dataset.practice='true';}
 const currentPose=()=>scene?{...scene.player,room:scene.area}:null;
 let spokenInvite;
 const social=createSocialSession({seat:store()?.seat||'',getPose:currentPose,getPeers:()=>peers,send:e=>connection?.sendSocial(e),onMessage:message,onPrompt:p=>{
  socialRequest.hidden=!p;if(!p){spokenInvite=null;stopDialogueVoice(socialRequest);return;}
  const text=p.outgoing?'等待 '+p.target+' 回應…':p.waiting?'準備一起玩…':p.target+' 邀請你'+(p.action==='hug'?'擁抱':'一起跳舞');
  socialRequest.replaceChildren(el('strong',text));
  if(!p.outgoing&&!p.waiting){
   const key=p.target+'|'+p.action;
   if(spokenInvite!==key)speakDialogue(socialRequest,'',p.action==='hug'?'有同學邀請你擁抱。':'有同學邀請你一起跳舞。');
   spokenInvite=key;
  }else{spokenInvite=null;stopDialogueVoice(socialRequest);}
  if(!p.outgoing&&!p.waiting)socialRequest.append(button('好呀！',async()=>{const s=api.state();if(!await ensureSocialArt(s.companions.active,equippedOutfit(s))){message('動作圖片還沒準備好，請再試一次。');social.answer(false);return;}route=[];keys.clear();joystick.reset();social.answer(true);}),button('先不要',()=>social.answer(false)));
  else socialRequest.append(button('取消',()=>social.cancel()));
 }});
 function button(text,action){const b=el('button',text);b.type='button';b.onclick=()=>run(action);return b;}
 async function run(fn){if(working)return;working=true;dialog.setAttribute('aria-busy','true');try{await fn();}catch(e){message(errors[e.message]||'連線還沒完成，請再試一次。');if(store()?.getPendingGift?.())retryTransfer();}finally{working=false;dialog.setAttribute('aria-busy','false');}}
 function message(s){note.textContent=s;}
 function clearConnection(){connection?.close();connection=null;peers.clear();walkers.clear();request.hidden=true;social.reset();}
 function retryTransfer(){drawer.hidden=false;drawer.replaceChildren(el('h3','🎁 確認送禮進度'),el('p','剛才的交易可能已完成。請確認結果後再繼續，不會重複扣除。'),button('重新確認',async()=>{const next=await store().visitTransfer({});api.apply(next);drawer.hidden=true;message('✓ 禮物交易已確認');}));}
 function leave(){if(store()?.getPendingGift?.()){message('請先重新確認剛才的禮物交易。');retryTransfer();return;}generation++;giftObserver.disconnect();clearConnection();keys.clear();joystick.reset();cancelAnimationFrame(frameId);dialog.close();api.stop();api.travel?.arrived('island');}
 function inOwnHouse(){return !!owner&&owner===store()?.seat&&isInterior(scene?.area);}
 function canTravel(){return dialog.open&&!working&&drawer.hidden&&request.hidden&&socialRequest.hidden&&!store()?.getPendingGift?.();}
 dialog.oncancel=e=>{e.preventDefault();if(!working)leave();};
 const joystick=createJoystick(stick,{isEnabled:()=>dialog.open&&!!owner&&drawer.hidden&&!working,onStart:()=>{route=[];keys.clear();}});
 async function lobby(){
  if(practice)nav.replaceChildren();
  generation++;giftObserver.disconnect();clearConnection();owner=null;bagButton.textContent='🎒 背包';keys.clear();route=[];drawer.hidden=true;canvas.hidden=true;nav.hidden=true;stick.hidden=true;list.hidden=false;title.textContent='⛵ 搭船拜訪';list.replaceChildren(el('p','正在查看同班小島…'));message('同班同學的小島；島主離線也可以參觀。');
  const result=await store().visitRequest({kind:'visit-list'});open=result.open;
  if(dialog.open&&!owner)api.travel?.arrived('harbor',dialog);
  const toolbar=el('div');toolbar.className='visit-card';toolbar.append(el('strong','我的小島'),button(open?'🔓 已開放參觀':'🔒 已關閉參觀',async()=>{await store().visitRequest({kind:'visit-setting',open:!open});await lobby();}),button('👋 在家接待朋友',async()=>{if(!open){message('先開放參觀，就能在家接待朋友。');return;}await enter(store().seat,true);}));
  const grid=el('div');grid.className='visit-grid';
  for(const p of result.peers){const card=el('article');card.className='visit-card';const b=button('⛵ 出發',()=>enter(p.seat,false));b.disabled=!p.open||!p.ready;card.append(el('span','🏝️'),el('strong',p.seat+' 的小島'),el('small',!p.open?'暫不開放':p.ready?'可以參觀':'還沒保存小島'),b);grid.append(card);}
  if(practice){
   list.replaceChildren(el('h3','示範小屋'),grid);
   message('這次拜訪棉花兔。平常可以拜訪同班同學開放的小屋。');
  }else list.replaceChildren(toolbar,el('h3','選一座小島'),grid);
  if(!result.peers.length)list.append(el('p','同班同學的小島會出現在這裡。'));
  return result.peers;
 }
 async function enter(target,hosting,startRoom='room'){
  if(practice)nav.replaceChildren();
  const token=++generation;clearConnection();api.stop();const result=await store().visitRequest({kind:'visit-snapshot',target});if(token!==generation)return;
  snapshot=normalizeVisitRoomLayouts({...freshState(),...result.snapshot});snapshot.wallpaper=WALLPAPERS.some(w=>w.id===snapshot.wallpaper)?snapshot.wallpaper:'original';
  owner=target;title.textContent=hosting?'🏡 在家接待':target+' 的小島';list.hidden=true;canvas.hidden=false;nav.hidden=false;stick.hidden=false;drawer.hidden=true;
  scene=new ForestScene(canvas,api.art());scene.monster.visible=false;scene.extraPlayers=[];
  const defaultDraw=scene.drawPlayer;
  function draw(c,a,pose){
   const id=pose.character||api.state().companions.active,opt={...pose,outfit:pose.outfit||equippedOutfit(api.state()),walkActor:scene.reduced.matches?null:pose.seat},motion=social.motions.get(pose.seat),now=performance.now();
   if(motion&&motion.room===scene.area){
    const target=motion.partner||motion.target,partner=target===store().seat?currentPose():peers.get(target);
    const placement=socialPlacement({...pose,room:scene.area},partner,motion,now,116,scene.reduced.matches);
    if(drawSocialMotion(c,{...opt,character:id,...placement,motion,now,reduced:scene.reduced.matches}))return;
   }
   if(!pose.moving){const incoming=[...social.motions].find(([actor,m])=>m.target===pose.seat&&m.room===scene.area&&now-m.started<SOCIAL_ACTIONS[m.action].duration);if(incoming){const sender=incoming[0]===store().seat?currentPose():peers.get(incoming[0]);if(sender)opt.direction=sender.x<pose.x?3:1;}}
   if(!drawClothing(c,a,opt)){const walker=walkers.get(id);if(walker)drawWalker(c,a,walker,opt);else defaultDraw(c,a,opt);}
  }
  scene.drawPlayer=(c,a,p)=>draw(c,a,{...p,seat:store().seat,character:api.state().companions.active,outfit:equippedOutfit(api.state())});scene.visitDraw=draw;
  await prepareAppearance({character:api.state().companions.active,outfit:equippedOutfit(api.state())});await room(Object.hasOwn(names,startRoom)?startRoom:'room');
  if(practice&&(!dialog.open||token!==generation))return;
  const rooms=el('div'),actions=el('div');rooms.className='visit-room-buttons';actions.className='visit-action-buttons';
  actions.append(...Object.entries(SOCIAL_ACTIONS).map(([id,a])=>button(a.label,()=>socialAction(id))));
  nav.replaceChildren(rooms,actions);
  if(practice)actions.remove();
  if(!hosting&&!result.readOnly)rooms.append(button('🎁 送禮',showGifts),button('👋 申請一起玩',()=>connect(false)));
  message(hosting?'正在準備接待…':result.readOnly?'正在參觀同學的小島。可以自由走走，看看各個房間的布置！':'島主不在這裡。可以自在參觀，喜歡的布置也能仔細看看！');
  if(practice)message('棉花兔的示範小屋，四處走走吧！');
  else if(hosting)await connect(true);
 }
 async function prepareAppearance(p){
  if(!companionReady(companionById(p.character)))return;
  const visit=generation,key=visit+':'+p.character+':'+p.outfit;if(loading.has(key))return;loading.add(key);
  try{
   await Promise.all([ensureClothingArt(p.outfit),ensureSocialArt(p.character,p.outfit)]);
   if(visit===generation&&p.character!=='rabbit'&&!walkers.has(p.character)){
    const walker=await loadWalker(p.character);if(visit===generation)walkers.set(p.character,walker);
   }
  }catch{}finally{loading.delete(key);}
 }
 async function socialAction(action){
  route=[];keys.clear();joystick.reset();scene.player.moving=false;
  const s=api.state();if(!await ensureSocialArt(s.companions.active,equippedOutfit(s))){message('動作圖片還沒準備好，請再試一次。');return;}
  const nearby=[...peers].filter(([,p])=>canPair(currentPose(),p));
  if(!SOCIAL_ACTIONS[action].paired&&!nearby.length){social.perform(action);return;}
  if(!nearby.length){message('先和在線的朋友走到一起，再邀請擁抱或跳舞。');return;}
  if(nearby.length===1){social.perform(action,nearby[0][0]);return;}
  socialRequest.hidden=false;socialRequest.replaceChildren(el('strong',SOCIAL_ACTIONS[action].paired?'想邀請哪位朋友？':'想向哪位朋友打招呼？'),...nearby.map(([seat])=>button(seat,()=>social.perform(action,seat))),button('取消',()=>{socialRequest.hidden=true;}));
 }
 async function room(id){
  social.cancel();socialRequest.hidden=true;route=[];keys.clear();joystick.reset();
  if(isInterior(id))await Promise.all([preparePieces(api.art(),layoutFor(snapshot,id)),ensureHomeArt(api.art(),['daisyHome',...(id==='bathroom'?['daisyComplete']:[]),...furnitureArtKeys(layoutFor(snapshot,id))]),ensureRoomShell(api.art(),snapshot.wallpaper,id),id==='bedroom'?ensureWardrobeArt(api.art(),snapshot.wallpaper):null]);
  scene.area=id;Object.assign(scene.player,{x:id==='forest'?630:owner===store().seat?700:580,y:id==='forest'?610:630,moving:false});
  bagButton.textContent=inOwnHouse()?'🎒 物品':'🎒 背包';
  if(owner!==store().seat)api.travel?.arrived('peer:'+owner+':'+id,dialog);
 }
 async function connect(hosting){
  clearConnection();if(typeof RTCPeerConnection==='undefined'){message('這台裝置暫不支援即時互動，仍可繼續參觀。');return;}
  const result=await store().visitRequest({kind:'visit-ticket',...(hosting?{}:{target:owner})});
  const url=new URL('/island-visits/socket','https://zhuyin-api.j822925.workers.dev');url.protocol='wss:';url.searchParams.set('class',store().classId);url.searchParams.set('group',String(result.group));
  connection=openVisitPeer({socketUrl:store().visitSocketUrl?.(result)||url.href,ticket:result.ticket,seat:store().seat,hosting,
   onStatus:s=>message({hosting:'👋 正在接待朋友（最多三位）。',requesting:'正在詢問島主…',waiting:'等待島主同意，你可以繼續散步。',connected:'✨ 朋友來了！可以招手、一起逛逛。',offline:hosting?'即時接待暫時中斷，回碼頭可重新開放。':'島主不在場或連線未成功，繼續離線參觀吧！',declined:'島主現在不方便，仍可繼續參觀。'}[s]||s),
   onInvitation:(seat,answer)=>{request.hidden=false;request.replaceChildren(el('strong',seat+' 想一起逛小島'),button('👋 歡迎',()=>{answer(true);request.hidden=true;}),button('稍後再玩',()=>{answer(false);request.hidden=true;}));speakDialogue(request,'','有同學想和你一起逛小島。');},
   onPose:(seat,p)=>{const old=peers.get(seat);peers.set(seat,{...p,drawX:old?.drawX??p.x,drawY:old?.drawY??p.y});if(p.moving||old?.room!==p.room)social.depart(seat);if(!old||old.character!==p.character||old.outfit!==p.outfit)void prepareAppearance(p);},onSocial:(seat,event)=>social.receive(seat,event),onLeave:seat=>{peers.delete(seat);social.depart(seat);}});
 }
 const allowed=(x,y)=>scene&&(isInterior(scene.area)?roomWalkable(x,y,snapshot,scene.area):walkable(x,y));
 canvas.onpointerdown=e=>{if(!owner||working||!drawer.hidden)return;e.preventDefault();canvas.focus();const p=scene.toWorld(e.clientX,e.clientY);route=findPath(scene.player,p,allowed)||[];};
 dialog.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&drawer.hidden&&owner){e.preventDefault();e.stopPropagation();keys.add(e.key);route=[];}});
 dialog.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>keys.clear());
 function animate(now){
  if(!dialog.open)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;
  if(owner&&scene){let dx=0,dy=0,p=scene.player;
   if(isInterior(scene.area)&&!allowed(p.x,p.y)){const open=nearbyFloor(p,allowed,640);if(open)Object.assign(p,open);route=[];}
   if(!working&&drawer.hidden){dx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)+joystick.input.x;dy=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0)+joystick.input.y;if(!dx&&!dy&&route.length){dx=route[0].x-p.x;dy=route[0].y-p.y;if(Math.hypot(dx,dy)<5){route.shift();dx=dy=0;}}}
   const distance=Math.hypot(dx,dy),speed=145*dt;p.moving=distance>0;
   if(distance){const x=p.x+dx/distance*Math.min(speed,distance),y=p.y+dy/distance*Math.min(speed,distance);if(allowed(x,y)){p.x=x;p.y=y;}else route=[];p.direction=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?0:2;p.phase+=dt*9;}
   social.tick();ownPose={room:scene.area,x:p.x,y:p.y,direction:p.direction,moving:p.moving,character:api.state().companions.active,outfit:equippedOutfit(api.state()),emote:''};connection?.sendPose(ownPose);
   scene.extraPlayers=[];for(const [seat,other]of peers){if(other.room!==scene.area)continue;other.drawX+=(other.x-other.drawX)*.28;other.drawY+=(other.y-other.drawY)*.28;scene.extraPlayers.push({y:other.drawY,paint:()=>{scene.visitDraw(scene.c,api.art(),{...other,seat,x:other.drawX,y:other.drawY,height:isInterior(scene.area)?homeHeight(other.drawY):116,walking:other.moving,phase:now/110});label(seat,other.drawX,other.drawY,other.emote);}});}
   scene.render(now,{...snapshot,outfit:equippedOutfit(api.state()),wand:false},null);label('我',p.x,p.y,ownPose.emote);positionDoors();
  }
  frameId=requestAnimationFrame(animate);
 }
 function label(text,x,y,icon){const c=scene.c;c.save();c.font='14px sans-serif';c.textAlign='center';c.fillStyle='#fff9e9';c.beginPath();c.roundRect(x-38,y+4,76,23,9);c.fill();c.fillStyle='#365947';c.fillText(text,x,y+20);if(icon){c.font='29px sans-serif';c.fillText(icon,x,y-123);}c.restore();}
 function drawerHead(text){giftObserver.disconnect();drawer.hidden=false;drawer.scrollTop=0;drawer.replaceChildren(el('h3',text),button('↩ 回去逛逛',()=>{giftObserver.disconnect();drawer.hidden=true;}));keys.clear();route=[];}
 async function showMail(){
  drawerHead('🎁 收禮箱');const result=await store().visitRequest({kind:'visit-mail'});const grid=el('div');grid.className='visit-grid';
  for(const gift of result.gifts){const card=el('article');card.className='visit-card';card.append(el('strong',gift.name+' × '+gift.quantity),el('small','來自 '+gift.sender),button('打開禮物',async()=>{await transfer({kind:'visit-claim',giftId:gift.id});await showMail();message('🎁 收到了！物品已放進物品清單。');}));grid.append(card);}
  drawer.append(grid);if(!result.gifts.length)drawer.append(el('p','收禮箱空空的，收到禮物時會放在這裡。'));
 }
 function showGifts(){
  drawerHead('🎁 送給 '+owner);const items=availableVisitGifts(api.state());
  const select=el('select');select.setAttribute('aria-label','禮物分類');for(const [id,name]of Object.entries({all:'全部可送禮物',furniture:'家具與娃娃',clothes:'服飾',wallpaper:'室內風格',seeds:'種子',harvest:'收穫',meal:'料理',fish:'魚',bait:'魚餌'})){const o=el('option',name);o.value=id;select.append(o);}
  const grid=el('div');grid.className='visit-grid';
  const render=()=>{
   giftObserver.disconnect();grid.replaceChildren();
   for(const item of items.filter(i=>select.value==='all'||i.kind===select.value)){
    const picture=giftPicture(item),card=button('',()=>confirmGift(item,picture));
    card.className='visit-card visit-gift-choice';
    card.setAttribute('aria-label','選擇'+item.name+'，持有 '+item.quantity);
    card.append(picture,el('strong',item.name),el('small','持有 '+item.quantity));
    grid.append(card);
   }
   if(!grid.children.length)grid.append(el('p','這個分類沒有可送出的物品。'));
  };
  select.onchange=render;drawer.append(el('p','初始贈品與好友紀念品留給自己。房間和展示室裡的物品請先收回。'),select,grid);render();
 }
 function confirmGift(item,picture){drawerHead('🎁 確認禮物');const quantity=el('input');quantity.type='number';quantity.min='1';quantity.max=String(Math.min(10,item.quantity));quantity.step='1';quantity.value='1';quantity.setAttribute('aria-label','禮物數量');drawer.append(picture,el('p','送給 '+owner+'：'+item.name),quantity,el('p','確認後會從背包取出，放到對方收禮箱。'),button('✓ 確認送出',async()=>{const n=Number(quantity.value);if(!Number.isInteger(n)||n<1||n>Math.min(10,item.quantity)){message('請選擇正確數量（最多 10 個）。');return;}await transfer({kind:'visit-give',target:owner,itemKind:item.kind,itemId:item.id,quantity:n});drawer.hidden=true;message('🎁 禮物已送進朋友的收禮箱！');}),button('重新挑選',showGifts));if(pictures.has(picture))giftObserver.observe(picture);}
 async function transfer(payload){
  // The confirmation card can outlive its original inventory snapshot. A
  // displayed original must not be exchanged for a stored duplicate by ID.
  if(payload.kind==='visit-give'&&payload.itemKind==='furniture'&&
    !availableVisitGifts(api.state()).some(item=>item.kind==='furniture'&&item.id===payload.itemId))throw Error('gift_protected');
  const state=await store().visitTransfer(payload);api.apply(state);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearConnection();keys.clear();joystick.reset();if(dialog.open&&owner)message('暫停即時互動。回到碼頭可以重新接待或申請一起玩。');}});
 async function openVisit(peer,startRoom){
  if(!store()?.visitRequest){api.toast('請從學習廣場登入後，再來搭船拜訪。');return;}
  api.stop();dialog.showModal();frameId=requestAnimationFrame(animate);
  await run(async()=>{
   if(store().getPendingGift?.()){retryTransfer();return;}
   if(!api.save()||(!practice&&!await store().publish()))throw Error('pending_save');
   const classmates=await lobby();
   if(!peer)return;
   if(!classmates.some(p=>String(p.seat)===peer&&p.open&&p.ready)){message('這座小島目前未開放參觀。');return;}
   await enter(peer,false,startRoom);
  });
 }
 return {open:openVisit,
  async openPeers(){const data=await store().visitRequest({kind:'visit-list'});return data.peers.filter(p=>p.open&&p.ready).map(p=>String(p.seat));},
  leaveForMap(){if(!canTravel())return false;leave();return !dialog.open;},
  pauseTravel(){route=[];keys.clear();joystick.reset();},
  get canTravel(){return canTravel();},get busy(){return dialog.open;}};
}
import {addTravelButton} from './adventure-visited-places.js';
