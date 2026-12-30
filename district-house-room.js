import {asset,btn,node,coins,pic} from './district-estates.js';
import {cleanLayout} from './district-house-model.js';
import {openShop,shelfArt} from './district-house-shop.js';
import {roomState,ground,propose,turn,hitTest,supports} from './district-house-layout.js';

export function enterRoom(ui,lot){
 const {art,theme,id}=ui,browse={};
 const home=()=>ui.view.street.lots[lot],items=()=>home().items;
 const houseName=theme.names[home().look],key=ui.key+':'+lot;
 let layout=home().layout,history=[],selected='',editing=false,offset=0;
 let draftRaw,retained;
 try{
  draftRaw=localStorage.getItem(key);const r=JSON.parse(draftRaw);
  if(r?.look===home().look&&JSON.stringify(r.base)===JSON.stringify(layout)&&r.layout?.every(p=>art.product(p.id)))retained=cleanLayout(r.layout,items());
 }catch{}
 const changed=()=>JSON.stringify(layout)!==JSON.stringify(home().layout);
 function keepDraft(){
  // Only poses. This cannot add a house, items, or stars, and cannot
  // replace a newer layout saved on a different device.
  try{
   if(localStorage.getItem(key)!==(draftRaw??null))return;
   if(!changed()){localStorage.removeItem(key);draftRaw=null;return;}
   const raw=JSON.stringify({look:home().look,base:home().layout,layout});
   localStorage.setItem(key,raw);draftRaw=raw;
  }catch{}
 }
 function show(newId){
  const root=node('div','dh-room'),top=node('div','dh-bar'),board=node('div','dh-board'),stage=node('div','dh-stage'),rail=node('aside','dh-rail');
  const picture=pic(asset(id),theme.theme),canvas=node('canvas','dh-canvas'),ctx=canvas.getContext('2d');
  const tools=node('div','dh-tools');
  canvas.width=1280;canvas.height=800;canvas.setAttribute('aria-label',houseName+'室內');
  const back=btn('‹',leave,'dh-x','出門'),name=node('h2','',houseName),menu=btn('家具店',shop,'dh-shop-btn'),ok=btn('布置',edit,'dh-ok');
  const undo=btn('↶',revert,'dh-x','復原');
  top.append(back,name,coins(ui.view.stars),undo,menu,ok);
  const loading=node('div','dh-cover','正在開門…');
  stage.append(canvas,loading);board.append(stage,rail);root.append(top,board,tools);
  let live=true,ready=false,visible=[],raf=0,drag,turning=false,inventoryKey='';
  const timeout=async promise=>{
   let t;
   try{return await Promise.race([promise,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('image_timeout')),11000);})]);}
   finally{clearTimeout(t);}
  };
  const pose={x:660,y:699,direction:0,walking:false,phase:0},available=new Set();
  const state=()=>roomState(items(),layout);
  const current=()=>layout.find(p=>p.id===selected);
  const enabled=()=>live&&ready&&!ui.busy&&!turning;
  root.addEventListener('click',e=>{
   if(drag||turning){e.stopImmediatePropagation();e.preventDefault();}
  },true);
  const mode=()=>{root.dataset.edit=String(editing);rail.hidden=tools.hidden=undo.hidden=!editing;};
  mode();
  ui.page('room',root,leave,()=>{live=false;cancelAnimationFrame(raf);if(drag?.frame)cancelAnimationFrame(drag.frame);observer.disconnect();});
  const observer=new ResizeObserver(()=>{if(live&&ready&&editing)inventory();});
  observer.observe(rail);
  function setButtons(){
   ok.disabled=menu.disabled=!ready||turning;
   ok.textContent=editing?'完成':'布置';ok.ariaLabel=editing?'完成布置':'布置';
   undo.disabled=!history.length||turning;
  }
  setButtons();
  function edit(){
   if(!enabled())return;
   if(editing){void save(false);return;}
   editing=true;cancelAnimationFrame(raf);pose.walking=false;
   refresh();
  }
  function loaded(){
   ready=true;loading.hidden=true;
   if(newId){const k=newId;newId='';editing=true;select(k);}
   else refresh();
   if(retained){
    const resume=retained;retained=null;
    if(JSON.stringify(resume)!==JSON.stringify(layout))ui.question('繼續上次的布置嗎？','有一份還沒按完成的擺設。',[
     ['用已存的',keepDraft],['繼續布置',()=>{editing=true;record(resume,'');},'dh-ok']]);
   }
  }
  async function prepare(){
   loading.textContent='正在開門…';
   try{
    if(!picture.naturalWidth)picture.src=asset(id);
    await timeout(picture.decode());
    const candidates=[...layout,...(retained||[]),...(newId?[{id:newId}]:[])];
    // A draft or undo may contain a currently stored piece, including one
    // bought immediately before re-entering the shop.
    for(const item of history)for(const p of item.layout)candidates.push(p);
    const visibleItems=Array.from(new Map(candidates.map(p=>[p.id+'|'+(p.turn||0),p])).values());
    for(let index=0;index<visibleItems.length;index+=4){
     if(!live)return;
     await Promise.all(visibleItems.slice(index,index+4).map(async p=>{
      if(!art.product(p.id))throw Error('product');
      await timeout(art.load(p,true));available.add(p.id);
     }));
    }
    if(live)loaded();
   }catch{
    if(!live)return;
    ready=false;setButtons();loading.hidden=false;
    loading.replaceChildren(node('span','','屋內圖片暫時沒載好'),btn('重新載入',prepare,'dh-ok'));
   }
  }
  function shop(){
   if(!enabled())return;
   keepDraft();openShop(ui,lot,show,browse);
  }
  function leave(){
   if(!live||ui.busy||turning)return;
   if(!changed())return ui.close();
   ui.question('先保存布置嗎？','買好的家具都會留下。',[
    ['繼續布置'],['捨棄布置',()=>{layout=home().layout;keepDraft();ui.close();}],
    ['保存出門',()=>save(true),'dh-ok']
   ]);
  }
  async function save(exit){
   if(!enabled())return;
   if(changed()){
    try{await ui.change({kind:'arrange',price:0,layout,lot});layout=home().layout;}
    catch(e){ui.conflict(e);return;}
   }
   keepDraft();history=[];selected='';editing=false;
   if(exit)ui.close();else {refresh();ui.hint('布置完成！');}
  }
  function draw(list=layout){
   if(!ready||!live)return;
   ctx.drawImage(picture,0,0,1280,800);
   visible=art.visible(roomState(items(),list));
   let player=!editing,rect;
   const paintPlayer=()=>{player=false;art.player(ctx,pose);};
   for(const p of visible){
    if(!available.has(p.id))continue;
    if(player&&!p.on&&!art.product(p.id).flat&&p.y>pose.y)paintPlayer();
    art.paint(ctx,p);
    if(p.id===selected)rect=art.bounds(p);
   }
   if(player)paintPlayer();
   if(!rect||!editing)return;
   const {x,y,w,h}=rect,pad=8;
   ctx.save();
   ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x-pad,y-pad,w+2*pad,h+2*pad,14);
   else ctx.rect(x-pad,y-pad,w+2*pad,h+2*pad);
   ctx.lineWidth=8;ctx.strokeStyle='#fff9db';ctx.stroke();
   ctx.lineWidth=4;ctx.strokeStyle='#167357';ctx.stroke();ctx.restore();
  }
  function walk(point){
   const x=Math.min(1150,Math.max(130,point.x)),y=Math.min(755,Math.max(theme.wall+48,point.y));
   const dx=x-pose.x,dy=y-pose.y,dist=Math.hypot(dx,dy);
   cancelAnimationFrame(raf);
   const start=performance.now(),a=pose.x,b=pose.y;
   pose.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?3:1):(dy<0?2:0);
   const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:dist*2;
   function step(now){
    if(!live||editing)return;
    const part=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
    Object.assign(pose,{x:a+dx*part,y:b+dy*part,walking:part<1,phase:dist*part/21});
    if(part===1&&dist<8)pose.direction=0;
    draw();if(part<1)raf=requestAnimationFrame(step);
   }
   step(start);
  }
  function remember(){
   history.push({layout,selected});
   if(history.length>32)history.shift();
  }
  function record(next,key){
   if(!next){ui.hint('換個位置試試看。');refresh();return false;}
   if(JSON.stringify(next)!==JSON.stringify(layout)){
    remember();layout=next;keepDraft();
   }
   selected=key;refresh(true);return true;
  }
  function revert(){
   if(!enabled()||!history.length)return;
   ({layout,selected}=history.pop());keepDraft();refresh();
  }
  function stow(){
   if(!enabled())return;
   const was=selected;
   record(layout.filter(p=>p.id!==was&&p.on!==was),'');
   if(history.at(-1)?.layout.some(p=>p.on===was))ui.hint('上面的小物也收進來了。');
  }
  function moved(point,exact=false){
   const p=current();if(!p)return;
   const f=art.product(p.id);
   const table=supports(art,state(),p.id,point)[0];
   if(exact&&!table)return;
   const pos=table?.position||ground(art,f,{...p,...point},theme.wall);
   return propose(art,state(),p.id,pos);
  }
  function rotate(step){
   const p=current();if(!enabled()||!p)return;
   const pos=turn(art,p,step);if(!pos)return;
   const v=p.on?pos:ground(art,art.product(p.id),pos,theme.wall);
   const next=propose(art,state(),p.id,v);
   if(!next){ui.hint('換個角度，讓上面的小物看得見。');return;}
   loadFor({...v,id:p.id},()=>record(next,p.id));
  }
  function loadFor(p,then){
   turning=true;setButtons();
   timeout(art.load(p,true)).then(()=>{
    if(!live)return;
    available.add(p.id);then();
   }).catch(()=>{if(live)ui.hint('家具圖片沒載好，請再試一次。');}).finally(()=>{
    if(live){turning=false;setButtons();}
   });
  }
  function select(k){
   if(!enabled())return;
   if(layout.some(p=>p.id===k)){selected=k;refresh();return;}
   const place=()=>{
    const f=art.product(k);
    const grid=[640,395,885,275,1005,515,765].flatMap(x=>[580,665,theme.wall+30,538].map(y=>ground(art,f,{x,y},theme.wall)));
    const start=grid.find(pos=>!layout.some(p=>!p.on&&!art.product(p.id).flat&&Math.abs(p.x-pos.x)<(f.fw+art.product(p.id).fw)/2&&Math.abs(p.y-pos.y)<72))||grid[0];
    if(!record(propose(art,state(),k,start),k))ui.hint('已收進家具清單，先挪出一點空間吧！');
   };
   if(available.has(k))place();else loadFor({id:k},place);
  }
  function inventory(reveal=false){
   const keys=[...items()].reverse();
   const small=rail.offsetHeight<372||rail.offsetWidth>360;
   const size=small?4:6;
   if(reveal&&selected)offset=Math.max(0,keys.indexOf(selected));
   offset=Math.max(0,Math.min(Math.floor(offset/size),Math.ceil(keys.length/size)-1))*size;
   const cache=JSON.stringify([selected,size,offset,keys.slice(offset,offset+size).map(k=>layout.some(p=>p.id===k))]);
   if(cache===inventoryKey)return;
   inventoryKey=cache;
   rail.replaceChildren();
   rail.append(node('strong','dh-owned','我的家具 '+keys.length+' / 64'));
   if(!keys.length){
    rail.append(node('span','dh-first','挑件家具吧！'),btn('逛家具店',shop,'dh-ok'));return;
   }
   const list=node('div','dh-shelf');
   list.dataset.rows=size/2;
   for(const k of keys.slice(offset,offset+size)){
    const f=art.product(k),inPlace=layout.some(p=>p.id===k);
    const b=btn('',()=>select(k),'dh-slot',f.name+(inPlace?'・已擺放':'・收納中'));
    b.dataset.item=k;
    b.setAttribute('aria-pressed',String(k===selected));
    b.append(shelfArt(art,k),node('span','',f.name));
    if(inPlace)b.append(node('b','','✓'));
    list.append(b);
   }
   rail.append(list);
   if(keys.length<=size)return;
   const pager=node('div','dh-pager'),prev=btn('‹',()=>{offset-=size;inventory();},'dh-x','上一頁家具'),next=btn('›',()=>{offset+=size;inventory();},'dh-x','下一頁家具');
   prev.disabled=offset===0;next.disabled=offset+size>=keys.length;
   pager.append(prev,node('span','',(1+Math.floor(offset/size))+'/'+Math.ceil(keys.length/size)),next);rail.append(pager);
  }
  function onSurface(p){
   const spaces=supports(art,state(),p.id);
   if(!spaces.length){ui.hint('先擺上有空位的桌子、沙發或櫃子。');return;}
   const choices=node('div','dh-places');
   let spot;
   for(const s of spaces){
    const label=s.name+(s.host.includes('__')?' '+s.host.split('__').at(-1):'')+(s.multiple?'・'+(s.levelName||'第'+(1+s.i)+'層'):'');
    const b=btn(label,()=>{spot=s;for(const x of choices.children)x.setAttribute('aria-pressed',String(x===b));});
    choices.append(b);
   }
   choices.firstElementChild.click();
   ui.question('放在哪裡？','',[['取消'],['確定放上',()=>record(propose(art,state(),p.id,spot.position),p.id),'dh-ok']],choices);
  }
  function refresh(reveal=false){
   if(!live)return;
   mode();setButtons();
   draw();if(!editing)return;
   inventory(reveal);
   const p=current();
   tools.replaceChildren();
   if(!p){
    tools.append(node('strong','',items().length?'選一件家具，拖到喜歡的位置。':'到家具店，挑第一件家具。'));return;
   }
   const f=art.product(p.id),kind=art.turnKind(f);
   tools.append(node('strong','dh-picked',f.name));
   if((!f.small||f.localCraft)&&!['fixed','wall'].includes(kind)){
    if(kind==='angles')tools.append(btn('↶',()=>rotate(-1),'dh-x','向左轉'),btn('↷',()=>rotate(1),'dh-x','向右轉'));
    else tools.append(btn('翻面',()=>rotate(1)));
   }
   if(f.small)tools.append(btn('放上去',()=>onSurface(p)));
   tools.append(btn('收起',stow),btn('放好',()=>{if(enabled()){selected='';refresh();}},'dh-ok'));
  }
  const point=e=>{
   const r=canvas.getBoundingClientRect();
   return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*800/r.height,scale:r.width/1280};
  };
  canvas.onpointerdown=e=>{
   if(!enabled()||drag||e.button!==0||e.isPrimary===false)return;
   const at=point(e);
   if(!editing){walk(at);return;}
   e.preventDefault();
   let hit=hitTest(art,visible,at,at.scale);
   const target=current();
   if(!hit&&!target)return;
   canvas.setPointerCapture(e.pointerId);
   // Two nearby toys should remain independently selectable even on a shelf.
   if(target&&hit&&hit!==selected&&!art.product(hit)?.small&&art.product(selected).small&&moved(at,true))hit='';
   const p=visible.find(v=>v.id===hit);
   drag={pointer:e.pointerId,start:at,original:selected,hit,dx:p?p.x-at.x:0,dy:p?p.y-at.y:0};
  };
  canvas.onpointermove=e=>{
   if(!drag||drag.pointer!==e.pointerId||!enabled())return;
   const at=point(e);
   if(!drag.moved&&Math.hypot(at.x-drag.start.x,at.y-drag.start.y)*at.scale<5)return;
   if(!drag.moved&&drag.hit)selected=drag.hit;
   if(!selected)return;
   drag.moved=true;
   drag.at={x:at.x+drag.dx,y:at.y+drag.dy};
   if(drag.frame)return;
   // Do at most one projection and redraw per animation frame on touchscreens.
   drag.frame=requestAnimationFrame(()=>{
    if(!drag||!live)return;
    drag.frame=0;
    drag.next=moved(drag.at);
    draw(drag.next||layout);
   });
  };
  canvas.onpointerup=e=>{
   if(!drag||drag.pointer!==e.pointerId)return;
   const op=drag;drag=null;
   if(op.frame)cancelAnimationFrame(op.frame);
   if(!enabled())return;
   if(op.moved){
    const moving=selected,at=point(e);
    const drop=moved({x:at.x+op.dx,y:at.y+op.dy});
    selected=op.original;
    record(drop,moving);
   }
   else if(op.hit){selected=op.hit;refresh(true);}
   else if(selected)record(moved(point(e)),selected);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
   if(drag?.pointer===e.pointerId){cancelAnimationFrame(drag.frame);selected=drag.original;drag=null;refresh();}
  };
  void prepare();
 }
 show();
}
