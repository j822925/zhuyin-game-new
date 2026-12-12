import {inventoryItems,TRADE_KINDS} from './adventure-trade-inventory.js';
import {drawItemPicture} from './adventure-item-picture.js';
import {openHomeReference} from './adventure-home-reference.js';
import {foodDetails,foodVitals,foodIsFull,foodChangeText} from './adventure-food-details.js';
import {RECIPES, RAW_FOOD, eatFood, decayEnergy} from './adventure-food-model.js';
import {commitLifeChange} from './adventure-life-transaction.js';
import {defaultOutfit, OUTFITS} from './adventure-model.js';
import {walkCharacter} from './data/walk-catalog.js';
import {ZONES} from './data/adventure-zones.js';
import {mediaUrl} from './media-url.js';
import {relics} from './adventure-gallery-model.js';

const icons={all:'🎒',furniture:'🪑',wallpaper:'🏠',gallery:'🏛️',clothes:'👕',bait:'🪱',seeds:'🌱',meal:'🍲',harvest:'🥕',fish:'🐟',card:'🃏',tool:'🪄',relic:'💎'};
const kinds={...TRADE_KINDS,card:'收藏卡',tool:'道具',relic:'展示寶物'};
const foodFor=i=>i.kind==='meal'?RECIPES[i.id]:i.kind==='harvest'?RAW_FOOD[i.id]:null;
export function backpackItems(state,{home=false,foodOnly=false}={}){
 const owned=inventoryItems(state);
 if(!home) return owned.filter(i=>foodFor(i)||(!foodOnly&&['seeds','bait'].includes(i.kind)));
 for(const role of state.companions?.unlocked||[]){
  const id=defaultOutfit(role);
  if(!owned.some(i=>i.kind==='clothes'&&i.id===id)){
   const outfit=OUTFITS.find(o=>o.id===id);
   if(outfit)owned.push({...outfit,kind:'clothes',quantity:1});
  }
 }
 for(const z of ZONES)if(state.expedition?.cards?.[z.id])owned.push({kind:'card',id:z.id,name:z.boss,quantity:1,thumb:z.human});
 for(const [id,[name]] of Object.entries(relics))if(state.chapter?.seals?.[id]===true)owned.push({kind:'relic',id,name,quantity:1,thumb:'assets/baisha-relics/'+id+'.webp'});
 owned.push({kind:'tool',id:'wand',name:'星星魔法杖',quantity:1,icon:'🪄'});
 return owned;
}
export function eatFromBackpack(state,item,save){
 if(!foodFor(item))return false;
 return commitLifeChange(state,()=>eatFood(state,item.id,{cooked:item.kind==='meal'}),save);
}
function element(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function button(text,action){const b=element('button',text);b.type='button';b.onclick=action;return b;}
export function createMapBackpack({state,art,stop,save,changed,roomChanged,decorate,wardrobe,cards,id='island-backpack'}){
 const bag=element('dialog');bag.className='island-backpack unified-backpack';bag.id=id;
 const header=element('header'),title=element('h2');title.id=id+'-title';bag.setAttribute('aria-labelledby',title.id);
 const close=button('✕',()=>bag.close());close.setAttribute('aria-label','關閉物品欄');header.append(title,close);
 const status=element('p');status.className='pack-status';status.setAttribute('role','status');
 const tabs=element('nav');tabs.setAttribute('aria-label','物品分類');
 const list=element('ul');list.setAttribute('aria-label','持有物');bag.append(header,tabs,status,list);document.body.append(bag);
 let options={},category='all',observer;
 function leaveFor(action,item){bag.close();options.beforeAction?.();action(item);}
 function refresh(note='',preserveScroll=false){
  decayEnergy(state().life.nutrition);const vitals=foodVitals(state());
  const items=backpackItems(state(),options),top=preserveScroll?list.scrollTop:0;
  const available=['all',...new Set(items.map(i=>i.kind))];if(!available.includes(category))category='all';
  tabs.replaceChildren(...available.map(kind=>{
   const b=button(icons[kind]+' '+kinds[kind],()=>{category=kind;refresh();});
   b.dataset.kind=kind;b.setAttribute('aria-pressed',String(kind===category));return b;
  }));
  if(options.home){
   const guide=button('🖼 布置參考',()=>openHomeReference(state(),options.room||'room',{art:art(),save:options.browseOnly||options.embedded?null:save,done:()=>{bag.close();roomChanged?.();changed?.();}}));
   guide.setAttribute('aria-label','布置參考圖');tabs.prepend(guide);
  }
  status.textContent=[note||options.note,'體力 '+vitals.energy+'／100　生命 '+vitals.hp+'／'+vitals.maxHP].filter(Boolean).join('　');status.hidden=false;
  observer?.disconnect();list.replaceChildren();
  const pictures=new Map();
  observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting||!bag.open||!list.contains(entry.target))continue;
    const canvas=entry.target;observer.unobserve(canvas);const i=pictures.get(canvas);
    void drawItemPicture(canvas,art(),i).catch(()=>canvas.replaceWith(element('span',i.icon||icons[i.kind])));
   }
  },{root:list,rootMargin:'90px'});
  for(const item of items.filter(i=>category==='all'||i.kind===category)){
   const tile=element('li'),name=item.name+(item.kind==='seeds'?'種子':'');tile.dataset.item=item.kind+':'+item.id;
   const outfit=item.kind==='clothes'&&item.id.endsWith('-original')&&walkCharacter(item.character)?.image;
   const src=item.thumb||outfit;
   if(src){const img=element('img');img.alt='';img.loading='lazy';img.src=mediaUrl(src);tile.append(img);}
   else if(['bait','tool'].includes(item.kind))tile.append(element('span',item.icon||icons[item.kind]));
   else{const cv=element('canvas');cv.width=200;cv.height=170;cv.setAttribute('aria-hidden','true');tile.append(cv);pictures.set(cv,item);observer.observe(cv);}
   const food=foodFor(item);
   if(!food)tile.append(element('strong',name),element('small','× '+item.quantity));
   if(food){
    tile.className='pack-food-row';
    tile.append(foodDetails(food,item.quantity,vitals));
    const reason=options.foodDisabled?.()||(foodIsFull(vitals)?'體力和生命都滿了':'');
    const b=button('🥄 吃一份',()=>{
     decayEnergy(state().life.nutrition);const before=foodVitals(state());
     const result=options.eat?options.eat(item):eatFromBackpack(state(),item,save);
     if(result){changed?.();if(options.afterEat){bag.close();options.afterEat(foodChangeText(before,foodVitals(state())));return;}}
     refresh(result?'吃了一份'+name+'，'+foodChangeText(before,foodVitals(state()))+'。':result===null?'尚未儲存，食物仍在背包。':'這份食物目前無法使用。',true);
    });
    b.setAttribute('aria-label','吃一份'+name);b.disabled=!!reason;
    tile.append(b);
    if(reason&&!foodIsFull(vitals))tile.querySelector('.food-details').append(element('small',reason));
   }else if(item.kind==='gallery'){
    tile.append(element('small','到展示室換風格'));
   }else if(options.home&&!options.browseOnly&&['furniture','wallpaper'].includes(item.kind)&&decorate){
    tile.append(button(item.kind==='furniture'?'布置':'換風格',()=>leaveFor(decorate,item)));
   }else if(options.home&&!options.browseOnly&&wardrobe&&((item.kind==='clothes'&&item.roles?.includes(state().companions.active))||item.kind==='tool'&&state().companions.active==='rabbit')){
    tile.append(button('去換裝',()=>leaveFor(wardrobe,item)));
   }else if(!options.browseOnly&&item.kind==='card'&&cards){tile.append(button('看收藏',()=>leaveFor(cards,item)));}
   else if(item.kind==='seeds'||item.kind==='bait')tile.append(element('small',item.kind==='seeds'?'農田播種':'池塘垂釣'));
   list.append(tile);
  }
  if(!list.childElementCount)list.append(element('li','目前沒有可用的物品。'));
  list.scrollTop=top;
 }
 function open(next={}){
  if(bag.open)return;stop();options=next;category='all';title.textContent=options.home?'🎒 我的物品':'🎒 背包';
  bag.showModal();refresh(next.notice||'');close.focus({preventScroll:true});
 }
 bag.addEventListener('keydown',e=>e.stopPropagation());
 bag.addEventListener('close',()=>{if(!bag.open)observer?.disconnect();});
 return {open,close:()=>{if(bag.open)bag.close();},get busy(){return bag.open;}};
}
