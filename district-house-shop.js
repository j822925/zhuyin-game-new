import {btn,node,coins} from './district-estates.js';
import {saleInZone,MAX_ITEMS} from './district-house-model.js';

export function shelfArt(art,id,preview=false){
 const wrap=node('span','dh-sample'),canvas=node('canvas','');
 canvas.width=preview?390:216;canvas.height=preview?312:156;
 let angle;
 if(preview){
  angle=art.previewAngle(id);
  wrap.classList.add('dh-turntable');
  const spin=delta=>{
   angle=(angle+delta+8)%8;
   art.thumb(canvas,id,angle);
  };
  wrap.append(btn('↶',()=>spin(-1),'dh-x','向左轉'),canvas,btn('↷',()=>spin(1),'dh-x','向右轉'));
 }else wrap.append(canvas);
 const fill=()=>{
  if(!wrap.isConnected)return;
  art.load({id}).then(()=>{
   if(!wrap.isConnected)return;
   art.thumb(canvas,id,angle);
  }).catch(()=>{if(wrap.isConnected)wrap.replaceChildren(node('span','dh-broken','圖片待載'));});
 };
 queueMicrotask(fill);
 return wrap;
}
const styleFor={bud:'berry',stone:'acorn',sand:'ocean',sail:'acorn',shell:'ocean',whale:'honey',watch:'acorn',port:'daisy',bridge:'moon',deep:'moon'};
export function stock(art,z){
 const options=art.catalog.filter(f=>saleInZone(f,z));
 // Feature the village's own stock first. Long shelves can still be paged.
 const local=options.filter(f=>f.zoneShop),matching=options.filter(f=>!f.zoneShop&&f.style===styleFor[z]);
 const featured=[...local,...matching];
 const seating=f=>f.deck?.[3]==='座墊'||/床(?!頭)|沙發|椅|凳|長榻/.test(f.name);
 const tables=f=>!seating(f)&&(/桌|櫃|架|茶几/.test(f.name)&&f.key!=='armour'||/桌面|吧檯|箱頂/.test(f.deck?.[3]));
 return [
  ['特色',featured],['床椅',options.filter(seating)],['桌櫃',options.filter(tables)],
  ['擺飾',options.filter(f=>!seating(f)&&!tables(f))],['全部',options]
 ].filter(([,list])=>list.length);
}
export function openShop(ui,i,onReturn,browse={}){
 const {art}=ui,root=node('div','dh-shop'),top=node('div','dh-bar'),filters=node('nav','dh-filters'),grid=node('div','dh-goods'),pager=node('div','dh-pager');
 const wallet=coins(ui.view.stars),rows=stock(art,ui.id);
 let {category=0,start=0}=browse;
 if(!Number.isInteger(category)||!rows[category])category=0;
 if(!Number.isInteger(start)||start<0)start=0;
 const perPage=()=>root.clientHeight<495?6:root.clientWidth<610?6:8;
 const back=()=>{if(!ui.busy)onReturn();};
 top.append(btn('‹',back,'dh-x','回屋內'),node('h2','',ui.street+'・家具店'),wallet);
 root.append(top,filters,grid,pager);
 const observer=new ResizeObserver(()=>{if(perPage()!==capacity)paint();});
 let capacity;
 ui.page('shop',root,back,()=>observer.disconnect());observer.observe(root);
 function paint(){
  capacity=perPage();
  const [,list]=rows[category];
  start=Math.min(Math.floor(start/capacity)*capacity,Math.floor((list.length-1)/capacity)*capacity);
  Object.assign(browse,{category,start});
  filters.replaceChildren();
  rows.forEach(([title],idx)=>{
   const b=btn(title,()=>{category=idx;start=0;paint();});
   b.setAttribute('aria-pressed',String(category===idx));filters.append(b);
  });
  grid.replaceChildren();grid.dataset.columns=capacity/2;
  for(const f of list.slice(start,start+capacity)){
   const card=btn('',()=>offer(f),'dh-product',f.name+'・'+f.price+' 星幣');
   card.dataset.product=f.id;
   if(f.localCraft)card.dataset.localCraft='在地';
   card.append(shelfArt(art,f.id),node('strong','',f.name),coins(f.price));
   grid.append(card);
  }
  const prev=btn('‹',()=>{start-=capacity;paint();},'dh-x','上一頁');
  const next=btn('›',()=>{start+=capacity;paint();},'dh-x','下一頁');
  prev.disabled=start===0;next.disabled=start+capacity>=list.length;
  pager.replaceChildren(prev,node('strong','',Math.floor(start/capacity)+1+' / '+Math.ceil(list.length/capacity)),next);
 }
 function offer(f){
  if(ui.busy||!root.isConnected)return;
  const rest=ui.view.stars-f.price,full=ui.view.street.lots[i].items.length>=MAX_ITEMS;
  const name=ui.theme.names[ui.view.street.lots[i].look];
  const owned=ui.view.street.lots[i].items.filter(k=>art.product(k)?.id===f.id).length;
  const detail=full?'這間屋子的家具已滿。':rest<0?'還差 '+(-rest)+' 星幣':name+(owned?' 已有 '+owned+' 件，再買一件？':'・只放這間屋')+'\n付 '+f.price+' 星幣，還有 '+rest+' 星幣。';
  const options=[['再看看']];
  if(!full&&rest>=0)options.push(['買下布置',()=>buy(f),'dh-ok']);
  ui.question(f.name,detail,options,shelfArt(art,f.id,f.localCraft));
 }
 async function buy(f){
  if(ui.busy||!root.isConnected)return;
  try{
   const v=await ui.change({kind:'piece',lot:i,id:f.id,price:f.price});
   onReturn(v.street.lots[i].items.at(-1));
  }catch(e){
   if(ui.conflict(e))return;
   wallet.textContent='★ '+ui.view.stars;wallet.ariaLabel=ui.view.stars+' 星幣';
   if(!e.data)ui.hint('沒有收到結果。再試一次會先核對星幣。');
  }
 }
 paint();
}
