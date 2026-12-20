import {hideIf,updateData} from './adventure-frames.js';
const setLabel=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
import {INTRO_STEPS,tutorialStorageKey,freshTutorialProgress,sanitizeTutorialProgress,tutorialSeen,introFinished,recordTutorialStep,eligibleTutorialFeatures,featureUnlocked,captureFarmTutorialState,farmTutorialActionCompleted,observeDecorTutorial,tutorialFurnitureChoice} from './adventure-tutorial-model.js';

// The travel map only lists places already visited. Follow the village path
// and its real confirmation controls, including the last tap after payment.
export function groveGuideStep({area,dialog,unlocked,cost,find}){
 if(area!=='forest'||(unlocked&&!dialog))return null;
 const step={id:'grove-access',icon:'🌲',title:'新森林在等你'};
 if(dialog){
  const target=find('#grove-unlock');
  if(!target)return null;
  if(unlocked)return {...step,target,title:'小路打開了！',text:'再點一下，就能進入星光林地！'};
  return {...step,target,title:'要開通小路嗎？',text:`開通要 ${cost} 枚星幣，只付一次。想去就點這裡！`};
 }
 const confirm=find('.way-confirm[aria-label="前往星光林地"]');
 if(confirm)return {...step,target:confirm,title:'找到入口了！',text:'點「星光林地」，看看怎麼開通。'};
 const gate=find('#trail-sign');
 if(gate)return {...step,target:gate,text:'點暖陽村右邊的入口，去星光林地！'};
 const stick=find('#joystick');
 return stick?{...step,target:stick,title:'往右走找小路',text:'按住左下角的小花往右推，找到星光林地的入口。',prompt:'👉 按住小花往右推'}:null;
}

// No game actions, save calls, audio, requests or currency mutations live here.
// The ordinary controls remain the only way to move, buy, plant or answer.
export function mountAdventureTutorial({getContext,identity,preview=false,storage,journey}={}){
 if(typeof getContext!=='function')throw new TypeError('A tutorial context is required');
 const key=tutorialStorageKey(identity,preview),doc=document;
 let progress=freshTutorialProgress();try{storage??=globalThis.localStorage;if(key)progress=sanitizeTutorialProgress(JSON.parse(storage.getItem(key)));}catch{}
 let disposed=false,active=null,pending=null,frame=0,deferredFrame=0,visibilityRetries=0,scheduled=false,lastCheck=0,moveStart=null,castBaseline=0,featureId=null,snoozedContext=null,decorAttempt=null;
 const cleanup=[];
 const node=(tag,cls,text)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const layer=node('div','adventure-tutorial');layer.id='adventure-tutorial';layer.hidden=true;
 const ring=node('div','adventure-tutorial-ring'),finger=node('span','adventure-tutorial-finger','☝');ring.setAttribute('aria-hidden','true');ring.append(finger);
 const card=node('section','adventure-tutorial-card');card.setAttribute('role','region');card.setAttribute('aria-label','新手教學');
 const head=node('div','adventure-tutorial-head'),icon=node('span','adventure-tutorial-icon','🐰'),labels=node('div'),eyebrow=node('small','','棉花兔帶你玩'),title=node('strong');title.id='adventure-tutorial-title';labels.append(eyebrow,title);head.append(icon,labels);
 const text=node('p'),prompt=node('div','adventure-tutorial-prompt'),actions=node('div','adventure-tutorial-actions'),skip=node('button','adventure-tutorial-skip','先自己玩'),next=node('button','adventure-tutorial-next','出發！');
 skip.type=next.type='button';actions.append(skip,next);card.append(head,text,prompt,actions);layer.append(ring,card);doc.body.append(layer);
 const places=node('div','adventure-tutorial-places');places.hidden=true;actions.before(places);
 const mapLabel=node('span','adventure-tutorial-landmark');mapLabel.hidden=true;
 mapLabel.setAttribute('aria-hidden','true');layer.append(mapLabel);
 let checkAgain=0;
 cleanup.push(()=>clearTimeout(checkAgain));
 const replay=node('button','adventure-tutorial-replay','🐰 教學');replay.id='adventure-tutorial-replay';replay.type='button';replay.setAttribute('aria-label','重看新手教學');replay.title='重看新手教學';doc.body.append(replay);
 const persist=()=>{try{if(key)storage.setItem(key,JSON.stringify(progress));}catch{}};
 const context=()=>{try{return getContext()||{};}catch{return {};}};
 const isVisible=el=>!!el&&el.isConnected&&!el.closest('[hidden],[inert]')&&(!el.closest('dialog')||el.closest('dialog').open)&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none';
 const enabled=el=>isVisible(el)&&!el.disabled&&el.getAttribute('aria-disabled')!=='true';
 const find=(...selectors)=>{for(const selector of selectors){const el=doc.querySelector(selector);if(enabled(el))return el;}return null;};
 const opened=id=>doc.getElementById(id)?.open===true;
 const mapOpen=()=>opened('visited-map')||opened('trail-dialog');
 const shown=id=>isVisible(doc.getElementById(id));
 const fingerprint=c=>`${c.area||''}:${[...doc.querySelectorAll('dialog[open]')].map(d=>d.id).join(',')}:${c.state?.stars}`;
 const finish=(id,skipped=false)=>{if(recordTutorialStep(progress,id,skipped))persist();};
 const forget=id=>{if(progress.done.includes(id)){progress.done=progress.done.filter(x=>x!==id);persist();}};
 // An unfinished movement needs a fresh baseline after reloading. A committed
 // item stays committed; replaying never moves it back into storage.
 if(!progress.done.includes('decor-place')){forget('decor-select');forget('decor-move');}
 function hide(){layer.hidden=true;active=null;if(frame){cancelAnimationFrame(frame);frame=0;}}
 function skipCurrent(){if(!active)return;const c=context();if(INTRO_STEPS.includes(active.id)){progress.introSkipped=true;persist();}else finish(active.id,true);pending=null;snoozedContext=fingerprint(c);hide();replay.hidden=false;replay.focus({preventScroll:true});}
 function pauseGuide(){
  if(!active?.journey){skipCurrent();return;}
  journey.pause();pending=null;hide();update();
 }
 skip.onclick=pauseGuide;
 next.onclick=()=>{if(!active?.ack)return;if(active.accept)active.accept();else finish(active.id);hide();update();};
 function replayGuide(){progress=freshTutorialProgress();moveStart=null;featureId=null;snoozedContext=null;pending=null;decorAttempt=null;persist();hide();update();}
 replay.onclick=()=>{
  if(journey?.paused){journey.resume();update();return;}
  // The house controls are in the village. Replay the current part when
  // the player is already beyond the gate, without resetting any purchases.
  if(journey&&['grove','island'].includes(context().area)){
   journey.reset();pending=null;snoozedContext=null;hide();update();return;
  }
  journey?.reset();replayGuide();
 };
 const sumFish=s=>Object.values(s?.life?.fishFound||{}).reduce((n,v)=>n+(Number(v)||0),0);
 function advance(c){
  const tracked=active||pending;if(!tracked)return;const s=c.state||{},id=tracked.id;
  if(id==='move'&&moveStart&&c.player&&c.area===moveStart.area&&Math.hypot(c.player.x-moveStart.x,c.player.y-moveStart.y)>=24)finish(id);
  if(id==='home'&&['room','bedroom','kitchen','bathroom'].includes(c.area))finish(id);
  if(id==='items'&&(shown('decor-panel')||opened('island-backpack')))finish(id);
  if(id==='outside'&&c.area==='forest'&&!shown('decor-panel'))finish(id);
  if(id==='map'&&mapOpen())finish(id);
  if(id==='ready'&&tracked.target&&!mapOpen())finish(id);
  if(id==='battle'&&(doc.querySelector('dialog[open][data-view="battle"]')||doc.querySelector('#world')?.dataset.battle==='question'))finish(id);
  if(id.endsWith('-access')&&featureUnlocked(s,id.slice(0,-7)))finish(id);
  if(id.startsWith('companion-')&&featureUnlocked(s,id))finish(id);
  if(farmTutorialActionCompleted(id,tracked.farmBefore,s))finish(id);
  if(id==='pond-cast'&&s.life?.fishing){castBaseline=sumFish(s);finish(id);}
  if(id==='pond-reel'&&sumFish(s)>castBaseline)finish(id);
 }
 function intro(c){
  if(introFinished(progress))return null;
  let id=INTRO_STEPS.find(x=>!progress.done.includes(x));
  const indoors=['room','bedroom','kitchen','bathroom'].includes(c.area);
  // Replaying from an existing room or returning from a lesson should explain
  // the current place, rather than briefly pointing at a button going outside.
  while(id==='home'&&indoors||id==='items'&&(shown('decor-panel')||opened('island-backpack'))||id==='outside'&&c.area==='forest'&&!shown('decor-panel')||id==='map'&&mapOpen()){finish(id);id=INTRO_STEPS.find(x=>!progress.done.includes(x));}
  if(id==='welcome')return {id,icon:'🐰',title:'歡迎來到池東探險島',text:'我帶你走走！跟著亮亮的框，一次試一個按鈕。',ack:'帶我出發',target:null};
  if(id==='move'){
   if(c.player&&(!moveStart||moveStart.area!==c.area))moveStart={x:c.player.x,y:c.player.y,area:c.area};
   return {id,icon:'👣',title:'先走幾步',text:'按住小花搖桿，往想去的方向拖一點。',target:find('#joystick')};
  }
  if(id==='home'){
   const door=find('.way-confirm[aria-label="前往我的小屋"]','#house-button','#go-home');
   if(!door&&c.area==='forest')return {id,icon:'🏡',title:'找到小屋',text:'按住小花往左走，找到小屋門口。',prompt:'往左走',target:find('#joystick')};
   return {id,icon:'🏡',title:'這是你的小屋',text:door?.classList.contains('way-confirm')?'點「我的小屋」，進屋看看！':c.area==='forest'?'點小屋門口的箭頭。':'先回暖陽村找你的小屋。',target:door};
  }
  if(id==='items')return indoors?{id,icon:'🎒',title:'自己的家，自己布置',text:'點「物品」，看看你有哪些家具。',target:find('#island-bag-open','#decor-open')}:{id,icon:'🏡',title:'回家看看家具',text:c.area==='forest'?'先點「回家」，再打開物品清單。':'先回暖陽村，再回家看看家具。',target:find('.way-confirm[aria-label="前往我的小屋"]','#go-home','#house-button')};
  if(id?.startsWith('decor-'))return decoration(c,indoors);
  if(id==='outside'){
   if(shown('decor-panel'))return {id,icon:'✓',title:'完成這次布置',text:'點「完成布置」，回到房間。',target:find('#decor-close')};
   const name=c.area==='room'?'暖陽村':c.area==='bathroom'?'臥室':'客廳';
   const confirm=find('.way-confirm[aria-label="前往'+name+'"]');
   return {id,icon:'🌿',title:'回村莊走走',text:confirm?'點「'+name+'」，出發吧！':'點出口的箭頭，回到'+name+'。',target:confirm||find('#room-exit','#go-home')};
  }
  if(id==='map')return {id,icon:'🗺️',title:'看看西嶼地圖',text:'點「地圖」，看看自己去過的地方。',target:find('#trail-open')};
  const close=find('#visited-map[open] [aria-label="收起地圖"]','#trail-close');
  return {id:'ready',icon:'⭐',title:'準備好出發了！',text:'練習就能賺星幣。存夠了，我再帶你認識新地方！'+(close?'點叉叉收起地圖。':''),ack:close?null:'我會玩了',target:close};
 }
 function decoration(c,indoors){
  if(progress.done.includes('decor-place')){
   if(!c.decor?.editing&&!shown('decor-panel')){finish('decor-finish');decorAttempt=null;return intro(c);}
   return {id:'decor-finish',icon:'✓',title:'布置完成！',text:'點「完成布置」，看看自己的房間。',target:find('#decor-close')};
  }
  decorAttempt=observeDecorTutorial(decorAttempt,c);
  if(decorAttempt?.placed){finish('decor-select');finish('decor-move');finish('decor-place');return decoration(c,indoors);}
  if(decorAttempt){finish('decor-select');if(decorAttempt.moved)finish('decor-move');else forget('decor-move');}
  else{forget('decor-select');forget('decor-move');}
  if(!indoors)return {id:'decor-select',icon:'🏡',title:'回家布置看看',text:'先回小屋，再打開物品清單。',target:find('.way-confirm[aria-label="前往我的小屋"]','#go-home','#house-button')};
  if(opened('island-backpack')){const choice=tutorialFurnitureChoice(c.state,c.area),button=choice&&doc.querySelector('[data-item="furniture:'+choice.id+'"] button');return{id:'decor-select',icon:'🌱',title:'把盆栽請出來',text:'點這件物品旁邊的「布置」。',target:button||find('#island-backpack [data-category="furniture"]')};}
  if(!c.decor?.editing||!shown('decor-panel'))return {id:'decor-select',icon:'🎒',title:'再打開物品',text:'還沒擺好沒關係，點「物品」繼續。',target:find('#island-bag-open','#decor-open')};
  if(decorAttempt){
   if(decorAttempt.moved)return {id:'decor-place',icon:'✓',title:'這個位置很棒',text:'點「放好了」，把家具留在這裡。',target:find('#decor-place')};
   const floor=journey?.floorHint(c);
   return {id:'decor-move',icon:'👆',title:'幫它換個位置',text:floor?'點亮框裡的地板，移動家具。':'點房間空地，避開家具和門口。',prompt:'☝ 點房間地板，移動家具',target:find('#world'),targetRect:()=>floor||(!journey&&context().decor?.placementTargetRect)||null};
  }
  const choice=tutorialFurnitureChoice(c.state,c.area),category=doc.querySelector('[data-decor-category="furniture"]');
  if(category?.getAttribute('aria-pressed')!=='true')return {id:'decor-select',icon:'🪑',title:'先找家具',text:'點「家具與裝飾」，選一件來布置。',target:find('[data-decor-category="furniture"]')};
  const button=choice&&doc.querySelector(`[data-furniture="${choice.id}"]`);
  if(!button){return {id:'decor-select',icon:'📦',title:'看看全部家具',text:'點「全部家具」，找一件來布置。',target:find('[data-home-style="all"]')};}
  return {id:'decor-select',icon:'🌱',title:choice?.id==='plant'?'把盆栽請出來':'挑一件來布置',text:`點「${choice?.name||'家具'}」，它就會出現在房間裡。`,target:button,waiting:button.disabled};
 }
 function paidStep(c){
  const s=c.state||{},features=eligibleTutorialFeatures(s,c.cards||[]);
  const trail=opened('trail-dialog');
  if(trail&&s.groveUnlocked&&pending?.id==='grove-access'){
   return groveGuideStep({area:c.area,dialog:true,unlocked:true,find});
  }
  const lifeName=doc.getElementById('life-title')?.textContent||'';
  const lifeId=lifeName.includes('農場')?'farm':lifeName.includes('池邊')?'pond':'';
  if(lifeId&&s.life?.[lifeId+'Unlocked']&&pending?.id===lifeId+'-access'&&find('#life-unlock')){
   const farm=lifeId==='farm';
   return {id:pending.id,icon:farm?'🌱':'🎣',title:'小路開放了！',text:farm?'再點一下，走進農場。':'再點一下，到池塘釣魚。',target:find('#life-unlock')};
  }
  // Stay with a feature while its ordinary confirmation dialog is being used.
  const choosingGrove=trail||doc.getElementById('trail-sign')?.getAttribute('aria-expanded')==='true';
  const chosenLife=opened('life-dialog')?lifeId:['farm','pond'].find(id=>doc.getElementById(id+'-sign')?.getAttribute('aria-expanded')==='true');
  const preferred=features.find(f=>f.id===(choosingGrove?'grove':chosenLife||featureId));
  for(const f of preferred?[preferred,...features.filter(x=>x!==preferred)]:features){
   const id=f.id.startsWith('companion-')?f.id:f.id+'-access';if(tutorialSeen(progress,id))continue;
   let target=null,title='',text='',icon='⭐';
   if(f.id==='farm'||f.id==='pond'){
    const farm=f.id==='farm',label=farm?'農場':'池塘',lifeTitle=doc.getElementById('life-title')?.textContent||'';
    const place=farm?'向日葵農場':'微光池塘',confirm=find('.way-confirm[aria-label="前往'+place+'"]');
    if(confirm)return {id,icon:farm?'🌱':'🎣',title:'找到入口了！',text:'再點一下「'+place+'」。',target:confirm};
    const matches=opened('life-dialog')&&(farm?/農場/.test(lifeTitle):/池邊|池塘/.test(lifeTitle));
    target=matches?find('#life-unlock'):opened('trail-dialog')?find('#trail-'+f.id):c.area==='forest'?find('#'+f.id+'-sign'):null;
    if(!target&&c.area==='forest'&&!doc.querySelector('dialog[open]')){
     const sign=doc.getElementById(f.id+'-sign');
     if(sign?.hidden&&sign.style.left){
      const x=parseFloat(sign.style.left),y=parseFloat(sign.style.top);
      const dir=(x<40?'左':x>innerWidth-40?'右':'')+(y<145?'上':y>innerHeight-100?'下':'');
      if(dir)return {id,icon:farm?'🌱':'🎣',title:'去找'+place,text:'按住小花往'+dir+'方走，找到'+label+'入口。',prompt:'按住小花移動',target:find('#joystick')};
     }
    }
    title=`可以開放${label}了`;text=matches?`開放需要 ${f.cost} 枚星幣，只付一次。想開放，再點亮框裡的按鈕。`:`你存夠 ${f.cost} 枚星幣了！點這裡看看${label}。`;icon=farm?'🌱':'🎣';
   }else if(f.id==='grove'){
    const step=groveGuideStep({area:c.area,dialog:trail,unlocked:false,cost:f.cost,find});
    if(step){featureId=f.id;return step;}
   }else if(f.id.startsWith('companion-')){
    const confirm=doc.getElementById('companion-confirm');
    const selecting=opened('companion-dialog'),profile=opened('island-player-profile');
    target=selecting?(enabled(confirm)&&(confirm.getAttribute('aria-label')||'').includes(f.name)?confirm:find(`[data-companion="${f.character}"]`)):
     profile?find('#island-player-profile .profile-settings button'):find('.topbar .island-profile-button');
    title='認識新角色';icon='🐾';
    text=target===confirm?`喜歡${f.name}，再點確認。會花 ${f.cost} 枚星幣。`:selecting?'點「'+f.name+'」看看。':profile?'點「角色商店與更換」。':`你有${f.name}卡，也存夠 ${f.cost} 枚星幣了。點頭像看看。`;
   }else if(c.area==='island'){
    const invitation=doc.getElementById('island-invitation');
    if(opened('island-shop')&&(doc.getElementById('island-shop').textContent||'').includes('開放店鋪')){
     // The selected destination is remembered from its real map control.
     if(doc.getElementById('island-shop').dataset.shop===f.id)target=find('#island-shop .shop-content .primary');
    }else if(isVisible(invitation)&&invitation.dataset.destination===f.id)target=find('#island-invitation .invitation-enter');
    else target=find('#world-'+f.id);
    title=`一起逛${f.name}`;text=`你存夠 ${f.cost} 星星了！開放只付一次，裡面的商品另外選購。`;icon=f.id==='furniture'?'🪑':'👕';
   }
   if(target){featureId=f.id;return {id,icon,title,text,target};}
  }
  return null;
 }
 function activities(c){
  const s=c.state||{},plots=s.life?.plots||[];
  if(c.area==='farm'&&s.life?.farmUnlocked){
   const readyIndex=plots.findIndex(p=>p?.ready),seedIndex=plots.findIndex(p=>p&&!p.watered),growingIndex=plots.findIndex(p=>p?.watered&&!p.ready),emptyIndex=plots.findIndex(p=>!p);
   // Mature crops are evidence of a qualifying learning round. Clicking the
   // study button alone is not: saving or navigation can still fail.
   if(readyIndex>=0&&!progress.done.includes('farm-study'))finish('farm-study');
   if(readyIndex>=0&&!tutorialSeen(progress,'farm-harvest'))return {id:'farm-harvest',icon:'🧺',title:'作物長大了！',text:'點籃子採收，帶回家做料理。',target:find('#life-harvest','#farm-plot-'+readyIndex)};
   if(seedIndex>=0&&!tutorialSeen(progress,'farm-water'))return {id:'farm-water',icon:'💧',title:'幫種子澆水',text:'點這片田的小水滴，讓種子喝水。',target:find('#life-water','#farm-plot-'+seedIndex)};
   if(growingIndex>=0&&!tutorialSeen(progress,'farm-study'))return {id:'farm-study',icon:'👂',title:'練習，讓作物長大',text:shown('life-study')?'點關卡按鈕去練習。達到 70 分，回來就能收成！':'點這片田，再點它的關卡按鈕。',target:find('#life-study','#farm-plot-'+growingIndex)};
   if(emptyIndex>=0&&!tutorialSeen(progress,'farm-plant'))return {id:'farm-plant',icon:'🌱',title:'種下第一顆種子',text:shown('life-plant')?'挑一種作物，再點「種下」。紅蘿蔔種子是免費的！':'點空田的加號，選想種的作物。',target:find('#life-plant','#farm-plot-'+emptyIndex)};
  }
  if(s.life?.pondUnlocked&&opened('life-dialog')&&shown('life-fish-action')){
   if(s.life.fishing&&!tutorialSeen(progress,'pond-reel')){const target=doc.getElementById('life-fish-action');return {id:'pond-reel',icon:'🐟',title:'等小魚咬鉤',text:target?.disabled?'等按鈕變成「拉起釣竿」，再點它！':'小魚來了！點「拉起釣竿」。',target,waiting:target?.disabled===true};}
   if(!s.life.fishing&&!tutorialSeen(progress,'pond-cast'))return {id:'pond-cast',icon:'🎣',title:'試試釣魚',text:'點這裡拋竿。每次用一個魚餌，魚餌在種子店買。',target:find('#life-fish-action')};
  }
  if(!tutorialSeen(progress,'battle')&&['forest','grove'].includes(c.area))return {id:'battle',icon:'👂',title:'答題，和小怪切磋',text:'點小怪開始。先聽題目，再選答案，慢慢來也可以！',target:find('#monster-button','#encounter-0','#encounter-1','#encounter-2')};
  return null;
 }
 function modalAllows(target){
  const modals=[...doc.querySelectorAll('dialog[open]')].filter(d=>{try{return d.matches(':modal');}catch{return true;}});
  if(!modals.length)return true;const last=modals.at(-1);return target?last.contains(target):active?.id==='welcome'&&false;
 }
 function show(step){
  const old=active||pending,same=old?.id===step.id;if(!same&&step.id==='pond-reel')castBaseline=sumFish(context().state);
  active={...step,farmBefore:same?old.farmBefore:captureFarmTutorialState(context().state||{})};
  pending=active;
  const dialog=step.host||step.target?.closest('dialog[open]');let modal=false;try{modal=dialog?.matches(':modal');}catch{modal=!!dialog;}
  // Nonmodal fishing panels use CSS transforms, so fixed descendants would
  // incorrectly use the panel instead of the viewport as their coordinates.
  const host=modal?dialog:doc.body;if(layer.parentElement!==host)host.append(layer);
  // Rotating a tablet changes how many rows fit in the catalog even if
  // the same button survives. Recentre once per layout, not on every tick.
  const screen=innerWidth+'x'+innerHeight;
  active.screen=screen;
  if(step.id==='walk-bait'&&(!same||old?.target!==step.target||old?.screen!==screen)){
   step.target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  }
  if(step.target&&!step.targetRect&&(!same||old?.target!==step.target)){const r=step.target.getBoundingClientRect();if(r.top<12||r.bottom>innerHeight-12)step.target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});}
  updateData(layer,'guideStep',step.id);updateData(layer,'anchored',!!step.target);hideIf(layer,false);
  setLabel(icon,step.icon);setLabel(title,step.title);setLabel(text,step.text);
  const index=INTRO_STEPS.indexOf(step.id);setLabel(eyebrow,step.eyebrow||(index>=0?`棉花兔帶你玩 · ${index+1} / ${INTRO_STEPS.length}`:'新發現 · 棉花兔帶你玩'));
  layer.toggleAttribute('data-walk',!!step.journey);
  hideIf(places,!step.zones);
  hideIf(mapLabel,!step.zones);
  if(step.zones){
   if(!places.childElementCount)for(const z of step.zones){
    const b=node('button','',z.icon+' '+z.name);b.type='button';b.dataset.zone=z.id;
    b.onclick=()=>{journey.select(z.id);update();};places.append(b);
   }
   for(const b of places.children){const selected=String(b.dataset.zone===step.selected);if(b.getAttribute('aria-pressed')!==selected)b.setAttribute('aria-pressed',selected);}
   setLabel(mapLabel,step.zones.find(z=>z.id===step.selected).name);
  }
  hideIf(next,!step.ack);setLabel(next,step.ack||'繼續');setLabel(skip,step.journey?'暫停教學':index>=0?'先自己玩':'先自己試');
  hideIf(prompt,!!step.ack);setLabel(prompt,step.prompt||(step.waiting?(step.id==='decor-select'?'正在準備家具…':'🐟 先等等，小魚正在靠近'):'☝ 點亮框的地方試試看'));
  if(!same)card.setAttribute('aria-live','polite');position();if(!frame)frame=requestAnimationFrame(tick);
 }
 function position(){
  if(layer.hidden||!active)return;
  const vv=window.visualViewport,left=vv?.offsetLeft||0,top=vv?.offsetTop||0,w=vv?.width||innerWidth,h=vv?.height||innerHeight,margin=12;
  card.style.maxWidth=Math.max(220,Math.min(active.zones&&h>w?720:360,w-margin*2))+'px';
  const r=active.targetRect?active.targetRect():active.target?.getBoundingClientRect(),cw=card.offsetWidth,ch=card.offsetHeight;
  let hidden=!r||!!active.waiting;
  if(r){
   const x=Math.max(left+4,r.left-6),y=Math.max(top+4,r.top-6),rw=Math.min(w-8,r.width+12),rh=Math.min(h-8,r.height+12);
   ring.style.left=x+'px';ring.style.top=y+'px';ring.style.width=rw+'px';ring.style.height=rh+'px';
   const spaces=[{x:r.left+(r.width-cw)/2,y:r.top-ch-20,ok:r.top-ch-20>=top+margin},{x:r.left+(r.width-cw)/2,y:r.bottom+20,ok:r.bottom+20+ch<=top+h-margin},{x:r.right+20,y:r.top,ok:r.right+20+cw<=left+w-margin},{x:r.left-cw-20,y:r.top,ok:r.left-cw-20>=left+margin}];
   // Keep the furniture, the path and the purchase controls in view.
   const side=['decor-select','outside','grove-access'].includes(active.id);
   const p=(side&&spaces.slice(2).find(p=>p.ok))||spaces.find(p=>p.ok)||{x:left+margin,y:top+margin};
   if(active.journey&&(active.targetRect||active.target.matches('.near-challenge,.district-resident'))){
    // The ring tracks a roaming creature. Keep the text and its buttons still.
    p.x=r.left+r.width/2>left+w/2?left+margin:left+w-margin-cw;
    p.y=r.top+r.height/2>top+h/2?top+90:top+h-108-ch;
   }
   // When walking right on a portrait tablet the player is just below the
   // path. Keep the card alongside the entrance, above the player's feet.
   if(active.id==='grove-access'&&(p===spaces[2]||p===spaces[3])&&
      (active.target.id==='trail-sign'||active.target.classList.contains('way-confirm'))){
    p.y=Math.min(r.top,Math.max(top+92,r.bottom-ch));
   }
   card.style.left=Math.max(left+margin,Math.min(left+w-cw-margin,p.x))+'px';card.style.top=Math.max(top+margin,Math.min(top+h-ch-margin,p.y))+'px';
   if(journey&&active.target){
    // Check the ring's actual center after layout, including scroll clipping,
    // overlapping buttons, the hint card and the top layer of modal dialogs.
    const hit=doc.elementFromPoint(x+rw/2,y+rh/2);
    hidden=!!active.waiting||!enabled(active.target)||!active.target.contains(hit)||!!active.target.closest('[aria-busy="true"]');
    ring.classList.toggle('above',y+rh>top+h-48);
   }else if(ring.classList.contains('above'))ring.classList.remove('above');
  }else if(active.zones){
   const wide=w>h,loc=doc.getElementById('world-zone-'+active.selected);
   card.style.left=left+(wide?margin:(w-cw)/2)+'px';
   card.style.top=top+Math.max(margin,Math.min(82,h-ch-16))+'px';
   hideIf(mapLabel,!isVisible(loc));
   if(!mapLabel.hidden){
    const pin=loc.getBoundingClientRect();
    mapLabel.style.left=(pin.left+pin.width/2)+'px';
    mapLabel.style.top=(pin.top+pin.height/2)+'px';
    const rect=card.getBoundingClientRect();
    const tooClose=pin.top<rect.bottom+56&&pin.left<rect.right+55;
    if(tooClose){
     if(wide)card.style.left=(left+w-cw-margin)+'px';
     else card.style.top=(top+h-ch-94)+'px';
    }
    mapLabel.classList.toggle('under',pin.top<top+120||(!wide&&pin.top<rect.bottom+50));
   }
  }else{card.style.left=left+(w-cw)/2+'px';card.style.top=top+Math.max(margin,(h-ch)/2)+'px';}
  hideIf(ring,hidden);
 }
 let lastPosition=-Infinity;
 function tick(now){
  frame=0;if(disposed||layer.hidden)return;
  if(now-lastCheck>180){lastCheck=now;lastPosition=now;update();}
  else if(now-lastPosition>=(active?.targetRect?16:32)){lastPosition=now;position();}
  if(!frame&&!layer.hidden)frame=requestAnimationFrame(tick);
 }
 function update(){
  if(disposed)return;const c=context();advance(c);
  journey?.observe(c);
  clearTimeout(checkAgain);
  const combat=doc.querySelector('dialog[open][data-view="battle"],#battle-panel:not([hidden]),dialog.island-study[open]');
  const ready=c.ready&&!doc.documentElement.hasAttribute('data-adventure-boot')&&!doc.querySelector('.app-shell[inert]');
  hideIf(replay,!ready||!!combat||!!c.busy||!!c.decor?.editing||doc.hidden);
  if(journey){
   const label=journey.paused?'繼續教學':'重看新手教學';
   if(replay.getAttribute('aria-label')!==label){
    replay.setAttribute('aria-label',label);replay.title=label;
    replay.textContent=journey.paused?'🐰 繼續教學':'🐰 教學';
   }
   if(journey.paused){hide();return;}
  }
  if(!ready||c.busy||combat||doc.hidden){hide();return;}
  // The field hides its buttons while the child is walking, sowing or
  // watering. Wait for actual completion rather than a fixed frame count.
  if(c.area==='farm'&&(c.walking||c.scene?.farmEffects?.size)){
   hide();checkAgain=setTimeout(queue,140);return;
  }
  if(snoozedContext===fingerprint(c)){hide();return;}snoozedContext=null;
  const activity=activities(c);
  // Waiting for a real walk, dialog or shop animation must not cause a
  // different offer to flash up. Recheck once the controls become available.
  const continuing=journey?.active(c)&&['island','grove','forest'].includes(c.area);
  const step=intro(c)||(activity&&activity.id!=='battle'?activity:null)||
   (continuing?journey.choose(c,find):paidStep(c)||activity);
  if(continuing&&!step){hide();checkAgain=setTimeout(queue,240);return;}
  if(!step){hide();return;}
  if(!step.ack&&!(step.waiting?isVisible(step.target):enabled(step.target))){
   hide();
   // renderArea runs before the next map frame positions/unhides its controls.
   // Give that one short transition time to settle, without observing dozens
   // of position attributes or keeping an idle animation loop alive forever.
   if(!deferredFrame&&visibilityRetries<30)deferredFrame=requestAnimationFrame(()=>{deferredFrame=0;visibilityRetries++;update();});
   return;
  }
  if(!modalAllows(step.target||step.host)){hide();return;}
  // On a short tablet the replay button overlaps the path confirmation.
  if(step.id==='grove-access'||step.journey)hideIf(replay,true);
  visibilityRetries=0;
  show(step);
 }
 function queue(){if(scheduled||disposed)return;visibilityRetries=0;scheduled=true;queueMicrotask(()=>{scheduled=false;update();});}
 function onClick(e){
  if(layer.contains(e.target)||replay.contains(e.target))return;
  const b=e.target.closest?.('button,a');if(b&&!enabled(b))return;
  journey?.tapped(b,active);
  if(b?.id?.startsWith('world-'))featureId=b.id.slice(6);
  if(b?.dataset.companion)featureId='companion-'+b.dataset.companion;
  queue();
 }
 function listen(target,event,handler,options){target.addEventListener(event,handler,options);cleanup.push(()=>target.removeEventListener(event,handler,options));}
 listen(doc,'click',onClick,true);listen(doc,'pointerup',queue,true);listen(doc,'visibilitychange',queue);listen(doc,'adventure-ui-ready',queue);listen(window,'forest-wallet',queue);listen(window,'resize',queue);listen(window.visualViewport||window,'resize',position);
 listen(doc,'keydown',e=>{if(e.key==='Escape'&&!layer.hidden){e.preventDefault();e.stopPropagation();pauseGuide();}},true);
 // Watch the waypoint choice and dialog lifecycle, not per-frame coordinates.
 const observers=[];for(const dialog of doc.querySelectorAll('dialog')){const o=new MutationObserver(queue);o.observe(dialog,{attributes:true,attributeFilter:['open']});observers.push(o);listen(dialog,'close',queue);}
 const gate=doc.getElementById('trail-sign');
  for(const door of [gate,...doc.querySelectorAll('#house-button,#room-exit,#farm-sign,#pond-sign')]){
   if(!door)continue;
   const o=new MutationObserver(queue);o.observe(door,{attributes:true,attributeFilter:['aria-expanded']});observers.push(o);
  }
 if(journey){
  const o=new MutationObserver(queue);
  for(const el of doc.querySelectorAll('#grove-world,#expedition,dialog.island-study')){
   o.observe(el,{attributes:true,attributeFilter:['aria-expanded','data-view','data-attacker']});
  }
  observers.push(o);
 }
 for(const selector of ['#life-body','.companion-grid','#island-shop']){const el=doc.querySelector(selector);if(!el)continue;const o=new MutationObserver(records=>{if(records.some(r=>!layer.contains(r.target)))queue();});o.observe(el,{subtree:true,childList:true});observers.push(o);}
 const bootObserver=new MutationObserver(()=>{queue();if(!doc.documentElement.hasAttribute('data-adventure-boot'))bootObserver.disconnect();});bootObserver.observe(doc.documentElement,{attributes:true,attributeFilter:['data-adventure-boot']});observers.push(bootObserver);
 queue();
 return {update:queue,replay:replayGuide,get progress(){return structuredClone(progress);},dispose(){disposed=true;hide();if(deferredFrame)cancelAnimationFrame(deferredFrame);cleanup.forEach(fn=>fn());observers.forEach(o=>o.disconnect());layer.remove();replay.remove();}};
}
