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
import {allFriends,answerChallenge,beginChallenge,bridgeEntered,eatChapterFood,prepareSkill} from './adventure-chapter-model.js';
import {gradeReading} from './hanzi-bank.js';
import {zoneById} from './data/adventure-zones.js';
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
import {el,asset,action,sceneCopy,mountPostStyle,playLetterFilm,filmTitle} from './adventure-baisha-post-view.js';
import {slotName,alignRun,unlocked,borrow,stageFor,createMailTrial,markDelivered} from './adventure-baisha-mail-run.js';
import {LAMPS,lampBadge,lightFight,lampAnswer,lampMax} from './adventure-baisha-lamps.js';
import {mountPuzzle} from './adventure-baisha-puzzles.js';
import {stopDialogueVoice} from './adventure-dialogue-voice.js';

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
 const storyArt=id=>id==='stone'?'assets/regions-coast/stone-village.webp':battleArt(id);
 const num=id=>postRoute.indexOf(id)+1;
 const guard=id=>zoneById(lampGuide(id));
 const lantern=id=>LAMPS[id];
 const stage=id=>stageFor(get(),id);
 const pictureFor=id=>({picture:battleArt(id),enemy:id,side:story(id).image,badge:id});
 const room={picture:asset+'counterview.jpg',room:true};
 let foodBag=null,area='shore',lastDragonRound=null,drinkCounter=null,fieldReturn=null;
 let arrival=null,escape=null,focusAt=null,menu=null;
 const mapMemory={};
 const letters=letterScenes({get,write,page,backButton,dispose:fn=>{disposeMap=fn;},film,tell,room,storyArt,logbook,close,sheet,guardian,openMap,shore,sendHome,island,speak,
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
  log.leave();stopDialogueVoice();arrival?.dispose();arrival=null;escape=null;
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
  if(kind==='post')escape=()=>{if(get().island==='baisha')shore();else close();};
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
   sceneCopy(body,lines,options,art);
 }
 function sheet(title,back){
   const body=page(title);
   backButton(back);
   return el(el(body,'div','post-scroll'),'div','post-sheet');
 }
 function film(n,then,replay=false){
   if(!replay&&!get().films.includes(n))write(c=>{c.films.push(n);return true;});
   // Preserve the original event ID even if its film will ship later.
   if(!reelFor(n)?.file)return then();
   const host=page(filmTitle(n),'film');
   const token=revision;
   arrival=playLetterFilm(host,n,()=>{if(revision===token){arrival=null;then();}});
 }
 function openReels(back,preview=false,focusId=null){
   const wrap=sheet('看動畫',back),seen=unlockedReels(get().films);
   const available=reels.filter(r=>r.file);
   const rows=preview?available:seen;
   el(wrap,'h3','',preview?'試映室　共 '+available.length+' 支':'走過的故事　'+seen.length+' / '+reels.length);
   line(wrap,preview?'可以先看後面的故事。試看不會改變任務進度。':'還沒有影片的地方，故事會接著說下去。重看不會改變任務進度。');
   const tabs=el(wrap,'div','post-tools');
   action(tabs,preview?'只看走過的故事':'試看全部已完成的影片',()=>openReels(back,!preview));
   if(!rows.length)line(wrap,'和阿橘一起出發後，就能在這裡重看走過的故事。');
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
 function nextIDs(){
   return postRoute.filter(id=>!['done','locked'].includes(stage(id))).sort((a,b)=>Number(stage(b)==='item')-Number(stage(a)==='item'));
 }
 function homeMap(){
   if(!write(c=>{c.island='xiyu';return true}))return;
   close();void base.returnToBridge();
 }
 function hold(id,then){
   if(get().battle){resumeFight();return;}
   if(write(c=>{if(id&&!c.lamps.includes(id))return false;c.held=id;return true}))then();
 }
 function pack(back){
   if(get().battle){resumeFight();return;}
   const wrap=sheet('我的星燈',back);
   line(wrap,'看妖怪身上發光的圖案，選擇相同顏色和圖案的星燈。每次只能提一盞。');
   const grid=el(wrap,'div','post-grid');
   for(const id of postRoute){
    const have=get().lamps.includes(id),spec=lantern(id);
    const btn=action(grid,'',()=>have?hold(id,back):letters.album(null,()=>pack(back)));
    btn.disabled=!unlocked(get(),id);
    btn.append(lampBadge(id,false));const label=el(btn,'span');
    el(label,'strong','',spec.color+'・'+spec.lamp);
    el(label,'small','',btn.disabled?'霧還沒散':have?(get().held===id?'提著這盞燈':'換上這盞燈'):'翻好友卡找線索');
    btn.setAttribute('aria-pressed',String(get().held===id));
   }
   action(wrap,'先把燈收起來',()=>hold(null,back));
 }
 function next(id){
   if(get().pending)return continueScene();
   if(get().report)return showReport();
   if(get().battle)return resumeFight();
   if(!id)return startPost();
   if(stage(id)==='bridge')return bridgePuzzle();
   if(stage(id)==='item')return letters.item(id);
   if(stage(id)==='done')return enter(id);
   enter(id);
 }
 function logbook(back=close){
   if(get().pending)return continueScene();
   if(get().report)return showReport();
   const wrap=sheet('阿橘的任務手冊',back);
   const c=get(),count=postRoute.filter(id=>stage(id)==='done').length;
   el(wrap,'div','post-progress','已送達 '+count+' / 10　・　已借 '+c.lamps.length+' 盞燈　・　進度存於本機');
   const banner=el(wrap,'div','post-next'),ids=nextIDs();
   const again=()=>logbook(back);
   const choices=[];
   let tip='';
   if(c.battle){tip='和'+enemyName(c.battle.id)+'的戰鬥尚未結束。';choices.push(['繼續挑戰',resumeFight]);}
   else if(count===10){
    tip=c.ended?'阿橘也收到信了。十區的郵路全部暢通！':'還有一封信！回到送信小屋，親手把大家的信交給阿橘。';
    choices.push(['回送信小屋',()=>visitMail('home')]);
   }else if(ids.length){
    const id=ids[0],m=missions[id];
    tip=stage(id)==='item'?'到'+m.place+'，'+m.task+'。':stage(id)==='bridge'?'先看阿橘的明信片，認出現在的橋。':
     ids.length>1?'選一條路先走，另一邊隨時能回來。':'下一站是'+m.place+'。';
    for(const k of ids){
     choices.push([missions[k].place+' · '+(stage(k)==='item'?'幫忙':'出發'),()=>next(k)]);
    }
   }else{
    tip=c.phase==='promise'?'去星門長橋找星翼女帝，問她怎麼驅散毒霧。':mailTip();
    choices.push([c.phase==='promise'?'找星翼女帝':c.mail.stage==='search'&&c.mail.letters!==3?'到大地圖找信':'找阿橘',startPost]);
   }
   el(banner,'h3','','下一步');line(banner,tip);
   for(const [label,fn] of choices)action(banner,label,fn);
   action(banner,'聽提示',()=>speak(tip+' '+choices.map(x=>x[0]).join('。')));
   const tools=el(wrap,'div','post-tools');
   if(c.keeps.earned)action(tools,'展示室與通關禮物',()=>letters.gallery(again));
   if(c.lamps.length&&!c.battle)action(tools,'好友卡',()=>letters.album(null,again));
   if(c.lamps.length&&!c.battle)action(tools,'換星燈',()=>pack(again));
   action(tools,'看動畫',()=>openReels(again));
   action(tools,'挑戰紀錄',()=>showStats(sheet('本機挑戰紀錄',again)));
   if(c.phase==='clear'||c.bridgeReady)action(tools,'月沙島地圖',shore);
   if(c.held)tools.append(lampBadge(c.held));
   for(const [name,route] of [['橋頭',['fog']],['榕樹小路',['bud','stone','whale','watch']],['海邊小路',['sand','sail','shell','port']],['兩路會合',['deep']]]){
    el(wrap,'div','post-label',name);
    const grid=el(wrap,'div','post-grid');
    for(const id of route){
     const btn=action(grid,'',()=>stage(id)==='battle'?resumeFight():enter(id));btn.disabled=stage(id)==='locked';
     const image=el(btn,'img');image.src=story(id).image;image.alt='';
     const caption=el(btn,'span');
     el(caption,'strong','',num(id)+'　'+missions[id].place);
     el(caption,'small','',status(id));
     if(c.lamps.includes(id))el(caption,'small','',lantern(id).lamp);
    }
   }
   el(wrap,'small','','星風島取材自西嶼，月沙島取材自白沙。試玩章節、食物和星幣使用本機副本。原有進度保留。');
   const foot=el(wrap,'div','post-tools');
   action(foot,'重新體驗故事',()=>tell('從頭試玩',[['送信小屋','重新開始這台裝置上的阿橘故事嗎？這次的找信、借燈和闖關進度會清除。原本的冒險存檔和挑戰統計會保留。']],[['繼續原進度',again],['確定從頭開始',()=>{if(api.restart()){Object.keys(mapMemory).forEach(k=>delete mapMemory[k]);mixed.reset();area='shore';startPost();}}]],room,again));
 }
 function guardian(id,back=()=>logbook()){
   if(!eligible())return visitMail('home');
   if(get().battle)return resumeFight();
   const z=guard(id),s=postScenes[id],info=lantern(id);
   if(!unlocked(get(),id)&&!(id==='fog'&&get().phase==='promise'))return logbook();
   const has=get().lamps.includes(id);
   const give=()=>{
    if(!write(c=>borrow(c,id)))return;
    const arrive=()=>{
     if(id==='fog'&&!get().bridgeReady)return bridgePuzzle();
     enter(id);
    };
    if(has)return arrive();
    film(3*num(id)-2,()=>tell(s.place,[[z.boss,'你已經提起'+info.color+'的'+info.lamp+'。記住燈上的'+info.icon+'圖案。']],[[id==='fog'?'去長橋看一看':'前往'+s.place,arrive],['先看手冊',()=>logbook()]],{picture:battleArt(id),badge:id,side:z.human}));
   };
   if(id!=='fog'&&!has&&!get().met.includes(id))return tell(z.name,[[z.boss,'先去'+s.place+'看看妖怪身上的光，再來找我吧。']],[['去看看',()=>enter(id)]],{picture:battleArt(id),side:z.human},back);
   const copy=has?[[z.boss,stage(id)==='done'?s.done:'想換回我的'+info.lamp+'嗎？']]:[...(id==='fog'?queenMail:[]),[z.boss,s.ask]];
   tell(z.name+' · '+z.boss,copy,[[has?'換上'+info.lamp:'借'+info.lamp,give],['稍後再來',back]],{picture:battleArt(id),badge:id,side:z.human},back);
 }
 function bridgePuzzle(){
   const s=postScenes.fog;
   film(2,()=>tell(s.title,s.start,[['看明信片',()=>puzzle('fog')]],{picture:battleArt('fog')},()=>logbook()));
 }
 function puzzle(id){
   const host=page(missions[id].task,'puzzle');
   backButton(()=>logbook(),'稍後再來');
   const ticket=revision;
   disposeMap=mountPuzzle(host,num(id),()=>{
    if(ticket!==revision)return;
    if(id==='fog'){
     if(write(c=>{c.bridgeReady=true;c.stars=3;c.island='baisha';return true;}))enter('fog');
    }else if(write(c=>markDelivered(c,id)))continueScene();
   });
 }
 function continueScene(){
   const p=get().pending;if(!p)return;
   const {id,step}=p,s=postScenes[id],n=num(id),seal=step==='seal';
   const art={picture:storyArt(id)};
   if(id==='fog')art.side=guard('fog').human;
   const complete=()=>{
    if(!write(c=>{c.pending=null;return true;}))return;
    if(seal&&id!=='fog')return letters.item(id);
    if(id==='deep')return island('home');
    logbook(()=>openMap(id));
   };
   const label=seal&&id!=='fog'?s.task:id==='deep'?'回送信小屋':'下一步';
   if(!seal)return letters.delivery(id,complete);
   const event=id==='fog'?3:3*n-1;
   if(!reelFor(event)?.file)art.side=guard(id).human;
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
     if(!main&&!shop)mapButton('星燈',()=>{pause();pack(()=>openMap(id));});
   };
   if(main&&c.battle)options.resume={name:enemyName(c.battle.id),start:resumeFight};
   if(main)options.guide=()=>logbook(shore);
   disposeMap=main?mountShore(body,options):mountMission(body,id,options);
   mapButton(main?'回星風島':'回月沙島',main?homeMap:shore);
   escape=main?homeMap:shore;
 }
 function enter(id){
   if(get().report)return showReport();
   if(get().pending)return continueScene();
   if(id==='s0')return homeMap();
   if(!get().bridgeReady)return startPost();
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
   if(target==='foe'){
    if(c.battle)return resumeFight();
    const held=c.held?lantern(c.held):null;
    const begin=()=>{area=id;void launch(id);};
    const ready=()=>id==='watch'&&c.held===id?letters.lens(begin,back):begin();
    const options=[['開始封印',ready],['換星燈',()=>pack(()=>interact(id,'foe'))]];
    if(!c.lamps.includes(id))options.unshift(['翻好友卡',()=>letters.album(id,()=>interact(id,'foe'))]);
    const copy=held?'我提著'+held.color+'的'+held.lamp+'。':'我還沒提燈。';
    tell(enemyName(id),[[enemyName(id),s.threat],['我',copy+'牠身上的光是'+lantern(id).color+'，圖案是'+lantern(id).icon+'。']],options,pictureFor(id),back);return;
   }
   if(target==='goal'&&stage(id)==='item')return letters.item(id);
   if(target==='goal')tell(s.thing,[['阿橘',s.done]],[['下一步',()=>logbook(back)],['看動畫',()=>openReels(back)],['再逛逛',back]],{picture:battleArt(id)},back);
 }
 function fieldAudience(id){
   const route=id==='bridge'?'fog':id;
   if(!eligible()||!postRoute.includes(route)||get().island!=='xiyu')return '';
   if(id==='bridge'&&get().phase==='promise')return '向星翼女帝借燈';
   if(unlocked(get(),route))return '和'+guard(route).boss+'說話';
   return '';
 }
 function audience(id){return fieldAudience(id);}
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
     if(write(c=>beginChallenge(api.state(),c,id))){
       if(api.presentation)await api.presentation.changeScene(()=>battle(),battleArt(id));else await battle();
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
 function shoreStage(body,panel,foe,hero,team,active){
   // Use the expedition's actual stage coordinates, including its narrow keyboard layout.
   function fit(){
     const rect=body.getBoundingClientRect(),card=panel.getBoundingClientRect();
     if(!rect.width||!rect.height)return;
     const bounds={top:card.top-rect.top,left:card.left-rect.left,right:card.right-rect.left};
     // In portrait, use the open ground above the keyboard instead of
     // squeezing each fighter into the narrow strip beside the answer.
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
   const maxFoe=b.id==='empress'?enemyStats(zoneById('bridge'),true).hp:b.balanceVersion===2?lampMax(b,shoreEnemies[b.id].hp):0;
   for(const [label,value,max] of [['我方 Lv.'+level,b.heroHP,playerStats(level).hp],['對手',b.hp,maxFoe]]){
     const item=document.createElement('span'),text=document.createElement('span');
     text.textContent=label+' ♥ '+value+(max?'／'+max:'');item.append(text);
     if(max){const meter=document.createElement('progress');meter.max=max;meter.value=value;meter.setAttribute('aria-label',label+'生命');item.append(meter);}
     group.append(item);
   }
   header.append(group);
 }
 async function battle(notice=''){
   const b=get().battle;if(!b)return;
   const ids=api.party?.members??[];reconcilePartyRound(b,ids,'turn');
   const active=b.turn==='attack'?b.support?.[0]:null;
   const opponent=story(b.id),name=b.id==='empress'?'星翼女帝':opponent?.name??shoreEnemies[b.id].name;
   const body=page(name,'battle'),box=document.createElement('article');
   const art=b.id==='empress'?(b.transformed?zoneById('bridge').beast:zoneById('bridge').human):
     opponent?.image??'assets/baisha-minions/'+b.id+'.webp';
   body.dataset.opponent=b.id;
   // The bridge duel shares the responsive battlefield, but keeps its two portraits.
   body.setAttribute('data-shore-battle','');
   dialog.style.setProperty('--chapter-scene','url("'+battleArt(b.id)+'")');
   const portrait=picture(body,art,name);
   const turn=b.turn==='attack'?(active?'🤝 '+neighborhoods[active].resident+'接力':'⚔ 輪到你出招'):'🛡 守住這一回合';
   body.append(box);line(box,turn);
   const hero=document.createElement('canvas');hero.className='bs-fighter';hero.width=180;hero.height=220;hero.setAttribute('aria-label','我的角色');body.append(hero);
   api.paintHero(hero.getContext('2d'),{x:90,y:205,height:170,direction:3,walking:false,phase:0});
   if(ids.length){
    const team=document.createElement('div');team.className='party-chapter-line';
     for(const id of ids){const ally=partyFigure(id,true);ally.classList.toggle('party-ready',active===id);ally.classList.add('party-fighter');team.append(ally);}
    body.append(team);
   }
   if(b.id!=='empress'){
     // The question view remounts after each answer or meal. Only introduce the boss once.
     const entrance=b.id==='deep'&&lastDragonRound!==b.roundId;
     if(entrance)lastDragonRound=b.roundId;
     chapterCast=mountChapterCast(body,portrait,hero,opponent??{id:b.id},api.state(),entrance,active);
   }
   if(notice)line(box,notice);
   if(!ids.length&&b.id===get().held&&b.turn==='defend')box.firstChild.textContent='🛡 星燈護盾 · 答對再減傷一半';
   const header=dialog.querySelector('header');
   const bagButton=button(header,'🎒 食物',showFood);bagButton.setAttribute('aria-label','食物背包');
   button(header,'稍後再來',leaveBattle);
   showVitals(header,b);
   shoreStage(body,box,portrait,hero,body.querySelector('.party-chapter-line'),active);
   const answers=document.createElement('div');
   if(api.presentation){
     const skill=structuredClone(b);if(prepareSkill(api.state(),skill))button(box,skill.skillReady==='fox'?'使出送信快步':'準備蜂巢護盾',()=>{if(write(c=>prepareSkill(api.state(),c.battle)))void battle('技能準備好了。');});
     box.append(answers);void mixed.show(answers,[b.roundId,b.turn,b.hp,b.heroHP,b.transformed,active||'hero'].join('/'),submit,()=>log.ready(b,api.state().expedition.level));return;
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
     if(foodBag||get().battle?.roundId!==b.roundId||!answers.isConnected||answers.inert)return;
     const before=battleSnapshot(api.state());
     const result=write(c=>{
       if(api.presentation)c.battle.question={prompt:'隨機題',choices:['出招'],answer:'出招',retried:c.battle.question?.retried===true};
       const finished=c.battle;
       const following=c.mail.partner;
       c.mail.partner=false; // Story companionship must never add a combat turn or damage.
       const outcome=lampAnswer(answerChallenge,api.state(),c,correct,ids,c.held);
       c.mail.partner=following;
       if(outcome==='won'||outcome==='lost'){
         c.report={id:b.id,roundId:b.roundId,won:outcome==='won',snapshot:before,after:battleSnapshot(api.state()),remainingHP:Math.max(0,finished.heroHP)};
         c.report.wrong=c.held!==b.id;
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
     void battle(result==='hit'&&b.turn==='attack'&&b.id!==get().held?'答對了！毒霧卻讓妖怪回滿了血！':result==='transform'?'星翼真身，降臨！':result==='retry'?(hint||'再試一次，看看題目裡的提示。'):result==='miss'?'下一回合再試試。':'答對了！');
   }
   function guide(){if(write(c=>{c.battle.question=guidedQuestion();return true;}))void battle();}
 }
 function showReport(){
   const receipt=get().report;if(!receipt)return;
   const {id,won,roundId,snapshot,after=snapshot}=receipt;
   const name=enemyName(id),place=missions[id].place,title=won?'封印成功':'挑戰落敗';
   const wrong=receipt.wrong;
   const defeat='我們輸了，怪物實在太強，必須去找到'+lantern(id).color+'的星燈才行！';
   const keepsake=won?'封印了'+name+'！'+(id==='fog'?'橋頭的霧開始散了。':'接著，'+missions[id].task+'。'):wrong?defeat:'讓夥伴歇一歇，再來挑戰。';
   const nextStep=()=>{
    if(get().report?.roundId!==roundId)return;
    if(!write(c=>{delete c.report;if(won)c.pending={id,step:'seal'};return true;}))return;
    mixed.reset();
    if(won)return continueScene();
    const back=()=>openMap(id),options=wrong?
     [get().lamps.includes(id)?['換上這盞燈',()=>hold(id,back)]:['翻好友卡',()=>letters.album(id,back)],['回月沙島',shore]]:
     [['再挑戰一次',()=>interact(id,'foe')],['回月沙島',shore]];
    tell('再試一次',[['我',wrong?defeat:'已經找到正確的燈了。下回合記得用食物補血！']],options,pictureFor(id),back);
   };
   if(api.presentation){
    api.presentation.show({before:snapshot,after,result:{won,lost:!won,...earnedBetween(snapshot,after)},enemy:name,place,keepsake,outcomeTitle:title,earnedOnly:true,explicitContinue:true,drawHero:canvas=>api.paintHero(canvas.getContext('2d'),{x:78,y:151,height:137,direction:0,phase:0,walking:false}),returnHint:'這場結束時的生命 '+receipt.remainingHP+' / '+after.stats.hp,onReturn:nextStep});
   }else{
    const body=page(title),box=el(body,'article');line(box,keepsake);button(box,'繼續',nextStep);
   }
 }
 function mailTip(){
  const m=get().mail;
  if(!eligible())return '先和星風島的十位守護者交朋友，集滿十張卡片再回來吧。';
  if(m.stage==='new')return '郵差阿橘在送信小屋等你。';
  if(get().quests.deep==='done'&&!get().ended)return '明天換你當郵差！進送信小屋，親手把厚厚的信交給阿橘。';
  if(m.stage!=='search')return get().ended?'信都送到了！想再看看旅程，請點「阿橘送信」。':'點「阿橘送信」，看看下一步要去哪裡。';
  if(m.letters===3)return '兩封都找到了！到送信小屋門前，親手還給阿橘。';
  return m.letters===1?'還差小蟹信，去暖沙灣入口西邊的海邊小路找找。':
   m.letters===2?'還差葉印信，去家具行門前的石路找找。':'葉印信掉在家具行門前的石路，小蟹信掉在暖沙灣入口西邊。';
 }
 async function island(dest){
   if(!write(c=>{c.island='xiyu';return true;}))return;
   close();focusAt=dest;
   const ok=await base.returnToBridge();
   if(ok===false){focusAt=null;base.toast('地圖暫時讀不到，請再試一次。');return;}
   base.toast(mailTip());
 }
 function lostLetters(){
  const cue=()=>island('home');
  tell('送信小屋門前',[['阿橘','糟糕了！我的郵袋破了一個洞。有兩封信不見了！'],['阿橘','一封蓋著葉印，另一封畫著小螃蟹。可以幫我找回來嗎？']],[['一起找信',()=>{
   if(write(c=>{c.mail.stage='search';c.letterIntro=true;return true;}))cue();
  }],['看動畫',()=>openReels(lostLetters,true)],['等等再來',cue]],{picture:asset+'map.jpg',side:asset+'ajyu.jpg'},cue);
 }
 function sendHome(){
  if(!write(c=>{c.island='xiyu';return true;}))return;
  if(!get().ended||!get().keeps.earned)return letters.ending();
  const m=get().mail;
  tell('送信小屋',[['阿橘',m.partner?'我跟你去看看下一戶還有誰在等信！':'今天的信全送到了。下次出門，我可以陪你走走嗎？']],[['展示室與通關禮物',()=>letters.gallery(sendHome)],[m.partner?'請他留在小屋休息':'邀他一起走',()=>{if(write(c=>{c.mail.partner=!c.mail.partner;return true;}))island('home');}],['看動畫',()=>openReels(close)],['回星風島',()=>island('home')]],room,close);
 }
 const previewMail=['看動畫',()=>openReels(()=>visitMail('home'),true)];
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
    return tell('撿到一封信',[['我',bit===1?'是葉印信！上面印著一片綠葉。':'是小蟹信！信封上畫了一隻小螃蟹。'],['我',mailTip()]],all?[['回小屋找阿橘',()=>island('home')],['自己走',close]]:[['收好',close]],{picture:asset+'map.jpg'},close);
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
    }],previewMail],{picture:asset+'map.jpg',side:asset+'ajyu.jpg'},close);
   }
   if(m.stage==='search'){
     const opts=[['去找信',close]];
     if(!(m.letters&1))opts.push(['看家具行附近',()=>island('leaf')]);
     if(!(m.letters&2))opts.push(['看暖沙灣附近',()=>island('mud')]);
     return tell('送信小屋門前',[['阿橘',mailTip()]],[...opts,previewMail],{picture:asset+'map.jpg',side:asset+'ajyu.jpg'},close);
   }
   if(get().phase==='promise')return mailRequest();
   if(get().quests.deep==='done')return sendHome();
   tell('送信小屋',[['阿橘','星盤亮起來的地方，我都會去送信。你們還想去哪裡？']],[['任務手冊',()=>logbook()],previewMail,['請他留在小屋休息',close]],room,close);
 }
 function mailRequest(){
  tell('小屋裡的信',gapMail,[['去找星翼女帝',()=>guardian('fog')],previewMail,['請他留在小屋休息',close]],room,close);
 }
 function enterBridge(){
   if(dialog.open)return;
   if(!eligible())return api.toast(mailTip());
   if(get().report)return showReport();
   if(get().pending)return continueScene();
   if(get().mail.stage==='new'||get().mail.stage==='search')return visitMail('home');
   if(get().phase==='promise')return guardian('fog');
   if(!get().bridgeReady)return bridgePuzzle();
   shore();
 }
 function startPost(){
   const c=get();
   if(!eligible())return visitMail('home');
   if(c.report)return showReport();
   if(c.pending)return continueScene();
   if(c.mail.stage==='new')return visitMail('home');
   if(c.mail.stage==='search')return island('home');
   if(c.phase==='promise')return guardian('fog');
   if(!c.bridgeReady)return bridgePuzzle();
   if(c.quests.deep==='done'&&(!c.ended||!c.keeps.earned))return sendHome();
   logbook(close);
 }
 function postButton(){
   const panel=document.getElementById('adventure-test-release');
   if(!panel)return false;
   if(menu)return true;
   const old=api.direct?panel.querySelector('button'):null;
   menu=el(panel,'button','','阿橘送信');
   menu.type='button';menu.id='bs-post-start';
   const reference=panel.querySelector('button');
   menu.style.cssText=reference.style.cssText;
   menu.onclick=()=>{
    if(dialog.open||!api.available())return;
    if(['new','search'].includes(get().mail.stage))return visitMail('home');
    startPost();
   };
   if(old)old.replaceWith(menu);else panel.insertBefore(menu,reference);
   return true;
 }
 let waitingForCards=false;
 function checkArrival(){
   if(!waitingForCards||dialog.open||!eligible()||!api.available())return;
   waitingForCards=false;
   if(get().mail.stage==='new')visitMail('home');
 }
 function restore(){
   if(!postButton()){
    const observer=new MutationObserver(()=>{if(postButton())observer.disconnect();});
    observer.observe(document.body,{subtree:true,childList:true});
   }
   if(!eligible()){waitingForCards=true;return;}
   const c=get();
   if(c.report)return showReport();
   if(c.pending)return continueScene();
   if(c.island==='baisha'&&c.bridgeReady)return c.battle?resumeFight():shore();
   if(c.mail.stage==='new')visitMail('home');
   else if(c.mail.stage==='search')void island('home');
   else if(!c.ended)startPost();
 }
 dialog.addEventListener('cancel',e=>{
  e.preventDefault();if(arrival)return arrival.finish();
  if(!eligible())return close();
  if(get().report||get().pending)return;
  if(dialog.dataset.page==='battle')return leaveBattle();
  (escape??close)();
 });
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 if(api.direct)document.addEventListener('baisha-shortcut',()=>{if(!dialog.open&&api.available())startPost();});
 const closedMail={stage:'new',letters:0,partner:false};
 return {audience,fieldAudience,visit,visitMail,checkArrival,mail:()=>eligible()?get().mail:closedMail,free:()=>!dialog.open&&api.available(),
  outside:()=>eligible()&&((get().mail.stage==='new'&&get().letterIntro)||get().mail.stage==='search'),
  takeDestination(){const dest=focusAt;focusAt=null;return dest;},
  get busy(){return dialog.open||(eligible()&&!!get().report);},restore,enterBridge,
  step(before,after){if(bridgeEntered(before,after))enterBridge();}};
}
