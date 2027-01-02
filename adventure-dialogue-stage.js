// Loaded by the mail trial. Keep all navigation, focus, voices and save handling
// with the owner of the original dialogue.
import {forestMusic} from './adventure-music.js';
import {islandWardrobe,residentRole} from './data/island-wardrobe.js';
import {clothingPictureSources} from './adventure-clothing-picture.js';
import {equippedOutfit,defaultOutfit,outfitCharacter} from './adventure-model.js';
import {communityStreets} from './data/community-streets.js';
import {neighborhoods,regionalBattleArt} from './data/island-neighborhoods.js';
import {ZONES} from './data/adventure-zones.js';
import {getShopRoomArt} from './adventure-zone-shop-data.js';
import {plazaStory} from './data/baisha-plaza-story.js';
import {glowEnemy} from './adventure-baisha-lamps.js';

const art=id=>'assets/dialogue/'+id+'.webp';
const people={
 阿橘:'ajyu',郵差阿橘:'ajyu',小朋友:'seedling',婆婆:'neighbor',爺爺:'fisher',木匠阿公:'carpenter',
 小女孩:'flag',妹妹:'melon',姊姊:'sister',戴眼鏡的阿嬤:'glasses',戴草帽的阿嬤:'straw',
 海邊的婆婆:'neighbor',山邊的婆婆:'grandma',阿婆:'grandma',小星號船長:'captain',
 大姊姊:'eldest',二姊姊:'middle',小弟弟:'brother',老闆娘:'drinks',
 兩位阿嬤:['glasses','straw'],兩位婆婆:['neighbor','grandma'],
 阿嬤的夢:['glasses','straw'],月沙島的大家:['seedling','carpenter','melon']
};
const homes=Object.values(communityStreets).flatMap(street=>street.homes);
const streets=Object.entries(neighborhoods);
const clean=name=>name.replace(/^👑\s*/,'').split(' · ')[0];
function figure(src,more={}){return {src,...more};}
function costume(id){
 const [src,...fallback]=clothingPictureSources(id,true);
 return figure(src,{fallback,outfit:id});
}
function resident(sprite){
 const role=residentRole(sprite);
 if(!role)return figure('assets/resident-homes/walk-'+sprite+'.webp',{sheet:true});
 const dress=role.id+'-resident';
 if(outfitCharacter(dress)===role.id)return costume(dress);
 return costume(defaultOutfit(role.id));
}
export function playerPortrait(state){
 const role=state?.companions?.active||'rabbit';
 const worn=state&&equippedOutfit(state,role);
 const outfit=worn&&outfitCharacter(worn)===role?worn:defaultOutfit(role);
 return {...costume(outfit),role};
}
export function dialogueScene(name,{player,shop,side,enemy,expression}={}){
 const who=clean(name);
 if(who==='我')return {left:true,figures:[playerPortrait(player?.())]};
 if(who==='小朋友'&&expression==='worried')return {figures:[figure(art('seedling-worried'),{bust:true})]};
 if(shop){
  const room=getShopRoomArt(shop),role=islandWardrobe.find(r=>r.name===who);
  return {place:room.src,figures:[role?costume(defaultOutfit(role.id)):figure(room.ownerSrc)]};
 }
 const z=ZONES.find(zone=>zone.boss===who);
 if(z)return {place:regionalBattleArt(z.id),figures:[figure(z.human)]};
 const home=homes.find(h=>h.host===who);
 if(home)return {place:home.art,figures:[resident(home.sprite)]};
 const friends=who.split('、').map(n=>streets.find(([,area])=>area.resident===n)).filter(Boolean);
 if(friends.length)return {place:art('lane-'+friends[0][0]),figures:friends.map(([,area])=>resident(area.sprite))};
 if(people[who])return {figures:[people[who]].flat().map(id=>figure(art(id),{bust:id!=='ajyu',flip:id==='sister'||id==='melon'}))};
 if(/的舊?信$/.test(who))return {figures:[figure('assets/dialogue/letter.svg',{letter:true})]};
 const monster=Object.entries(plazaStory).find(([,s])=>s.name===who);
 if(monster)return {figures:[figure(monster[1].image,{enemy:monster[0]})]};
 return {figures:side?[figure(side,{enemy})]:[]};
}
export function paintSpeaker(stage,cast,who,scene){
 stage.dataset.side=scene.left?'left':'right';
 const portrait=scene.figures[0]?.src||'';
 if(cast.dataset.speaker===who&&cast.dataset.outfit===(scene.figures[0]?.outfit||'')&&cast.dataset.portrait===portrait)return;
 cast.dataset.portrait=portrait;
 cast.dataset.speaker=who;
 cast.dataset.outfit=scene.figures[0]?.outfit||'';
 cast.replaceChildren();cast.classList.toggle('vn-group',scene.figures.length>1);
 for(const f of scene.figures){
  const frame=document.createElement('div'),img=document.createElement('img');
  frame.className='vn-figure'+(f.bust?' vn-bust':'')+(f.sheet?' vn-sheet':'')+(f.letter?' vn-letter':'');
  img.alt='';img.draggable=false;img.fetchPriority='high';
  if(f.flip)img.style.transform='scaleX(-1)';
  if(f.role)img.dataset.role=f.role;
  const fallback=[...(f.fallback||[])];
  img.onerror=()=>{if(fallback.length)img.src=fallback.shift();else frame.hidden=true;};
  img.src=f.src;
  if(f.enemy)glowEnemy(img,f.enemy);
  frame.append(img);cast.append(frame);
 }
}
// Keep the underlying room mounted. A separate backdrop hides any map pins or
// duplicate walking characters. Only panels with a real speaker are illustrated.
export function pauseSceneMusic(panel){
 const release=forestMusic.hold();
 const watcher=new MutationObserver(()=>{
  if(panel.isConnected&&!panel.closest('[hidden],dialog:not([open])'))return;
  watcher.disconnect();release();
 });
 for(let node=panel;node;node=node.parentElement)
  watcher.observe(node,{childList:true,attributes:true,attributeFilter:['hidden','open']});
}

export function illustrateDialogue(host,{name,speakerName,copy,buttons,portrait}){
 const shop=host.closest('.shop-room')?.dataset.shop;
 const scene=dialogueScene(portrait?name:speakerName,{shop});
 host.classList.toggle('vn-stage',!!scene.place);
 if(!scene.place){pauseSceneMusic(copy);return;}
 const sky=document.createElement('div'),cast=document.createElement('div'),panel=document.createElement('div');
 sky.className='vn-sky';cast.className='vn-cast';panel.className='vn-panel';
 sky.style.backgroundImage='url("'+scene.place+'")';sky.setAttribute('aria-hidden','true');
 paintSpeaker(host,cast,speakerName,scene);sky.append(cast);
 if(shop&&name!==speakerName)copy.querySelector('.speech-name').textContent=speakerName+' · '+name;
 panel.append(copy,buttons);host.replaceChildren(sky,panel);pauseSceneMusic(panel);
}

// Harbor is a separate, lazy-loaded game. Decorate only the local resident
// conversation in the trial, leaving its game, stamp book and controls intact.
export function installConversationPanels(){
 document.addEventListener('harbor-open',()=>queueMicrotask(()=>{
  const dock=document.querySelector('dialog.harbor[open]');
  if(!dock)return;
  const decorate=()=>{
   const chat=dock.querySelector('.hb-chat:not(.vn-errand)');
   if(!chat)return;
   const name=chat.querySelector('.hb-chat-person strong')?.textContent;
   const scene=name&&dialogueScene(name);
   if(!scene?.place)return;
   const view=chat.closest('.hb-visit');
   if(!view)return;
   view.style.backgroundImage='url("'+scene.place+'")';
   const cast=document.createElement('div');cast.className='vn-cast';cast.setAttribute('aria-hidden','true');
   chat.classList.add('vn-errand');paintSpeaker(chat,cast,name,scene);
   chat.querySelector('.hb-chat-person').prepend(cast);
   pauseSceneMusic(chat);
  };
  const observer=new MutationObserver(decorate);
  observer.observe(dock,{subtree:true,childList:true});
  dock.addEventListener('close',()=>observer.disconnect(),{once:true});
  decorate();
 }));
 const hunger=new MutationObserver(entries=>{
  for(const change of entries)for(const el of change.addedNodes){
   if(el.id==='island-hunger'&&el.open)pauseSceneMusic(el);
  }
 });
 hunger.observe(document.body,{childList:true});
}
