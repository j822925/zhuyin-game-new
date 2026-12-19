import {journeyProgress,nextStop} from './new-player-route.js';
import {BAITS} from './adventure-bait.js';
import {ENERGY_COST} from './adventure-food-model.js';
import {STUDY_BEASTS,beastPosition} from './adventure-island-actors.js';
import {ZONES} from './data/adventure-zones.js';
import {neighborhoods} from './data/island-neighborhoods.js';
import {islandZoomLimits} from './adventure-map-zoom.js';
import {canPlaceFurniture,hasFurnitureOverlap} from './adventure-model.js';

const start=ZONES[0],friend=neighborhoods[start.id];
const names=['','遇見小怪','角色狀態','森林出口','看地圖','認識十區','國字挑戰','第一次購物','邀請同行','拜訪小屋','一起挑戰'];
const q=s=>document.querySelector(s);
const textButton=(s,word)=>[...document.querySelectorAll(s)].find(b=>!b.disabled&&b.textContent.includes(word));
const toolbar=word=>'.island-zoom-controls [aria-label="'+word+'"]';
const buttonRect=b=>b?.getBoundingClientRect();
const centerVisible=r=>r&&r.x+r.width/2>10&&r.x+r.width/2<innerWidth-10&&r.y+r.height/2>12&&r.y+r.height/2<innerHeight-10;
function point(c,x,y,size){
 const p=c.scene.toScreen(x,y),r=q('#world').getBoundingClientRect(),left=p.x+r.x-size/2,top=p.y+r.y-size/2;
 return {left,top,x:left,y:top,right:left+size,bottom:top+size,width:size,height:size};
}

// Pick a real, reachable patch of floor away from the existing plant,
// character, furniture and tool palette. A tap anywhere valid still works.
function floorHint(c){
 const p=c.decor.placement,world=q('#world');
 for(const y of [550,486,610,444,654])for(const x of [468,575,364,696,278,795,908]){
  if(Math.hypot(c.player.x-x,c.player.y-y)<85||Math.hypot(p.x-x,p.y-y)<86)continue;
  const pos={x,y,facing:p.facing};
  if(!canPlaceFurniture(c.state,p.id,pos,c.area)||hasFurnitureOverlap(c.state,p.id,pos,c.area))continue;
  const rect=point(c,x,y,66);
  if(rect.top<100||rect.left<30||rect.bottom>innerHeight-55||rect.right>innerWidth-38)continue;
  if(document.elementFromPoint(rect.left+33,rect.top+33)===world)return rect;
 }
 return null;
}

// Return hints only. A tap still goes to the game's waypoint, shop, room or
// combat handler. Repainting or listening again cannot spend a star.
export function createJourney(disk){
 const progress=journeyProgress(disk),has=progress.has,mark=progress.mark;
 let zone=start,watchingShop=false,openedInvite=false,paid=false;
 function stopFor(c){
  const s=c.state;
  return nextStop(progress,{stars:s.stars,energy:s.life.nutrition.energy,cost:BAITS.basic.price,
   required:ENERGY_COST.battle,level:s.expedition.level,minimum:start.level});
 }
 function observe(c){
  if(!c.ready||!c.state||has('paused'))return;
  if(c.area==='grove'||c.area==='island'||(c.area==='forest'&&c.state.groveUnlocked&&!q('#trail-dialog[open]')))mark('started');
  if(!has('started'))return;
  if(c.area==='island'){mark('world');mark('grove');}
  if(c.area==='grove'&&q('#expedition[open][data-view="battle"]'))mark('grove');
  if(c.area==='island'&&q('dialog.island-study[open][data-attacker]'))mark('study');
  if(c.members?.length)mark('invite');
  if(q('#island-visits[open][aria-busy="false"] .visit-room-buttons'))mark('visit');
  if(q('#island-shop[open][data-mode="buy"] .cart-notice')?.textContent.includes('已買好')){paid=true;mark('shop');}
  if(!q('#island-shop[open]')){paid=false;watchingShop=false;}
  if(!q('#expedition[open]'))openedInvite=false;
 }
 function make(n,id,title,text,target,opts={}){
  return {journey:true,number:n,id:'walk-'+id,eyebrow:'棉花兔帶你玩 · '+n+' / 10　'+names[n],icon:'🐰',title,text,target,...opts};
 }
 const ack=(label,flag)=>({ack:label,accept:()=>mark(flag)});
 function gate(n,id,title,text,button,label){
  const confirm=q('.way-confirm[aria-label="前往'+label+'"]');
  return confirm?make(n,id+'-yes','看見「'+label+'」了！','再點一下「'+label+'」。',confirm):
    make(n,id,title,text,button);
 }
 function monster(c,find){
  if(c.walking)return null;
  const near=find('#encounter-0','#encounter-1','#encounter-2'),skip=ack('先看狀態','grove');
  if(near)return make(1,'near','小怪在身邊！','點亮框挑戰，聽完題目再作答。',near,skip);
  const spots=(c.scene.encounters||[]).filter(m=>m.visible).map(m=>{
   const rect=()=>point(c,m.x,m.y-(m.level===2?64:46),62);
   return {rect,distance:Math.hypot(c.player.x-m.x,c.player.y-m.y)};
  }).filter(x=>centerVisible(x.rect())).sort((a,b)=>a.distance-b.distance);
  if(spots.length)return make(1,'monster','森林裡有小怪！','點小怪走過去，靠近後再點一次就能挑戰。',find('#world'),{targetRect:spots[0].rect,...skip});
  return make(1,'walk','沿著小路找小怪','按住小花往右上方走，找一隻小怪。',find('#joystick'),skip);
 }
 function stats(find){
  return make(2,'face','看看你的力量','點右上角的頭像，看等級、經驗和體力。',find('.topbar .island-profile-button'));
 }
 function zoom(c,find){
  if(!has('wide'))return make(4,'wide','西嶼有多大？','點「全島」，就能看到整座島。',find(toolbar('查看全島')));
  if(!has('zoom')){
   const plus=find(toolbar('放大地圖'));
   return plus?make(4,'zoom','看近一點','點加號放大。兩根手指張開也可以放大喔！',plus):
    make(4,'zoom','已經放得很大了！','點減號，把地圖縮小一點。',find(toolbar('縮小地圖')));
  }
  return make(4,'move','找回自己','兩根手指一起滑動可以移動地圖。試完點圓圈，回到自己身邊。',find(toolbar('回到角色')));
 }
 function overview(n,find,text='點「全島」，找找下一站。'){
  return make(n,'overview','看一下全島',text,find(toolbar('查看全島')));
 }
 function zones(c,find){
  const full=islandZoomLimits(c.scene.width,c.scene.height).min;
  if(c.scene.camera.scale>full+.002)return overview(5,find,'點「全島」，一起找找十個探險區。');
  const title=zone.name+'　'+zone.level+'～'+zone.maxLevel+' 級';
  const body=zone===start?'花芽原野適合新手！打贏小怪就能見到守護者。點小圖看看其他區。':
    zone.name+'建議從'+zone.level+'級開始。'+(c.state.expedition.level<zone.level?'可以先逛逛，等級夠了再邀夥伴。':'你的等級夠邀這裡的夥伴了！');
  return make(5,'zones',title,body,null,{...ack('出發！','zones'),zones:ZONES,selected:zone.id});
 }
 function study(c,find){
  if(c.walking)return null;
  const skip=ack('晚點挑戰','study');
  if(c.scene.camera.scale<islandZoomLimits(c.scene.width,c.scene.height).normal*.65)
   return make(6,'focus','到角色身邊找小怪','點圓圈，回到自己身邊，才能看清楚小怪。',find(toolbar('回到角色')));
  const beasts=STUDY_BEASTS.filter(b=>!c.cooldown?.has(b.id));
  for(const b of beasts){
   const btn=find('#challenge-'+b.id);
   if(btn)return make(6,'challenge','點亮框挑戰！','先練習老師教過的國字，再試試其他題目。沒開放國字時會換題。',btn,skip);
  }
  const t=()=>c.scene.reduced.matches?0:performance.now()/1000;
  for(const b of beasts){
   const rect=()=>{const p=beastPosition(b,t());return point(c,p.x,p.y-37,Math.max(48,Math.min(86,100*c.scene.camera.scale)));};
   if(centerVisible(rect()))return make(6,'beast','找到'+b.name+'！','點小怪走過去。靠近後，再點亮起的挑戰鍵。',find('#world'),{...skip,targetRect:rect});
  }
  return make(6,'rest','找一隻小怪','按住小花，在小路附近找小怪。',find('#joystick'),skip);
 }
 function route(c,find,n,id,title,words){
  const enter=find('#island-invitation[data-destination="'+id+'"] .invitation-enter');
  if(enter)return make(n,'enter-'+id,title,id==='harbor'?'點「搭船」，去看看小屋。':'點「進入」，一起去看看！',enter);
  // A marker may have moved under the toolbar while the hero is walking.
  if(c.walking)return null;
  const pin=find('#world-'+id);
  if(!pin)return overview(n,find);
  return make(n,'route-'+id,title,words,pin);
 }
 function shop(c,find){
  const exit=find('#island-shop [aria-label="離開商店"]');
  if(has('shop'))return make(7,'bought',paid?'買好了！':'下次再買吧！',paid?'物品已經放進背包。點叉叉，回到大地圖。':'點叉叉，回到大地圖。',exit);
  const skip=ack('先不買','shop');
  const sheet=q('#island-shop');
  if(sheet.dataset.stage==='room'){
   const trade=find('#island-shop .shop-room-talk .primary');
   if(trade)return make(7,'goods','和店主打招呼','點「看商品」，一起找魚餌。',trade,skip);
   return make(7,'keeper','買一份魚餌','點店主，等我走到櫃台。',find('#island-shop .shop-room-owner'),skip);
  }
  if(sheet.dataset.mode!=='buy')return make(7,'buy','先買東西','點「買入」，看看店裡的商品。',textButton('#island-shop header button','買入'),skip);
  const pay=find('#island-shop .cart-basket .primary');
  const total=q('#island-shop .cart-basket strong')?.textContent.match(/\d+/)?.[0];
  if(sheet.dataset.stage==='confirm'&&pay){
   return make(7,'pay','最後再確認','看清楚商品和金額，想買才點「確認付款」。',pay,skip);
  }
  if(Number(total)>c.state.stars){
   return make(7,'less','星幣不夠了','點減號，先少買一點。',find('#island-shop .cart-quantity button'),skip);
  }
  if(pay)return make(7,'checkout','看看購物籃','點「去結帳」看看明細，還不會扣星幣。',pay,skip);
  const bait=find('#island-shop [data-shop-item="basic"]');
  if(!bait)return make(7,'leave','晚點再逛','找不到魚餌也沒關係，先回大地圖。',exit,skip);
  return make(7,'bait','找到池塘魚餌了！','這份魚餌只要 '+BAITS.basic.price+' 枚星幣。點一下，放進購物籃。',bait,skip);
 }
 function invite(c,find){
  const e=q('#expedition'),id=c.state.expedition.active;
  if(!e.open||id!==start.id&&e.dataset.view!=='resume')return null;
  const skip=ack('下次再邀','invite');
  if(e.dataset.view==='resume'){
   const resume=textButton('#expedition button','繼續上次');
   return resume?make(8,'resume','接著上次玩','點「繼續上次」，保留之前的進度。',resume,skip):null;
  }
  const more=textButton('#expedition .exp-panel button','繼續逛逛');
  const ask=textButton('#expedition .exp-panel button','邀請同行');
  if(ask)return make(8,'ask','一起冒險吧','點「邀請同行」。等級夠了，夥伴就能加入！',ask);
  if(more)return make(8,'joined',c.members.length?'夥伴加入了！':'繼續逛逛','點「繼續逛逛」，一起回大地圖。',more);
  if(has('invite')){
   const back=find('#expedition .village-return');
   if(back){
    if(!centerVisible(buttonRect(back)))return direction(back,'回到入口','return');
    return gate(8,'exit-street','回到'+start.name,'點出口，帶夥伴一起離開。',back,start.name);
   }
   const leave=find('#expedition .exp-header [aria-label^="存檔休息"]');
   return leave?make(8,'return','回到大地圖','點存檔箭頭，回大地圖。',leave):null;
  }
  const npc=find('#expedition .district-resident');
  if(npc){
   if(!npc.getAttribute('aria-label')?.includes(friend.resident))return null;
   if(!centerVisible(buttonRect(npc)))return direction(npc,'找'+friend.resident);
   return make(8,'talk','找到'+friend.resident+'了！','點夥伴，走近一點聊聊天。',npc,skip);
  }
  const door=find('#expedition .community-gate');
  if(!door)return null;
  if(!centerVisible(buttonRect(door)))return direction(door,'找社區入口','gate');
  return gate(8,'community','一起去'+friend.name,'點社區入口，去找'+friend.resident+'。',door,friend.name);
  function direction(el,title,where){
   if(where)return make(8,'approach',title,'入口在畫面外。跟著小路走到路口，就能看見了。',null,
    {host:e,ack:'沿小路走',accept:()=>c.expedition.followGuidePath(where)});
   const r=buttonRect(el),x=r.x+r.width/2,y=r.y+r.height/2;
   const dir=(x<35?'左':x>innerWidth-35?'右':'')+(y<90?'上':y>innerHeight-40?'下':'');
   return make(8,'move-in',title,'按住小花往'+(dir||'上')+'方走，沿小路找亮框。',find('#expedition .exp-stick'),{prompt:'按住小花移動',...skip});
  }
 }
 function visit(find){
  if(q('#island-visits[aria-busy="true"]'))return null;
  const back=textButton('#island-visits header button','返回');
  const room=find('#island-visits .visit-world');
  // The canvas is also visible while the room art is being decoded. The
  // navigation bar's contents are installed only after a successful entry.
  if(room&&q('#island-visits .visit-room-buttons'))return make(9,'leave-room','來到示範小屋了！','可以走走看。欣賞完布置後，點「返回」。',back);
  if(has('visit'))return make(9,'leave-harbor','回到大地圖','點「返回」，繼續下一站。',back);
  const boat=find('#island-visits .visit-grid button');
  if(boat)return make(9,'boat','去棉花兔家玩','同學開放小屋後才能拜訪。這次先點「出發」，參觀示範小屋吧！',boat);
  const retry=textButton('#island-visits header button','碼頭');
  return retry?make(9,'retry-visit','小屋還沒打開','點「碼頭」，再搭一次船。',retry,ack('晚點拜訪','visit')):null;
 }
 function choose(c,find){
  const stop=stopFor(c);
  const expedition=q('#expedition[open]');
  if(expedition){
   if(stop==='invite'&&expedition.dataset.zone===start.id)openedInvite=true;
   if(c.expedition.walking)return null;
   const save=textButton('.exp-exit-dialog button','存檔後離開');
   if(save)return make(8,'save','記得存檔','點「存檔後離開」，保留進度。',save);
   return stop==='invite'||openedInvite?invite(c,find):null;
  }
  if(q('#island-shop[open]')){
   if(q('#island-shop').dataset.shop!=='seeds'||(!watchingShop&&stop!=='shop'))return null;
   watchingShop=true;
   return shop(c,find);
  }
  if(!stop)return null;
  if(q('#island-visits[open]'))return visit(find);
  if(find('#island-player-profile[open]')){
   if(stop!=='stats')return null;
   return make(2,'stats','等級、經驗和體力','經驗條滿了就會升級。太陽是體力，餓了可以吃東西。看完點叉叉。',find('#island-player-profile .profile-close'));
  }
  if(q('dialog[open]'))return null;
  if(stop==='plaza'){
   mark('plaza');
   return make(10,'home','最後一站！','點「學習廣場」，一起學怎麼跟同學對戰。',find('#forest-home'));
  }
  if(c.area==='forest'&&c.state.groveUnlocked){
   const gateButton=find('#trail-sign');
   const step=gateButton?gate(3,'resume-grove','繼續冒險','點暖陽村右邊的入口回到星光林地。',gateButton,'星光林地'):
    make(3,'look-right','往右找入口','按住小花往右推，回星光林地。',find('#joystick'),{prompt:'按住小花往右推'});
   return {...step,eyebrow:'棉花兔帶你玩 · 星光林地入口'};
  }
  if(!['grove','island'].includes(c.area))return null;
  if(stop==='stats')return stats(find);
  if(c.area==='grove'){
   if(stop==='grove')return monster(c,find);
   return gate(3,'to-island','走出森林','點右上方的箭頭，前往西嶼大地圖。',find('#grove-world'),'西嶼大地圖');
  }
  if(stop==='map')return zoom(c,find);
  if(stop==='zones')return zones(c,find);
  if(stop==='study')return study(c,find);
  if(stop==='shop')return route(c,find,7,'seeds','第一筆購物','點種子店的入口。這家店免費進去，想買再付星幣。');
  if(stop==='invite')return route(c,find,8,'zone-'+start.id,'找一位夥伴','點'+start.name+'的入口，去找'+friend.resident+'。');
  if(stop==='visit')return route(c,find,9,'harbor','出發去碼頭','點小船的入口，學怎麼拜訪同學的小屋。');
  return null;
 }
 function tapped(b,active){
  if(!b||!active?.journey||b!==active.target)return;
  const id=active.id.slice(5);
  if(['wide','zoom','move','stats'].includes(id))mark(id);
  if(id==='ask')openedInvite=true;
 }
 return {observe,choose,tapped,floorHint,
  select(id){zone=ZONES.find(z=>z.id===id)||start;},
  pause(){mark('paused');},
  get paused(){return has('paused');},
  resume(){progress.forget('paused');},
  reset(){progress.reset();zone=start;watchingShop=openedInvite=paid=false;},
  wantHanzi(){return has('started')&&!has('study')&&!has('paused');},
  active(c){return has('started')&&!has('paused')&&(!has('done')||
   c.area==='island'&&!!(stopFor(c)||watchingShop||openedInvite));}
 };
}
