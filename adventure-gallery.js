import {decodeSceneImage} from './adventure-image.js';
import {islandFrameClock} from './adventure-frames.js';
import {cabinets,galleryCollection,galleryLayout,moveExhibit,fits} from './adventure-gallery-model.js';
import {makeCaseLayers} from './adventure-gallery-cases.js';
import {caseCamera,exhibitAt,imageContent,drawCase,maskCounter,cabinetTarget,cabinetAt,galleryGeometry} from './adventure-gallery-art.js';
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
function bitmap(src){const im=new Image();im.src=src;return decodeSceneImage(im).then(()=>im);}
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
function slotLabel(k,row,slot){
 const levels=k.rows===3?['下層 ','中層 ','上層 ']:['下層 ','上層 '];
 return (k.rows>1?levels[row]:'位置 ')+(slot+1);
}
export function exhibitLabels(owned,locations){
 const counts=new Map(),seen=new Map();
 for(const item of owned)counts.set(item.name,(counts.get(item.name)||0)+1);
 return owned.map(item=>{
  const num=(seen.get(item.name)||0)+1;seen.set(item.name,num);
  const title=counts.get(item.name)>1?item.name+' · 第'+num+'件':item.name;
  const old=locations.get(item.id),k=old&&cabinets.find(c=>c.id===old.caseId);
  const where=k?k.name+' · '+slotLabel(k,old.row,old.slot):item.placed?'屋內，先收回':'可擺 · '+item.size+' 格';
  return {title,item,old,where};
 });
}
export async function openGallery(student,sharedArt){
 const available=()=>student&&!document.querySelector('dialog.gallery-room')&&document.querySelector('#world')?.dataset.area==='kitchen';
 if(!available())return;
 if(globalThis.ForestAccess&&!(await globalThis.ForestAccess.check()))return;
 if(!available())return;
 const dialog=make('dialog','gallery-room');dialog.setAttribute('aria-label','小屋展示室');
 const head=make('header'),title=make('h2');title.textContent='展示室';
 const floor=make('div','gallery-floor'),canvas=make('canvas');canvas.tabIndex=0;canvas.setAttribute('aria-label','展示室，點地板或用方向鍵走動；點展櫃布置。');
 const panel=make('section','gallery-panel'),msg=make('output','gallery-note');msg.setAttribute('aria-live','polite');
 const close=()=>dialog.close();const styles=make('select','gallery-styles');styles.setAttribute('aria-label','展示室風格');
 head.append(title,styles,button('布置展櫃',()=>edit(cabinets[0])));floor.append(canvas,msg);dialog.append(head,floor,panel);document.body.append(dialog);
 panel.hidden=true;dialog.showModal();canvas.focus();msg.textContent='點展櫃擺收藏，點地板走動';
 const ctx=canvas.getContext('2d'),images=new Map(),held=new Set(),hero={x:503,y:627,direction:0,phase:0,moving:false};
 let focused=false,filter='free';
 let state,owned,placed,art,walker,bg,paintCases,style,dead=false,frame=0,settleUntil=0,route=[],arrive=null,selected,choice,preview=null,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const elapsed=islandFrameClock();
 function repaint(){if(!dead&&!frame)frame=requestAnimationFrame(tick);}
 const size=typeof ResizeObserver==='function'?new ResizeObserver(repaint):null;
 size?.observe(canvas);
 window.addEventListener('resize',repaint);
 function pause(){held.clear();route=[];arrive=null;repaint();}
 window.addEventListener('blur',pause);
 dialog.addEventListener('gallery-pause',pause);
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
   const layers=makeCaseLayers(id,galleryGeometry,image);
   if(id!==style){
     const next=selectGalleryStyle(student.currentState,id);
     if(!next||!student.save(next)){msg.textContent='風格尚未更換，請稍後再試。';return;}
     style=id;held.clear();route=[];arrive=null;
     if(!walkable(hero.x,hero.y))Object.assign(hero,{x:503,y:627});
     refresh();msg.textContent='已換成'+spec.name+'，收藏都在原來的展櫃。';
   }
   paintCases=layers;bg=image;dialog.dataset.style=style;repaint();
  }catch{
   if(!dead){
    msg.textContent='風格圖片暫時無法載入。';
    const retry=button('再試一次',()=>{msg.replaceChildren();void changeStyle(id);});
    retry.style.pointerEvents='auto';msg.append(retry);
   }
  }
  finally{styles.value=style;styles.disabled=styles.length===1;}
 }
 styles.onchange=()=>changeStyle(styles.value);
 function hidePanel(){panel.hidden=true;focused=false;selected=null;preview=null;choice=null;updateZoom();panel.replaceChildren();canvas.focus();}
 dialog.addEventListener('cancel',e=>{if(!panel.hidden){e.preventDefault();hidePanel();}});
 dialog.addEventListener('close',()=>{
  dead=true;cancelAnimationFrame(frame);size?.disconnect();
  window.removeEventListener('resize',repaint);window.removeEventListener('blur',pause);
  dialog.remove();document.querySelector('.gallery-kitchen-door')?.focus();
 },{once:true});
 async function loadPictures(){
  try{
   // Reuse the room's decoded atlas. Standalone previews still load their own.
   art=sharedArt??await (artJob??=loadArt().catch(e=>{artJob=null;throw e;}));
   if(dead)return;
   repaint();
   const outfit=equippedOutfit(state);await Promise.allSettled([ensureClothingArt(outfit),loadWalker(state.companions?.active||'rabbit').then(w=>walker=w)]);
   if(dead)return;
   repaint();
   const keys=[...new Set(owned.filter(i=>i.f).map(i=>i.f.atlas||'furniture'))];
   await Promise.allSettled([preparePieces(art,owned),...keys.map(key=>ensureHomeArt(art,[key],{spatial:false}))]);
   if(dead)return;
   // Each physical copy has a separate slot but shares the same product art.
   const products=new Map();
   await Promise.allSettled(owned.map(async item=>{
    if(item.relic){images.set(item.id,await bitmap('assets/baisha-relics/'+item.relic+'.webp'));return;}
    let thumb=products.get(item.f.id);
    if(!thumb){
     thumb=make('canvas');thumb.width=thumb.height=160;drawFurnitureThumb(thumb,art,item.id);
     products.set(item.f.id,thumb);
    }
    images.set(item.id,thumb);
   }));
   if(dead)return;
   dialog.dataset.loaded=String(images.size);repaint();
   for(const b of panel.querySelectorAll('[data-exhibit]'))addThumbnail(b,b.dataset.exhibit);
  }catch{if(!dead)msg.textContent='收藏圖片暫時未載入，回廚房後可以再試。';}
 }
 function draw(){
  if(!bg){ctx.fillStyle='#ad8766';ctx.fillRect(0,0,1024,682);return;}
  const exhibits=preview?[...placed.filter(p=>p.id!==preview.id),preview]:placed;
  const view=caseCamera(style,focused&&selected,canvas.width/canvas.height);
  ctx.save();ctx.scale(1024/view.w,682/view.h);ctx.translate(-view.x,-view.y);
  ctx.drawImage(bg,0,0,1536,1024);
  paintCases(ctx);
  for(const k of cabinets)drawCase(ctx,k,exhibits,images,preview,style,focused?null:selected?.id);
  ctx.restore();
  if(art&&panel.hidden){
   const opts={...hero,walkActor:reduced?null:hero,height:126+(hero.y-390)*.15,outfit:equippedOutfit(state),wand:false,walking:hero.moving&&!reduced};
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
  frame=0;
  if(dead||!dialog.open)return;
  const dt=elapsed(now,60);
  if(!dt){repaint();return;}
  const moving=hero.moving;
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
  ctx.setTransform(w/1024,0,0,h/682,0,0);draw();
  // Legacy outfits need the final half-step before their standing pose.
  if(moving&&!hero.moving&&!reduced)settleUntil=now+120;
  if(held.size||route.length||hero.moving||now<settleUntil)repaint();
 }
 function walk(to,cb){
  held.clear();
  if(Math.hypot(hero.x-to.x,hero.y-to.y)<9){route=[];arrive=null;cb?.();return;}
  route=floorRoute(hero,to,1024,682,8,walkable);arrive=route.length?cb:null;
  if(!route.length&&cb===close){close();return;}
  repaint();
 }
 const doorway=button('↩ 回廚房',()=>walk(exitPoint,close));
 doorway.className='gallery-exit-point';doorway.setAttribute('aria-label','走回廚房');floor.append(doorway);
 const zoom=button('看全室',()=>{focused=!focused;updateZoom();});
 zoom.className='gallery-zoom';zoom.hidden=true;floor.append(zoom);
 function updateZoom(){
  repaint();
  zoom.hidden=panel.hidden;
  floor.classList.toggle('gallery-focus',focused);
  msg.textContent=panel.hidden?'點展櫃擺收藏，點地板走動':focused?selected.name+' · 點展品就能選取':'點選要布置的展櫃';
  zoom.textContent=focused?'看全室':'放大展櫃';
  canvas.setAttribute('aria-label',panel.hidden?'展示室，點地板或用方向鍵走動，點展櫃布置。':
   (focused?selected.name+'，點選櫃內的收藏。':'全室，點選要布置的展櫃。'));
 }
 canvas.onpointerdown=e=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*1024/r.width,y=(e.clientY-r.top)*682/r.height;
  if(focused&&selected&&!panel.hidden){
   const view=caseCamera(style,selected,r.width/r.height),p=exhibitAt(style,selected,placed,view.x+view.w*x/1024,view.y+view.h*y/682);
   if(p){filter='here';edit(selected,p.id,true);}
   return;
  }
  const k=['acorn','berry','left','right','main','rack','window','wall-left','wall-right'].map(id=>cabinets.find(v=>v.id===id)).find(c=>cabinetAt(style,c,x,y));
  if(!panel.hidden){if(k){focused=true;edit(k,choice);}return;}
  if(k){walk(cabinetTarget(style,k),()=>edit(k));return;}
  if(x<97&&y>150&&y<520){walk(exitPoint,close);return;}walk({x,y});
 };
 dialog.onkeydown=e=>{e.stopPropagation();if(panel.hidden&&e.target!==styles&&e.key.startsWith('Arrow')){e.preventDefault();held.add(e.key);route=[];arrive=null;repaint();}};
 dialog.onkeyup=e=>{e.stopPropagation();held.delete(e.key);};
 canvas.onblur=()=>held.clear();
 function addThumbnail(b,id){
  const im=images.get(id);if(!im||b.querySelector('canvas'))return;
  const thumb=make('canvas');thumb.width=thumb.height=96;
  drawContained(thumb,im);b.prepend(thumb);
 }
 function drawContained(pic,im){
  const src=imageContent(im),s=Math.min(pic.width/src[2],pic.height/src[3]);
  const w=src[2]*s,h=src[3]*s;
  pic.getContext('2d').drawImage(im,...src,(pic.width-w)/2,(pic.height-h)/2,w,h);
 }
 function showItem(item,caption){
  let im=images.get(item.id);
  if(!im){msg.textContent='圖片載入中，請稍後再試。';return;}
  const box=make('dialog','gallery-loupe'),pic=make('canvas');
  box.setAttribute('aria-label',caption);pic.width=pic.height=420;
  if(item.f){im=make('canvas');im.width=im.height=420;drawFurnitureThumb(im,art,item.id);}
  drawContained(pic,im);
  box.append(pic,document.createTextNode(caption),button('收起',()=>box.close()));
  box.onclose=()=>box.remove();box.onclick=e=>{if(e.target===box)box.close();};
  dialog.append(box);box.showModal();
 }
 function edit(k,chosen,reveal=false){
  const prior=panel.querySelector('.gallery-items');
  const scroll=prior&&!panel.hidden&&[prior.scrollLeft,prior.scrollTop];
  if(panel.hidden){focused=true;filter='free';}
  selected=k;choice=chosen;preview=null;held.clear();route=[];arrive=null;refresh();
  panel.hidden=false;panel.replaceChildren();updateZoom();
  const top=make('div','gallery-toolbar'),select=make('select');select.setAttribute('aria-label','選擇展示櫃');
  cabinets.forEach(c=>select.add(new Option(c.name,c.id)));select.value=k.id;
  select.onchange=()=>{focused=true;edit(cabinets.find(c=>c.id===select.value),choice);};
  top.append(select,button('完成',hidePanel));panel.append(top);
  const tabs=make('div','gallery-filters'),list=make('div','gallery-items'),detail=make('div','gallery-detail');
  panel.append(tabs,list,detail);
  const locations=new Map(placed.map(p=>[p.id,p]));
  const rows=exhibitLabels(owned,locations);
  const groups={free:rows.filter(r=>!r.item.placed&&!r.old),here:rows.filter(r=>r.old?.caseId===k.id),all:rows};
  if(!chosen&&!groups[filter].length&&filter==='free'&&!scroll)filter=groups.here.length?'here':'all';
  for(const [key,name] of [['free','可擺'],['here','本櫃'],['all','全部']]){
   const tab=button(name+' '+groups[key].length,()=>{filter=key;edit(k,null,true);});
   tab.setAttribute('aria-pressed',String(filter===key));tabs.append(tab);
  }
  const active=rows.find(r=>r.item.id===chosen);
  let activeBtn;
  for(const {item,title,where} of groups[filter]){
   const b=button('',()=>edit(k,item.id));b.dataset.exhibit=item.id;addThumbnail(b,item.id);
   const label=make('span'),hint=make('small');label.textContent=title;hint.textContent=where;
   b.append(label,hint);b.disabled=item.placed;b.setAttribute('aria-label',title);b.setAttribute('aria-description',where);
   if(item.placed)b.title='已擺在其他房間，先從原處收回';
   b.setAttribute('aria-pressed',String(item.id===chosen));list.append(b);
   if(item.id===chosen)activeBtn=b;
  }
  if(scroll&&!reveal){list.scrollLeft=scroll[0];list.scrollTop=scroll[1];}
  if(reveal&&activeBtn)activeBtn.scrollIntoView({block:'nearest',inline:'nearest'});
  if(!list.children.length)list.textContent=filter==='here'?'這座展櫃還是空的。':'沒有可擺的收藏。';
  if(!active||active.item.placed){
   detail.textContent=owned.length?'選一件收藏，再選位置。':'收集到娃娃、展示品或封印寶物後，就可以放進展櫃。';return;
  }
  const {item,old,title,where}=active;
  function save(c,row,slot){
   const live=student.currentState,layout=moveExhibit(live,item.id,c,row,slot);
   if(!layout||!student.save({...live,gallery:layout})){msg.textContent='還沒存好，請稍後重試。';return;}
   filter=c?'here':'free';edit(k,item.id,true);
   msg.textContent=c?item.name+'已擺好。':item.name+'已收回收藏。';
  }
  const available=placed.filter(p=>p.id!==item.id),summary=make('div','gallery-summary');
  const name=make('strong'),origin=make('small');
  name.textContent=title;origin.textContent=old?where:'需要 '+item.size+' 格';
  summary.append(name,origin);
  const observe=button('近看',()=>showItem(item,title+' · '+where));
  const info=make('div','gallery-info');info.append(summary,observe);detail.append(info);
  const positions=make('div','gallery-slots');let count=0;
  const side=k.id==='left'||k.id==='right';
  if(side)positions.classList.add('gallery-side-slots');
  const actions=make('div','gallery-actions');
  const confirm=button('確定擺放',()=>{if(preview)save(k.id,preview.row,preview.slot);});confirm.disabled=true;
  for(let row=k.rows-1;row>=0;row--)for(let slot=0;slot<k.size;slot++){
   if(!fits(k,slot,row,item.size,available)){
    if(side&&item.size<=k.tall){
     const blocked=button(slotLabel(k,row,slot),()=>{});blocked.disabled=true;
     blocked.title=slot+item.size>k.size?'剩下的空間不夠':'這格已有收藏';positions.append(blocked);
    }
    continue;
   }
   const b=button(slotLabel(k,row,slot),()=>{
    preview={id:item.id,caseId:k.id,row,slot,size:item.size};repaint();
    msg.textContent=title+' · '+slotLabel(k,row,slot)+'（試放）';
    for(const peer of positions.children)peer.setAttribute('aria-pressed',String(peer===b));
    confirm.disabled=false;
   });positions.append(b);count++;
  }
  if(count)detail.append(positions);
  else detail.append(document.createTextNode('這裡放不下，試試其他展櫃。'));
  if(old)actions.append(button('收回收藏',()=>save(null)));
  if(count)actions.append(confirm);
  detail.append(actions);
 }
 repaint();
 void changeStyle(style);
 void loadPictures();
}
