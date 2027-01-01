import {bridgeBlocked,guardScene} from './adventure-baisha-bridge-guard.js';
import {homeThought,letterAtFeet} from './adventure-chapter-post.js';
import {reels,reelFor,unlockedReels} from './data/baisha-flow-films.js';
import {letterScenes,walkWithPostman,attachAlbum} from './adventure-baisha-letters.js';
import {partyFigure} from './adventure-party-art.js';
import {battleStageLayout} from './adventure-battle-layout.js';
import {shoreEnemies} from './data/baisha-enemies.js';
import {reconcilePartyRound} from './adventure-travel-party.js';
import {foodVitals,foodChangeText} from './adventure-food-details.js';
import {decayEnergy} from './adventure-food-model.js';
import {fillBattleFoodGrid} from './adventure-battle-food-ui.js';
import {enemyStats,playerStats} from './adventure-expedition-model.js';
import {neighborhoods,regionalBattleArt} from './data/island-neighborhoods.js';
import {mixedBattleWidget} from './adventure-mixed-widget.js?v=20261212-retakes1';
import {mixedSource} from './adventure-mixed-questions.js';
import {chapterSource,reviewSavedQuestion,teacherRecording} from './adventure-baisha-readings.js';
import {battleSnapshot,earnedBetween} from './adventure-battle-presentation.js';
import {allFriends,answerChallenge,bridgeEntered,eatChapterFood,prepareSkill} from './adventure-chapter-model.js';
import {gradeReading} from './hanzi-bank.js';
import {zoneById,MINIONS} from './data/adventure-zones.js';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {guidedQuestion,nextQuestion} from './adventure-chapter-questions.js?v=20261212-retakes1';
import {mountMission,mountShore} from './adventure-chapter-map.js';
import {missions} from './data/baisha-places.js';
import {plazaStory} from './data/baisha-plaza-story.js';
import {mountChapterCast} from './adventure-chapter-cast.js';
import {dragonBox} from './adventure-baisha-dragon.js';
import {shopkeeper} from './adventure-baisha-shopkeeper.js';
import {stagBox,placeParty} from './adventure-baisha-stage.js';
import {showDrinkShop,addDrinksToBag} from './adventure-baisha-drink-ui.js';
import {drinks} from './adventure-baisha-drinks.js';
import {practiceLog,recordKey,duration,practiceCSV} from './adventure-baisha-logbook.js';

import {postScenes,postRoute,lampGuide,introMail,gapMail,queenMail} from './data/baisha-mail-story.js';
import {el,action,sceneCopy,mountPostStyle,playLetterFilm,filmTitle} from './adventure-baisha-post-view.js';
import {slotName,alignRun,unlocked,borrow,stageFor,createMailTrial,markDelivered} from './adventure-baisha-mail-run.js';
import {LAMPS,lightFight,lampAnswer,lampMax} from './adventure-baisha-lamps.js';
import {mountPuzzle} from './adventure-baisha-puzzles.js';
import {pauseSceneMusic,playerPortrait} from './adventure-dialogue-stage.js';
import {speakDialogue,stopDialogueVoice} from './adventure-dialogue-voice.js';
import {reward,challengeView,startEncounter,inWave,waveCount,waveSlot,answerWave,summons,waveHP} from './adventure-baisha-encounter.js';
import {setupWave} from './adventure-baisha-wave-stage.js';
import {itinerary,finalStop} from './adventure-mail-itinerary.js';

export function createChapter(base){
 mountPostStyle();
 const dialog=el(document.body,'dialog','baisha-chapter');
 dialog.id='baisha-adventure';dialog.setAttribute('aria-label','阿橘與十盞星燈');
 let storage=null;
 try{storage=globalThis.localStorage;}catch{}
 const owner=globalThis.ForestStudent?.key;
 const api=createMailTrial(base,storage,slotName(owner));
 const journey=false; // new test slot is a standalone local chapter
 const log=practiceLog(recordKey(owner&&owner+':post1',!api.direct),storage);
 const visibility=()=>log.visible(!document.hidden);
 visibility();document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',()=>log.visible(false));
 window.addEventListener('pageshow',visibility);
 const get=()=>api.state().chapter;
 const eligible=()=>api.direct||allFriends(base.state());
 const story=id=>plazaStory[id];
 const enemyName=id=>story(id).name;
 const battleArt=id=>'assets/baisha-battles-v1/'+id+'.webp';
 const storyArt=id=>id==='stone'?'assets/dialogue/workshop.webp':id==='shell'?'assets/dialogue/melons.webp':battleArt(id);
 const num=id=>postRoute.indexOf(id)+1;
 const guard=id=>zoneById(lampGuide(id));
 const lantern=id=>LAMPS[id];
 const stage=id=>stageFor(get(),id);
 const pictureFor=id=>({picture:battleArt(id),enemy:id,side:story(id).image,badge:id});
 const room={picture:'assets/dialogue/counter.webp',room:true};
 const doorstep={picture:'assets/dialogue/door.webp'};
 const teacherScreening=globalThis.ForestStudent?.teacherScreening===true;
 let foodBag=null,area='shore',lastDragonRound=null,drinkCounter=null,fieldReturn=null;
 let arrival=null,escape=null,menu=null;
 const mapMemory={};
 const letters=letterScenes({get,write,page,backButton,dispose:fn=>{disposeMap=fn;},film,tell,room,storyArt,logbook,close,sheet,openMap,shore,speak,
  mark:id=>{if(write(c=>markDelivered(c,id)))continueScene();}});
 attachAlbum(get,()=>letters.friend());
 const mixed=mixedBattleWidget(chapterSource(api.questionSource ?? mixedSource));
 let disposeMap=null,stageObserver=null,request=null,audio=null,chapterCast=null,revision=0,busy=false;
 function write(change){
  const s=api.state(),before=s.chapter,c=structuredClone(before);
  const result=change(c);if(!result)return false;
  s.chapter=alignRun(c);
  if(!api.save()){s.chapter=before;return false;}
  return result;
 }
 function closeFood(){
   if(!foodBag)return;
   foodBag.close();foodBag.remove();foodBag=null;log.food(false);
 }
 function stop(){
  clearThought();log.leave();stopDialogueVoice();arrival?.dispose();arrival=null;escape=null;
  closeFood();drinkCounter?.close();mixed.hide();revision++;
  disposeMap?.();disposeMap=null;stageObserver?.disconnect();stageObserver=null;
  chapterCast?.dispose();chapterCast=null;request?.abort();request=null;audio?.pause();audio=null;
  globalThis.speechSynthesis?.cancel();
 }
 function close(){
  mixed.reset();stop();dialog.close();api.stop();
  const again=fieldReturn;fieldReturn=null;again?.();
 }
 function page(title,kind='post'){
  stop();api.stop();dialog.replaceChildren();dialog.dataset.page=kind;
  if(kind!=='battle')dialog.style.removeProperty('--chapter-scene');
  if(!dialog.open)dialog.showModal();
  const head=el(dialog,'header');el(head,'h2','',title);
  const body=el(dialog,'section','bs-body');
  if(kind==='post')escape=()=>{if(get().island==='baisha')openMap(area);else close();};
  return body;
 }
 const head=()=>dialog.firstElementChild;
 function button(host,label,fn){return action(host,label,fn);}
 function line(host,text){return el(host,'p','',text);}
 function picture(host,url,name){const img=el(host,'img','bs-portrait');img.alt=name;img.src=url;return img;}
 function speak(text){
   if(!globalThis.speechSynthesis)return;
   speechSynthesis.cancel();const s=new SpeechSynthesisUtterance(text);s.lang='zh-TW';s.rate=.84;speechSynthesis.speak(s);
 }
 function backButton(fn,label='返回'){
  escape=fn;return action(head(),label,fn);
 }
 function tell(title,lines,options,art={},back){
   const body=page(title);
   if(back)backButton(back);
   else if(get().pending)escape=null;
   sceneCopy(body,lines,options,{...art,player:()=>base.state()});
 }
 function sheet(title,back){
   const body=page(title);
   backButton(back);
   return el(el(body,'div','post-scroll'),'div','post-sheet');
 }
 function film(n,then,replay=false){
   if(replay&&!teacherScreening&&!get().films.includes(n))return;
   if(!replay&&!get().films.includes(n))write(c=>{c.films.push(n);return true;});
   // Preserve the original event ID even if its film will ship later.
   if(!reelFor(n)?.file)return then();
   const host=page(filmTitle(n),'film');
   const token=revision;
   arrival=playLetterFilm(host,n,()=>{if(revision===token){arrival=null;then();}});
 }
 function openReels(back,preview=false,focusId=null){
   preview=teacherScreening&&preview;
   const wrap=sheet('看動畫',back),seen=unlockedReels(get().films);
   const available=reels.filter(r=>r.file);
   const rows=preview?available:seen;
   el(wrap,'h3','',preview?'試映室　共 '+available.length+' 支':'走過的故事　'+seen.length+' / '+reels.length);
   line(wrap,preview?'可以先看後面的故事。試看不會改變任務進度。':'還沒有影片的地方，故事會接著說下去。重看不會改變任務進度。');
   if(teacherScreening){
    const tabs=el(wrap,'div','post-tools');
    action(tabs,preview?'回到走過的故事':'老師試映・看全部已完成的影片',()=>openReels(back,!preview));
   }
   if(!rows.length)line(wrap,'和阿橘一起出發後，就能在這裡重看走過的故事。');
   if(teacherScreening&&preview){
    const again=()=>openReels(back,true);
    const tools=el(wrap,'div','post-tools');
    action(tools,'挑戰紀錄',()=>showStats(sheet('本機挑戰紀錄',again)));
    if(!get().battle&&get().island==='xiyu')action(tools,'重新體驗故事',()=>tell('從頭試玩',[['送信小屋','重新開始這台裝置上的阿橘故事嗎？這次的找信、借燈和闖關進度會清除。原本的冒險存檔和挑戰統計會保留。']],[['繼續原進度',again],['確定從頭開始',()=>{if(api.restart()){Object.keys(mapMemory).forEach(k=>delete mapMemory[k]);mixed.reset();area='shore';close();}}]],room,again));
   }
   const grid=el(wrap,'div','post-grid post-clips');
   for(const r of rows){
    const b=action(grid,'',()=>film(r.id,()=>openReels(back,preview,r.id),true));
    b.disabled=!r.file;
    el(b,'small','',String(r.number).padStart(2,'0')+'　'+r.place);
    el(b,'strong','',r.title);
    el(b,'span','',r.file?'▶ 播放':'影片準備中');
    if(r.id===focusId)b.focus();
   }
 }
 function mapButton(label,run){
   const btn=action(head(),label,run);btn.className='post-btn';return btn;
 }
 function showStats(wrap){
   const {rows}=log.snapshot();
   const panel=el(wrap,'div','post-grid');
   for(const id of postRoute){
    const cell=el(panel,'div','post-score'),r=rows[id];
    el(cell,'strong','',num(id)+'　'+missions[id].place);
    line(cell,r?(r.wins+' 勝、'+r.losses+' 敗　答對 '+r.correct+' / '+r.answers+'　'+duration(r.ms)):'尚未挑戰');
   }
   action(wrap,'下載 CSV',()=>{
    const url=URL.createObjectURL(new Blob([practiceCSV(postRoute.map(id=>({id,place:missions[id].place,status:status(id)})),rows)],{type:'text/csv;charset=utf-8'}));
    const a=el(wrap,'a');a.href=url;a.download='月沙島挑戰紀錄.csv';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
   });
 }
 function status(id){
   return {active:'找'+enemyName(id),battle:'繼續挑戰',item:missions[id].task,done:'已送達',locked:'霧未散',bridge:'找出新橋'}[stage(id)];
 }
 function homeMap(){
   if(!write(c=>{c.island='xiyu';return true}))return;
   close();delete mapMemory.shore;void base.returnToBridge();
 }
 function logbook(back=close){
   const c=get();
   const wrap=sheet('阿橘的任務手冊',back);
   const banner=el(wrap,'div','post-next'),tip=itinerary(c,eligible(),area);
   el(banner,'h3','','下一步');
   const words=line(banner,tip);
   action(banner,'聽行程',()=>speakDialogue(words,'郵差阿橘',tip,{replay:true}));
   pauseSceneMusic(banner);
 }
 function guardian(id,back=close){
   if(!eligible())return visitMail('home');
   if(get().battle)return logbook(back);
   const z=guard(id),s=postScenes[id],info=lantern(id);
   if(!unlocked(get(),id)&&!(id==='fog'&&get().phase==='promise'))return logbook();
   const art={picture:regionalBattleArt(z.id),badge:id,side:z.human};
   const title=z.name+' · '+z.boss;
   const options=[['知道了',back],['任務手冊',()=>logbook(back)]];
   if(get().lamps.includes(id)){
    const step=stage(id);
    if(get().held!==id)options.unshift(['換上'+info.lamp,()=>{if(write(c=>borrow(c,id)))back();}]);
    if(step==='done')return tell(title,[[z.boss,s.done]],options,art,back);
    if(step==='item')return tell(title,[[z.boss,'妖怪已經被封印了！回到'+s.place+'，找找'+s.thing+'吧。']],options,art,back);
    const clue=id==='fog'?'我的晨星燈是金色的，上面有一顆星星。去星鹿霧原，找找身上閃著金色星光的妖怪，讓毒霧散去吧！':
     '我的'+info.lamp+'是'+info.color+'的，上面有'+info.icon+'圖案。去'+s.place+'，找找身上亮著相同圖案的妖怪吧！';
    return tell(title,[[z.boss,clue]],options,art,back);
   }
   if(id!=='fog'&&!get().met.includes(id))return tell(z.name,[[z.boss,'先去'+s.place+'看看妖怪身上的光，再來找我吧。']],options,art,back);
   const give=()=>{
    if(!write(c=>borrow(c,id)))return;
    film(3*num(id)-2,()=>tell(z.name,[[z.boss,'你已經提起'+info.color+'的'+info.lamp+'。記住燈上的'+info.icon+'圖案。']],[['收好星燈',back],['任務手冊',()=>logbook(back)]],art,back));
   };
   tell(title,[...(id==='fog'?queenMail:[]),[z.boss,s.ask]],[['借'+info.lamp,give],['稍後再來',back]],art,back);
 }
 function guardBridge(scene,miss=false){
   const retry=()=>puzzle('fog',scene);
   const body=page('霧森鹿王擋住了橋頭','guard'),token=revision;
   const later=()=>close();
   escape=later;
   const box=el(body,'aside','post-bridge-warning');
   pauseSceneMusic(box);
   const words=line(box,miss?'霧森鹿王「你選的是舊橋！我可不讓你過去！」':'霧森鹿王擋住了橋頭！');
   words.setAttribute('role','status');
   const proceed=()=>{
    if(token!==revision||!dialog.open)return;
    const s=postScenes.fog;
    const explain=()=>tell(s.title,s.start,[['看明信片',retry]],{picture:'assets/exploration/island-xiyu-open-v5.webp',bridge:true},later);
    if(get().films.includes(2))explain();else film(2,explain);
   };
   disposeMap=guardScene(body,scene,story('fog'),miss?()=>{}:proceed);
   if(miss){
    speakDialogue(words,enemyName('fog'),'你選的是舊橋！我可不讓你過去！');
    action(box,'再選一次',retry,true);
    action(box,'稍後再來',later);
   }
 }
 function puzzle(id,scene){
   const host=page(missions[id].task,'puzzle');
   backButton(id==='fog'?close:()=>logbook(),'稍後再來');
   const ticket=revision;
   disposeMap=mountPuzzle(host,num(id),()=>{
    if(ticket!==revision)return;
    if(id==='fog'){
     if(write(c=>{c.bridgeReady=true;c.stars=3;return true;})){
      close();api.toast('鹿王讓開了！沿著長橋走到另一頭吧。');
     }
    }else if(write(c=>markDelivered(c,id)))continueScene();
   },id==='fog'?{onMiss:()=>guardBridge(scene,true)}:{});
 }
 function continueScene(){
   const p=get().pending;if(!p)return;
   const {id,step}=p,s=postScenes[id],n=num(id),seal=step==='seal';
   const art={picture:storyArt(id)};
   const complete=()=>{
    if(!write(c=>{c.pending=null;return true;}))return;
    openMap(id);
   };
   const label=seal&&id!=='fog'?'繼續探索':'下一步';
   if(!seal)return letters.delivery(id,complete);
   const event=id==='fog'?3:3*n-1;
   film(event,()=>tell(s.place,s.after,[[id==='fog'?'等阿橘過橋':label,id==='fog'?()=>film(50,complete):complete]],art));
 }
 function shore(){enter('shore');}
 function resumeFight(){
   const c=get();if(c.report)return showReport();
   if(c.battle){area=c.battle.id;void launch(area);}
 }
 function openMap(id){
   const c=get();area=id;
   const main=id==='shore',shop=id==='shop',title=main?'月沙島':shop?'建屋材料行':missions[id].place;
   const body=page(title,'map');
   const options={chapter:get,opponent:story(id),party:api.party,paintHero:walkWithPostman(api,get,id),memory:mapMemory,onArrive:main?enter:target=>interact(id,target)};
   options.setupBook=(roads,pause)=>{
     mapButton('任務手冊',()=>{pause();logbook(()=>openMap(id));});
     if(!c.battle&&c.lamps.length)mapButton('好友卡',()=>{pause();letters.album(!main&&!shop&&stage(id)==='active'?id:null,()=>openMap(id));});
   };
   disposeMap=main?mountShore(body,options):mountMission(body,id,options);
   escape=()=>logbook(()=>openMap(id));
 }
 function enter(id){
   if(get().report)return showReport();
   if(get().pending)return continueScene();
   if(id==='s0')return homeMap();
   if(!get().bridgeReady)return logbook();
   if(!['shore','shop'].includes(id)&&!unlocked(get(),id))return;
   if(get().island!=='baisha'&&!write(c=>{c.island='baisha';return true;}))return;
   if(postRoute.includes(id)&&id!=='fog'&&!get().met.includes(id)){
    return letters.meet(id);
   }
   openMap(id);
 }
 function interact(id,target){
   if(target==='exit'){shore();return;}
   const back=()=>openMap(id),c=get(),s=postScenes[id];
   if(id==='shop'){tell('建屋材料行',[[shopkeeper.name,'來看看這塊木頭，摸起來乾乾的，剛好能拿來搭屋頂！'],[shopkeeper.name,'木料和石材都在架上，等正式開賣再來看看！']],[['再逛逛',back]],{picture:'assets/baisha-missions/shop.webp',side:shopkeeper.image},back);return;}
   if(id==='fog'&&target==='cooler'&&c.phase==='clear'){
    if(!drinkCounter)drinkCounter=showDrinkShop(api,()=>{drinkCounter=null;dialog.querySelector('.bs-world')?.focus({preventScroll:true});});return;
   }
   if(target==='foe'||target==='rematch'){
    if(c.battle)return c.battle.id===id?resumeFight():logbook(back);
    const held=c.held?lantern(c.held):null;
    const begin=()=>{area=id;void launch(id);};
    if(target==='rematch'){
     if(!c.seals[id])return back();
     const amount=reward(id,true,c.bossWins?.[id]||1);
     const message=c.held===id?'這回打贏'+enemyName(id)+'，能得到 '+amount.xp+' 經驗和 '+amount.stars+' 星幣。':
      '我得先回去找'+lantern(id).guardian+'，換上'+lantern(id).lamp+'再來。';
     const choices=[['繼續探索',back]];
     if(c.held===id)choices.unshift(['開始再戰',begin]);
     return tell('再戰'+enemyName(id),[['我',message]],choices,pictureFor(id),back);
    }
    const ready=()=>id==='watch'&&c.held===id?letters.lens(begin,back):begin();
    const options=[['開始封印',ready],['繼續探索',back]];
    if(c.held!==id)options.unshift(['翻好友卡',()=>letters.album(id,()=>interact(id,'foe'))]);
    const copy=held?'我提著'+held.color+'的'+held.lamp+'。':'我還沒提燈。';
    tell(enemyName(id),[[enemyName(id),s.threat],['我',copy+'牠身上的光是'+lantern(id).color+'，圖案是'+lantern(id).icon+'。']],options,pictureFor(id),back);return;
   }
   if(target==='goal'&&finalStop(c)===id)return letters.ending();
   if(target==='goal'&&stage(id)==='item')return letters.item(id);
   if(target==='goal')tell(s.thing,[['阿橘',s.done]],[['下一步',()=>logbook(back)],['看動畫',()=>openReels(back)],['再逛逛',back]],{picture:storyArt(id)},back);
 }
 function fieldAudience(id){
   const route=id==='bridge'?'fog':id;
   if(!eligible()||!postRoute.includes(route)||get().island!=='xiyu')return '';
   if(id==='bridge'&&get().phase==='promise')return '向星翼女帝借燈';
   if(unlocked(get(),route))return '和'+guard(route).boss+'說話';
   return '';
 }
 function audience(){return '';}
 function visit(id,{after=null}={}){
   if(after)fieldReturn=after;
   if(!eligible())return visitMail('home');
   if(get().pending)return continueScene();
   if(get().report)return showReport();
   guardian(id==='bridge'?'fog':id,close);
 }

 async function launch(id){
   if(busy)return;busy=true;const generation=revision;
   try{
     if(!(await (globalThis.ForestAccess?.check()??true))||generation!==revision)return;
     const fresh=!get().battle;
     if(write(c=>startEncounter(api.state(),c,id))){
       if(api.presentation)await api.presentation.changeScene(()=>battle('',fresh),battleArt(id));else await battle('',fresh);
     }
     else api.toast('先完成原來的挑戰，再來幫忙。');
   }finally{busy=false;}
 }
 function leaveBattle(){
   const c=get();
   if(c.report){showReport();return;}
   if(c.island==='baisha')openMap(missions[c.battle?.id]?c.battle.id:area);
   else close();
 }
 function showFood(){
   const state=api.state(),b=get().battle;
   if(foodBag||!b||dialog.querySelector('article[inert],article [inert]'))return;
   const duel=b.id==='empress';
   const bag=document.createElement('dialog');
   bag.className='chapter-food';bag.setAttribute('aria-label',duel?'切磋食物背包':'月沙島戰鬥食物背包');
   const head=document.createElement('header'),title=document.createElement('h2');
   title.textContent='🎒 食物背包';head.append(title);bag.append(head);
   button(head,duel?'回到切磋':'回到戰鬥',closeFood);
   decayEnergy(state.life.nutrition);const vitals=foodVitals(state,b.heroHP),maxHP=vitals.maxHP;
   line(bag,'♥ 生命 '+b.heroHP+'／'+maxHP+'　體力 '+state.life.nutrition.energy+'／100');
   line(bag,'吃一份會用掉一回合。試玩食物只在本機扣除。');
   const notice=line(bag,'');notice.setAttribute('role','status');
   const grid=document.createElement('div');grid.className='exp-food-grid';bag.append(grid);
   const eat=(id,cooked)=>{
     if(foodBag!==bag||!bag.open||get().battle?.roundId!==b.roundId)return;
     decayEnergy(state.life.nutrition);const before=foodVitals(state,b.heroHP);
     const result=eatChapterFood(api.state(),id,cooked,api.save,journey);
     if(result==='used'){
       const after=get().battle;
       api.changed?.();
       void battle((Object.hasOwn(drinks,id)?'喝好了！':'吃好了！')+foodChangeText(before,foodVitals(api.state(),after.heroHP))+'。輪到對手出招。');
     }else if(result==='save-failed')notice.textContent='還沒存好，食物仍在背包裡。請再試一次。';
     else if(result==='defend')notice.textContent='這回合先防禦，輪到我方攻擊時可以吃。';
     else notice.textContent=result==='full'?'生命和體力都補滿了。':'背包裡已經沒有這份食物了。';
   };
   fillBattleFoodGrid(grid,state.life,api.art?.(),eat,vitals,b.turn==='attack');
   addDrinksToBag(grid,state,vitals,b.turn==='attack',id=>eat(id,true));
   if(!grid.childElementCount)notice.textContent='背包裡還沒有食物。';
   else if(b.turn!=='attack')notice.textContent='這回合先防禦，輪到我方攻擊時可以吃。';
   bag.addEventListener('cancel',e=>{e.preventDefault();closeFood();});
   bag.addEventListener('keydown',e=>e.stopPropagation());
   foodBag=bag;document.body.append(bag);bag.showModal();log.food(true);
 }
 function shoreStage(body,panel,foe,hero,team,active,wave){
   // Use the expedition's actual stage coordinates, including its narrow keyboard layout.
   function fit(){
     const rect=body.getBoundingClientRect(),card=panel.getBoundingClientRect();
     if(!rect.width||!rect.height)return;
     const bounds={top:card.top-rect.top,left:card.left-rect.left,right:card.right-rect.left};
     // In portrait, use the open ground above the keyboard instead of
     // squeezing each fighter into the narrow strip beside the answer.
     if(wave){wave.fit(rect.width,rect.height,bounds);chapterCast?.measure();return;}
     const portrait=rect.height>rect.width&&bounds.top>=Math.min(270,rect.width*.35);
     const topStage=portrait||(bounds.left<122&&rect.width-bounds.right<122);
     body.toggleAttribute('data-top-stage',topStage);
     if(topStage)body.style.setProperty('--baisha-stage-height',body.dataset.opponent==='deep'?'100%':Math.max(0,bounds.top)+'px');
     const layout=battleStageLayout(rect.width,rect.height,bounds.top,0,topStage?null:bounds);
     if(body.dataset.opponent==='deep')layout.foe=dragonBox(layout,bounds,rect.width,rect.height,topStage);
     if(body.dataset.plaza==='mist-stag')layout.foe=stagBox(layout,bounds,rect.width,rect.height,topStage);
     const r=layout.foe;Object.assign(foe.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});
     placeParty(hero,team,active,layout.player,bounds);
     chapterCast?.measure();lightFight(body,get().battle,get().held);
   }
   fit();stageObserver=new ResizeObserver(fit);stageObserver.observe(body);stageObserver.observe(panel);
 }
 function showVitals(header,b){
   const level=api.state().expedition.level,group=document.createElement('div');
   group.className='bs-vitals';
   const wave=inWave(b);
   const maxFoe=wave?waveHP(b.id)*3:b.id==='empress'?enemyStats(zoneById('bridge'),true).hp:b.balanceVersion===2?lampMax(b,b.maxBoss||shoreEnemies[b.id].hp):0;
   for(const [label,value,max] of [['我方 Lv.'+level,b.heroHP,playerStats(level).hp],[wave?'小妖怪 × '+waveCount(b):'對手',wave?b.wave.reduce((sum,hp)=>sum+hp,0):b.hp,maxFoe]]){
     const item=document.createElement('span'),text=document.createElement('span');
     text.textContent=label+' ♥ '+value+(max?'／'+max:'');item.append(text);
     if(max){const meter=document.createElement('progress');meter.max=max;meter.value=value;meter.setAttribute('aria-label',label+'生命');item.append(meter);}
     group.append(item);
   }
   header.append(group);
 }
 async function battle(notice='',fresh=false){
   const b=get().battle;if(!b)return;
   const ids=api.party?.members??[];reconcilePartyRound(b,ids,'turn');
   const active=b.turn==='attack'?b.support?.[0]:null;
   const opponent=story(b.id),name=b.id==='empress'?'星翼女帝':opponent?.name??shoreEnemies[b.id].name;
   const group=inWave(b),slot=group?waveSlot(b,ids):-1;
   const mob=group?MINIONS[summons[b.id][slot]].name:'';
   const arriving=group&&fresh;
   const body=page(group?'小妖怪迎戰':name,'battle'),box=document.createElement('article');
   const art=b.id==='empress'?(b.transformed?zoneById('bridge').beast:zoneById('bridge').human):
     opponent?.image??'assets/baisha-minions/'+b.id+'.webp';
   body.dataset.opponent=b.id;
   // The bridge duel shares the responsive battlefield, but keeps its two portraits.
   body.setAttribute('data-shore-battle','');
   dialog.style.setProperty('--chapter-scene','url("'+battleArt(b.id)+'")');
   const portrait=picture(body,art,name);
   const turn=b.turn==='attack'?(active?'🤝 '+neighborhoods[active].resident+'接力':'⚔ 輪到你出招'):'🛡 守住這一回合';
   body.append(box);
   const prompt=group?(b.turn==='attack'?(active?neighborhoods[active].resident:'我')+'攻擊'+mob:mob+'出招，快防禦！'):turn;
   const caption=line(box,arriving?name+'召喚了小妖怪！':prompt);
   const hero=document.createElement('canvas');hero.className='bs-fighter';hero.width=180;hero.height=220;hero.setAttribute('aria-label','我的角色');body.append(hero);
   api.paintHero(hero.getContext('2d'),{x:90,y:205,height:170,direction:3,walking:false,phase:0});
   if(ids.length){
    const team=document.createElement('div');team.className='party-chapter-line';
     for(const id of ids){const ally=partyFigure(id,true);ally.classList.toggle('party-ready',active===id);ally.classList.add('party-fighter');team.append(ally);}
    body.append(team);
   }
   const team=body.querySelector('.party-chapter-line');
   const wave=group?setupWave(body,b,slot,hero,team,portrait,arriving):null;
   if(b.id!=='empress'){
     // The question view remounts after each answer or meal. Only introduce the boss once.
     const entrance=!group&&b.id==='deep'&&lastDragonRound!==b.roundId;
     if(entrance)lastDragonRound=b.roundId;
     chapterCast=mountChapterCast(body,portrait,hero,opponent??{id:b.id},api.state(),entrance,active);
   }
   if(notice)line(box,notice);
   if(!group&&!ids.length&&b.id===get().held&&b.turn==='defend')box.firstChild.textContent='🛡 星燈護盾 · 答對再減傷一半';
   const header=dialog.querySelector('header');
   const bagButton=button(header,'🎒 食物',showFood);bagButton.setAttribute('aria-label','食物背包');
   button(header,'稍後再來',leaveBattle);
   showVitals(header,b);
   shoreStage(body,box,portrait,hero,team,active,wave);
   if(arriving){
    const at=revision;
    bagButton.disabled=true;
    void chapterCast.summon().then(()=>{
     if(at===revision&&dialog.open){bagButton.disabled=false;caption.textContent=prompt;}
    });
   }
   const answers=document.createElement('div');
   if(api.presentation){
     const skill=structuredClone(b);if(!group&&prepareSkill(api.state(),skill))button(box,skill.skillReady==='fox'?'使出送信快步':'準備蜂巢護盾',()=>{if(write(c=>prepareSkill(api.state(),c.battle)))void battle('技能準備好了。');});
     box.append(answers);void mixed.show(answers,[b.roundId,b.turn,b.hp,b.heroHP,b.transformed,active||'hero',b.wave?.join(','),slot].join('/'),submit,()=>log.ready(b,api.state().expedition.level));return;
   }
   if(!b.question){
     const token=revision;request=new AbortController();const signal=request.signal;
     line(box,'正在準備題目…');
     try{const q=await nextQuestion(b.id,signal);if(token!==revision||signal.aborted)return;
       if(write(c=>{c.battle.question=q;return true;}))return battle(notice);
     }catch(e){if(token!==revision)return;line(box,e.code==='baisha_reading_review'?e.message:'這一題暫時讀不到。');button(box,'重新讀題',()=>void battle());if(b.id!=='empress')button(box,'跟星光做一次',guide);}
     return;
   }
   let q;
   try{q=reviewSavedQuestion(b.question);}catch{
     line(box,'這題的讀音待核，請重新讀題。');
     button(box,'重新讀題',()=>{if(write(c=>{c.battle.question=null;return true;}))void battle();});
     return;
   }
   line(box,q.prompt);log.ready(b,api.state().expedition.level);
   if(q.audio)button(box,'🔊 聽題目',()=>{audio?.pause();audio=new Audio(audioSource(q.audio));audio.play().catch(()=>{if(!box.isConnected)return;line(box,'音檔暫時無法播放，可以重聽。');if(b.id!=='empress'&&!box.querySelector('[data-guide]'))button(box,'改跟星光做',guide).dataset.guide='1';});});
   const skill=structuredClone(b);
   if(prepareSkill(api.state(),skill))button(box,skill.skillReady==='fox'?'使出送信快步':'準備蜂巢護盾',()=>{if(write(c=>prepareSkill(api.state(),c.battle)))void battle('技能準備好了。');});
   answers.className='bs-answers';box.append(answers);
   if(q.keys){
     let syllable='',tone=null;const field=line(answers,'□');field.className='bs-input';
     const refresh=()=>{field.textContent=(syllable||'□')+(tone||'');};
     const recording=teacherRecording(q.answer);
     if(recording)button(box,'🔊 聽字音',()=>{
       audio?.pause();audio=new Audio(new URL(recording,import.meta.url).href);
       audio.play().catch(()=>{if(box.isConnected)field.textContent='字音暫時無法播放，請再試一次。';});
     });
     else button(box,'🔊 聽詞語',()=>speak(q.word));
     for(const key of q.keys)button(answers,key,()=>{if(syllable.length<3)syllable+=key;refresh();});
     for(const key of ['一聲','ˊ','ˇ','ˋ','˙'])button(answers,key,()=>{tone=key==='一聲'?'':key;refresh();});
     button(answers,'清除',()=>{syllable='';tone=null;refresh();});
     button(answers,'出招',()=>{if(!syllable||tone===null){field.textContent='先拼注音，再選聲調';return;}
       const grade=gradeReading({bopomofo:q.answer},syllable+tone);
       const part={initial:'聲母',rime:'韻母',tone:'聲調'}[grade.errors[0]?.part];
       submit(grade.correct,part?'再聽聽看「'+part+'」這一格。':'');});
   }else for(const choice of q.choices)button(answers,choice||'∅',()=>submit(choice===q.answer,q.hint));
   async function submit(correct,hint){
     if(foodBag||box.inert||get().battle?.roundId!==b.roundId||!answers.isConnected||answers.inert)return;
     const before=battleSnapshot(api.state());
     const result=write(c=>{
       if(api.presentation)c.battle.question={prompt:'隨機題',choices:['出招'],answer:'出招',retried:c.battle.question?.retried===true};
       const finished=c.battle;
       const following=c.mail.partner;
       c.mail.partner=false; // Story companionship must never add a combat turn or damage.
       const duel=challengeView(c,b.id,finished.rematch);
       const outcome=group?answerWave(api.state(),duel,correct,ids):lampAnswer(answerChallenge,api.state(),duel,correct,ids,c.held);
       c.battle=duel.battle;
       c.mail.partner=following;
       if(outcome==='won'||outcome==='lost'){
         c.report={id:b.id,roundId:b.roundId,won:outcome==='won',snapshot:before,after:battleSnapshot(api.state()),remainingHP:Math.max(0,finished.heroHP)};
         c.report.wrong=!group&&c.held!==b.id;
         if(group)c.report.wave=true;
         if(finished.rematch)c.report.rematch=true;
       }
       return outcome;
     });
     if(!result)return;
     log.answered(b,correct,result);
     const allyStrike=b.turn==='attack'&&active&&correct&&result!=='retry';
     if(chapterCast||allyStrike){
       answers.inert=true;const revisionAtStrike=revision;
       if(chapterCast)await chapterCast.exchange({turn:b.turn,active,correct,result,skillReady:b.skillReady});
       else{
         body.querySelector('.party-chapter-line [data-ally="'+active+'"]')?.classList.add('party-strike');
         await new Promise(done=>setTimeout(done,matchMedia('(prefers-reduced-motion:reduce)').matches?100:360));
       }
       if(revision!==revisionAtStrike||!dialog.open)return;
     }
     if(result==='won'||result==='lost'){showReport();return;}
     if(result==='down'||result==='boss'){
       const after=battleSnapshot(api.state()),prize=earnedBetween(before,after);
       const note=mob+'退場！ 星幣 +'+prize.stars+'　經驗 +'+prize.xp+(after.level>before.level?'　升到 '+after.level+' 級！':'');
       void battle(note);return;
     }
     void battle(!group&&result==='hit'&&b.turn==='attack'&&b.id!==get().held?'答對了！毒霧卻讓妖怪回滿了血！':result==='transform'?'星翼真身，降臨！':result==='retry'?(hint||'再試一次，看看題目裡的提示。'):result==='miss'?'下一回合再試試。':'答對了！');
   }
   function guide(){if(write(c=>{c.battle.question=guidedQuestion();return true;}))void battle();}
 }
 function showReport(){
   const receipt=get().report;if(!receipt)return;
   const {id,won,roundId,snapshot,after=snapshot}=receipt;
   const name=receipt.wave?'小妖怪':enemyName(id),place=missions[id].place,title=won?(receipt.rematch?'再戰成功':'封印成功'):'挑戰落敗';
   const wrong=receipt.wrong;
   const defeat='我們輸了，怪物實在太強，必須去找到'+lantern(id).color+'的星燈才行！';
   const keepsake=won&&receipt.rematch?'又打贏了'+name+'！':won?'封印了'+name+'！'+(id==='fog'?'橋頭的霧開始散了。':'接著，'+missions[id].task+'。'):wrong?defeat:'讓夥伴歇一歇，再來挑戰。';
   const nextStep=()=>{
    if(get().report?.roundId!==roundId)return;
    if(!write(c=>{delete c.report;if(won&&!receipt.rematch)c.pending={id,step:'seal'};return true;}))return;
    mixed.reset();
    if(won)return receipt.rematch?openMap(id):continueScene();
    area=id;
    const back=()=>openMap(id),options=wrong?
     [['翻好友卡',()=>letters.album(id,back)],['任務手冊',()=>logbook(back)],['繼續探索',back]]:
     [['再挑戰一次',()=>interact(id,receipt.rematch?'rematch':'foe')],['繼續探索',back]];
    tell('再試一次',[['我',wrong?defeat:receipt.wave?'先歇一歇。可以邀請夥伴同行，打倒的小妖怪不會再出現。':'下回合記得用食物補血，也可以邀請夥伴同行。']],options,pictureFor(id),back);
   };
   if(api.presentation){
    api.presentation.show({before:snapshot,after,result:{won,lost:!won,...earnedBetween(snapshot,after)},enemy:name,place,keepsake,outcomeTitle:title,earnedOnly:true,explicitContinue:true,drawHero:canvas=>api.paintHero(canvas.getContext('2d'),{x:78,y:151,height:137,direction:0,phase:0,walking:false}),returnHint:'這場結束時的生命 '+receipt.remainingHP+' / '+after.stats.hp,onReturn:nextStep});
   }else{
    const body=page(title),box=el(body,'article');line(box,keepsake);
    const earned=earnedBetween(snapshot,after);
    if(earned.stars||earned.xp)line(box,'星幣 +'+earned.stars+'　經驗 +'+earned.xp);
    button(box,'繼續',nextStep);
   }
 }
 let remind=homeThought();
 let thought=null;
 function clearThought(){
  if(thought){stopDialogueVoice(thought);thought.remove();thought=null;}
 }
 function thinkOfHome(){
  const stage=document.getElementById('map-stage');
  if(!stage||thought||document.hidden)return;
  const box=thought=el(stage,'aside','post-thought');
  box.setAttribute('role','status');
  const face=el(box,'img');face.alt='';face.src=playerPortrait(base.state()).src;
  const words=el(box,'span','','現在好像該去送信小屋找阿橘了。');
  pauseSceneMusic(box);speakDialogue(words,'我',words.textContent);
  setTimeout(()=>{if(thought===box)clearThought();},8500);
 }
 function mailTip(){
  const m=get().mail;
  if(!eligible())return '先和星風島的十位守護者交朋友，集滿十張卡片再回來吧。';
  if(m.stage==='new')return '郵差阿橘在送信小屋等你。';
  if(finalStop(get())==='home')return '明天換你當郵差！進送信小屋，親手把厚厚的信交給阿橘。';
  if(m.stage!=='search')return get().ended?'信都送到了！想再看看旅程，可以回小屋看動畫。':'打開任務手冊，看看下一步要去哪裡。';
  if(m.letters===3)return '兩封信都找到了！回送信小屋找阿橘吧。';
  return m.letters===1?'還差小蟹信。':m.letters===2?'還差葉印信。':'一封蓋著葉印，另一封畫著小螃蟹。';
 }
 function lostLetters(){
  const cue=close;
  tell('送信小屋門前',[['阿橘','糟糕了！我的郵袋破了一個洞。有兩封信不見了！'],['阿橘','一封蓋著葉印，另一封畫著小螃蟹。可以幫我找回來嗎？']],[['一起找信',()=>{
   if(write(c=>{c.mail.stage='search';c.letterIntro=true;return true;}))cue();
  }],['看動畫',()=>openReels(lostLetters)],['等等再來',cue]],doorstep,cue);
 }
 function sendHome(){
  if(!write(c=>{c.island='xiyu';return true;}))return;
  if(finalStop(get())==='home')return letters.ending();
  if(!get().ended)return logbook();
  const m=get().mail;
  tell('送信小屋',[['阿橘',m.partner?'我跟你去看看下一戶還有誰在等信！':'今天的信全送到了。下次出門，我可以陪你走走嗎？']],[['展示室與通關禮物',()=>letters.gallery(sendHome)],[m.partner?'請他留在小屋休息':'邀他一起走',()=>{if(write(c=>{c.mail.partner=!c.mail.partner;return true;}))close();}],['看動畫',()=>openReels(close)],['離開小屋',close]],room,close);
 }
 const previewMail=['看動畫',()=>openReels(()=>visitMail('home'))];
 function visitMail(which){
   if(!eligible())return tell('送信小屋',[...introMail,['阿橘',mailTip()]],[['繼續探險',close]],room,close);
   if(get().report)return showReport();
   if(get().pending)return continueScene();
   const m=get().mail;
   if(which!=='home'){
    const bit=which==='leaf'?1:which==='mud'?2:0;
    if(!bit||m.stage!=='search'||m.letters&bit)return;
    if(!write(c=>{c.mail.letters|=bit;return true;}))return;
    const all=get().mail.letters===3;
    if(all)remind=homeThought();
    return tell('撿到一封信',[['我',bit===1?'是葉印信！上面印著一片綠葉。':'是小蟹信！信封上畫了一隻小螃蟹。'],['我',mailTip()]],[[all?'收好兩封信':'收好',close]],{picture:'assets/dialogue/'+(bit===1?'leaf':'crab')+'.webp',pickup:true},close);
   }
   if(m.stage==='new'){
    if(get().letterIntro)return lostLetters();
    return tell('星風島 · 送信小屋',introMail,[['到屋外看看',()=>{
      if(write(c=>{c.letterIntro=true;return true;}))film(0,lostLetters);
    }],previewMail],room,close);
   }
   if(m.stage==='search'&&m.letters===3){
    return tell('兩封失信',[['阿橘','葉子、小螃蟹……兩封都在！你們找到了？']],[['親手交給阿橘',()=>{
      if(!write(c=>{c.mail.stage='sent';c.phase='promise';return true;}))return;
      mailRequest();
    }],previewMail],doorstep,close);
   }
   if(m.stage==='search'){
     return tell('送信小屋門前',[['阿橘',mailTip()]],[['繼續找信',close],previewMail],doorstep,close);
   }
   if(get().phase==='promise')return mailRequest();
   if(get().quests.deep==='done')return sendHome();
   tell('送信小屋',[['阿橘','星盤亮起來的地方，我都會去送信。你們還想去哪裡？']],[['任務手冊',()=>logbook()],previewMail,['請他留在小屋休息',close]],room,close);
 }
 function mailRequest(){
  tell('小屋裡的信',gapMail,[['收好信',close],['任務手冊',()=>logbook()],previewMail],room,close);
 }
 function enterBridge(){
   if(dialog.open)return;
   if(!eligible())return api.toast(mailTip());
   if(get().report)return showReport();
   if(get().pending)return continueScene();
   if(['new','search'].includes(get().mail.stage)||get().phase==='promise')return logbook();
   if(!get().bridgeReady)return logbook();
   shore();
 }
 // Native modal rooms cover the main HUD. Keep a local button in each
 // walkable scene, so opening the journal never closes or moves that scene.
 function installBooks(){
   const hosts='dialog:is(#expedition,#island-shop,#island-visits,.gallery-room,#island-harbor,#life-dialog,#visited-map)';
   const watched=new WeakSet();
   function attach(host){
    if(watched.has(host))return;
    watched.add(host);
    const place=()=>{
     if(!host.open||host.querySelector(':scope > .post-field-book'))return;
     const button=action(host,'任務手冊',()=>{
      if(dialog.open||!host.open)return;
      base.pauseFields?.();logbook();
     });
     button.className='post-field-book';
     button.setAttribute('aria-haspopup','dialog');
    };
    new MutationObserver(place).observe(host,{childList:true,attributes:true,attributeFilter:['open']});
    place();
   }
   function refresh(){
    document.querySelectorAll(hosts).forEach(attach);
    const panel=document.getElementById('adventure-test-release');
    if(!panel||menu?.isConnected)return;
    const reference=panel.querySelector('button');
    if(!reference)return;
    menu=api.direct&&reference.textContent==='任務手冊'?reference:action(panel,'任務手冊',()=>{});
    menu.id='bs-post-start';menu.style.cssText=reference.style.cssText;
    menu.setAttribute('aria-haspopup','dialog');
    menu.onclick=()=>{if(!dialog.open&&api.available())logbook();};
    if(menu!==reference)panel.insertBefore(menu,reference);
   }
   new MutationObserver(refresh).observe(document.body,{childList:true});
   refresh();
 }
 function restore(){
   installBooks();
   if(!eligible())return;
   const prize=api.creditEarlierVictory();
   const c=get();
   if(c.report)return showReport();
   const resume=()=>{
    if(c.pending)return continueScene();
    if(c.island==='baisha'&&c.bridgeReady)shore();
   };
   if(prize&&api.presentation?.show&&!c.battle&&!c.pending){
    const {before,after,paid}=prize;
    return api.presentation.show({before,after,result:{won:true,...earnedBetween(before,after)},
     enemy:paid.length===1?enemyName(paid[0]):paid.length+' 區',place:'白沙',outcomeTitle:'首勝獎勵補發',
     keepsake:'已存入這台裝置的白沙試玩進度。',explicitContinue:true,onReturn:resume});
   }
   resume();
 }
 dialog.addEventListener('cancel',e=>{
  e.preventDefault();if(arrival)return arrival.finish();
  if(!eligible())return close();
  if(get().report||get().pending)return;
  if(dialog.dataset.page==='battle')return leaveBattle();
  (escape??close)();
 });
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 if(api.direct)document.addEventListener('baisha-shortcut',()=>{if(!dialog.open&&api.available())logbook();});
 const closedMail={stage:'new',letters:0,partner:false};
 return {audience,fieldAudience,visit,visitMail,walkingStory:()=>eligible()&&!get().ended,mail:()=>eligible()?get().mail:closedMail,free:()=>!dialog.open&&api.available(),
  outside:()=>eligible()&&((get().mail.stage==='new'&&get().letterIntro)||get().mail.stage==='search'),
  get busy(){return dialog.open||(eligible()&&!!get().report);},restore,enterBridge,
  step(before,after){
   if(!dialog.open&&api.available()&&eligible()&&bridgeBlocked(get(),before,after,api.walkGoal?.())){
    // Both tap paths and manual steering hand us the live player object.
    // Cancel the remaining path and reject the step that entered the gate.
    after.x=before.x;after.y=before.y;api.stop();
    if(get().phase==='star')guardBridge(api.islandScene?.());else logbook();
    return;
   }
   if(eligible()&&!dialog.open&&api.available()){
    const mail=get().mail,letter=letterAtFeet(mail,after);
    if(letter){visitMail(letter.id);return;}
    if(remind(mail,before,after))thinkOfHome();
   }
   if(bridgeEntered(before,after))enterBridge();
  }};
}
