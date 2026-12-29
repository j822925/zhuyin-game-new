import {asset,btn,coins,pic,node,position} from './district-estates.js';

export function showProperty(ui,i){
 const {theme,id,price}=ui;
 let look=0,inside=false,ready=false,preview=0;
 const root=node('div','dh-property'),top=node('div','dh-bar'),main=node('div','dh-plans');
 const name=node('h2','',ui.street+'・'+(i+1)+' 號地');
 const wallet=coins(ui.view.stars);
 top.append(btn('‹',ui.nav,'dh-x','兩塊建地'),name,wallet,btn('✕',ui.close,'dh-x','回社區'));
 const left=node('div','dh-paper'),tabs=node('div','dh-tabs'),image=node('div','dh-scene');
 const outside=btn('看外觀',()=>paint(false)),room=btn('看屋內',()=>paint(true));
 tabs.append(outside,room);
 const caption=node('strong','dh-caption');
 left.append(tabs,image,caption);
 const right=node('div','dh-choice'),list=node('div','dh-looks');
 const heading=node('h3','','選一間喜歡的家');
 const info=node('p','dh-quote'),buy=btn('',confirm,'dh-ok dh-build','蓋房子');
 right.append(heading,list,info,buy);
 main.append(left,right);root.append(top,main);
 function update(){
  const stars=ui.view.stars,short=price-stars;
  wallet.textContent='★ '+stars;wallet.ariaLabel=stars+' 星幣';
  info.textContent=short>0?'還差 '+short+' 星幣':'買好還有 '+(stars-price)+' 星幣';
  buy.disabled=short>0||!ready;
  buy.replaceChildren(node('span','','蓋房子'),coins(price));
 }
 function paint(interior){
  inside=interior;
  const turn=++preview;
  outside.setAttribute('aria-pressed',String(!inside));room.setAttribute('aria-pressed',String(inside));
  Array.from(list.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===look)));
  image.replaceChildren();image.classList.toggle('dh-indoors',inside);
  const base=pic(inside?asset(id):ui.map,inside?theme.theme:ui.street,'dh-backdrop');
  image.append(base);
  const photos=[base];
  if(!inside){
   for(const [j,h] of ui.view.street.lots.entries()){
    if(i!==j&&!h)continue;
    const k=i===j?look:h.look;
    const home=position(pic(asset(id,k),theme.names[k],'dh-map-house'),id,j);
    if(i===j){
     home.classList.add('dh-target');
     const marker=position(node('div','dh-marker'),id,j);marker.append(node('b','','▼'));image.append(marker);
     photos.push(home);
    }
    image.append(home);
   }
  }
  ready=false;update();
  caption.textContent=inside?theme.theme+'・家具另購':theme.names[look];
  Promise.all(photos.map(img=>img.decode())).then(()=>{
   if(turn===preview){ready=true;update();}
  },()=>{
   if(turn!==preview)return;
   ready=false;update();
   image.append(btn('重新載入圖片',()=>paint(inside),'dh-again'));
  });
 }
 theme.names.forEach((n,k)=>{
  const b=btn('',()=>{look=k;paint(false);},'dh-look',n);
  b.append(pic(asset(id,k)),node('span','',n));list.append(b);
 });
 function confirm(){
  if(buy.disabled||ui.busy)return;
  ui.question('蓋好「'+theme.names[look]+'」？',
   '付 '+price+' 星幣，還有 '+(ui.view.stars-price)+' 星幣。\n房子蓋好就固定囉，家具要另外買。',
   [['再看看'],['確定蓋屋',build,'dh-ok']],pic(asset(id,look)));
 }
 async function build(){
  try{await ui.change({kind:'house',lot:i,price,look});}
  catch(e){if(!ui.conflict(e))update();return;}
  const done=node('div','dh-built');
  const controls=node('div','dh-actions');
  controls.append(btn('回社區',ui.close),btn('進屋布置',()=>ui.visit(i),'dh-ok'));
  done.append(node('h2','','新家蓋好了！'),pic(asset(id,look),theme.names[look]),node('strong','',theme.names[look]),coins(ui.view.stars),controls);
  ui.page('built',done);
 }
 ui.page('property',root);paint(false);
}
