import {HOME_STYLES,furnitureFor} from './data/home-furniture.js';
import {ZONE_SHOPS} from './data/zone-shops.js';
import {REFERENCE_ROOMS,referenceRoom} from './data/home-reference-plans.js';
import {furnitureProductId} from './furniture-instance.js';
export function openHomeReference(state,area){
 const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const dialog=node('dialog');dialog.className='home-reference';dialog.setAttribute('aria-label','布置參考圖');
 const head=node('header'),title=node('h2','布置參考圖'),close=node('button',document.querySelector('.island-backpack[open]')?'回到物品':'回到布置');close.type='button';close.onclick=()=>dialog.close();head.append(title,close);
 const filters=node('nav');
 function selector(label,values,value){const wrap=node('label',label),select=node('select');select.setAttribute('aria-label',label);
   for(const [id,name] of values)select.add(new Option(name,id));
   select.value=value;select.onchange=show;wrap.append(select);filters.append(wrap);return select;
 }
 const theme=selector('風格',HOME_STYLES.map(s=>[s.id,s.name]),HOME_STYLES.some(s=>s.id===state.wallpaper)?state.wallpaper:'daisy');
 const rooms=selector('空間',Object.entries(REFERENCE_ROOMS),REFERENCE_ROOMS[area]?area:'corner');
 const photo=node('img'),caption=node('h3'),list=node('ul'),message=node('p');
 const details=node('section'),stage=node('div');stage.className='reference-layout';details.append(caption,list);stage.append(photo,details);
 function show(){
   const p=referenceRoom(theme.value,rooms.value);photo.alt=p.title+'布置參考圖';photo.src='assets/home-guides-20261212/'+p.style+'-'+p.room+'.webp';
   caption.textContent=p.title;list.replaceChildren();
   for(const id of p.items){const f=furnitureFor(id),owned=state.furnitureOwned.some(i=>furnitureProductId(i)===id);
    const stores=ZONE_SHOPS.filter(z=>z.products.some(i=>i.kind==='furniture'&&i.id===id)).map(z=>z.name);
    if(!f.zoneShop&&!f.starter&&!f.giftOnly)stores.unshift('家具店');
    const row=node('li'),name=node('strong',f.name),source=node('small',f.starter?'初始家具':(stores[0]||'收藏')+'　✦ '+f.price);
    if(owned)name.append(' ✓');row.append(name,source);list.append(row);
   }
   message.textContent='';
 }
 photo.onerror=()=>{message.textContent='參考圖暫時未載入。';const retry=node('button','重試');retry.onclick=show;message.append(retry);};
 dialog.append(head,filters,stage,message);document.body.append(dialog);show();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('keydown',e=>e.stopPropagation());dialog.showModal();close.focus();
}
