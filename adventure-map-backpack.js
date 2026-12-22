import {createFurnitureFinder,furnitureSections,ownedFurniture,preferredCopy} from './home-furniture-filter.js';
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
import {foodAction,guideText} from './adventure-hunger-reading.js';

const icons={all:'🎒',furniture:'🪑',wallpaper:'🏠',gallery:'🏛️',clothes:'👕',bait:'🪱',seeds:'🌱',meal:'🍲',harvest:'🥕',fish:'🐟',card:'🃏',tool:'🪄',relic:'💎'};
const kinds={...TRADE_KINDS,card:'收藏卡',tool:'道具',relic:'展示寶物'};
const foodFor=i=>i.kind==='meal'?RECIPES[i.id]:i.kind==='harvest'?RAW_FOOD[i.id]:null;
export function backpackItems(state,{home=false,foodOnly=false}={}){
 const owned=inventoryItems(state);
 if(foodOnly)return owned.filter(i=>foodFor(i));
 if(!home)return owned.filter(i=>foodFor(i)||['seeds','bait'].includes(i.kind));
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
export function createMapBackpack({state,art,stop,save,changed,roomChanged,decorate,wardrobe,cards,goFarm,id='island-backpack'}){
 const bag=element('dialog');bag.className='island-backpack unified-backpack';bag.id=id;
 const header=element('header'),title=element('h2');title.id=id+'-title';bag.setAttribute('aria-labelledby',title.id);
 const close=button('✕',()=>bag.close());close.setAttribute('aria-label','關閉物品欄');header.append(title,close);
 const status=element('p');status.className='pack-status';status.setAttribute('role','status');
 const tabs=element('nav');tabs.setAttribute('aria-label','物品分類');
 const list=element('ul');list.setAttribute('aria-label','持有物');bag.append(header,tabs,status,list);document.body.append(bag);
 const farmLink=element('div');farmLink.className='pack-farm-link';farmLink.hidden=true;
 if(goFarm){
  const farmButton=button('',()=>{if(!farmLink.hidden)leaveFor(goFarm);});
  foodAction(farmButton,true);
  farmLink.append(guideText('沒有食物了'),farmButton);header.after(farmLink);
 }
 let options={},category='all',observer,finder;
 function furnitureList(items,overview=false){
  const products=new Map(items.filter(item=>item.kind==='furniture').map(item=>[item.id,item]));
  const displayed=new Set(((globalThis.ForestStudent?.currentState??state()).gallery?.items??[]).map(p=>p.id));
  const inventory=ownedFurniture(state(),options.room,displayed).filter(row=>products.has(row.product.id));
  if(overview){
   // Keep all other categories and their existing actions in their original
   // order. Only the block of furniture tiles is broken into labelled sections.
   const sorted=furnitureSections(inventory).flatMap(group=>group.items.map(({product},index)=>{
    const item=products.get(product.id);
    return index?item:{...item,heading:group.label+' · '+group.count+' 件'};
   }));
   let index=0;
   return items.map((item,i)=>{
    if(item.kind==='furniture')return sorted[index++]||item;
    return items[i-1]?.kind==='furniture'?{...item,heading:'🎒 其他物品'}:item;
   });
  }
  if(!finder){
   finder=createFurnitureFinder(()=>{if(bag.open&&category==='furniture')refresh('',false,true);});
   status.before(finder.root);
  }
  finder.root.hidden=false;
  const sections=finder.results(inventory),count=sections.reduce((n,g)=>n+g.count,0);
  const result=sections.flatMap(g=>g.items.map(({product,copies,matches},index)=>{
   const item=products.get(product.id),instanceId=preferredCopy(matches);
   const heading=index===0?g.label+' · '+g.count+' 件':'';
   const locations=new Map();
   for(const copy of matches)locations.set(copy.label,(locations.get(copy.label)||0)+1);
   const summary=[...locations].map(([name,n])=>name+(copies.length>1?' × '+n:'')).join('、');
   return {...item,instanceId,heading,summary,quantity:copies.length};
  }));
  status.textContent=result.length?result.length+' 種家具，共 '+count+' 件':'沒有符合的家具。點 ↺ 看全部。';
  return result;
 }
 function leaveFor(action,item){bag.close();options.beforeAction?.();action(item);}
 function refresh(note='',preserveScroll=false,filterOnly=false){
  if(!filterOnly)decayEnergy(state().life.nutrition);
  const vitals=foodVitals(state());
  const items=backpackItems(state(),options),top=preserveScroll?list.scrollTop:0;
  // Inspect all foods, not just the selected backpack tab. Seeds, bait,
  // uncooked fish and non-edible ingredients do not count as a meal.
  farmLink.hidden=!goFarm||options.allowFarm===false||items.some(foodFor)||
    (options.hungry&&vitals.energy>=(options.required||1));
  const available=['all',...new Set(items.map(i=>i.kind))];if(!available.includes(category))category='all';
  tabs.replaceChildren(...available.map(kind=>{
   const b=button(icons[kind]+' '+kinds[kind],()=>{category=kind;refresh();});
   b.dataset.kind=kind;b.setAttribute('aria-pressed',String(kind===category));return b;
  }));
  if(options.home&&!options.foodOnly){
   const guide=button('🖼 布置參考',()=>openHomeReference(state(),options.room||'room',{art:art(),save:options.browseOnly||options.embedded?null:save,done:()=>{bag.close();roomChanged?.();changed?.();}}));
   guide.setAttribute('aria-label','布置參考圖');tabs.prepend(guide);
  }
  status.textContent=[note||options.note,'體力 '+vitals.energy+'／100　生命 '+vitals.hp+'／'+vitals.maxHP].filter(Boolean).join('　');status.hidden=false;
  if(finder)finder.root.hidden=category!=='furniture';
  bag.dataset.packCategory=category;
  observer?.disconnect();list.replaceChildren();
  const pictures=new Map();
  observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting||!bag.open||!list.contains(entry.target))continue;
    const canvas=entry.target;observer.unobserve(canvas);const i=pictures.get(canvas);
    void drawItemPicture(canvas,art(),i).catch(()=>canvas.replaceWith(element('span',i.icon||icons[i.kind])));
   }
  },{root:list,rootMargin:'90px'});
  const visible=items.filter(i=>category==='all'||i.kind===category);
  const grouped=options.home&&(category==='furniture'||category==='all');
  for(const item of grouped?furnitureList(visible,category==='all'):visible){
   if(item.heading){
    const heading=element('li',item.heading);heading.className='pack-furniture-group';list.append(heading);
   }
   const tile=element('li'),name=item.name+(item.kind==='seeds'?'種子':'');tile.dataset.item=item.kind+':'+item.id;
   const outfit=item.kind==='clothes'&&item.id.endsWith('-original')&&walkCharacter(item.character)?.image;
   const src=item.thumb||outfit;
   if(src){const img=element('img');img.alt='';img.loading='lazy';img.src=mediaUrl(src);tile.append(img);}
   else if(['bait','tool'].includes(item.kind))tile.append(element('span',item.icon||icons[item.kind]));
   else{const cv=element('canvas');cv.width=200;cv.height=170;cv.setAttribute('aria-hidden','true');tile.append(cv);pictures.set(cv,item.kind==='furniture'?{...item,area:options.room||'room',roomStyle:state().wallpaper}:item);observer.observe(cv);}
   const food=foodFor(item);
   if(!food)tile.append(element('strong',name),element('small',(item.summary?'持有 ':'')+'× '+item.quantity));
   if(item.summary)tile.append(element('small',item.summary));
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
     if(options.hungry)b.replaceChildren('🥄 ',guideText('吃一份'));
     b.setAttribute('aria-label','吃一份'+name);b.disabled=!!reason;
    tile.append(b);
    if(reason&&!foodIsFull(vitals))tile.querySelector('.food-details').append(element('small',reason));
   }else if(item.kind==='gallery'){
    tile.append(element('small','到展示室換風格'));
   }else if(options.home&&!options.browseOnly&&['furniture','wallpaper'].includes(item.kind)&&decorate){
    if(item.instanceId===null)tile.append(element('small','到展示室收回'));
    else tile.append(button(item.kind==='furniture'?'布置':'換風格',()=>leaveFor(decorate,item)));
   }else if(options.home&&!options.browseOnly&&wardrobe&&((item.kind==='clothes'&&item.roles?.includes(state().companions.active))||item.kind==='tool'&&state().companions.active==='rabbit')){
    tile.append(button('去換裝',()=>leaveFor(wardrobe,item)));
   }else if(!options.browseOnly&&item.kind==='card'&&cards){tile.append(button('看收藏',()=>leaveFor(cards,item)));}
   else if(item.kind==='seeds'||item.kind==='bait')tile.append(element('small',item.kind==='seeds'?'農田播種':'池塘垂釣'));
   list.append(tile);
  }
  if(!list.childElementCount&&category!=='furniture'&&farmLink.hidden){
   const empty=element('li');
   if(options.hungry&&vitals.energy>=(options.required||1)){
    empty.append(guideText('體力夠了'),guideText('繼續冒險吧'));
    empty.style.gridColumn='1 / -1';
   }else empty.textContent='目前沒有可用的物品。';
   list.append(empty);
  }
  list.scrollTop=top;
 }
 function open(next={}){
  if(bag.open)return;stop();options=next;category='all';finder?.reset();
  if(options.hungry)title.replaceChildren('🍙 ',guideText('吃東西'));
  else title.textContent=options.home?'🎒 我的物品':'🎒 背包';
  bag.dataset.hungry=String(!!options.hungry);
  bag.showModal();refresh(next.notice||'');close.focus({preventScroll:true});
 }
 bag.addEventListener('keydown',e=>e.stopPropagation());
 bag.addEventListener('close',()=>{if(!bag.open)observer?.disconnect();});
 return {open,close:()=>{if(bag.open)bag.close();},get busy(){return bag.open;}};
}
