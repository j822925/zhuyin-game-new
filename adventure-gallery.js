import {cabinets,galleryCollection,galleryLayout,moveExhibit,fits} from './adventure-gallery-model.js';
import {drawCase,maskCounter,cabinetTarget,cabinetAt,galleryGeometry} from './adventure-gallery-art.js';
import {GALLERY_STYLES,ownedGalleryStyles,activeGalleryStyle,selectGalleryStyle} from './data/gallery-styles.js';
import {preparePieces} from './home-piece-art.js';
import {adventureMediaUrl} from './adventure-media.js';
import {floorRoute} from './adventure-floor-route.js';
import {loadArt,drawRabbit} from './adventure-art.js';
import {loadWalker,drawWalker} from './adventure-characters.js';
import {equippedOutfit} from './adventure-model.js';
import {ensureClothingArt,drawClothing} from './adventure-clothing.js';
import {ensureHomeArt} from './adventure-home-art.js';
import {drawFurnitureThumb} from './adventure-room.js';

const make=(tag,cls='')=>Object.assign(document.createElement(tag),{className:cls});
const button=(text,click)=>{const b=make('button');b.type='button';b.textContent=text;b.onclick=click;return b;};
let artJob;
function bitmap(src){const im=new Image();im.src=src;return im.decode().then(()=>im);}
const exitPoint={x:86,y:508};
export function galleryWalkable(x,y,style='jade'){
 const u=x*1.5,v=y*1.5;
 if(u<100||u>1436||v<585||v>990)return false;
 // Physical footprints at the glass bases leave an aisle behind the front row.
 for(const id of ['left','right','acorn','berry']){
   const [l,,r,b]=galleryGeometry(style,id)[0];
   if(u>l-10&&u<r+10&&v>b-(id==='left'||id==='right'?146:98)&&v<b+10)return false;
 }
 return true;
}
export {exitPoint as galleryExit};
export async function openGallery(student){
 if(!student||document.querySelector('dialog.gallery-room')||document.querySelector('#world')?.dataset.area!=='kitchen')return;
 if(globalThis.ForestAccess&&!(await globalThis.ForestAccess.check()))return;
 const dialog=make('dialog','gallery-room');dialog.setAttribute('aria-label','小屋展示室');
 const head=make('header'),title=make('h2');title.textContent='展示室';
 const floor=make('div','gallery-floor'),canvas=make('canvas');canvas.tabIndex=0;canvas.setAttribute('aria-label','展示室，點地板或用方向鍵走動；點展櫃布置。');
 const panel=make('section','gallery-panel'),msg=make('output','gallery-note');msg.setAttribute('aria-live','polite');
 const close=()=>dialog.close();const styles=make('select','gallery-styles');styles.setAttribute('aria-label','展示室風格');
 head.append(title,styles,button('布置展櫃',()=>edit(cabinets[0])));floor.append(canvas,msg);dialog.append(head,floor,panel);document.body.append(dialog);
 panel.hidden=true;dialog.showModal();canvas.focus();msg.textContent='點展櫃擺收藏，點地板走動';
 const ctx=canvas.getContext('2d'),images=new Map(),held=new Set(),hero={x:503,y:627,direction:0,phase:0,moving:false};
 let state,owned,placed,art,walker,bg,style,dead=false,frame=0,last=0,route=[],arrive=null,selected,choice,preview=null,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 dialog.addEventListener('gallery-pause',()=>{held.clear();route=[];arrive=null;hero.moving=false;});
 function refresh(){state=student.currentState;owned=galleryCollection(state);placed=galleryLayout(state);}
 refresh();
 style=activeGalleryStyle(state);
 const walkable=(x,y)=>galleryWalkable(x,y,style);
 for(const g of GALLERY_STYLES)if(ownedGalleryStyles(state).includes(g.id))styles.add(new Option(g.name,g.id));
 styles.value=style;styles.disabled=styles.length===1;
 async function changeStyle(id){
  const spec=GALLERY_STYLES.find(g=>g.id===id);if(!spec)return;
  styles.disabled=true;
  try{
   const image=await bitmap(adventureMediaUrl(spec.src));if(dead)return;
   if(id!==style){
     const next=selectGalleryStyle(student.currentState,id);
     if(!next||!student.save(next)){msg.textContent='風格尚未更換，請稍後再試。';return;}
     style=id;held.clear();route=[];arrive=null;preview=null;
     if(!walkable(hero.x,hero.y))Object.assign(hero,{x:503,y:627});
     refresh();msg.textContent='已換成'+spec.name+'，收藏都在原來的展櫃。';
   }
   bg=image;dialog.dataset.style=style;
  }catch{msg.textContent='風格圖片暫時無法載入。';}
  finally{styles.value=style;styles.disabled=styles.length===1;}
 }
 styles.onchange=()=>changeStyle(styles.value);
 function hidePanel(){panel.hidden=true;selected=null;preview=null;canvas.focus();}
 dialog.addEventListener('cancel',e=>{if(!panel.hidden){e.preventDefault();hidePanel();}});
 dialog.addEventListener('close',()=>{dead=true;cancelAnimationFrame(frame);dialog.remove();document.querySelector('.gallery-kitchen-door')?.focus();},{once:true});
 async function loadPictures(){
  try{
   artJob??=loadArt().catch(e=>{artJob=null;throw e;});art=await artJob;
   if(dead)return;
   const outfit=equippedOutfit(state);await Promise.allSettled([ensureClothingArt(outfit),loadWalker(state.companions?.active||'rabbit').then(w=>walker=w)]);
   const keys=[...new Set(owned.filter(i=>i.f).map(i=>i.f.atlas||'furniture'))];
   await Promise.allSettled([preparePieces(art,owned),...keys.map(key=>ensureHomeArt(art,[key],{spatial:false}))]);
   await Promise.allSettled(owned.map(async item=>{
    if(item.relic){images.set(item.id,await bitmap('assets/baisha-relics/'+item.relic+'.webp'));return;}
    const thumb=make('canvas');thumb.width=thumb.height=128;drawFurnitureThumb(thumb,art,item.id);images.set(item.id,thumb);
   }));
   dialog.dataset.loaded=String(images.size);
   for(const b of panel.querySelectorAll('[data-exhibit]'))addThumbnail(b,b.dataset.exhibit);
  }catch{if(!dead)msg.textContent='收藏圖片暫時未載入，回廚房後可以再試。';}
 }
 function draw(){
  if(bg)ctx.drawImage(bg,0,0,1024,682);
  else{ctx.fillStyle='#ad8766';ctx.fillRect(0,0,1024,682);}
  const exhibits=preview?[...placed.filter(p=>p.id!==preview.id),preview]:placed;
  if(!bg)return;
  ctx.save();ctx.scale(1024/1536,682/1024);
  for(const k of cabinets)drawCase(ctx,k,exhibits,images,preview,style,selected?.id);
  ctx.restore();
  if(art&&panel.hidden){
   const opts={...hero,height:126+(hero.y-390)*.15,outfit:equippedOutfit(state),wand:false,walking:hero.moving&&!reduced};
   if(!drawClothing(ctx,art,opts)){if(walker)drawWalker(ctx,art,walker,opts);else drawRabbit(ctx,art,opts);}
   ctx.save();ctx.scale(1024/1536,682/1024);
   for(const k of cabinets.slice(5,7)){
     const [l,t,r,b]=galleryGeometry(style,k.id)[0];
     if(hero.y*1.5<t||hero.y*1.5>b||hero.x*1.5<l-112||hero.x*1.5>r+112)continue;
     maskCounter(ctx,style,k,bg);drawCase(ctx,k,placed,images,null,style);
   }
   ctx.restore();
  }
 }
 function tick(now){
  if(dead)return;
  const dt=Math.min(.05,(now-(last||now))/1000);last=now;
  const kx=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft')),ky=Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'));
  let dx=kx,dy=ky,dist=Math.hypot(dx,dy),step=dt*160;
  if(!dist&&route.length){dx=route[0].x-hero.x;dy=route[0].y-hero.y;dist=Math.hypot(dx,dy);step=Math.min(step,dist);}
  hero.moving=dist>.01;
  if(hero.moving){
   const x=hero.x+step*dx/dist,y=hero.y+step*dy/dist;
   if(walkable(x,y)){hero.x=x;hero.y=y;}else{route=[];arrive=null;}
   hero.direction=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?0:2;
   if(!reduced)hero.phase+=dt*9;
  }
  if(route.length&&dist<=step+.01){route.shift();if(!route.length&&arrive){const cb=arrive;arrive=null;cb();}}
  const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  const w=Math.max(1,Math.round(box.width*dpr)),h=Math.max(1,Math.round(box.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(w/1024,0,0,h/682,0,0);draw();frame=requestAnimationFrame(tick);
 }
 function walk(to,cb){
  held.clear();
  if(Math.hypot(hero.x-to.x,hero.y-to.y)<9){route=[];arrive=null;cb?.();return;}
  route=floorRoute(hero,to,1024,682,8,walkable);arrive=route.length?cb:null;
 }
 const doorway=button('↩ 回廚房',()=>walk(exitPoint,close));
 doorway.className='gallery-exit-point';doorway.setAttribute('aria-label','走回廚房');floor.append(doorway);
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*1024/r.width,y=(e.clientY-r.top)*682/r.height;
  const k=['acorn','berry','left','right','main','rack','window','wall-left','wall-right'].map(id=>cabinets.find(v=>v.id===id)).find(c=>cabinetAt(style,c,x,y));
  if(!panel.hidden){if(k)edit(k,choice);return;}
  if(k){walk(cabinetTarget(style,k),()=>edit(k));return;}
  if(x<97&&y>150&&y<520){walk(exitPoint,close);return;}walk({x,y});
 };
 dialog.onkeydown=e=>{e.stopPropagation();if(panel.hidden&&e.key.startsWith('Arrow')){e.preventDefault();held.add(e.key);route=[];arrive=null;}};
 dialog.onkeyup=e=>{e.stopPropagation();held.delete(e.key);};
 canvas.onblur=()=>held.clear();
 function addThumbnail(b,id){
  const im=images.get(id);if(!im||b.querySelector('canvas'))return;
  const thumb=make('canvas');thumb.width=thumb.height=48;thumb.getContext('2d').drawImage(im,0,0,48,48);b.prepend(thumb);
 }
 function edit(k,chosen){
  selected=k;choice=chosen;preview=null;held.clear();route=[];arrive=null;refresh();panel.hidden=false;panel.replaceChildren();
  const top=make('div','gallery-toolbar'),select=make('select');select.setAttribute('aria-label','選擇展示櫃');
  cabinets.forEach(c=>select.add(new Option(c.name,c.id)));select.value=k.id;select.onchange=()=>edit(cabinets.find(c=>c.id===select.value),chosen);
  top.append(select,button('完成',hidePanel));panel.append(top);
  const list=make('div','gallery-items'),detail=make('div','gallery-detail');panel.append(list,detail);
  if(!owned.length){detail.textContent='收集到娃娃、展示品或封印寶物後，就可以放進展櫃。';return;}
  for(const item of owned){
   const b=button('',()=>edit(k,item.id));b.dataset.exhibit=item.id;addThumbnail(b,item.id);
   const label=make('span');label.textContent=item.name;b.append(label);b.disabled=item.placed;
   if(item.placed){b.title='已擺在其他房間，先從原處收回';label.append('（屋內）');}
   b.setAttribute('aria-pressed',String(item.id===chosen));list.append(b);
  }
  const item=owned.find(i=>i.id===chosen);if(!item){detail.textContent='選一件收藏，再選展櫃裡的位置。';return;}
  function save(c,row,slot){
   const live=student.currentState,layout=moveExhibit(live,item.id,c,row,slot);
   if(!layout||!student.save({...live,gallery:layout})){msg.textContent='還沒存好，請稍後重試。';return;}
   msg.textContent=c?item.name+'已擺好。':item.name+'已收回收藏。';edit(k,item.id);
  }
  const old=placed.find(p=>p.id===item.id),available=placed.filter(p=>p.id!==item.id);
  if(old)detail.append(button('收回收藏',()=>save(null)));
  const positions=make('div','gallery-slots');let count=0;
  const confirm=button('確定擺放',()=>{if(preview)save(k.id,preview.row,preview.slot);});confirm.disabled=true;
  for(let row=k.rows-1;row>=0;row--)for(let slot=0;slot<k.size;slot++){
   if(!fits(k,slot,row,item.size,available))continue;
   const levels=k.rows===3?['下層 ','中層 ','上層 ']:['下層 ','上層 '];
   const label=(k.rows>1?levels[row]:'位置 ')+(slot+1);const b=button(label,()=>{
    preview={id:item.id,caseId:k.id,row,slot,size:item.size};for(const peer of positions.children)peer.setAttribute('aria-pressed',String(peer===b));confirm.disabled=false;
   });positions.append(b);count++;
  }
  const observe=button('近看',()=>{const im=images.get(item.id);if(!im)return;
   const box=make('div','gallery-loupe'),pic=make('canvas');pic.width=pic.height=192;pic.getContext('2d').drawImage(im,0,0,192,192);
   box.append(pic,document.createTextNode(item.name),button('收起',()=>box.remove()));detail.querySelector('.gallery-loupe')?.remove();detail.append(box);});
  detail.append(observe,positions);if(count)detail.append(confirm);else detail.append(document.createTextNode('這個展櫃的空間不足。'));
 }
 frame=requestAnimationFrame(tick);
 void changeStyle(style);
 void loadPictures();
}
