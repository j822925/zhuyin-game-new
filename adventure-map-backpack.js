import {inventoryItems,TRADE_KINDS} from './adventure-trade-inventory.js';
import {drawItemPicture} from './adventure-item-picture.js';

const icons={all:'🎒',furniture:'🪑',wallpaper:'🏠',clothes:'👕',bait:'🪱',seeds:'🌱',meal:'🍲',harvest:'🧺',fish:'🐟'};

export function createMapBackpack({state,art,stop,openFood}){
 const bag=document.createElement('dialog');bag.className='island-backpack';bag.setAttribute('aria-labelledby','island-backpack-title');
 bag.innerHTML='<header><h2 id="island-backpack-title">🎒 我的背包</h2><button type="button" data-food>🍽 吃東西</button><button type="button" data-close>回地圖</button></header><nav aria-label="物品分類"></nav><ul aria-label="持有物"></ul>';
 document.body.append(bag);
 const tabs=bag.querySelector('nav'),list=bag.querySelector('ul');
 let observer;
 function open(){
  if(bag.open)return;
  stop();const items=inventoryItems(state());
  const kinds=['all',...new Set(items.map(item=>item.kind))];
  tabs.replaceChildren();
  for(const kind of kinds){
   const tab=document.createElement('button');tab.type='button';tab.dataset.kind=kind;
   tab.textContent=icons[kind]+' '+TRADE_KINDS[kind];tab.onclick=()=>choose(kind);tabs.append(tab);
  }
  function choose(kind){
   observer?.disconnect();list.replaceChildren();list.scrollTop=0;
   for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.kind===kind));
   const shown=items.filter(item=>kind==='all'||kind===item.kind);
   observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     if(!entry.isIntersecting||!bag.open||!list.contains(entry.target))continue;
     const card=entry.target;observer.unobserve(card);
     const canvas=card.querySelector('canvas'),item=shown[Number(card.dataset.index)];
     if(canvas)void drawItemPicture(canvas,art(),item).catch(()=>{canvas.replaceWith(document.createTextNode(item.icon||icons[item.kind]));});
    }
   },{root:list,rootMargin:'80px'});
   for(const [index,item] of shown.entries()){
    const card=document.createElement('li');card.dataset.index=index;
    const picture=document.createElement(item.kind==='bait'?'span':'canvas');
    if(item.kind==='bait')picture.textContent=item.icon||icons.bait;
    else{picture.width=200;picture.height=170;}
    picture.setAttribute('aria-hidden','true');
    const label=document.createElement('strong');label.textContent=item.name+(item.kind==='seeds'?'種子':'');
    const count=document.createElement('small');count.textContent='× '+item.quantity;
    card.append(picture,label,count);list.append(card);observer.observe(card);
   }
   if(!shown.length)list.append(Object.assign(document.createElement('li'),{textContent:'背包裡還沒有物品。'}));
  }
  bag.showModal();choose('all');bag.querySelector('[data-close]').focus({preventScroll:true});
 }
 bag.querySelector('[data-close]').onclick=()=>bag.close();
 bag.querySelector('[data-food]').onclick=()=>{bag.close();openFood();};
 bag.addEventListener('keydown',event=>event.stopPropagation());
 bag.addEventListener('close',()=>{if(!bag.open)observer?.disconnect();});
 return {open,get busy(){return bag.open;}};
}
