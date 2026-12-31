import {tag,button,icon} from './harbor-icons.js';
import {workshop,enterCrew} from './harbor-client.js';
import {MATERIAL,MATERIALS,SPAWN,walkPath,applyEdit,checkEdit,starter,buildable,isDecoration,LEVELS} from './harbor-model.js';
import {storyArt,sky,boat,islet} from './harbor-art.js';
import {materialIcon} from './harbor-tiles.js';
import {landingFor} from './harbor-landing.js';
import {createScene,cast} from './harbor-canvas.js';
import {missionBook,visit} from './harbor-quests.js';
let mainland;
function loadWorld(force=false){
 const v='20261229-studio2',retry=force?'&retry='+Date.now():'';
 if(!mainland){
  const css=new Promise((ok,bad)=>{
   const link=tag('link');link.rel='stylesheet';link.href='harbor-world.css?v='+v+retry;
   link.onload=ok;link.onerror=()=>{link.remove();bad(Error('style'));};document.head.append(link);
  });
  mainland=Promise.all([import(new URL('./harbor-world.bundle.js?v='+v+retry,location.href).href),css]).then(([m])=>m);
 }
 return mainland;
}
const msg={
 occupied:'這裡有人，換一格蓋蓋看。',owned:'這是夥伴的作品，換一格蓋蓋看。',path:'這裡留給大家走路。',changed:'這一格剛剛變了，再點一次。',busy:'慢一點，再放一塊。',invalid:'先移走上面的小物。',login_required:'請回學習廣場重新登入。',expired:'航程結束了，再搭一次船吧！',moved:'你已經在另一台裝置上島了。',forest_closed:'老師先關閉了探險島。',studio_closed:'這裡暫時休息。',harbor_closed:'老師讓方塊島休息一下。',writes_disabled:'現在不能儲存，等一下再來吧！',
};
export function createPort(bridge,afterClose){
 const modal=tag('dialog','harbor'),head=tag('header','hb-heading'),body=tag('section','hb-body');
 const feedback=tag('div','hb-toast'),shade=tag('div','hb-shade'),saveInfo=tag('button','hb-save');
 const heading=tag('h2','hb-page-title');heading.id='hb-page-title';
 modal.setAttribute('aria-labelledby',heading.id);modal.setAttribute('lang','zh-Hant-TW');modal.dataset.harbor='pilot';
 feedback.setAttribute('role','status');feedback.hidden=true;shade.hidden=true;saveInfo.type='button';
 modal.append(head,body,feedback,shade);
 const kit={tag,button,icon,body,modal,page,go,toast,sheet,hideSheet,
  done:()=>store?.plan?.done||[],stamp:code=>{
   if(store.plan.done.includes(code))return true;
   if(!store.change('done',[...store.plan.done,code]))return false;
   void store.flush();return true;
  },leave:fn=>cleanup=fn,get seq(){return seq;}
 };
 let seq=0,cleanup,store,back,notice,checking=false,timer,closing=false,allowed=false,screen,loaded=false;
 let currentClose,tryAgain,guardExit,lastCheck=0,errand=null;
 function toast(text,ms=2300){
  clearTimeout(notice);feedback.textContent=text;feedback.hidden=!text;
  if(text)notice=setTimeout(()=>feedback.hidden=true,ms);
 }
 function hideSheet(){
  const last=currentClose;currentClose=null;shade.hidden=true;shade.replaceChildren();
  head.inert=body.inert=false;if(last?.isConnected)last.focus({preventScroll:true});
 }
 function sheet(title,contents,close=true){
  if(shade.hidden)currentClose=document.activeElement;
  const card=tag('div','hb-sheet'),bar=tag('div','hb-sheet-top');
  card.setAttribute('role','dialog');card.setAttribute('aria-label',title);card.setAttribute('aria-modal','true');
  card.dataset.close=String(close);
  bar.append(tag('h3','',title));
  if(close)bar.append(button('關閉','close',hideSheet,'hb-quiet',true));
  card.append(bar,...contents);shade.replaceChildren(card);shade.hidden=false;
  head.inert=body.inert=true;
  card.querySelector('button')?.focus({preventScroll:true});return card;
 }
 function page(title,previous,id){
  seq++;cleanup?.();cleanup=null;toast('');hideSheet();
  screen=id;back=previous;modal.dataset.page=id;
  heading.textContent=title;
  const q=previous?button('返回','back',()=>back?.(),'hb-return'):button(errand?'回去聊天':'回探險島','back',close,'hb-return');
  head.replaceChildren(q,heading,saveInfo);
  update(store?.mode||'loading');
  if(previous)head.append(button(errand?'回去聊天':'離開碼頭','close',close,'hb-quiet hb-quit',true));
  body.replaceChildren();body.className='hb-body hb-view-'+id;
  body.scrollTop=0;
 }
 function update(state){
  const labels={saved:'已保存',loading:'',dirty:'',offline:'重試儲存','no-disk':'待儲存',conflict:'選擇版本'};
  saveInfo.textContent=state==='saved'&&['common','range','crew','arrival'].includes(screen)?'':labels[state]||'';saveInfo.hidden=!saveInfo.textContent;
  saveInfo.dataset.state=state;saveInfo.disabled=state==='saved';saveInfo.title=state==='saved'?'已保存':'檢查儲存狀況';
 }
 saveInfo.onclick=()=>{if(store.conflicts.length)conflict();else void store.settle();};
 function conflict(){
  if(!modal.open)return;
  const choose=value=>{hideSheet();store.resolve(value);};
  sheet('兩邊蓋到同一格',[tag('p','','其他格子都已經合併了。這些格子要保留哪一邊？'),
   button('用這台的','box',()=>choose('local'),'hb-primary'),
   button('用已保存的','check',()=>choose('cloud'))],false);
 }
 function finish(){
  seq++;cleanup?.();cleanup=null;clearTimeout(notice);clearInterval(timer);
  store?.dispose();store=null;document.removeEventListener('visibilitychange',foreground);
  loaded=false;hideSheet();body.replaceChildren();if(modal.open)modal.close();
  modal.remove();errand=null;closing=false;afterClose();
 }
 async function close(){
  if(closing||guardExit?.())return;
  if(store?.conflicts.length){conflict();return;}
  closing=true;
  if(store?.dirty){
   const active=store;
   const timeout=new Promise(ok=>setTimeout(()=>ok(false),3400));
   if(!await Promise.race([active.settle(),timeout])){
    closing=false;if(!modal.open||store!==active)return;
    if(active.conflicts.length){conflict();return;}
    const local=active.mode!=='no-disk';
    sheet('還沒存到雲端',[tag('p','',local?'作品暫存在這台裝置，下次請用相同帳號開啟。':'這台裝置無法暫存，現在離開可能會丟失修改。'),
     button('再試一次','retry',()=>{hideSheet();void close();},'hb-primary'),
     button('先離開','back',finish)],false);return;
   }
  }
  finish();
 }
 function revoked(reason){
  if(!modal.open)return;
  allowed=false;
  page(errand?'居民委託':'回港',null,'message');
  message(msg[reason]||msg.harbor_closed,button('回探險島','back',finish,'hb-primary'));
 }
 async function check(embark=false){
  if(checking||!loaded||!modal.open||document.hidden||!embark&&!['mine','world','sea'].includes(screen))return false;
  checking=true;const active=store;
  try{
   const {access}=await bridge.post('check');
   if(active!==store||!embark&&!['mine','world','sea'].includes(screen))return false;
   if(!access?.play){revoked('harbor_closed');return false;}
   lastCheck=Date.now();return true;
  }catch(e){if(active===store){if(msg[e.message])revoked(e.message);else toast('網路不穩，正在確認能否繼續。');}}
  finally{checking=false;}
 }
 function foreground(){if(!document.hidden)void check();}
 function message(text,action){
  const banner=tag('div','hb-notice');banner.append(icon(errand?'book':'anchor',50),tag('p','',text));if(action)banner.append(action);body.append(banner);
 }
 function portal(title,caption,art,action,accent){
  const b=tag('button','hb-destination '+accent);b.type='button';b.onclick=action;
  const cover=tag('div','hb-cover');cover.append(storyArt(art));
  const words=tag('span','hb-dest-label');words.append(tag('strong','',title),tag('small','',caption));
  const arrow=tag('span','hb-dest-go');arrow.append(icon('next',22));
  b.append(cover,words,arrow);return b;
 }
 function go(view='port'){
  if(!store?.ready||!modal.open)return;
  // A resident's conversation never doubles as a ferry or another district's entrance.
  if(errand){
   if(!store.access.studio){page('居民委託',null,'message');message('居民委託暫時沒有開放。');return;}
   return visit(kit,errand);
  }
  if(view==='house'&&!store.access.studio){page('星砂碼頭',null,'message');message('方塊工坊暫時沒有開放。');return;}
  if(['world','mine','common','sea','yards','range','crew'].includes(view)&&!allowed){revoked('harbor_closed');return;}
  if((view==='world'||view==='range')&&store.access.frontier)return enterMainland();
  if(view==='sea'){
   if(Date.now()-lastCheck<40000)return voyage();
   const mark=seq;
   void check(true).then(ok=>{if(ok&&mark===seq&&modal.open)voyage();});
   return;
  }
  if(view==='house'||view==='mine'||view==='common')return build(view);
  const together=view==='world'||view==='yards';
  page(together?'星砂方塊島':'星砂碼頭',together?()=>go(store.access.frontier?'world':'port'):null,together?'world':'port');
  const way=tag('div','hb-waypoints');
  if(together){
   way.append(portal('我的建地','自由創作，只有你能改','mine',()=>go('mine'),'sea'),
    portal('大家一起蓋','和同班夥伴蓋房子、點亮八盞燈','common',()=>go('common'),'coral'));
  }else{
   if(allowed)way.append(portal('星砂方塊島','搭船出發','sea',()=>go('sea'),'sea'));
   if(store.access.studio)way.append(portal('方塊工坊','自由練習蓋小屋','house',()=>go('house'),'coral'));
  }
  way.dataset.count=String(way.childElementCount);body.append(way);
 }
 async function enterMainland(retry=false){
  page('星砂方塊島',()=>go(),'arrival');
  message('正在靠岸…');
  const mark=seq;
  let timer;
  try{
   const mod=await Promise.race([loadWorld(retry),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),13500);})]);
   if(mark!==seq||!modal.open)return;
   const wire={cast,enter:(receive,scope)=>enterCrew(bridge,receive,scope),guard:fn=>guardExit=fn,revoked};
   mod.explore(kit,wire);
  }catch{
   if(!modal.open||mark!==seq&&screen!=='range')return;
   mainland=null;
   page('星砂方塊島',()=>go(),'arrival');
   message('沒有載入地圖。',button('再試一次','retry',()=>enterMainland(true),'hb-primary'));
   body.firstChild.append(button('我的建地','home',()=>go('mine')));
  }finally{clearTimeout(timer);}
 }
 function voyage(){
  page('前往星砂方塊島',()=>go(),'sea');
  if(store.access.frontier)void loadWorld().catch(()=>{mainland=null;});
  const cvs=tag('canvas','hb-voyage');
  cvs.width=1280;cvs.height=720;
  const c=cvs.getContext('2d'),start=performance.now(),trip=seq;
  const skip=button('抵達','next',()=>go('world'),'hb-arrive');
  body.append(cvs,skip);
  const vista=tag('canvas');vista.width=1280;vista.height=720;
  const scene=vista.getContext('2d');sky(scene,1280,720);islet(scene,1040,490,1.5,'lighthouse');islet(scene,48,425,.72,'park');
  let id;
  function sail(t){
   if(trip!==seq)return;
   const d=Math.min(1,(t-start)/2050),p=d*d*(3-2*d);
   c.drawImage(vista,0,0);boat(c,170+p*655,594+Math.sin(d*17)*8,1.42-p*.48);
   if(d<1)id=requestAnimationFrame(sail);else go('world');
  }
  cleanup=()=>{cancelAnimationFrame(id);cvs.width=vista.width=1;};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)go('world');else id=requestAnimationFrame(sail);
 }
 function build(name){
  const shared=name==='common';
  guardExit=()=>{if(wait.size&&live){toast('等最後一塊放好再離開。');return true;}return false;};
  const exit=()=>{
   if(guardExit())return;
   if(!shared&&store.dirty)void store.settle();
   go(name==='house'?'port':store.access.frontier?'yards':'world');
  };
  page({house:'方塊工坊',common:'大家一起蓋',mine:'我的建地'}[name],exit,name);
  const key=seq,undo=[],redo=[],owners={},wait=new Map();
  let state={cells:shared?{}:{...store.plan[name]},owners,me:{id:'me',avatar:store.avatar,cell:SPAWN},peers:[],
   beacons:[],lit:[],round:0,tool:shared?'walk':'build',material:'w'},live=!shared,crew,scene,group=0;
  const board=tag('div','hb-drawing'),canvas=tag('canvas','hb-canvas'),palette=tag('aside','hb-palette');
  canvas.tabIndex=0;canvas.setAttribute('aria-label','星砂島建地，可拖動和縮放，用方向鍵選格，按空白鍵操作。');
  const tools=tag('div','hb-tools'),mapTools=tag('div','hb-zoom'),strip=tag('div','hb-ground-tools');
  const categories=tag('div','hb-tabs'),tiles=tag('div','hb-tiles'),label=tag('div','hb-hint');
  const score=tag('div','hb-lights'),flags=tag('div','hb-flags');
  const pressed=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
  const action=(text,shape,fn,cls='')=>button(text,shape,fn,cls,true);
  const undoBtn=action('上一步','undo',()=>history(undo,redo)),redoBtn=action('重做','redo',()=>history(redo,undo));
  const level=action('看格子高度','template',()=>pressed(level,scene.overhead()));
  const instruments=[];
  function setTool(tool){
   state.tool=tool;
   for(const b of instruments)pressed(b,b.dataset.tool===tool);
   for(const b of tiles.children)pressed(b,tool==='build'&&b.dataset.block===state.material);
   label.textContent=tool==='walk'?(shared?'點地面走路，點燈一起收集。':'點地面走走看。'):tool==='erase'?'點一下，拿走最上面一塊。':'選好'+MATERIAL[state.material].title+'，點地面放上去。';
   board.dataset.tool=tool;scene?.update(state);
  }
  for(const [tool,text,shape] of [['build','蓋','box'],['erase','拆','erase'],['walk','走','walk']]){
   const b=button(text,shape,()=>setTool(tool),'hb-instrument');b.dataset.tool=tool;tools.append(b);instruments.push(b);
  }
  function family(n){
   group=n;
   [...categories.children].forEach((b,i)=>pressed(b,n===i));
   tiles.replaceChildren();
   for(const item of MATERIALS.filter(t=>t.family===n)){
    const b=tag('button','hb-block');b.type='button';b.dataset.block=item.key;b.title=item.title;
    b.append(materialIcon(item.key),tag('span','',item.title));
    b.onclick=()=>{state.material=item.key;setTool('build');};
    pressed(b,state.tool==='build'&&state.material===item.key);tiles.append(b);
   }
  }
  ['建材','庭院','彩色'].forEach((word,i)=>categories.append(button(word,null,()=>family(i))));
  const template=button('參考小屋','home',showSamples,'hb-samples');
  function historyState(){
   undoBtn.disabled=!undo.length||!live||!!wait.size;redoBtn.disabled=!redo.length||!live||!!wait.size;
  }
  function refresh(){
   state.me.cell=SPAWN;scene.resetCrew();state.cells={...store.plan[name]};scene?.update(state);historyState();
  }
  function changeAll(cells,remember=true){
   const before=state.cells;
   if(!store.change(name,cells)){if(store.conflicts.length)conflict();return false;}
   if(remember){undo.push({before,after:cells});redo.length=0;}
   if(undo.length>90)undo.shift();
   state.cells=cells;scene?.update(state);historyState();return true;
  }
  function history(src,dest){
   if(!live||wait.size||!src.length)return;
   const step=src.at(-1),reverse=src===undo;
   const before=reverse?step.after:step.before,after=reverse?step.before:step.after;
   if(!shared){
    if(changeAll(after,false)){src.pop();dest.push(step);historyState();}
   }else if((state.cells[step.i]||'')!==before||state.owners[step.i]&&state.owners[step.i]!==state.me.id){
    src.length=0;toast('這裡已經變了，先看看夥伴的作品。');historyState();
   }else sendBlock(step.i,before,after,()=>{src.pop();dest.push(step);});
  }
  function showSamples(){
   const choices=tag('div','hb-sample-list');
   const items=[['cottage','暖陽小屋','house'],['cove','海風小屋','mine'],['lighthouse','紅白燈塔','common'],['park','小公園'],['heart','愛心花園'],['empty','空白地基']];
   for(const [id,text,art] of items){
    const b=button(text,art?null:id==='empty'?'erase':id==='heart'?'heart':'spark',()=>{
     const placed=()=>{hideSheet();changeAll(starter(id));state.me.cell=SPAWN;scene.resetCrew();scene.home();setTool('build');};
     if(!Object.keys(state.cells).length){placed();return;}
     sheet('換成'+text+'？',[tag('p','','會換掉這塊地上的作品。換好後可以按上一步。'),button('確認更換','check',placed,'hb-primary'),button('留著原作','back',hideSheet)]);
    });
    if(art)b.prepend(storyArt(art));choices.append(b);
   }
   sheet('選一張藍圖',[choices]);
  }
  const pendingNote=tag('div','hb-connection');pendingNote.hidden=true;pendingNote.setAttribute('role','status');
  function describe(text,again=false){
   pendingNote.replaceChildren(tag('span','',text));pendingNote.hidden=!text;
   if(again)pendingNote.append(button('重新上島','retry',()=>crew.restart()));
  }
  function broadcast(data){
   if(!live||!crew?.send(data)){toast('正在等船靠岸，請等一下。');return false;}return true;
  }
  function sendBlock(i,before,after,ack){
   if([...wait.values()].some(x=>x.i===i)){toast('這塊正在放，等一下再疊。',900);return;}
   const op=crypto.randomUUID();
   if(!broadcast({kind:'block',op,i,before,after}))return;
   const timeout=setTimeout(()=>{if(wait.has(op))crew.restart();},6000);
   wait.set(op,{i,ack,timeout});historyState();
  }
  function light(i){
   if(shared&&live&&!awaitingShore&&state.me.cell===i&&state.beacons.includes(i)&&!state.lit.includes(i))broadcast({kind:'light',round:state.round,cell:i});
  }
  let lastMove=-Infinity,moveTimer,waveTimer,awaitingShore=0,nextReturn=0;
  function clearTrip(){
   clearTimeout(moveTimer);clearTimeout(awaitingShore);awaitingShore=0;
  }
  function backToShore(){
   if(shared){
    if(awaitingShore||performance.now()<nextReturn)return;
    if(!broadcast({kind:'return'}))return;
    clearTimeout(moveTimer);
    // Acknowledged by our own 'return' packet. A double tap must never put
    // this device on a tile different from the one seen by other builders.
    awaitingShore=setTimeout(()=>{if(key===seq&&live)crew.restart();},6000);
   }else{
    state.me.cell=SPAWN;scene.resetCrew(state.me.id);scene.home();scene.update(state,false);
    toast('回到岸邊了。',1100);
   }
  }
  function tap(i){
   if(!live){toast('等大家到齊再開始。');return;}
   if(awaitingShore)return;
   const {me,cells,owners,material,tool}=state;
   if(tool==='walk'||state.beacons.includes(i)){
    if(state.beacons.includes(i)&&tool!=='walk')setTool('walk');
    if(i===me.cell){clearTimeout(moveTimer);light(i);return;}
    const move=()=>{
     if(!live||key!==seq||awaitingShore||me!==state.me)return;
     if(!walkPath(me.cell,i,state.cells).length){if(me.cell!==i)toast('這裡走不過去，換一條路或按小船回岸邊。');return;}
     if(shared&&!broadcast({kind:'move',cell:i}))return;
     lastMove=performance.now();me.cell=i;scene.update(state,false);
    };
    clearTimeout(moveTimer);const dt=performance.now()-lastMove;
    if(shared&&dt<135)moveTimer=setTimeout(move,135-dt);else move();
    return;
   }
   if(!buildable(i)){toast(msg.path);return;}
   const before=cells[i]||'';
   if(tool==='erase'&&!before){toast('這裡已經空了。');return;}
   if(tool==='build'&&[me,...state.peers].some(p=>p.cell===i)){toast(msg.occupied);return;}
   if(tool==='build'&&before.length>=LEVELS){toast('蓋到最高了，換一格試試。');return;}
   if(tool==='build'&&isDecoration(before.at(-1))){toast('先拿走上面的小物。');return;}
   const after=tool==='erase'?before.slice(0,-1):before+material,reason=checkEdit(cells,owners,me.id,i,before,after);
   if(reason){toast(msg[reason]);return;}
   if(shared){
    sendBlock(i,before,after,()=>{undo.push({i,before,after});if(undo.length>90)undo.shift();redo.length=0;});
   }else{
    const next={...cells};applyEdit(next,null,me.id,i,after);changeAll(next);
   }
  }
  function takeLanding(){
   if(state.me.cell!==SPAWN||key!==seq||!live||awaitingShore)return;
   const dt=performance.now()-lastMove;
   if(dt<135){clearTimeout(moveTimer);moveTimer=setTimeout(takeLanding,136-dt);return;}
   const cell=landingFor(state.peers,state.cells);
   if(cell!==SPAWN&&broadcast({kind:'move',cell})){
    state.me.cell=cell;
    lastMove=performance.now();
   }
  }
  function receive(m){
   if(key!==seq)return;
   let ground=false;
   if(['joining','away','interrupted','closed'].includes(m.kind)){
    live=false;historyState();clearTrip();
    if(m.kind==='closed'){
     if(['forest_closed','harbor_closed','login_required'].includes(m.reason))return revoked(m.reason);
     page('回港',null,'message');
     return message(msg[m.reason]||'船已經回港了。',button('回到碼頭','back',()=>go(),'hb-primary'));
    }
    describe(m.kind==='interrupted'?'連線中斷，已蓋好的作品會保留。':m.reconnecting?'正在重新靠岸…':'等船靠岸…',m.kind==='interrupted');
    return;
   }
   if(m.kind==='island'){
    Object.assign(state,{cells:m.cells,owners:m.owners,beacons:m.beacons,me:m.me,peers:m.peers,lit:m.lit,round:m.round});
    for(const x of wait.values())clearTimeout(x.timeout);
    wait.clear();undo.length=redo.length=0;live=true;describe('');ground=true;
    clearTrip();lastMove=-Infinity;nextReturn=0;scene.resetCrew();takeLanding();
   }
   if(!live)return;
   const group=[...state.peers,state.me];
   const who=group.find(a=>a.id===m.id);
   switch(m.kind){
    case 'came':if(!group.some(a=>a.id===m.player.id))state.peers.push(m.player);break;
    case 'left':state.peers=state.peers.filter(a=>a.id!==m.id);break;
    case 'wave':if(who){who.sign=m.sign;who.waveUntil=performance.now()+2000;}break;
    case 'stay':state.me.cell=m.cell;toast('路被擋住了，換一條路吧。');break;
    case 'return':
     if(!who)break;
     who.cell=m.cell;scene.resetCrew(who.id);
     if(who===state.me){
      clearTrip();nextReturn=performance.now()+530;
      scene.home();takeLanding();toast('回到岸邊了。',1100);
     }
     break;
    case 'move':if(who)who.cell=m.cell;break;
    case 'light':
     state.lit=m.lit;state.round=m.round;
     if(m.complete){scene.celebrate();toast('八盞燈全亮了！一起迎接下一艘船！',3800);}
     else toast('亮起第 '+m.lit.length+' 盞燈！',1000);
     break;
    case 'block':case 'reject':{
     if(m.kind==='block'){applyEdit(state.cells,state.owners,m.by,m.i,m.after);ground=true;}
     const pending=wait.get(m.op);
     if(pending&&(m.kind==='reject'||m.by===state.me.id)){
      wait.delete(m.op);clearTimeout(pending.timeout);
      if(m.kind==='reject')toast(msg[m.reason]||'請再放一次。');else pending.ack();
     }
     break;
    }
   }
   score.replaceChildren(icon('people',20),tag('span','',String(state.peers.length+1)),icon('lamp',20),tag('span','',state.lit.length+' / 8'));
   scene.update(state,ground);historyState();
  }
  for(const [sign,pic,text] of [['hi','👋','嗨'],['star','⭐','真棒'],['heart','💛','喜歡'],['clap','👏','拍手']]){
   const b=tag('button','hb-sign',pic);b.type='button';b.title=text;b.ariaLabel=text;
   b.onclick=()=>{if(!broadcast({kind:'wave',sign}))return;flags.inert=true;clearTimeout(waveTimer);waveTimer=setTimeout(()=>flags.inert=false,1120);};
   flags.append(b);
  }
  function instructions(){
   const details=[tag('p','','點一下蓋一塊，再點就疊高。按「拆」拿走最上面一塊。'),
    tag('p','','用手指拖動畫面，用兩指或 ＋、－ 縮放。「走」可以到處逛。')];
   if(shared)details.push(tag('p','','一起去岸邊點亮八盞燈。只能拆自己的方塊。'));
   else details.push(tag('p','','可以用藍圖試蓋，也可以從空地開始。'));
   details.push(button('我會了','check',hideSheet,'hb-primary'));
   sheet('小小建築師',details);
  }
  mapTools.append(action('放大','plus',()=>scene.zoom(1.24)),action('縮小','minus',()=>scene.zoom(1/1.24)),
    action('看全島','fit',()=>scene.home()),action('轉方向','turn',()=>scene.turn()),level);
  strip.append(undoBtn,redoBtn,action('怎麼玩','info',instructions),action('回岸邊','ship',backToShore));
  if(shared)board.append(score,flags);
  board.append(canvas,mapTools,strip,pendingNote);
  family(0);palette.append(tools,categories,tiles,label);
  if(!shared)palette.append(template);
  palette.append(button('完成','check',exit,'hb-primary hb-done'));
  body.append(board,palette);
  scene=createScene(canvas,{tap,arrive:light},state);historyState();setTool(state.tool);
  if(shared)crew=enterCrew(bridge,receive);
  tryAgain=()=>{if(!shared&&key===seq){undo.length=redo.length=0;refresh();}};
  cleanup=()=>{guardExit=null;tryAgain=null;for(const job of wait.values())clearTimeout(job.timeout);wait.clear();
   clearTrip();clearTimeout(waveTimer);crew?.close();scene.dispose();};
 }
 function open(view,request){
  if(modal.open)return;
  errand=view==='quest'?request:null;
  const title=errand?'居民委託':'星砂碼頭',loading=errand?'正在聽居民說話…':'正在準備小船…';
  (document.fullscreenElement||document.body).append(modal);
  if(modal.isConnected&&!modal.open)modal.showModal();page(title,null,'message');message(loading);
  document.addEventListener('visibilitychange',foreground);timer=setInterval(()=>void check(),45000);
  async function load(){
   update('loading');
   const active=store=workshop(bridge,{status:update,revoke:revoked,replace:()=>{
    tryAgain?.();
    if(errand&&screen==='book')missionBook(kit,errand);
   }});
   try{
    await active.load();if(active!==store)return;
    loaded=true;lastCheck=Date.now();allowed=store.access.play;go(view);
    if(store.conflicts.length)conflict();
   }catch(e){
    if(active!==store)return;
    store.dispose();store=null;page(title,null,'message');
    message(msg[e.message]||'這次沒連上，作品還在。',button('再試一次','retry',()=>{body.replaceChildren();message(loading);void load();},'hb-primary'));
   }
  }
  void load();
 }
 modal.oncancel=e=>{e.preventDefault();if(!shade.hidden){if(shade.firstChild?.dataset.close==='true')hideSheet();}else if(back)back();else void close();};
 modal.onkeydown=e=>e.stopPropagation();
 return {open};
}
