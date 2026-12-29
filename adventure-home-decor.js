import {installHomeInputGuard} from './home-input-guard.js';
import {layerNeighbours,previewLayer} from './home-layers.js';
import {furnitureVisualBounds} from './home-spatial-art.js';
import {alignNeighbor} from './home-neighbor-alignment.js';
import {openHomeReference} from './adventure-home-reference.js';
import {floorPosition,facingOptions,effectiveTurn,TURN_NAMES} from './home-spatial-model.js';
import {furnitureSurfaces,planSurfacePlacement,surfaceCapacityText,surfaceDistance} from './furniture-surfaces.js';
import {wallPosition} from './data/home-wall-furniture.js';
import {completeAction} from './adventure-action-feedback.js';
import {hasEnergy} from './adventure-food-model.js';
import {FURNITURE,layoutFor,surfaceLayoutFor,visibleHomeGroups,isInterior,hasFurnitureOverlap,canPlaceFurniture,placementState,furnitureSurfacePlan,canReachInterior,placeFurniture,storeFurniture} from './adventure-model.js';
import {furnitureFor} from './data/home-furniture.js';
import {canRestOn,classPrize} from './class-prize-display.js';
import {createFurnitureFinder,ownedFurniture} from './home-furniture-filter.js';
import {ensureHomeArt} from './adventure-home-art.js?v=20261010-light2';
import {ensureWardrobeArt} from './adventure-wardrobe-art.js';
import {ensureRoomShell} from './home-room-shells.js';
import {drawFurnitureThumb} from './adventure-room.js';
import {WALLPAPERS,ensureWallpaperThumbs,applyWallpaper} from './adventure-wallpaper.js';
import {preparePieces} from './home-piece-art.js';
import {turnPaintings} from './data/home-turn-art.js';
import {prepareTurns} from './home-furniture-turns.js';
import {turnControl,coveredShelf} from './home-turn-profile.js';
export function createHomeDecor(api){
 const $=id=>document.getElementById(id);let version=0,wallpaperChoice=0,loading=false,category='furniture',wallpaper=null,autoOrient=true,autoSurfaceFacing=true,placementSnapshot=null;
 const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href=new URL('./home-spatial.css?v=20261215-layers',import.meta.url).href;document.head.append(stylesheet);
 const exit=$('decor-close');exit.textContent='完成布置';exit.setAttribute('aria-label','完成布置，回到房間');
 const reference=document.createElement('button');reference.type='button';reference.id='decor-reference';reference.textContent='🖼 布置參考';reference.onclick=()=>openHomeReference(api.state(),api.scene().area,{art:api.art(),save:api.save,player:api.scene().player,done:()=>{close();api.changed();completeAction("place");}});exit.before(reference);
 const resetView=document.createElement('button');resetView.type='button';resetView.id='decor-reset-view';resetView.textContent='↺ 重整畫面';resetView.onclick=()=>{api.stopMoving();inputGuard.reset();scene().marker=null;scene().resize();resize();window.scrollTo(0,0);};exit.before(resetView);
 const controls=document.createElement('div');controls.id='decor-position-tools';$('decor-hint').before(controls);
 const rooms=document.createElement('nav');rooms.id='decor-rooms';rooms.setAttribute('aria-label','選擇房間');
 for(const [id,name]of Object.entries({room:'客廳',kitchen:'廚房',bedroom:'臥室',bathroom:'衛浴'})){const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.room=id;b.onclick=async()=>{close();await api.switchArea?.(id);open();};rooms.append(b);}$('decor-panel').querySelector('header').after(rooms);
 const choose=document.createElement('button');choose.type='button';choose.id='decor-choose';choose.textContent='📦 換一件';choose.onclick=()=>{scene().placement=null;update();};controls.before(choose);
 const resize=()=>{if(!scene()?.editing)return;const r=$('decor-panel').getBoundingClientRect(),screen=$('world').getBoundingClientRect(),bottom=r.width>screen.width*.7;scene().decorInsets=bottom?{top:12,bottom:screen.bottom-r.top+12}:{top:12,right:screen.right-r.left+12};};
 const observer=new ResizeObserver(resize);observer.observe($('decor-panel'));window.addEventListener('resize',resize);
 const state=()=>api.state(),scene=()=>api.scene(),area=()=>scene().area;
 // The gallery saves independently. Resolve its latest physical item ids at
 // selection and confirmation, never in the pointer-move preview loop.
 const exhibits=()=>new Set(((globalThis.ForestStudent?.currentState??state()).gallery?.items??[]).map(p=>p.id));
 const exhibitNotice='這件正在展示，請先到展示室收回。';
 const layoutSnapshot=()=>JSON.stringify(['room','kitchen','bedroom','bathroom'].map(a=>layoutFor(state(),a)));
 const inputGuard=installHomeInputGuard({stage:$('map-stage'),panel:$('decor-panel'),enabled:()=>!!scene()?.editing});
 const finder=createFurnitureFinder(()=>{
  if(!scene()?.editing||category!=='furniture'||scene().placement)return;
  $('furniture-palette').scrollTop=0;void palette();update();
 });
 $('decor-styles').setAttribute('aria-label','家具分類與風格');
 $('decor-styles').replaceChildren(finder.root);
 $('decor-categories').innerHTML=[['furniture','🪑 家具與裝飾'],['wallpaper','🏠 室內風格']].map(([id,name])=>`<button type="button" data-decor-category="${id}">${name}</button>`).join('');
 $('decor-categories').querySelectorAll('button').forEach(b=>b.onclick=()=>{category=b.dataset.decorCategory;scene().placement=null;scene().wallpaperPreview=null;wallpaper=null;void palette();update();});
 function open(){return openPalette('furniture');}
 function openPalette(nextCategory){if(!isInterior(scene()?.area)||api.blocked())return;api.stopMoving();scene().editing=true;scene().placement=null;document.body.classList.add('decorating');$('decor-panel').hidden=false;finder.reset();category=nextCategory;wallpaper=null;$('decor-categories').hidden=false;const ready=palette();update();return ready;}
 let paintObserver;
 function loadOne(f){return Promise.all([ensureHomeArt(api.art(),[f.atlas||'furniture']),preparePieces(api.art(),[f])]);}
 function close(){version++;paintObserver?.disconnect();paintObserver=null;inputGuard.reset();if(!scene())return;scene().editing=false;scene().placement=null;scene().wallpaperPreview=null;scene().decorInsets=null;wallpaper=null;$('decor-panel').hidden=true;document.body.classList.remove('decorating','decor-placing');$('world').dataset.placement='';$('world').dataset.placementValid='false';$('world').focus({preventScroll:true});}
 async function palette(){
  paintObserver?.disconnect();paintObserver=null;
  $('decor-categories').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.decorCategory===category)));
  $('decor-wallet').textContent=`✦ ${state().stars}`;$('decor-styles').hidden=category!=='furniture';$('decor-panel').querySelector('.decor-actions').hidden=!['furniture','wallpaper'].includes(category);
  $('decor-store').hidden=category==='wallpaper';$('decor-place').textContent=category==='wallpaper'?'換上整套風格 ✓':'放好了 ✓';$('decor-cancel').textContent=category==='wallpaper'?'取消預覽':'取消移動';
  if(category==='wallpaper'){await wallpaperPalette();return;}
  const token=++version,currentArea=area(),displayed=exhibits();
  const sections=finder.results(ownedFurniture(state(),currentArea,displayed));
  if(currentArea==='kitchen'){
   const cooks=section=>section.items.some(row=>row.product.cooking);
   sections.sort((a,b)=>Number(cooks(b))-Number(cooks(a)));
   for(const group of sections)group.items.sort((a,b)=>Number(!!b.product.cooking)-Number(!!a.product.cooking));
  }
  const items=sections.flatMap(g=>g.items.map(row=>row.product));
  $('decor-style-note').textContent=items.length?items.length+' 種家具，共 '+sections.reduce((n,g)=>n+g.count,0)+' 件':'';
  $('furniture-palette').innerHTML=sections.map(group=>{
   const title='<h3 class="decor-furniture-group">'+group.label+' · '+group.count+' 件</h3>';
   return title+group.items.map(({product,matches})=>matches.map(({id,name,location,label})=>{
    const status=location==='gallery'?'展示中・請先到展示室收回':location==='here'?'✓ 擺放中':location==='away'?'在'+label:'已擁有・收納中';
    return `<button type="button" data-furniture="${id}" aria-pressed="${scene().placement?.id===id}" aria-label="${name}，${status}"><canvas width="180" height="150" aria-hidden="true"></canvas><span>${product.wall?"🖼️ ":""}${name}</span><small>${status}</small></button>`;
   }).join('')).join('');
  }).join('')||'<p class="decor-furniture-group">沒有符合的家具。點 ↺ 看全部。</p>';
  if(!items.length){loading=false;$('furniture-palette').setAttribute('aria-busy','false');return;}
  loading=true;$('furniture-palette').setAttribute('aria-busy','true');$('furniture-palette').querySelectorAll('button').forEach(b=>b.disabled=true);
  const list=$('furniture-palette');
  const ready=b=>{
   const id=b.dataset.furniture,f=furnitureFor(id);
   drawFurnitureThumb(b.querySelector('canvas'),api.art(),id,currentArea,state().wallpaper);
   if(displayed.has(id))return;
   if(f.areas&&!f.areas.includes(currentArea)){
    b.querySelector('small').textContent='放在'+f.areas.map(a=>({kitchen:'廚房',bathroom:'衛浴',bedroom:'臥室',room:'客廳'})[a]).join('／');return;
   }
   b.disabled=false;b.onclick=()=>select(id);
  };
  if(items.length>=50&&typeof IntersectionObserver==='function'){
   // An entire collection can contain hundreds of canvases. Only decode
   // pictures near the visible part of the drawer. A missing item stays local.
   const seen=new WeakSet();
   const visible=new IntersectionObserver(entries=>{
    if(token!==version)return;
    for(const e of entries){
     if(!e.isIntersecting||seen.has(e.target))continue;
     const button=e.target;seen.add(button);visible.unobserve(button);
     const f=furnitureFor(button.dataset.furniture);
     loadOne(f).then(()=>{if(token===version)ready(button);}).catch(()=>{
      if(token===version)button.querySelector('small').textContent='圖片沒載好，請重新選取分類。';
     });
    }
   },{root:list,rootMargin:'200px'});
   paintObserver=visible;list.querySelectorAll('button').forEach(b=>visible.observe(b));
   loading=false;list.setAttribute('aria-busy','false');return;
  }
  try{await Promise.all([ensureHomeArt(api.art(),items.map(f=>f.atlas).filter(Boolean)),preparePieces(api.art(),items)]);if(token!==version)return;
   list.querySelectorAll('button').forEach(ready);
  }catch{if(token===version)$('decor-hint').textContent='這套家具還没載入完成，點上方風格再試一次。';}
  finally{if(token===version){loading=false;$('furniture-palette').setAttribute('aria-busy','false');}}
 }
 function select(id){
  if(exhibits().has(id)){api.toast(exhibitNotice);return;}
  if(loading||category!=='furniture')return;if(!hasEnergy(state())){if(!api.needFood?.())api.toast('🥄 先吃點東西，再布置');return;}const f=furnitureFor(id);if(!f||!state().furnitureOwned.includes(id)||!api.art()[f.atlas||'furniture'])return;autoOrient=true;
  if(typeof Image!=='undefined'&&turnControl(f,!!turnPaintings[f.id])==='angles')void prepareTurns([{id,turn:1}]).catch(()=>{});
  let pos=layoutFor(state(),area()).find(p=>p.id===id);
  // A saved direction is the child's choice. Only a new item follows its host
  // automatically; attaching it must never overwrite an explicit rotation.
  autoSurfaceFacing=!pos?.facing && !Number.isInteger(pos?.turn);
  autoOrient=!Number.isInteger(pos?.turn);
  const preview={...state(),furnitureOwned:[...state().furnitureOwned,id]};
  if(!pos&&f.wall)pos=f.ceiling?{x:640,y:160}:{x:850,y:area()==='bathroom'?260:220};
  if(!pos){outer:for(let y=area()==='bathroom'?530:410;y<=650;y+=60)for(let x=330;x<=950;x+=75)if(!hasFurnitureOverlap(preview,id,{x,y},area())&&canPlaceFurniture(preview,id,{x,y},area())&&canReachInterior(placementState(preview,id,{x,y},area()),scene().player,area())){pos={x,y};break outer;}}
  scene().placement={facing:'front',...pos,id,x:pos?.x??640,y:pos?.y??550,valid:false};if(f.corner)Object.assign(scene().placement,floorPosition(scene().placement,f));update();
  $('furniture-palette').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.furniture===id)));
 }
 function move(at){const p=scene().placement;if(!p)return;const f=furnitureFor(p.id),layout=surfaceLayoutFor(state(),area());let snapped=null,best=Infinity,canSnap=false;
  if(f.small||classPrize(f))for(const host of layout.filter(x=>x.id!==p.id&&canRestOn(f,furnitureFor(x.id))))for(const [i,s]of furnitureSurfaces(furnitureFor(host.id),host).entries()){if(coveredShelf(furnitureFor(host.id),host,{surface:i}))continue;
    const distance=surfaceDistance(host,s,at),facing=surfacePlacement(p,{on:host.id,surface:i},host).facing,plan=planSurfacePlacement(p.id,host,i,layout,FURNITURE,at,{facing});if(plan.position&&distance<45&&((plan.ok&&!canSnap)||(plan.ok===canSnap&&distance<best))){best=distance;canSnap=plan.ok;snapped=plan.position;}}
  delete p.on;delete p.surface;delete p.offsetX;
  // Dragging chooses a new physical spot. Return to natural occlusion there.
  delete p.layer;delete p.layerMove;
  let next=snapped?surfacePlacement(p,snapped):(f.wall?wallPosition({...at,turn:p.turn},f,area()):floorPosition({...p,...at},f,{auto:autoOrient,area:area()}));
  if(!snapped){const aligned=alignNeighbor(p.id,next,layout,area());if(aligned&&canPlaceFurniture(state(),p.id,aligned,area()))next=aligned;}
  delete p.mount;
  if(!Number.isInteger(next.turn))delete p.turn;
  Object.assign(p,next);update();}
 function surfacePlacement(p,spot,knownHost){
  if(!autoSurfaceFacing)return {...spot,facing:p.facing||'front',...(Number.isInteger(p.turn)?{turn:p.turn}:{})};
  const host=knownHost||surfaceLayoutFor(state(),area()).find(item=>item.id===spot.on),surface=furnitureSurfaces(furnitureFor(host?.id),host)[spot.surface];
  const facing=surface?.wing?(host.mount==='corner-right'?'right':'left'):host?.mount?.startsWith('corner-')?'front':['left','right'].includes(host?.mount)?host.mount:host?.facing||'front';
  return {...spot,facing,...(Number.isInteger(host?.turn)?{turn:host.turn}:{})};
 }
 function supportChoices(p,f){
  let box=$('decor-supports');
  if(!box){
   box=document.createElement('div');box.id='decor-supports';
   box.setAttribute('role','group');box.setAttribute('aria-label','選擇擺放位置');
   $('decor-hint').before(box);
  }
  const scroll=box.dataset.item===p?.id?box.scrollTop:0;
  box.replaceChildren();box.hidden=!f?.small&&!classPrize(f);box.dataset.item=p?.id||'';
  if(box.hidden)return;
  const layout=surfaceLayoutFor(state(),area());
  for(const host of layout){
   if(host.id===p.id||host.on)continue;
   const base=furnitureFor(host.id);
   if(!canRestOn(f,base))continue;
   const name=base.name+(host.id===base.id?'':'・第'+host.id.slice(host.id.lastIndexOf('__')+2)+'件');
   furnitureSurfaces(base,host).forEach((surface,i)=>{
    const facing=surfacePlacement(p,{on:host.id,surface:i},host).facing;
    const plan=planSurfacePlacement(p.id,host,i,layout,FURNITURE,undefined,{facing});
    const b=document.createElement('button');b.type='button';
    const behind=coveredShelf(base,host,{surface:i});
    b.textContent=name+'・'+surface.name+'・'+(behind?'請先轉向正面':plan.ok?(plan.moved?'整理後可放':'可放'):plan.reason==='item-too-wide'?'物品太寬':'空間不足');
    b.title=behind?'請把家具轉向正面':surfaceCapacityText(plan);b.disabled=behind||!plan.ok;
    b.setAttribute('aria-pressed',String(p.on===host.id&&p.surface===i));
    b.onclick=()=>{
     if(!plan.ok)return;
     delete p.mount;delete p.layer;delete p.layerMove;
     const spot=surfacePlacement(p,plan.position);
     if(!Number.isInteger(spot.turn))delete p.turn;
     Object.assign(p,spot);update();
    };
    box.append(b);
   });
  }
  box.hidden=!box.children.length;
  box.scrollTop=scroll;
 }
 function layerChoices(p){
  if(p.on)return;
  const groups=visibleHomeGroups(state(),p,area());
  const art=typeof Image==='function'?api.art():{pieces:api.art().pieces};
  const peers=layerNeighbours(groups,p.id,item=>furnitureVisualBounds(art,furnitureFor(item.id),{...item,roomStyle:state().wallpaper}));
  const row=document.createElement('div');row.className='decor-layers';
  row.setAttribute('role','group');row.setAttribute('aria-label','調整重疊的家具，不會移動位置');
  for(const up of [true,false]){
   const peer=up?peers.up:peers.down;
   const b=document.createElement('button');b.type='button';b.id=up?'decor-layer-up':'decor-layer-down';
   b.textContent=up?'↑ 上移一層':'↓ 下移一層';b.disabled=!peer;
   const label=peer?'移到'+furnitureFor(peer.id).name+(up?'前面':'後面'):'這一側沒有重疊的家具';
   b.title=label;b.setAttribute('aria-label',b.textContent+'，'+label);
   b.onclick=()=>{
    if(!peer||scene().placement!==p)return;
    if(placementSnapshot!==layoutSnapshot()){resetPreview('擺設有更新，請重新選擇家具。');return;}
    previewLayer(p,peer,up);update();
   };
   row.append(b);
  }
  controls.append(row);
 }
 function update(){
  const placing=!!scene()?.placement&&category==='furniture';document.body.classList.toggle('decor-placing',placing);choose.hidden=!placing;controls.hidden=!placing;rooms.hidden=placing;rooms.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===area())));controls.replaceChildren();
  if(placing){const p=scene().placement,f=furnitureFor(p.id),rotation=turnControl(f,!!turnPaintings[f.id]),diagonalTurns=rotation==='angles';const label=document.createElement('strong');label.textContent=f.name+(p.id===f.id?'':'・第'+p.id.slice(p.id.lastIndexOf('__')+2)+'件');controls.append(label);
   layerChoices(p);
   if(f.small&&diagonalTurns)for(const direction of facingOptions(f)){
    const button=document.createElement('button');button.type='button';
    button.textContent=({front:'↓ 正面',left:'← 向左',right:'→ 向右',back:'↑ 背面'})[direction];
    button.setAttribute('aria-pressed',String(effectiveTurn(p)===({front:0,right:2,back:4,left:6})[direction]));
    button.onclick=()=>{p.facing=direction;if(diagonalTurns)p.turn=({front:0,left:6,right:2,back:4})[direction];else delete p.turn;autoOrient=false;autoSurfaceFacing=false;delete p.mount;update();};controls.append(button);
   }
   if(f.corner)for(const direction of facingOptions(f)){
    const button=document.createElement('button');button.type='button';
    button.textContent=direction==='left'?'↖ 左牆角':'右牆角 ↗';
    button.setAttribute('aria-pressed',String(p.facing===direction));
    button.onclick=()=>{Object.assign(p,floorPosition({...p,x:direction==='left'?360:920},f));update();};controls.append(button);
   }
   function setTurn(value){
    p.turn=value;delete p.mount;delete p.facing;
    autoSurfaceFacing=false;autoOrient=false;update();
   }
   if(rotation==='coffee'||rotation==='armchair'){
    const coffee=rotation==='coffee',turn=effectiveTurn(p),a=coffee?[1,2,5,6].includes(turn):turn===1;
    const swap=document.createElement('button');swap.type='button';swap.textContent='↔ 左右翻面';
    swap.onclick=()=>setTurn(a?(coffee?0:7):1);controls.append(swap);
   }
   if(diagonalTurns){
   const turns=document.createElement('div');turns.className='decor-turns';
   const dir=document.createElement('strong');dir.textContent=TURN_NAMES[effectiveTurn(p)];dir.ariaLive='polite';
   function rotate(step){const b=document.createElement('button');b.type='button';b.textContent=step<0?'↶ 左轉 45°':'右轉 45° ↷';b.onclick=()=>setTurn((effectiveTurn(p)+step+8)%8);return b;}
   turns.append(rotate(-1),dir,rotate(1));controls.append(turns);
   }
   if(!f.wall&&!f.corner&&!f.ceiling&&rotation!=='fixed'){const b=document.createElement('button');b.type='button';b.textContent=f.small?(autoSurfaceFacing?'🧲 跟隨檯面':'🧭 自選方向'):autoOrient?'🧲 自動靠牆':'🧲 自由放置';b.setAttribute('aria-pressed',String(f.small?autoSurfaceFacing:autoOrient));b.onclick=()=>{delete p.mount;if(f.small){autoSurfaceFacing=!autoSurfaceFacing;if(autoSurfaceFacing)delete p.turn;if(autoSurfaceFacing&&p.on)Object.assign(p,surfacePlacement(p,p));}else{autoOrient=!autoOrient;if(autoOrient)delete p.turn;if(autoOrient)Object.assign(p,floorPosition(p,f,{auto:true,area:area()}));}update();};controls.append(b);}
  }requestAnimationFrame(resize);
  if(!['furniture','wallpaper'].includes(category)){$('decor-hint').textContent='';$('decor-supports')?.replaceChildren();return;}
  if(category==='wallpaper'){
   $('decor-supports')?.replaceChildren();
   const w=WALLPAPERS.find(w=>w.id===wallpaper),owned=!!w&&state().wallpaperOwned.includes(w.id);
   $('decor-buy').hidden=true;$('decor-buy').disabled=loading||!w||owned||state().stars<w.price;$('decor-buy').textContent=w?`用 ${w.price} 星幣買${w.name}`:'';
   $('decor-place').disabled=loading||!owned||state().wallpaper===w?.id;$('decor-cancel').disabled=!w;$('decor-hint').classList.remove('invalid');
   $('decor-hint').textContent=!w?'選已擁有的室內風格。新款在探險島地圖的家具行。':!owned?(state().stars<w.price?`還差 ${w.price-state().stars} 星幣。`:`正在預覽${w.name}，喜歡再買下。`):state().wallpaper===w.id?'四個房間已換好風格。':'正在預覽，按「換上整套風格」就會保存。';return;
  }
  const p=scene()?.placement,f=furnitureFor(p?.id),owned=!!f&&state().furnitureOwned.includes(p.id);let valid=false;
  supportChoices(p,f);
  const surfacePlan=p?.on?furnitureSurfacePlan(state(),p.id,p,area()):null;
  if(p&&owned){const preview=placementState(state(),p.id,p,area());valid=(!p.on||surfacePlan?.ok)&&preview!==state()&&canPlaceFurniture(state(),p.id,surfacePlan?.position||p,area())&&canReachInterior(preview,scene().player,area());p.valid=valid;}
  $('decor-buy').hidden=true;$('decor-buy').disabled=!f||owned||state().stars<f.price;$('decor-buy').textContent=f?`用 ${f.price} 星幣買${f.name}`:'';
  $('decor-place').disabled=!valid;$('decor-cancel').disabled=!p;$('decor-store').disabled=!p||!layoutFor(state(),area()).some(x=>x.id===p.id);
  $('decor-hint').classList.toggle('invalid',!!p&&owned&&!valid);
  $('decor-hint').textContent=!p?(area()==='kitchen'?'擺好已擁有的料理爐，再點它做料理。新家具在島上的家具行。':'挑已擁有的家具來布置。新家具在島上的家具行。'):!owned?(state().stars<f.price?`還差 ${f.price-state().stars} 星幣。已擁有的家具仍能自由布置。`:`${f.name}・${f.price} 星幣。買下就會擺好，之後也能重新移動。`):valid?(hasFurnitureOverlap(state(),p.id,p,area())?'可以放！家具會依前後位置互相遮擋。':'點地板或拖曳選位置，再按 ✓。可靠牆或與家具重疊。'):'請留出通往門口的路，也別壓到人物站的位置。';
  if(f?.wall)$('decor-hint').textContent=valid?'🖼️ 可以掛！點牆面選位置，再按 ✓。左右牆會自動轉成側面。':'🖼️ 請點房間後方或左右兩側的牆面。';
  if(f?.ceiling)$('decor-hint').textContent='選房間上方的位置掛好吊扇，再按 ✓。';
  if(f?.small)$('decor-hint').textContent=p.on?surfaceCapacityText(surfacePlan):!valid?'請放在地板上，或選擇可擺放的檯面。':'選上面的家具放上去，或點地板擺放。';
  else if(classPrize(f)&&!$('decor-supports').hidden){
   $('decor-hint').textContent=layoutFor(state(),area()).some(item=>item.on===p.id)?'先收起架上的東西，再放進展示櫃。':p.on?(valid?'已縮小展示，按 ✓ 擺好。':surfaceCapacityText(surfacePlan)):'選展示櫃的一層，就能縮小展示。';
  }
  else if(p&&layoutFor(state(),area()).some(item=>item.on===p.id)&&!valid)$('decor-hint').textContent='這個方向放不下檯面上的物品，請先移走一件，原本的擺設會保留。';
  if(valid&&p&&!p.on&&layoutFor(state(),area()).some(item=>item.on===p.id&&coveredShelf(f,p,item)))
   $('decor-hint').textContent='小物還在喔！轉回正面就看得見。';
  if(valid&&p?.layerMove&&!p.on){
   const name=furnitureFor(p.layerMove.id)?.name;
   $('decor-hint').textContent='已移到'+name+(p.layerMove.after?'前面':'後面')+'。按「放好了」保存。';
  }
  $('world').dataset.placement=p?.id||'';$('world').dataset.placementValid=String(valid);
  placementSnapshot=p?layoutSnapshot():null;
 }
 $('decor-buy').onclick=null;
 function resetPreview(message){
  scene().placement=null;scene().wallpaperPreview=null;wallpaper=null;
  void palette();update();
  if(message){$('decor-hint').textContent=message;api.toast(message);}
 }
 function commitDecor(action){
  const s=state(),p=scene().placement;
  if(!hasEnergy(s)){if(!api.needFood?.())api.toast('🥄 先吃點東西');return;}
  if(action==='wallpaper'){
   if(loading||!isInterior(area()))return;
  }else{
   if(!p)return;
   if(exhibits().has(p.id)){resetPreview(exhibitNotice);return;}
   if(placementSnapshot!==layoutSnapshot()){update();api.toast('擺設有更新，請看看預覽再確認。');return;}
  }
  // The model replaces layout arrays, including the source room and any
  // attached pieces. Restore all four references if persistence fails.
  const {layout,kitchenLayout,bedroomLayout,bathroomLayout,wallpaper:previous}=s;
  const changed=action==='wallpaper'?applyWallpaper(s,wallpaper):
   action==='store'?storeFurniture(s,p.id,area()):placeFurniture(s,p.id,p,scene().player,area());
  if(!changed){update();return;}
  let saved=false;
  try{saved=api.save()!==false;}catch{ /* The active save may be unavailable. */ }
  if(!saved){
   Object.assign(s,{layout,kitchenLayout,bedroomLayout,bathroomLayout,wallpaper:previous});
   resetPreview('沒有存好，已保留原來的布置。請稍後再試。');return;
  }
  resetPreview();
  if(action!=='wallpaper'){
   api.changed();
   $('decor-hint').textContent=action==='place'?'放好了，也幫你記住位置囉！':'已放進收納，不用再花星幣購買。';
  }
  completeAction(action);
 }
 $('decor-place').onclick=()=>commitDecor(category==='wallpaper'?'wallpaper':'place');
 $('decor-store').onclick=()=>commitDecor('store');
 $('decor-cancel').onclick=()=>{scene().placement=null;scene().wallpaperPreview=null;wallpaper=null;void palette();update();};
 $('decor-open').onclick=open;$('decor-close').onclick=close;
 async function openItem(item){
  if(!isInterior(scene()?.area)||api.blocked())return;
  if(!hasEnergy(state())){if(!api.needFood?.())api.toast('🥄 先吃點東西，再布置');return;}
  let key=item.id;
  if(item.kind==='furniture'){
   const displayed=exhibits(),copies=state().furnitureOwned.filter(id=>furnitureFor(id)?.id===item.id&&!displayed.has(id));
   if(!copies.length){if(state().furnitureOwned.some(id=>furnitureFor(id)?.id===item.id))api.toast(exhibitNotice);return;}
   const inRoom=id=>['room','kitchen','bedroom','bathroom'].find(a=>layoutFor(state(),a).some(p=>p.id===id));
   key=copies.includes(item.instanceId)?item.instanceId:copies.find(id=>!inRoom(id))||copies.find(id=>inRoom(id)===area())||copies[0];
   const areas=furnitureFor(key).areas,room=inRoom(key)||(areas&&!areas.includes(area())?areas[0]:area());
   if(room!==area()&&!await api.switchArea(room))return;
  }
  await openPalette(item.kind);
  if(!scene()?.editing||category!==item.kind)return;
  if(item.kind==='wallpaper')$('furniture-palette').querySelector('[data-wallpaper="'+key+'"]')?.click();
  else{
   const openVersion=version;
   if(paintObserver)try{await loadOne(furnitureFor(key));}catch{api.toast('圖片暫時沒載好，請再試一次。');return;}
   if(openVersion===version&&scene()?.editing&&!scene().placement)select(key);
  }
 }
 return {open,openItem,close,select,move,update};


 async function wallpaperPalette(){
  const token=++version;loading=true;$('furniture-palette').setAttribute('aria-busy','true');$('decor-wallet').textContent=`✦ ${state().stars}`;$('decor-style-note').textContent='客廳、廚房、臥室和衛浴一起換風格。';
  $('furniture-palette').innerHTML=WALLPAPERS.filter(w=>state().wallpaperOwned.includes(w.id)).map(w=>`<button type="button" data-wallpaper="${w.id}" aria-pressed="${wallpaper===w.id}"><canvas width="180" height="120" aria-hidden="true"></canvas><span>${w.name}</span><small>${state().wallpaper===w.id?'✓ 使用中':state().wallpaperOwned.includes(w.id)?'已擁有':`✦ ${w.price} 星幣`}</small></button>`).join('');
  try{await ensureWallpaperThumbs(api.art(),WALLPAPERS.filter(w=>state().wallpaperOwned.includes(w.id)).map(w=>w.id));if(token!==version)return;
   $('furniture-palette').querySelectorAll('button').forEach(b=>{const c=b.querySelector('canvas').getContext('2d'),img=api.art().wallpaperThumbs[b.dataset.wallpaper];c.drawImage(img,0,0,180,120);
    b.onclick=async()=>{if(loading)return;const choice=++wallpaperChoice;try{await ensureRoomShell(api.art(),b.dataset.wallpaper,area());if(area()==='bedroom')await ensureWardrobeArt(api.art(),b.dataset.wallpaper);if(choice!==wallpaperChoice||token!==version||!scene().editing)return;wallpaper=b.dataset.wallpaper;scene().wallpaperPreview=wallpaper;$('furniture-palette').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));update();}catch{api.toast('房間圖片還沒載入，請再點一次風格。');}};
   });
  }catch{api.toast('室內圖片暫時沒載入，請再點「整套室內風格」試一次。');}
  finally{if(token===version){loading=false;$('furniture-palette').setAttribute('aria-busy','false');update();}}
 }
}

