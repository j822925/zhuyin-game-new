import {dialogueButton,openDialogueDock,renderDialogue} from './adventure-dialogue.js';
import {partyFigure} from './adventure-party-art.js';
import {reconcilePartyRound} from './adventure-travel-party.js';
import {fillBattleFoodGrid} from './adventure-battle-food-ui.js';
import {playerStats} from './adventure-expedition-model.js';
import {neighborhoods,regionalBattleArt} from './data/island-neighborhoods.js';
import {mixedBattleWidget} from './adventure-mixed-widget.js';
import {battleSnapshot} from './adventure-battle-presentation.js';
import {allFriends,answerChallenge,beginChallenge,bridgeEntered,chapterEvent,cleanChapter,eatEmpressFood,freshChapter,mailbox,prepareSkill,questOffer,QUESTS} from './adventure-chapter-model.js';
import {gradeReading} from './hanzi-bank.js';
import {zoneById} from './data/adventure-zones.js';
import {audioSource} from './audio-source.js';
import {guidedQuestion,nextQuestion} from './adventure-chapter-questions.js';
import {mountShore} from './adventure-chapter-map.js';

export function createChapter(api){
 const dialog=document.createElement('dialog');dialog.className='baisha-chapter';dialog.setAttribute('aria-label','跨越星門長橋');document.body.append(dialog);
 const get=()=>api.state().chapter||freshChapter();
 const bridgeBattleArt=regionalBattleArt('bridge');
 let shortcutVisit=false,conversation=null,shoreState=null,foodBag=null;
 function endConversation(){conversation?.close();conversation=null;}
 const mixed=mixedBattleWidget(api.questionSource);
 let disposeMap=null,request=null,audio=null,revision=0,busy=false;
 function write(change){
   const state=api.state(),before=state.chapter,next=cleanChapter(before);
   const result=change(next);if(!result)return false;
   state.chapter=next;if(api.save())return result;
   if(before)state.chapter=before;else delete state.chapter;api.toast('進度還在保存，請稍後再試。');return false;
 }
 function closeFood(){
   if(!foodBag)return;
   foodBag.close();foodBag.remove();foodBag=null;
 }
 function stop(){closeFood();mixed.hide();revision++;disposeMap?.();disposeMap=null;request?.abort();request=null;audio?.pause();audio=null;globalThis.speechSynthesis?.cancel();}
 function close(){endConversation();mixed.reset();stop();dialog.close();api.stop();}
 function page(title,kind='talk'){
   endConversation();stop();api.stop();dialog.replaceChildren();dialog.dataset.page=kind;
   if(!dialog.open)dialog.showModal();
   const head=document.createElement('header'),h=document.createElement('h2');h.textContent=title;head.append(h);dialog.append(head);
   const body=document.createElement('section');body.className='bs-body';dialog.append(body);
   return body;
 }
 function button(host,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;host.append(b);return b;}
 function line(host,text){const p=document.createElement('p');p.textContent=text;host.append(p);return p;}
 function picture(host,url,name){const img=document.createElement('img');img.className='bs-portrait';img.alt=name;img.src=url;host.append(img);}
 function speak(text){
  if(!globalThis.speechSynthesis)return;
  speechSynthesis.cancel();const s=new SpeechSynthesisUtterance(text);s.lang='zh-TW';s.rate=.84;speechSynthesis.speak(s);
 }
 function textPage(title,lines,options,art){
   api.stop();
   if(!conversation?.open){
    conversation=openDialogueDock('和'+title+'說話',()=>{if(get().island==='baisha')shore();else close();},'chapter-conversation');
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
 function returnHome(){
   if(!write(c=>chapterEvent(c,'return')))return;
   close();api.returnToBridge();
 }
 function shore(){
   const c=get(),key=JSON.stringify([c.phase,c.stars,c.quests]);
   if(conversation?.open&&dialog.open&&dialog.dataset.page==='map'&&shoreState===key){
    endConversation();dialog.querySelector('.bs-world')?.focus({preventScroll:true});return;
   }
   shoreState=key;
   const clear=c.phase==='clear',body=page(clear?'白沙・通梁':'霧中的星光','map');
   const header=dialog.querySelector('header');button(header,'↩ 回長橋',returnHome);
   line(body,clear?'點一個地點，沿著已露出的路前進。':'跟著亮起的引路星，一步一步往前走。');
   disposeMap=mountShore(body,{chapter:get,party:api.party,paintHero:api.paintHero,onArrive:id=>{
     if(id==='s0')return returnHome();
     if(id.startsWith('s')){
       if(clear)return;
       const n=Number(id.slice(1));if(n>get().stars&&!write(s=>chapterEvent(s,'light',n)))return;
       if(n===3&&get().stars===3)fogOffer();else shore();return;
     }
     const q=QUESTS.find(q=>q.id===id);if(!q)return;
     if(get().quests[id]==='active'){void launch(id);return;}
     if(get().quests[id]==='item'){
       textPage(q.place,[id==='bud'?'把找回來的名牌掛回苗籃吧。':id==='sand'?'把浮子繫回船繩吧。':'把帶回來的信物放好吧。'],[
         ['放好了',()=>{if(write(s=>chapterEvent(s,'deliver',id)))textPage(q.place,[q.ending],[['沿路回去',shore]]);}],['等一下',shore]]);return;
     }
     textPage(q.place,[get().quests[id]==='done'?q.ending:id==='bud'?'榕樹下有一籃幼苗，木牌上的字被霧打濕了。':'潮灘上的小蟹圍著繩樁打轉。'],[['回到小路',shore]]);
   }});
 }
 function fogOffer(){
   textPage('捲霧獸',['呼——誰把我的霧吹出一個洞？','我再捲一圈！'],[['接招',()=>void launch('fog')],['回到星點',shore]],'assets/exploration/cloud-v1.webp');
 }
 function audience(id){
   const c=get();
   if(id==='bud'&&c.mail.stage==='search'&&c.mail.letters===3)return '把信投入收件籃';
   if(id==='bridge'&&allFriends(api.state())){
     if(c.phase==='friends')return '找星翼女帝切磋';
     if(c.phase==='promise')return '聽女帝說';
   }
   const quest=QUESTS.find(q=>q.id===id);
   return quest&&c.phase==='clear'&&(questOffer(c,id)||c.quests[id])?'和'+zoneById(id).boss+'說話':'';
 }
 function visit(id){
   const z=zoneById(id),c=get();
   if(id==='bud'&&c.mail.stage==='search'&&c.mail.letters===3){textPage(z.boss,['是小苗的畫！我一直替牠留著一個位子。'],[['投進收件籃',()=>{if(write(s=>mailbox(s,'post')))close();}],['等一下',close]],z.human);return;}
   if(id==='bridge'&&c.phase==='friends'){
     textPage(z.boss,['還記得我的星翼嗎？一起練一場吧！'],[['來切磋',()=>void launch('empress')],['等一下',close]],z.human);return;
   }
   if(id==='bridge'&&c.phase==='promise'){
     textPage(z.boss,['朋友，我想請你幫個忙。','長橋那頭，有一隻捲霧獸。牠把整座島藏進霧裡。','小怪想回去，居民也找不到路。','你願意走進霧裡，打敗牠，把路找回來嗎？'],[
       ['我願意',()=>{if(write(s=>chapterEvent(s,'accept')))textPage(z.boss,['這顆引路星送給你。走到長橋的最尾端，起霧時就跟著它！'],[['收好引路星',()=>{close();if(shortcutVisit){shortcutVisit=false;api.returnToBridge();}}]],z.human);}],['我等一下來',close]],z.human);return;
   }
   const q=QUESTS.find(q=>q.id===id);if(!q)return;
   const active=Object.values(c.quests).filter(v=>v!=='done').length;
   if(c.quests[id]||active>=2){
     const msg=c.quests[id]==='done'?q.ending:c.quests[id]?'我等著你的好消息！去'+q.place+'看看吧。':'先把手上兩件事辦好，我在這裡等你。';
     textPage(z.boss,[msg],[['再見',close]],z.human);return;
   }
   textPage(z.boss,[q.request],[['我來幫忙',()=>{if(write(s=>chapterEvent(s,'quest',id)))textPage(z.boss,['謝謝你！過橋後，到'+q.place+'找一找。'],[['出發',close]],z.human);}],['等一下',close]],z.human);
 }
 async function launch(id){
   if(busy)return;busy=true;const generation=revision;
   try{
     if(!(await (globalThis.ForestAccess?.check()??true))||generation!==revision)return;
     if(write(c=>beginChallenge(api.state(),c,id))){
       if(api.presentation)await api.presentation.changeScene(()=>battle(),id==='empress'?bridgeBattleArt:undefined);else await battle();
     }
     else api.toast('先完成原來的挑戰，再來幫忙。');
   }finally{busy=false;}
 }
 function leaveBattle(){get().island==='baisha'?shore():close();}
 function showFood(){
   const state=api.state(),b=get().battle;
   if(foodBag||b?.id!=='empress')return;
   const bag=document.createElement('dialog');
   bag.className='chapter-food';bag.setAttribute('aria-label','切磋食物背包');
   const head=document.createElement('header'),title=document.createElement('h2');
   title.textContent='🎒 食物背包';head.append(title);bag.append(head);
   button(head,'回到切磋',closeFood);
   const maxHP=playerStats(state.expedition.level).hp;
   line(bag,'♥ 生命 '+b.heroHP+'／'+maxHP+'　體力 '+state.life.nutrition.energy+'／100');
   line(bag,'料理補一半生命，原食材補一成。吃一份會用掉這個攻擊回合。');
   const notice=line(bag,'');notice.setAttribute('role','status');
   const grid=document.createElement('div');grid.className='exp-food-grid';bag.append(grid);
   fillBattleFoodGrid(grid,state.life,api.art?.(),(id,cooked)=>{
     if(foodBag!==bag||!bag.open||get().battle?.roundId!==b.roundId)return;
     const result=eatEmpressFood(api.state(),id,cooked,api.save);
     if(result==='used'){
       const after=get().battle;
       api.changed?.();
       void battle('吃好了！生命 '+after.heroHP+'／'+maxHP+'。輪到對手出招。');
     }else if(result==='save-failed')notice.textContent='還沒存好，食物仍在背包裡。請再試一次。';
     else if(result==='defend')notice.textContent='這回合先防禦，輪到我方攻擊時可以吃。';
     else notice.textContent=result==='full'?'生命和體力都補滿了。':'背包裡已經沒有這份食物了。';
   });
   if(!grid.childElementCount)notice.textContent='背包裡還沒有食物。';
   else if(b.turn!=='attack')notice.textContent='這回合先防禦，輪到我方攻擊時可以吃。';
   bag.addEventListener('cancel',e=>{e.preventDefault();closeFood();});
   bag.addEventListener('keydown',e=>e.stopPropagation());
   foodBag=bag;document.body.append(bag);bag.showModal();
 }
 async function battle(notice=''){
   const b=get().battle;if(!b)return;
   const ids=api.party?.members??[];reconcilePartyRound(b,ids,'turn');
   const active=b.support?.[0];
   const name=b.id==='empress'?'星翼女帝':b.id==='fog'?'捲霧獸':QUESTS.find(q=>q.id===b.id).name;
   const body=page(name,'battle'),box=document.createElement('article');
   const art=b.id==='empress'?(b.transformed?zoneById('bridge').beast:zoneById('bridge').human):
     b.id==='fog'?'assets/exploration/cloud-v1.webp':'assets/expedition/minions-'+(b.id==='sand'?2:0)+'.webp';
   body.dataset.opponent=b.id;
   if(b.id==='empress')body.style.setProperty('--chapter-scene','url("'+bridgeBattleArt+'")');
   picture(body,art,name);body.append(box);line(box,(b.turn==='attack'?(active?'🤝 '+neighborhoods[active].resident+'接力':'⚔ 輪到你出招'):'🛡 守住這一回合')+'　♥ '+b.heroHP+'　對手 ♥ '+b.hp);
   const hero=document.createElement('canvas');hero.className='bs-fighter';hero.width=180;hero.height=220;hero.setAttribute('aria-label','我的角色');body.append(hero);
   api.paintHero(hero.getContext('2d'),{x:90,y:205,height:170,direction:3,walking:false,phase:0});
   if(ids.length){
    const team=document.createElement('div');team.className='party-chapter-line';
    for(const id of ids){const ally=partyFigure(id,true);ally.classList.toggle('party-ready',active===id);team.append(ally);}
    body.append(team);
   }
   if(notice)line(box,notice);
   const header=dialog.querySelector('header');
   if(b.id==='empress'){
     const bagButton=button(header,'🎒 食物',showFood);bagButton.setAttribute('aria-label','食物背包');
   }
   button(header,'稍後再來',leaveBattle);
   const answers=document.createElement('div');
   if(api.presentation){
     const skill=structuredClone(b);if(prepareSkill(api.state(),skill))button(box,skill.skillReady==='fox'?'使出送信快步':'準備蜂巢護盾',()=>{if(write(c=>prepareSkill(api.state(),c.battle)))void battle('技能準備好了。');});
     box.append(answers);void mixed.show(answers,[b.roundId,b.turn,b.hp,b.heroHP,b.transformed,active||'hero'].join('/'),submit);return;
   }
   if(!b.question){
     const token=revision;request=new AbortController();const signal=request.signal;
     line(box,'正在準備題目…');
     try{const q=await nextQuestion(b.id,signal);if(token!==revision||signal.aborted)return;
       if(write(c=>{c.battle.question=q;return true;}))return battle(notice);
     }catch{if(token!==revision)return;line(box,'這一題暫時讀不到。');button(box,'重新讀題',()=>void battle());if(b.id!=='empress')button(box,'跟星光做一次',guide);}
     return;
   }
   const q=b.question;line(box,q.prompt);
   if(q.audio)button(box,'🔊 聽題目',()=>{audio?.pause();audio=new Audio(audioSource(q.audio));audio.play().catch(()=>{if(!box.isConnected)return;line(box,'音檔暫時無法播放，可以重聽。');if(b.id!=='empress'&&!box.querySelector('[data-guide]'))button(box,'改跟星光做',guide).dataset.guide='1';});});
   const skill=structuredClone(b);
   if(prepareSkill(api.state(),skill))button(box,skill.skillReady==='fox'?'使出送信快步':'準備蜂巢護盾',()=>{if(write(c=>prepareSkill(api.state(),c.battle)))void battle('技能準備好了。');});
   answers.className='bs-answers';box.append(answers);
   if(q.keys){
     let syllable='',tone=null;const field=line(answers,'□');field.className='bs-input';
     const refresh=()=>{field.textContent=(syllable||'□')+(tone||'');};
     button(box,'🔊 聽詞語',()=>speak(q.word));
     for(const key of q.keys)button(answers,key,()=>{if(syllable.length<3)syllable+=key;refresh();});
     for(const key of ['一聲','ˊ','ˇ','ˋ','˙'])button(answers,key,()=>{tone=key==='一聲'?'':key;refresh();});
     button(answers,'清除',()=>{syllable='';tone=null;refresh();});
     button(answers,'出招',()=>{if(!syllable||tone===null){field.textContent='先拼注音，再選聲調';return;}
       const grade=gradeReading({bopomofo:q.answer},syllable+tone);
       const part={initial:'聲母',rime:'韻母',tone:'聲調'}[grade.errors[0]?.part];
       submit(grade.correct,part?'再聽聽看「'+part+'」這一格。':'');});
   }else for(const choice of q.choices)button(answers,choice||'∅',()=>submit(choice===q.answer,q.hint));
   async function submit(correct,hint){
     if(get().battle?.roundId!==b.roundId||!answers.isConnected||answers.inert)return;
     const before=battleSnapshot(api.state());
     const result=write(c=>{if(api.presentation)c.battle.question={prompt:'隨機題',choices:['出招'],answer:'出招',retried:c.battle.question?.retried===true};return answerChallenge(api.state(),c,correct,ids);});
     if(!result)return;
     if(active&&correct&&result!=='retry'){
      answers.inert=true;const revisionAtStrike=revision;
      const striker=body.querySelector('.party-chapter-line [data-ally="'+active+'"]');
      striker?.classList.add('party-strike');
      await new Promise(done=>setTimeout(done,matchMedia('(prefers-reduced-motion:reduce)').matches?80:360));
      if(revision!==revisionAtStrike||!dialog.open)return;
     }
     if(result==='won'||result==='lost'){
       const won=result==='won';
       const next=()=>{
       if(!won){textPage(name,['歇一歇，準備好再來。'],[['好的',leaveBattle]]);return;}
       if(b.id==='empress'){visit('bridge');return;}
       if(b.id==='fog'){textPage('星翼女帝',['看，橋腳露出來了！榕樹下的小路和沙灘也看得見了。','捲霧獸的力氣變小了。遠處還有霧，但我們已經找回一段路了！'],[['去看看',shore]],zoneById('bridge').human);return;}
       textPage(name,['找到了！把信物送到'+QUESTS.find(q=>q.id===b.id).place+'吧。'],[['帶上信物',shore]]);return;
       };
       if(api.presentation){
         const after=battleSnapshot(api.state());
         const keepsake=won?(b.id==='empress'?'🤝 星翼女帝願意跟你一起守護長橋。':b.id==='fog'?'🌤 霧散了，白沙的道路重新開放！':'🎁 找到任務信物！'):'可以休息後再來挑戰。';
         api.presentation.show({before,after,result:{won,lost:!won},enemy:name,place:b.id==='empress'?'星門長橋':'白沙',keepsake,onReturn:next});
       }else next();
       return;
     }
     void battle(result==='transform'?'星翼真身，降臨！':result==='retry'?(hint||'再試一次，看看題目裡的提示。'):result==='miss'?'下一回合再試試。':'答對了！');
   }
   function guide(){if(write(c=>{c.battle.question=guidedQuestion();return true;}))void battle();}
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(get().island==='baisha'){if(dialog.dataset.page==='map')returnHome();else shore();}else close();});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 function visitMail(which){
   const m=get().mail,done=(action,msg)=>{if(write(c=>mailbox(c,action)))textPage('郵差阿橘',[msg],[['收好',close]]);};
   if(which!=='home'){
     if(m.stage==='search')done(which,which==='leaf'?'這封有葉子的香味。':'找到了！這封信還沾著泥。');return;
   }
   if(m.stage==='new')textPage('郵差阿橘',['哎呀！郵袋底下破了一個洞。陪我找回路上的兩封信，好嗎？'],[['一起找',()=>done('accept','沿著小屋旁的路找信封吧。兩封都找到後，送到花芽原野。')],['等一下',close]]);
   else if(m.stage==='sent')textPage('郵差阿橘',['你找到的兩封信都送到了！下回出門，可以帶我一起嗎？'],[['一起走',()=>done('recruit','你答出來，我就接著幫忙！')],['等一下',close]]);
   else if(m.stage==='friend')textPage('郵差阿橘',['今天想怎麼出發？'],[[m.partner?'留在小屋休息':'一起出發',()=>done('toggle',m.partner?'我在小屋等你。':'我們走吧！')],['再見',close]]);
   else textPage('郵差阿橘',[m.letters===3?'信都找到了！送去花芽原野的收件籃吧。':'草地上還有信封，沿著這段路找找看。'],[['知道了',close]]);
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
 return {audience,visit,visitMail,mail:()=>get().mail,get busy(){return dialog.open||!!conversation?.open;},restore(){if(get().island==='baisha'){if(get().battle&&get().battle.id!=='empress')void battle();else shore();}},
   step(before,after){
     if(!bridgeEntered(before,after))return;
     const c=get();if(['star','clear'].includes(c.phase)){
       if(write(s=>chapterEvent(s,'cross'))){api.stop();shore();}
     }else api.toast(!allFriends(api.state())?'橋那頭起霧了。先和島上的十位守護者交朋友吧！':c.phase==='promise'?'星翼女帝有話要跟你說。':'回星門長橋找星翼女帝切磋吧！');
   }};
}
