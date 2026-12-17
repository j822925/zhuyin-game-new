import {dialogueButton,openDialogueDock,renderDialogue} from './adventure-dialogue.js';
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
import {allFriends,answerChallenge,beginChallenge,bridgeEntered,chapterEvent,cleanChapter,currentChapter,eatChapterFood,freshChapter,mailbox,nextFogHint,openingForTrial,prepareSkill,questOffer,QUESTS,withChapterProgress} from './adventure-chapter-model.js';
import {gradeReading} from './hanzi-bank.js';
import {zoneById} from './data/adventure-zones.js';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {guidedQuestion,nextQuestion} from './adventure-chapter-questions.js?v=20261212-retakes1';
import {mountMission,mountShore} from './adventure-chapter-map.js';
import {missions} from './data/baisha-places.js';
import {empressCommission,plazaStory} from './data/baisha-plaza-story.js';
import {relics} from './adventure-gallery-model.js';
import {mountChapterCast} from './adventure-chapter-cast.js';
import {dragonBox} from './adventure-baisha-dragon.js';
import {shopkeeper} from './adventure-baisha-shopkeeper.js';
import {foeLines} from './data/baisha-challenge-lines.js';
import {stagBox,placeParty} from './adventure-baisha-stage.js';
import {empressArrival} from './adventure-baisha-arrival.js';
import {playVignette,vignetteKey} from './adventure-baisha-vignettes.js';
import {showDrinkShop,addDrinksToBag} from './adventure-baisha-drink-ui.js';
import {drinks} from './adventure-baisha-drinks.js';
import {roadGuide} from './adventure-baisha-roads.js';
import {practiceLog,recordKey} from './adventure-baisha-logbook.js';
import {bookButton,openBook} from './adventure-baisha-logbook-ui.js';

export function createChapter(api){
 const dialog=document.createElement('dialog');dialog.id='baisha-adventure';dialog.className='baisha-chapter';dialog.setAttribute('aria-label','跨越星門長橋');document.body.append(dialog);
 const journey=api.trialGrant==='baisha-v1:journey';
 let storage,book=null;
 try{storage=globalThis.localStorage;}catch{}
 const log=practiceLog(recordKey(globalThis.ForestStudent?.key,journey),storage);
 const visibility=()=>log.visible(!document.hidden);
 visibility();document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',()=>log.visible(false));
 window.addEventListener('pageshow',visibility);
 const get=()=>currentChapter(api.state().chapter,journey)||freshChapter();
 const story=id=>journey&&api.state().chapter?.openingRun?plazaStory[id]:undefined;
 const battleArt=id=>id==='empress'?regionalBattleArt('bridge'):'assets/baisha-battles-v1/'+id+'.webp';
 let shortcutVisit=false,conversation=null,shoreState=null,foodBag=null,area='shore';
 let lastDragonRound=null,drinkCounter=null,fieldReturn=null;
 const mapMemory={};
 let arrival=null;
 function stopArrival(){arrival?.dispose();arrival=null;}
 function storyMoment(id,when,then){
  const key=vignetteKey(id,when);if(!key){then();return;}
  endConversation();stopArrival();
  arrival=playVignette(dialog.querySelector('.bs-body'),key,then);
 }
 function showFirstRoads(replay=false){
  endConversation();stopArrival();
  const empress=zoneById('bridge');
  const speak=()=>textPage(empress.boss,[
   replay?'那天，你們打敗了鹿王。星燈一亮，霧就慢慢散了。還記得這兩條路嗎？':'你們打敗了鹿王，找回了星燈的光！霧散了，你們看見了嗎？',
   '看，那棵大榕樹露出來了！樹下是榕根路，海邊那片淺水就是潮灘。再遠一點，還有霧。',
   nextFogHint(get())
  ],[['繼續探索',()=>openMap('fog')],['回白沙',shore]],'assets/expedition/card-starwing-13a40496ca05.webp');
  arrival=empressArrival(dialog.querySelector('.bs-body'),speak);
 }
 function endConversation(){conversation?.close();conversation=null;}
 const mixed=mixedBattleWidget(chapterSource(api.questionSource ?? mixedSource));
 let disposeMap=null,stageObserver=null,request=null,audio=null,chapterCast=null,revision=0,busy=false;
 function saveRoot(next){
   const state=api.state(),before=state.chapter;
   state.chapter=next;
   try{if(api.save())return true;}catch{}
   if(before)state.chapter=before;else delete state.chapter;
   api.toast('進度還在保存，請稍後再試。');return false;
 }
 function write(change){
   const root=api.state().chapter,next=cleanChapter(currentChapter(root,journey));
   const result=change(next);if(!result)return false;
   return saveRoot(withChapterProgress(root,next,journey))&&result;
 }
 function closeFood(){
   if(!foodBag)return;
   foodBag.close();foodBag.remove();foodBag=null;log.food(false);
 }
 function stop(){log.leave();book?.close();stopArrival();closeFood();drinkCounter?.close();mixed.hide();revision++;disposeMap?.();disposeMap=null;stageObserver?.disconnect();stageObserver=null;chapterCast?.dispose();chapterCast=null;request?.abort();request=null;audio?.pause();audio=null;globalThis.speechSynthesis?.cancel();}
 function close(){endConversation();mixed.reset();stop();dialog.close();api.stop();const again=fieldReturn;fieldReturn=null;again?.();}
 function page(title,kind='talk'){
   endConversation();stop();api.stop();dialog.replaceChildren();dialog.dataset.page=kind;
   if(kind!=='battle')dialog.style.removeProperty('--chapter-scene');
   if(!dialog.open)dialog.showModal();
   const head=document.createElement('header'),h=document.createElement('h2');h.textContent=title;head.append(h);dialog.append(head);
   const body=document.createElement('section');body.className='bs-body';dialog.append(body);
   return body;
 }
 function button(host,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;host.append(b);return b;}
 function line(host,text){const p=document.createElement('p');p.textContent=text;host.append(p);return p;}
 function picture(host,url,name){const img=document.createElement('img');img.className='bs-portrait';img.alt=name;img.src=url;host.append(img);return img;}
 function speak(text){
  if(!globalThis.speechSynthesis)return;
  speechSynthesis.cancel();const s=new SpeechSynthesisUtterance(text);s.lang='zh-TW';s.rate=.84;speechSynthesis.speak(s);
 }
 function textPage(title,lines,options,art){
   api.stop();
   if(!conversation?.open){
    conversation=openDialogueDock('和'+title+'說話',()=>{if(get().island==='baisha')openMap(area);else close();},'chapter-conversation');
   }
   const face=art?document.createElement('img'):null;
   if(face){face.className='speech-portrait';face.alt='';face.src=art;}
   let i=0;
   function show(){
    const actions=i<lines.length-1?[dialogueButton('下一句 →',()=>{i++;show();})]:options.map(([label,fn])=>dialogueButton(label,fn));
    renderDialogue(conversation,{name:title,text:lines[i],portrait:face,actions,focus:actions[0]});
   }
   show();
 }
 function returnHome(guardian){
   if(!write(c=>chapterEvent(c,'return')))return;
   close();area='shore';delete mapMemory.shore;
   const back=api.returnToBridge();
   if(guardian?.boss)Promise.resolve(back).then(ok=>{
    if(ok!==false&&get().island==='xiyu')api.toast('到'+guardian.name+'找'+guardian.boss+'，點一下就能接任務。');
   });
 }
 function shore(){openMap('shore');}
 function enemyName(id){return story(id)?.name??shoreEnemies[id].name;}
 function resumeFight(){
   const c=get(),id=c.battle?.id;
   if(c.island==='baisha'&&missions[id]&&!c.report)void launch(id);
 }
 function showGuide(roads){
   const guide=roadGuide(get(),enemyName);
   const actions=guide.routes.filter(id=>roads.includes(id)).map(id=>['去'+missions[id].place,()=>enter(id)]);
   if(guide.west)actions.push(['回西嶼接任務',returnHome]);
   textPage('引路星',[guide.message],[...actions,['再逛逛',shore]]);
 }
 function crossBridge(){
   if(!write(c=>{
     if(!chapterEvent(c,'cross'))return false;
     if(story('fog'))c.reachedShore=true;
     return true;
   }))return;
   shortcutVisit=false;api.stop();shore();
 }
 function receiveStar(z){
   const stay=()=>{close();if(shortcutVisit){shortcutVisit=false;api.returnToBridge();}};
   if(story('fog')){
     textPage(z.boss,['這顆引路星交給你。看，它正飄向橋的另一端！'],[['跟著引路星過橋',crossBridge],['收好引路星，自己走',stay]],z.human);
   }else textPage(z.boss,['這顆引路星送給你。走到長橋的最尾端，起霧時就跟著它！'],[['收好引路星',stay]],z.human);
 }
 function openMap(id){
   stopArrival();
   const c=get(),key=JSON.stringify([id,c.phase,c.stars,c.quests]);
   if(conversation?.open&&dialog.open&&dialog.dataset.page==='map'&&shoreState===key){
    endConversation();dialog.querySelector('.bs-world')?.focus({preventScroll:true});return;
   }
   area=id;shoreState=key;
   const main=id==='shore',shop=id==='shop',title=main?(c.phase==='clear'?'白沙・通梁':'白沙・橋頭霧地'):shop?'建屋材料行':missions[id].place;
   const body=page(title,'map'),header=dialog.querySelector('header');
   const options={chapter:get,opponent:story(id),party:api.party,paintHero:api.paintHero,memory:mapMemory,onArrive:main?enter:target=>interact(id,target)};
   options.setupBook=(roads,pauseWalk)=>bookButton(header,()=>{
    if(book||busy||conversation?.open||arrival||drinkCounter||get().report)return;
    pauseWalk();
    book=openBook({chapter:get(),area:id,roads,enemyName,portrait:key=>story(key)?.image??'assets/baisha-minions/'+key+'.webp',
     log,enter:key=>key==='shore'?shore():enter(key),resume:resumeFight,home:returnHome,speak,onClose:()=>{book=null;}});
   });
   if(main&&missions[c.battle?.id]){
     options.resume={name:enemyName(c.battle.id),start:resumeFight};
   }
   if(main)options.guide=showGuide;
   disposeMap=main?mountShore(body,options):mountMission(body,id,options);
   button(header,main?'↩ 回長橋':'↩ 回白沙',main?returnHome:shore);
 }
 function enter(id){
   if(id==='s0'){returnHome();return;}
   if(/^s[1-3]$/.test(id)){
    const n=Number(id.slice(1));if(n>get().stars&&!write(s=>chapterEvent(s,'light',n)))return;
    if(n===3)openMap('fog');else shore();return;
   }
   if(id==='shop'||missions[id])openMap(id);
 }
 function interact(id,target){
   if(target==='exit'){shore();return;}
   const back=()=>openMap(id);
   if(id==='shop'){textPage(shopkeeper.name,['來看看這塊木頭，摸起來乾乾的，剛好能拿來搭屋頂！','木料和石材都在架上，等正式開賣再來看看！'],[['再逛逛',back]],shopkeeper.image);return;}
   const c=get(),m=missions[id],q=QUESTS.find(v=>v.id===id),opponent=story(id),name=opponent?.name??shoreEnemies[id].name;
   if(id==='fog'&&target==='cooler'&&c.phase==='clear'){
    if(!drinkCounter)drinkCounter=showDrinkShop(api,()=>{drinkCounter=null;dialog.querySelector('.bs-world')?.focus({preventScroll:true});});
    return;
   }
   if(target==='foe'){
    if(c.battle?.id===id){resumeFight();return;}
    if(missions[c.battle?.id]){
     textPage(m.place,['你和'+enemyName(c.battle.id)+'的戰鬥還沒結束。要回去接著打嗎？'],[['繼續挑戰',resumeFight],['再逛逛',back]]);return;
    }
    if(id!=='fog'&&c.quests[id]!=='active'){
     const z=zoneById(id);
     textPage(m.place,['這條路被霧封住了。先回西嶼，到'+z.name+'找'+z.boss+'接任務，再回來挑戰'+name+'。'],[['回白沙',shore],['再逛逛',back]]);return;
    }
    textPage(name,foeLines(id,opponent,api.party?.members.length),[['開始封印',()=>void launch(id)],['再準備一下',back]],opponent?.image??'assets/baisha-minions/'+id+'.webp');return;
   }
   if(target==='goal'&&id!=='fog'&&c.quests[id]==='item'){
    textPage(m.object,[m.task+'，就能把這裡的霧再驅散一些。'],[[m.task,()=>{if(write(s=>chapterEvent(s,'deliver',id)))storyMoment(id,'deliver',()=>textPage(m.place,[opponent?.ending??q.ending],[['回白沙',shore],['在這裡走走',back]]));}],['等一下',back]]);
   }else if(target==='goal'){
    const options=[['回白沙',shore],['再逛逛',back]];
    if(id==='fog'&&c.phase==='clear')options.unshift(['重看女帝降臨',()=>showFirstRoads(true)]);
    else if(c.quests[id]==='done'){
     for(const [when,label,line] of [['deliver','重看完成任務',opponent?.ending??m.done],['seal','重看霧散時刻',opponent?.aftermath??m.done]]){
      if(vignetteKey(id,when))options.unshift([label,()=>storyMoment(id,when,()=>textPage(m.place,[line],[['繼續探索',back]]))]);
     }
    }
    textPage(m.object,[id==='fog'&&c.phase==='clear'?m.done+' '+nextFogHint(c):opponent?.ending??(c.quests[id]==='done'?q?.ending:null)??m.done],options);
   }
 }
 function fieldAudience(id){
   const c=get(),q=QUESTS.find(q=>q.id===id);
   if(!q||c.island!=='xiyu')return '';
   if(c.phase==='clear'&&(questOffer(c,id)||c.quests[id]))return '和'+zoneById(id).boss+'說話';
   return id==='bud'&&c.mail.stage==='search'&&c.mail.letters===3?'把信投入收件籃':'';
 }
 function audience(id){
   const c=get();
   if(id==='bridge'&&allFriends(api.state())){
     if(c.phase==='friends')return '找星翼女帝切磋';
     if(c.phase==='promise')return '聽女帝說';
     if(c.phase==='star'&&!c.reachedShore&&story('fog'))return '跟著引路星過橋';
   }
   return fieldAudience(id);
 }
 function visit(id,{after=null,spar=null,post=false}={}){
   if(after)fieldReturn=after;
   if(id==='bridge'){
     const opening=openingForTrial(api.state(),api.trialGrant);
     if(opening&&!saveRoot(opening))return;
   }
   const z=zoneById(id),c=get();
   const canPost=id==='bud'&&c.mail.stage==='search'&&c.mail.letters===3;
   const extras=[];
   if(canPost)extras.push(['交阿橘的信',()=>visit(id,{post:true,spar})]);
   if(spar)extras.push(['和守護者切磋',()=>{close();spar();}]);
   if(canPost&&(post||c.phase!=='clear')){textPage(z.boss,['你替阿橘把兩封信帶來了！葉印信和小蟹信都放進這個收件籃吧。'],[['投進收件籃',()=>{if(write(s=>mailbox(s,'post')))textPage(z.boss,['收到了！回送信小屋告訴阿橘，請他放心吧。'],[['知道了',close]],z.human);}],['等一下',close]],z.human);return;}
   if(id==='bridge'&&c.phase==='friends'){
     const options=[['來切磋',()=>void launch('empress')]];
     options.push(['等一下',close]);
     textPage(z.boss,['還記得我的星翼嗎？一起練一場吧！'],options,z.human);return;
   }
   if(id==='bridge'&&c.phase==='promise'){
     textPage(z.boss,story('fog')?empressCommission:['朋友，我想請你幫個忙。','長橋那頭，有一隻捲霧獸。牠把整座島藏進霧裡。','小怪想回去，居民也找不到路。','你願意和夥伴走進霧裡，封印捲霧獸，把路找回來嗎？'],[
       ['我願意',()=>{if(write(s=>chapterEvent(s,'accept')))receiveStar(z);}],['我等一下來',close]],z.human);return;
   }
   if(id==='bridge'&&c.phase==='star'&&!c.reachedShore&&story('fog')){receiveStar(z);return;}
   const q=QUESTS.find(q=>q.id===id);if(!q)return;
   const opponent=story(id);
   const active=Object.values(c.quests).filter(v=>v!=='done').length;
   if(c.quests[id]||active>=2){
     const msg=c.quests[id]==='done'?(opponent?.ending??q.ending):c.quests[id]?'去白沙的'+q.place+'。'+(c.quests[id]==='item'?'霧獸已經封印好了，現在可以去'+missions[id].task+'。':'先封印守路的霧獸，再去'+missions[id].task+'，那裡的霧就會散。'):'你已經答應了兩位守護者。先替其中一位驅散霧，再回來找我吧。';
     textPage(z.boss,[msg],[...extras,['再見',close]],z.human);return;
   }
   textPage(z.boss,[opponent?.request??q.request],[['我來幫忙',()=>{if(write(s=>chapterEvent(s,'quest',id)))textPage(z.boss,['謝謝你！過橋到白沙的'+q.place+'。先封印守路的霧獸，再去'+missions[id].task+'。'],[['出發',close]],z.human);}],...extras,['等一下',close]],z.human);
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
   bag.className='chapter-food';bag.setAttribute('aria-label',duel?'切磋食物背包':'白沙戰鬥食物背包');
   const head=document.createElement('header'),title=document.createElement('h2');
   title.textContent='🎒 食物背包';head.append(title);bag.append(head);
   button(head,duel?'回到切磋':'回到戰鬥',closeFood);
   decayEnergy(state.life.nutrition);const vitals=foodVitals(state,b.heroHP),maxHP=vitals.maxHP;
   line(bag,'♥ 生命 '+b.heroHP+'／'+maxHP+'　體力 '+state.life.nutrition.energy+'／100');
   line(bag,'吃一份可以補體力和生命，會用掉這個攻擊回合。');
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
     chapterCast?.measure();
   }
   fit();stageObserver=new ResizeObserver(fit);stageObserver.observe(body);stageObserver.observe(panel);
 }
 function showVitals(header,b){
   const level=api.state().expedition.level,group=document.createElement('div');
   group.className='bs-vitals';
   const maxFoe=b.id==='empress'?enemyStats(zoneById('bridge'),true).hp:b.balanceVersion===2?shoreEnemies[b.id].hp:0;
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
       const outcome=answerChallenge(api.state(),c,correct,ids);
       if(outcome==='won'||outcome==='lost'){
         c.report={id:b.id,roundId:b.roundId,won:outcome==='won',snapshot:before,after:battleSnapshot(api.state()),remainingHP:Math.max(0,finished.heroHP)};
         if(outcome==='won'&&journey&&api.state().chapter?.openingRun&&api.state().chapter.seals?.[b.id])c.report.repeatRelic=true;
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
     void battle(result==='transform'?'星翼真身，降臨！':result==='retry'?(hint||'再試一次，看看題目裡的提示。'):result==='miss'?'下一回合再試試。':'答對了！');
   }
   function guide(){if(write(c=>{c.battle.question=guidedQuestion();return true;}))void battle();}
 }
 function showReport(){
   const receipt=get().report;if(!receipt)return;
   const {id,won,roundId,snapshot,after=snapshot}=receipt,duel=id==='empress',opponent=story(id),name=duel?'星翼女帝':opponent?.name??shoreEnemies[id].name;
   const place=duel?'星門長橋':missions[id].place,title=won?(duel?'切磋勝利':'封印成功'):'挑戰落敗';
   const prize=duel?'':receipt.repeatRelic?'寶物「'+relics[id][0]+'」已在你的收藏裡。':'獲得寶物「'+relics[id][0]+'」，可以放進小屋展示室。';
   const keepsake=!won?'夥伴和你可以休息後再次挑戰。':duel?'星翼女帝願意託付引路星。':(prize+(id==='fog'?'橋頭的霧散開，榕根路和潮灘已開通。':'通往'+missions[id].object+'的路已開通。'));
   const next=()=>{
    if(get().report?.roundId!==roundId)return;
    if(!write(c=>{delete c.report;return true;})){showReport();return;}
    if(journey&&!api.state().chapter?.openingRun&&allFriends(api.state())){void restore();return;}
    if(duel){if(won)visit('bridge');else textPage(name,['歇一歇，準備好再來。'],[['好的',close]]);return;}
    openMap(id);
    if(won&&id==='fog')showFirstRoads();
    else if(won)storyMoment(id,'seal',()=>textPage(missions[id].place,[opponent?.aftermath??'霧獸安靜地睡進封印了。前面就是'+missions[id].object+'。'],[['繼續探索',()=>openMap(id)]]));
   };
   if(api.presentation){
    api.presentation.show({before:snapshot,after,result:{won,lost:!won,...earnedBetween(snapshot,after)},enemy:name,place,keepsake,outcomeTitle:title,earnedOnly:true,explicitContinue:true,drawHero:canvas=>api.paintHero(canvas.getContext('2d'),{x:78,y:151,height:137,direction:0,phase:0,walking:false}),returnHint:'這場結束時的生命 '+receipt.remainingHP+' / '+after.stats.hp,onReturn:next});
   }else{
    const body=page(title,'report'),box=document.createElement('article');body.append(box);line(box,keepsake);line(box,'等級 '+snapshot.level+'　星幣 '+snapshot.stars+'　攻擊 '+snapshot.stats.attack+'　防禦 '+snapshot.stats.defense);button(box,'繼續',next);
   }
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(arrival){arrival.finish();return;}if(get().report)return;if(dialog.dataset.page==='battle'){leaveBattle();return;}if(get().island==='baisha'){if(area==='shore')returnHome();else shore();}else close();});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 function visitMail(which){
   const m=get().mail,done=(action,msg)=>{if(write(c=>mailbox(c,action)))textPage('郵差阿橘',[msg],[['好',close]]);};
   if(which!=='home'){
     if(m.stage==='search'&&write(c=>mailbox(c,which))){
      const found=which==='leaf'?'你撿起一封蓋著葉印的信。':'你在小路旁撿到一封畫著小蟹的信。';
      const cue=get().mail.letters===3?'兩封都找到了！到花芽原野找花冠之主，把信投進收件籃。':which==='leaf'?'再找找暖沙灣入口西邊的海邊小路。':'再找找家具行門前的石路。';
      textPage('撿到的信',[found+cue],[['收好',close]]);
     }return;
   }
   if(m.stage==='new')textPage('郵差阿橘',['糟糕，郵袋破了一個洞！我從家具行一路送信到暖沙灣，回來才發現少了兩封。你願意幫我找找嗎？'],[['一起找',()=>done('accept','一封蓋著葉印，一封畫著小蟹。去家具行門前的石路，還有暖沙灣入口西邊的海邊小路找找吧。')],['等一下',close]]);
   else if(m.stage==='sent')textPage('郵差阿橘',['兩封信都平安送到了？太好了！郵袋也補好囉。下次出門，我能跟你一起走嗎？'],[['一起走',()=>done('recruit','太好了，我帶上郵袋！哪天想讓我歇歇腳，就帶我回小屋吧。')],['等一下',close]]);
   else if(m.stage==='friend')textPage('郵差阿橘',[m.partner?'到家啦！要我陪你繼續走，還是今天先在小屋歇歇腳？':'郵袋整理好了！你要出門嗎？我也可以一起去。'],m.partner?[['繼續一起走',close],['請他留在小屋休息',()=>done('toggle','好，我在家補補郵袋。下次經過，記得來叫我喔！')]]:[['邀他一起出發',()=>done('toggle','來了！我帶上郵袋，跟著你走。')],['再見',close]]);
   else textPage('郵差阿橘',[m.letters===3?'兩封都找到了！請到花芽原野，把信交給花冠之主。':m.letters&1?'還少畫著小蟹的信。暖沙灣入口西邊有條海邊小路，我經過那裡。':m.letters&2?'還少蓋著葉印的信。我記得走過家具行門前的石路。':'我去過家具行門前的石路，也去過暖沙灣入口西邊的海邊小路。兩邊都找找看吧。'],[['知道了',close]]);
 }
 if(api.direct)document.addEventListener('baisha-shortcut',()=>{
   if(dialog.open||conversation?.open||!api.available())return;
   const c=get();shortcutVisit=true;
   if(c.island==='baisha'){shore();return;}
   if(c.phase==='friends'){
     if(c.battle?.id==='empress'){void launch('empress');return;}
     if(!write(s=>{s.phase='promise';return true;}))return;
   }
   if(get().phase==='promise')visit('bridge');
   else{api.returnToBridge();api.toast('沿長橋往右上方走，就會抵達白沙。');}
 });
 async function restore(){
   const state=api.state(),opening=openingForTrial(state,api.trialGrant);
   if(opening&&!saveRoot(opening))return;
   const c=get();
   if(c.phase==='clear'&&!c.seals?.fog)write(()=>true);
   if(c.report){showReport();return;}
   if(c.island==='baisha'){
     if(c.battle&&c.battle.id!=='empress'){area=c.battle.id;void battle();}
     else shore();
     return;
   }
   const prologue=c.phase==='friends'||c.phase==='promise';
   if(journey&&state.chapter?.openingRun&&(prologue||c.phase==='star'&&!c.reachedShore)){
     if(await api.returnToBridge()===false)return;
     if(prologue){
       shortcutVisit=true;
       if(c.battle?.id==='empress')void battle();
       else visit('bridge');
     }else receiveStar(zoneById('bridge'));
   }
 }
 function enterBridge(){
   const c=get();
   // A paused shore fight travels with the player. Only the bridge duel belongs on Xiyu.
   if(c.island!=='xiyu'||c.battle?.id==='empress'||c.report||dialog.open||conversation?.open)return;
   if(['star','clear'].includes(c.phase))crossBridge();
   else api.toast(!allFriends(api.state())?'橋那頭起霧了。先和島上的十位守護者交朋友吧！':c.phase==='promise'?'星翼女帝有話要跟你說。':'回星門長橋找星翼女帝切磋吧！');
 }
 return {audience,fieldAudience,visit,visitMail,mail:()=>get().mail,get busy(){return dialog.open||!!conversation?.open||!!get().report;},restore,enterBridge,
   step(before,after){if(bridgeEntered(before,after))enterBridge();}};
}
