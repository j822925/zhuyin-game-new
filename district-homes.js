import {installCrafts} from './district-craft-art.js';
import {housePrice,validStreet} from './district-house-model.js';
import {districts,asset,btn,coins,pic,node,position,readableError} from './district-estates.js';
import {showProperty} from './district-property.js';
import {enterRoom} from './district-house-room.js';

let style;
async function ensureStyle(){
 if(!style)style=new Promise((resolve,reject)=>{
  const link=document.createElement('link');
  link.rel='stylesheet';link.href='district-homes.css?v=20261229-crafts3';
  link.onload=resolve;
  link.onerror=()=>{link.remove();style=null;reject(Error('unavailable'));};
  document.head.append(link);
 });
 return style;
}
export async function connectLots({world,entry,host,panel,id,zone,street,map,bridge,art,stop,toast,open}){
 const theme=districts[id];
 if(!theme)return;
 await ensureStyle();
 art=installCrafts(art);
 let view=null,reading=null,busy=false,d=null,dispose=null,back=null,notice,seal=0;
 const live=()=>host.open&&world.isConnected&&entry.isConnected;
 const mounted=()=>!!d?.open&&live();
 function adopt(receipt){
  if(!validStreet(receipt?.street)||!Number.isSafeInteger(receipt.stars))throw Error('invalid');
  view=receipt;
  if(live())mark();
 }
 async function reload(){
  if(!reading)reading=bridge.send({kind:'street',zone:id}).then(adopt).finally(()=>{reading=null;});
  return reading;
 }
 function mark(){
  world.querySelectorAll('.estate-lot').forEach(b=>b.remove());
  theme.sites.forEach(([x,y],i)=>{
   const h=view?.street.lots[i],name=h?theme.names[h.look]:'看屋';
   const b=btn('',()=>start(i),'estate-lot '+(h?'estate-built':'estate-post'),(h?'進入'+name:name)+'・'+(i+1)+' 號地');
   position(b,id,i);b.dataset.lot=i;
   if(h)b.append(pic(asset(id,h.look),name));
   else b.style.top=(y-4)+'%';
   const label=node('span','estate-sign',h?'進屋':'看屋');
   label.prepend(node('b','',h?'⌂':'✦'));
   b.append(label);world.append(b);
  });
 }
 function close(){
  if(!d||busy)return;
  finish();
  d.close();d.remove();d=null;
  host.removeAttribute('data-inside-property');
  if(live())entry.focus({preventScroll:true});
 }
 function finish(){
  seal++;
  dispose?.();dispose=null;back=null;
 }
 function page(type,body,exit=close,cleanup){
  finish();if(!mounted())return;
  d.dataset.sheet=type;
  d.replaceChildren(body,notice);
  notice.hidden=true;back=exit;dispose=cleanup;
  d.focus({preventScroll:true});
 }
 function hint(message){
  if(!mounted())return;
  const s=++notice.sequence;
  notice.textContent=message;notice.hidden=false;
  setTimeout(()=>{if(notice.sequence===s)notice.hidden=true;},3400);
 }
 function lock(on){
  busy=on;if(!d)return;
  d.setAttribute('aria-busy',String(on));
  for(const el of d.children)if(el!==notice)el.inert=on;
  if(on){notice.sequence++;notice.textContent='確認中…';notice.hidden=false;}
  else notice.hidden=true;
 }
 function nav(){
  const wrap=node('div','dh-overview'),top=node('div','dh-bar');
  top.append(node('h2','',street),coins(view.stars),btn('✕',close,'dh-x','回社區'));
  const cards=node('div','dh-two');
  view.street.lots.forEach((h,i)=>{
   const card=btn('',()=>visit(i),'dh-deed', (i+1)+' 號地・'+(h?'進屋':'看屋'));
   const icon=h?pic(asset(id,h.look),theme.names[h.look]):node('strong','dh-empty-lot','🏡');
   card.append(node('span','dh-index', (i+1)+' 號地'),icon,node('strong','',h?theme.names[h.look]:'空地'),node('span','dh-ribbon',h?'進屋  ›':'看屋  ›'));
   cards.append(card);
  });
  wrap.append(top,cards);page('list',wrap);
 }
 async function change(params){
  if(busy||!mounted())throw Error('pending_save');
  lock(true);
  const data={...params,zone:id,revision:view.street.revision,op:crypto.randomUUID()};
  const stillWaiting=setTimeout(()=>{if(busy&&mounted())notice.textContent='正在核對，請稍等。';},3900);
  try{
   let receipt;
   for(let i=0;i<2;i++){
    try{receipt=await bridge.send(data);break;}
    catch(e){
     if(e?.data?.street)adopt(e.data);
     if((e?.data&&!e.transient)||['login_required','pending_save','forest_tab_changed'].includes(e.message))throw e;
     if(!i){notice.textContent='重新核對中…';continue;}
     // A read-only status check is the last resort. Never create a new
     // purchase ID or advance the quote until ownership is known.
     try{
      receipt=await bridge.send({kind:'street',zone:id,check:data.op});
     }catch{
      view=null;throw Error('uncertain');
     }
     if(receipt.op!==data.op){
      if(receipt.street.revision!==data.revision){
       adopt(receipt);throw Object.assign(Error('changed'),{data:receipt});
      }
      throw Error('unconfirmed');
     }
    }
   }
   if(!mounted())throw Error('closed');
   adopt(receipt);
   return receipt;
  }finally{clearTimeout(stillWaiting);lock(false);}
 }
 function question(title,description,options,illustration=null){
  if(!mounted()||busy||d.querySelector('.dh-shade'))return;
  const previous=back,overlay=node('div','dh-shade'),box=node('section','dh-prompt');
  box.setAttribute('role','alertdialog');box.setAttribute('aria-label',title);
  const main=d.firstElementChild,actions=node('div','dh-actions');
  main.inert=true;
  function dismiss(){
   overlay.remove();main.inert=false;back=previous;
   d.focus({preventScroll:true});
  }
  back=dismiss;
  box.append(node('h3','',title));
  if(illustration)box.append(illustration);
  if(description)box.append(node('p','',description));
  for(const [label,act,cls] of options)actions.append(btn(label,()=>{dismiss();act?.();},cls||''));
  box.append(actions);overlay.append(box);d.append(overlay);actions.firstChild.focus({preventScroll:true});
 }
 const ui={get view(){return view;},get modal(){return d;},get busy(){return busy;},get key(){return bridge.key+':'+id;},
  id,street,map,zone,art,theme,price:housePrice(id),hint,change,question,page,nav,close,visit,
  conflict(e){
   if(!mounted())return;
   if(e.message==='uncertain'){
    const status=node('div','dh-status');
    status.append(node('h3','','還沒收到結果'),node('p','','連線後先查詢，請勿重複購買。'),
     btn('查詢進度',()=>start(),'dh-ok'),btn('回社區',close));
    page('error',status);return true;
   }
   if(['changed','price_changed','already_owned','forest_tab_changed','login_required','not_available','forest_closed'].includes(e.message)){
    const text=readableError(e);
    const recover=['changed','already_owned'].includes(e.message)&&e.data?.street;
    if(!recover)view=null;
    const box=node('div','dh-status');
    box.append(node('p','',text),btn(recover?'重新查看':'回社區',recover?nav:close,'dh-ok'));
    page('error',box);return true;
   }
   hint(readableError(e));return false;
  }
 };
 function visit(i){
  if(!mounted()||busy)return;
  if(view.street.lots[i])enterRoom(ui,i);
  else showProperty(ui,i);
 }
 async function start(i){
  if(!live()||busy||!panel.hidden)return;
  if(!d){
   stop();
   d=node('dialog','district-home');d.setAttribute('aria-label',street+'住宅');d.tabIndex=-1;
   d.style.setProperty('--dh-accent',theme.color);d.style.setProperty('--dh-paper',theme.paper);
   host.setAttribute('data-inside-property','');
   (document.fullscreenElement||document.body).append(d);
   notice=node('div','dh-notice');notice.setAttribute('role','status');notice.sequence=0;
   d.addEventListener('keydown',e=>e.stopPropagation());
   d.oncancel=e=>{e.preventDefault();if(!busy)back?.();};
   d.showModal();
  }
  if(!view){
   const wait=node('div','dh-status');wait.append(node('p','','正在找房子…'),btn('回社區',close));
   page('wait',wait);
   const turn=seal;
   try{await reload();}
   catch(e){
    if(!mounted()||turn!==seal)return;
    wait.replaceChildren(node('p','',readableError(e)),btn('再試一次',()=>start(i),'dh-ok'),btn('回社區',close));
    return;
   }
   if(!mounted()||turn!==seal)return;
  }
  if(i==null)nav();else visit(i);
 }
 entry.onclick=()=>start();entry.disabled=false;
 if(!live())return;
 // Never charge, grant or remove a lot just by visiting a street.
 if(open)void start();
 else try{await reload();}catch{if(live())entry.title='重新載入我的房子';}
}
