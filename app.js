import {createPromptPlayer,readGameJson} from './game-requests.js?v=20261220-health1';
import {createPracticeOutbox} from './practice-outbox.js?v=20261220-health1';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {showRoundOutcome} from './round-outcome.js?v=20261229-recap1';
import {addPreparationButton} from './preparation.js?v=20261220-health1';
import {tutorClips} from './little-teacher.js?v=20261220-health1';
import {warmAudio} from './asset-cache.js?v=20261220-health1';
import {playTutorOnce} from './exam-review.js?v=20261220-health1';
import {classStorageKey,classUrl,currentClass} from './class-context.js?v=20261023-exam1';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {createLittleTeacher} from './little-teacher.js?v=20261220-health1';
import {setVerticalSymbols,showSpellingTone} from './spelling-layout.js?v=20260928-all1';
import {BASE,COMPOUNDS,poolFor as fullPool,normalizeConfig,createCatalog,optionsFor,shuffle,questionDeck,Round,spellingParts} from './core.js?v=20261009-accounts1';
import {practicePools,tileChoices} from './practice-pools.js?v=20261220-health1';
const poolFor=practicePools();
import {createMultiplayer} from './multiplayer.js?v=20261220-health1';
import {createRewards} from './rewards.js?v=20261225-all1';
import {dailyAwardMessage,practiceStars} from './learning-rewards.js?v=20261007-ipad1-glow1';
import {createStudentProfile} from './student-profile.js?v=20261127-defeat1';
import {createPad,wordResult} from './zhuyin-all.js?v=words2';
import {CHARACTERS,portrait} from './characters.js?v=20261123-starenvoys1';
import {createQuestionReport} from './question-report.js?v=words2';
import {setupChildUI} from './child-ui.js?v=20261201-fragments1';
import {setupCozyUI} from './cozy-ui.js?v=20261123-starenvoys1';
import {createStudentAuth} from './student-auth.js?v=20261220-health1';
import {setupStudentLoginGate} from './student-login-gate.js?v=20260928-all1';
import {createApiClient} from './api-client.js?v=20261220-health1';
import {setupExamEntry} from './exam-entry.js?v=lesson1';
import {mountCharacter,reactCharacter,clearCharacters,prepareCharacters,awardCharacter,celebrateCharacter,motionPortrait} from './character-motion.js?v=20261127-defeat1';
import {MONSTERS} from './data/monsters.js?v=20261004-villains1';
import {setupMonsterCollection,startDemoMonster,creditDemoMonster,showMonsterReward} from './monster-cards-ui.js?v=20261123-starenvoys1';
import {createOpponent,createBattle,updateOpponent} from './character-battle.js?v=20261127-defeat1';
const API='https://zhuyin-api.j822925.workers.dev/api';
const demo=new URLSearchParams(location.search).get('demo')==='1'&&(location.hostname!=='j822925.github.io'||window.schoolTeacherPreview===true);
const names={single:'聲音森林',spelling:'拼音工坊',zhuyin:'注音大挑戰'};
const $=id=>document.getElementById(id);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let wordPool;
const wordHints=new WeakMap();
async function loadWords(){
 if(wordPool)return wordPool;
 const res=await fetch(new URL('./data/zhuyin-words.json?v=words2',import.meta.url));
 if(!res.ok)throw Error('word_bank');
 const bySound=new Map(fullPool('spelling',{symbols:BASE,compounds:COMPOUNDS},catalog)
  .map(spellingParts).map(q=>[q.displayLabel,q]));
 const pool=(await res.json()).map(([id,text,label,audio])=>({
  id,text,label,audio,displayLabel:text+' '+label,parts:label.split(' ').map(k=>bySound.get(k))
 })).filter(q=>q.text.length===q.parts.length&&q.parts.every(Boolean));
 if(pool.length<5)throw Error('word_bank');
 wordPool=pool;return pool;
}
function canShowTutor(r){
 if(mode!=='zhuyin')return !!r?.canUseTutor;
 return !!r?.current&&!r.locked&&!wordHints.get(r.current)?.has(pad.index);
}
const reviewAudio=new Audio();let practiceController=null;
function stopPracticeReview(){practiceController?.abort();practiceController=null;reviewAudio.pause();}
function reviewSpellingAnswer(){
 return replayWrongSpelling(mode==='zhuyin'?pad.retry:clearWrongSpelling);
}
async function replayWrongSpelling(clearMistakes=clearWrongSpelling){
 stopPracticeReview();promptPlayer.stop();voiceHelp.stop();audioReady=false;setAnswerEnabled(false);tutorButton.disabled=true;
 const controller=new AbortController(),question=rounds[active].current,currentSession=session;practiceController=controller;
 $('audio-status').textContent='🔊 一起聽';
 try{
  let review=question;
  if(mode==='zhuyin'){
   const result=wordResult(question,selected.answer);
   const i=result?.details.findIndex(d=>!d.ok)??-1;
   if(i>=0){review=question.parts[i];$('audio-status').textContent='聽聽「'+question.text[i]+'」'}
  }
  await playTutorOnce(reviewAudio,review,{signal:controller.signal});
  if(controller.signal.aborted||session!==currentSession||rounds[active]?.current!==question)return;
  clearMistakes(question);
  audioReady=true;setAnswerEnabled(!rounds[active].locked);$('audio-status').textContent='再拼一次';
 }catch{if(!controller.signal.aborted){audioReady=false;setAnswerEnabled(false);$('audio-status').textContent='聲音暫時沒有播完，請按喇叭再聽一次。';}}
 finally{if(practiceController===controller)practiceController=null;}
}
window.addEventListener('pagehide',()=>{pendingStart=null;stopPracticeReview();promptPlayer.stop();});
const audio=new Audio();audio.preload='auto';
const promptPlayer=createPromptPlayer(audio);
audio.addEventListener('ended',()=>{const r=rounds[active];if(r)void warmAudio(r.deck.slice(r.index+1,r.index+3).map(q=>audioSource(q.audio))).catch(()=>{});});
const choices=4;
let config,catalog=[],duo=false,mode='single',rounds=[],active=0,currentPool=[],seats=[],selected={},audioReady=false,session=0,saving=false,latestIds=[];
let playStyle='solo',pendingStart=null,catalogFlight=null,loadVersion=0;
const memory={};
function read(key,fallback){try{return JSON.parse(localStorage.getItem(classStorageKey(key)))??fallback;}catch{return memory[key]??fallback;}}
function write(key,value){memory[key]=value;try{localStorage.setItem(classStorageKey(key),JSON.stringify(value));return true;}catch{return false;}}
const outbox=createPracticeOutbox(()=>read('zhuyin.pending.v2',[]),rows=>write('zhuyin.pending.v2',rows));
$('app').innerHTML=`<header><a class="brand" href="./${demo?'?demo=1':''}"><img class="brand-app-icon" src="assets/mobile-v1/d4e5bf4ccca2ec5d28d7.webp" alt="">池東注音探險島</a><div class="top-actions"><span id="connection" role="status">讀取老師任務…</span><a href="${demo?'teacher.html?v=20261020-bo1':'parents.html?v=20261020-bo1'}">${demo?'老師專區':'親子專區'} ↗</a></div></header>
<main id="home"><section class="hero"><div><p class="eyebrow">每天一點點，聲音變熟悉</p><h1>準備好了嗎？<br>一起去<span>聲音探險！</span></h1><p>仔細聽、動手拼。<br>每一次練習，都是一次新的發現。</p><div id="learned" class="learned"></div></div><div class="island" aria-hidden="true"><div class="cloud"></div><span class="sun">✦</span><div class="mountain back"></div><div class="mountain front"></div><div class="ground"></div><div class="tree t1">♠</div><div class="tree t2">♠</div><div class="mascot"><span>•ᴗ•</span><b>ㄅ</b></div><span class="floating f1">ㄧ</span><span class="floating f2">ㄠ</span></div></section>
<aside id="demo-note" class="notice" ${demo?'':'hidden'}>老師試玩：不傳送成績。拼音為待確認的合成示範音。<button id="demo-basic" class="text-button">第一週六音</button><button id="demo-expanded" class="text-button">含結合韻</button></aside>
<section class="setup"><label>我是 <select id="seat" aria-label="選擇座號"><option value="">選擇座號</option></select></label><div class="segmented" aria-label="遊玩方式"><button id="solo" class="selected" aria-pressed="true">一人闖關</button><button id="duo" aria-pressed="false">兩人輪流</button></div><label id="partner-label" hidden>夥伴 <select id="partner" aria-label="夥伴座號"></select></label><span id="collection" class="small"></span></section>
<section class="section-heading"><div><p class="eyebrow">選一座島，練一種本領</p><h2>今天想去哪裡？</h2></div></section>
<section class="worlds" aria-label="選擇關卡">${[['single','forest','♧','ㄅ','01 · 聽音辨識','聽一聽，找出正確的注音。'],['spelling','workshop','⌂','ㄅ + ㄠ','02 · 拼音練習','點選或拖曳，拼出聽到的聲音。']].map(([id,theme,art,symbol,subtitle,description])=>`<button class="world ${theme}" data-mode="${id}" disabled><span class="world-art">${art}<i>${symbol}</i></span><small>${subtitle}</small><h3>${names[id]}</h3><p>${description}</p><span class="world-status">讀取中…</span></button>`).join('')}</section><p id="home-message" class="message" role="status"></p><button type="button" id="home-retry-practice" class="text-button" hidden>還有練習紀錄沒送出，點這裡重送</button><div class="home-foot"><span>不搶快，也能很厲害。先聽清楚，再慢慢選。</span><button id="reload" class="text-button">重新讀取老師任務</button></div></main>
<main id="game" hidden><div class="game-top"><button id="leave" class="text-button">← 回島嶼</button><span id="world-title"></span><span id="question-number"></span></div><div class="progress-track"><div id="progress-fill"></div></div><div id="player-turn" class="player-turn"></div><section class="question-card"><p id="instruction" class="instruction"></p><button id="listen" class="listen" aria-label="播放題目聲音">♪<span>再聽一次</span></button><p id="audio-status" class="audio-status" role="status"></p><div id="options" class="options"></div><div id="spelling" hidden><div class="slots"><button class="slot" data-slot="initial" aria-label="聲符位置">聲符</button><span class="spelling-tone" hidden></span><button class="slot" data-slot="final" aria-label="韻符或結合韻位置">韻符</button></div><p class="small">點一下積木，或把它拖到上方的位置</p><div id="tiles" class="tiles"></div><button id="check-spelling" class="primary" disabled>拼好了！</button></div><p id="feedback" class="feedback" aria-live="polite"></p><button id="next" class="primary next" hidden>下一題 →</button></section><p class="game-hint">選錯了也沒關係，再聽一次就好。</p></main>
<main id="result" hidden><section class="result-card"><div class="celebration" aria-hidden="true">✦</div><p class="eyebrow">今天又前進了一步</p><h1>探險完成！</h1><div id="result-details"></div><p id="save-status" class="small" role="status"></p><button id="retry-save" class="text-button" hidden>重新傳送紀錄</button><p id="next-round-status" role="status"></p><div class="result-actions"><button id="again" class="primary">再練一次</button><button id="back-home" class="secondary">回到島嶼</button></div></section></main>
<dialog id="leave-dialog"><h2>要先離開這次探險嗎？</h2><p>完成整回合才會記錄成績，這回合還沒完成喔。</p><div class="result-actions"><button id="stay" class="primary">繼續探險</button><button id="confirm-leave" class="secondary">回到島嶼</button></div></dialog><footer>池東注音探險島<span>聽見聲音，看見進步。</span></footer>`;
const raceButton=document.createElement('button');raceButton.id='race';raceButton.textContent=demo?'⚡ 雙人搶答':'⚡ 連線搶答';raceButton.setAttribute('aria-pressed','false');$('duo').after(raceButton);
if(!demo)$('duo').textContent='🤝 連線輪流';
const apiClient=createApiClient(API),configClient=createApiClient(API,{timeoutMs:12000}),profileClient=createApiClient(API,{timeoutMs:7000});
let guide=null;
async function postJSON(payload){
 const out=await (payload.kind==='profile'?profileClient:apiClient).post(payload);
 if(!demo&&currentClass==='main'&&payload.kind==='profile'&&payload.token&&payload.seat===auth.currentSeat()){
  const sameOwner=()=>payload.seat===auth.currentSeat()&&payload.seat===$('seat').value&&
   auth.decorate({seat:payload.seat}).token===payload.token;
  if(!sameOwner())return out;
  // Load the optional layout only for the verified pilot, after a live profile
  // check. The original controls stay mounted throughout the preview.
  if(payload.seat==='115015'&&out.seat===payload.seat&&!out.error){
   void import('./island-lobby.js?v=20261231-lobby1').then(({offerPlazaLook})=>{
    if(sameOwner()){
     const owned=Array.isArray(out.owned)?out.owned.slice():[];
     const seat=out.seat;
     offerPlazaLook(sameOwner,()=>({
      hero:profiles.identity(seat).character,
      owned:[...owned,...rewards.owned(seat)]
     }));
    }
   }).catch(()=>{ /* The standard plaza remains fully usable. */ });
  }
  if(out.error||out.seat!==payload.seat||!(out.newPlayerPreview===true||out.newPlayerGuide)){
   if(!out.error||out.error==='authentication_required')clearGuide();
   return out;
  }
  try{const {offerGuide}=await import('./new-player-link.js?v=20261221-entry1');
   if(sameOwner()&&!guide)guide=offerGuide(sameOwner,[audio,reviewAudio],()=>voiceHelp.stop(),out,currentClass);
  }catch{if(sameOwner())$('home-message').textContent='新手教學還沒載入，請重新整理。';}
 }
 return out;
}
function clearGuide(){guide?.dispose();guide=null;}
const auth=createStudentAuth({demo,getConfig:()=>config,post:postJSON});
const farmProgress=practiceFarmProgress(auth,demo);
const questionReport=createQuestionReport({parent:document.querySelector('#game .question-card'),demo,request:payload=>auth.request(payload),getQuestion:()=>!rounds[active]?.coach&&rounds[active]?.current?{seat:seats[active],mode,questionId:rounds[active].current.id}:null});
let rewards,profiles,loginGate;
const teamUI=createMultiplayer({localPicker:demo,getIdentity:seat=>profiles?.identity(seat),getOwned:seat=>rewards?.owned(seat),getSeats:()=>[$('seat').value,$('partner').value],onExit:home,onFinish:(payload,html)=>{screen('result');clearCharacters($('result-details'));$('result-details').innerHTML=html;$('result-details').closest('.result-card').classList.remove('round-outcome-panel','practice-recap');const teams=$('result-details').querySelectorAll('.race-results section');teams.forEach((team,i)=>showRoundOutcome(team,payload.results.filter(row=>row.attempts[i]?.correct).length,payload.total,payload.roundId,profiles.identity(payload.seats[i]).character?.id));persistResults([payload]);}});
function renderIdentity(){if(guide&&!auth.currentSeat())clearGuide();teamUI.refreshPicker();profiles?.renderHeader();if($('change-student'))$('change-student').hidden=!auth.verified($('seat').value);document.querySelector('.mascot').innerHTML=portrait(auth.verified($('seat').value)?profiles?.identity($('seat').value).character||rewards.avatar($('seat').value):rewards.avatar(''));}
rewards=createRewards({demo,getConfig:()=>config,getSeat:()=>auth.verified($('seat').value)?$('seat').value:'',getSeats:()=>[$('seat').value,$('partner').value].filter(s=>auth.verified(s)),jsonGet,post:payload=>auth.request(payload),onChange:renderIdentity});
const voiceHelp=setupChildUI({demo,onPreviewBonus:()=>rewards.previewBonus(),onBeforeVoice:()=>{stopPracticeReview();promptPlayer.stop();}});
const tutorButton=document.createElement('button');tutorButton.id='little-teacher';tutorButton.hidden=true;tutorButton.setAttribute('aria-label','小老師：看答案，聽拼音示範');tutorButton.innerHTML='<img src="assets/performance-v1/c04e012d62f20dfd.webp" alt=""><span aria-hidden="true">🎓</span>';$('audio-status').after(tutorButton);
const pad=createPad($('spelling'),value=>{
 selected.answer=value;submitAll.disabled=!value||!audioReady||rounds[active]?.locked;
 if(mode==='zhuyin')tutorButton.disabled=!canShowTutor(rounds[active])||!!practiceController||tutor.open;
});
const submitAll=document.createElement('button');
submitAll.type='button';submitAll.className='primary za-submit';submitAll.textContent='✓ 拼好了';
submitAll.disabled=submitAll.hidden=true;
pad.root.after(submitAll);
submitAll.onclick=()=>{
  if(submitAll.disabled||!selected.answer)return;
  const q=rounds[active].current,check=wordResult(q,selected.answer);
  if(check)answer(check.correct?q.label:selected.answer);
 };
const tutor=createLittleTeacher({onReturn:()=>{clearSpelling();if(mode==='zhuyin')pad.refresh();audio.src=audioSource(rounds[active].current.audio);play();}});
tutorButton.onclick=()=>{stopPracticeReview();const r=rounds[active];if(!['spelling','zhuyin'].includes(mode)||!canShowTutor(r)||tutor.open)return;if(mode==='zhuyin'){
 const used=wordHints.get(r.current)||new Set();used.add(pad.index);
 wordHints.set(r.current,used);r.taught.add(r.current);
 }else if(r.useTutor(currentPool).ignored)return;voiceHelp.stop();promptPlayer.stop();audioReady=false;clearSpelling();setAnswerEnabled(false);$('question-number').textContent=`${r.index+1} / ${r.deck.length}`;$('progress-fill').style.width=`${r.index/r.deck.length*100}%`;tutor.show(mode==='zhuyin'?r.current.parts[pad.index]:r.current);};
function clearSpelling(){if(mode==='zhuyin')return;selected={};for(const b of document.querySelectorAll('.slot')){b.textContent='';b.classList.remove('filled','blank-choice');b.setAttribute('aria-label',b.dataset.slot==='initial'?'聲符位置':'韻符或結合韻位置');}showSpellingTone(document.querySelector('#spelling .slots'),rounds[active].current);$('check-spelling').disabled=true;}
function clearWrongSpelling(question){
 const correct=spellingParts(question);
 for(const kind of ['initial','final']){
  if(selected[kind]===correct[kind])continue;
  delete selected[kind];const slot=document.querySelector(`[data-slot="${kind}"]`);
  slot.replaceChildren();slot.classList.remove('filled','blank-choice','vertical-symbols');delete slot.dataset.blank;
  slot.setAttribute('aria-label',kind==='initial'?'聲符位置':'韻符或結合韻位置');
 }
 showSpellingTone(document.querySelector('#spelling .slots'),correct);
 $('check-spelling').disabled=selected.initial===undefined||selected.final===undefined;
}
setupCozyUI();
const allEntry=document.createElement('button');
allEntry.id='zhuyin-all-entry';allEntry.type='button';allEntry.className='world workshop';
allEntry.innerHTML='<h3 class="home-level-title">注音大挑戰</h3><span class="world-art" aria-hidden="true">'+portrait(CHARACTERS.find(c=>c.id==='rainbow'))+'<i>ㄅ ＋ ㄠ ＋ ˇ</i></span><span class="world-status">每回合 5 題</span>';
allEntry.onclick=()=>start('zhuyin');
document.querySelector('#home .worlds').append(allEntry);
addPreparationButton(()=>{
 if(!config)return null;
 const paths=poolFor('single',config,catalog).map(q=>audioSource(q.audio));
 for(const q of poolFor('spelling',config,catalog))paths.push(...tutorClips(spellingParts(q)).map(audioSource));
 return [...new Set(paths)].slice(0,400);
});
profiles=createStudentProfile({demo,auth,getSeat:()=>$('seat').value,getSeats:()=>[$('seat').value,$('partner').value],getOwned:seat=>rewards.owned(seat),getAvatar:seat=>rewards.avatar(seat),onChange:renderIdentity,isHome:()=>!$('home').hidden});
const monsterCollection=setupMonsterCollection({parent:document.querySelector('.home-foot'),getSeat:()=>auth.verified($('seat').value)?$('seat').value:'',request:payload=>auth.request(payload),demo});
setupExamEntry({endpoint:API,home:$('home'),demo,monsterCollection});
function screen(id){
 $('again').disabled=false;
 $('next-round-status').textContent='';
 if(id==='home')showPendingPractice();
 if(id!=='game'&&mode==='zhuyin')pad.reset(false);for(const name of ['home','game','result'])$(name).hidden=name!==id;profiles?.renderHeader();window.scrollTo(0,0);}
function refreshHome(){
 const previous=$('seat').value,partner=$('partner').value;
 for(const id of ['seat','partner'])$(id).innerHTML='<option value="">選擇座號</option>'+config.seats.map(x=>`<option value="${safe(x)}">${safe(x)} 號</option>`).join('');
 $('seat').value=previous;$('partner').value=partner;
 $('learned').innerHTML='<span class="label">老師已教</span>'+[...config.symbols,...config.compounds].map(x=>`<span>${safe(x)}</span>`).join('');
 for(const button of document.querySelectorAll('[data-mode]')){
  const id=button.dataset.mode,pool=poolFor(id,config,catalog),needsCatalog=id==='spelling'&&!catalog.length;
  button.disabled=auth.verified($('seat').value)&&((!pool.length&&!needsCatalog)||(id==='spelling'&&!config.spellingApproved));
  button.querySelector('.world-status').textContent=needsCatalog?(catalogFlight?'拼音題目準備中…':'點一下，重新讀取拼音題目'):!pool.length?'等待老師安排學過的內容':id==='spelling'&&!config.spellingApproved?'等老師確認示範音後開放':`${pool.length} 種聲音 · 每人 ${config.questions} 題`;
 }
 $('connection').textContent=demo?'老師試玩模式':'已讀取老師任務';
 $('collection').textContent=playStyle==='race'?(demo?'左右搶答':'兩台裝置連線搶答')+' · 比賽另存，不計入每日練習／全對':duo?(demo?'輪流答題':'兩台裝置連線輪流')+'，每人完成一整回合':'慢慢練，一次比一次熟悉';
}
async function jsonGet(params=''){const p=new URLSearchParams(params);if(p.get('api')&&p.get('api')!=='config')return auth.request({kind:'query',api:p.get('api'),seat:p.get('seat')||$('seat').value,id:p.get('id')||''});return apiClient.get(Object.fromEntries(p));}
function ensureCatalog(){
 if(catalog.length)return Promise.resolve(true);
 if(!catalogFlight){
  catalogFlight=readGameJson('data/syllables.json?v=20261212-retakes1')
   .then(rows=>{catalog=createCatalog(rows);return !!catalog.length;})
   .catch(()=>false).finally(()=>{catalogFlight=null;if(config)refreshHome();});
 }
 return catalogFlight;
}
async function load(){
 const version=++loadVersion;
 $('reload').disabled=true;$('home-message').textContent='';
 // Hearing only needs the teacher's symbols. A failed spelling download must
 // not block sign-in, other lessons, or the return from the farm.
 void ensureCatalog();
 try{
  const source=demo?{version:2,symbols:({fo2:['ㄈ','ㄛ'],lve4:['ㄌ','ㄩㄝ']})[new URLSearchParams(location.search).get('lesson')]||['ㄅ','ㄆ','ㄇ','ㄉ','ㄧ','ㄠ'],compounds:[],seats:Array.from({length:15},(_,i)=>String(i+1)),questions:10,spellingApproved:true}:await configClient.get({api:'config'});
  if(version!==loadVersion)return;
  // The old array format invents 01–20. Never offer those placeholders for a live login.
  if(!demo&&(!Array.isArray(source?.seats)||source.authRequired!==true||!(source.version>=2)))throw Error('invalid_class_config');
  const nextConfig=normalizeConfig(source);
  // Grade two still has genuine short IDs on its own authenticated roster.
  if(!demo&&currentClass==='main'){
   nextConfig.seats=nextConfig.seats.filter(seat=>/^\d{6}$/.test(seat));
   if(source.seats.length&&!nextConfig.seats.length)throw Error('invalid_class_roster');
  }
  if(!demo)$('home').dataset.readingEnabled=String(source?.readingWrites===true);
  config=nextConfig;refreshHome();if(config.legacy)$('home-message').textContent='老師提醒：目前連接舊版後台。正式記錄前，請先更新後台；現在仍可讀取已教注音。';
  const restored=auth.currentSeat();if(restored&&!config.seats.includes(restored))auth.forgetAll();
  if(!$('seat').value&&auth.currentSeat()){$('seat').value=auth.currentSeat();selectedIdentities.seat=$('seat').value;}
  await Promise.all([rewards.refresh(),profiles.refresh()]);
  if(version!==loadVersion)return;refreshHome();resumeFarmLesson(auth);farmProgress.restore();
  if(!demo&&!auth.currentSeat()&&new URLSearchParams(location.search).get('startGuide')==='1')loginGate?.open();
  const dailyMode=new URLSearchParams(location.search).get('dailyMode');if(['single','spelling','zhuyin'].includes(dailyMode)&&auth.currentSeat()){history.replaceState(null,'',classUrl('./?from=daily'));await start(dailyMode);}
  // Resume only records whose seat is authenticated; other students still require their PIN.
  if(!demo&&auth.currentSeat())flushPending();
 }catch{if(version!==loadVersion)return;$('connection').textContent='尚未連線';$('home-message').textContent='還沒讀到老師的任務，請確認網路後再試一次。';document.querySelectorAll('[data-mode]').forEach(b=>b.disabled=auth.verified($('seat').value));}
 finally{if(version===loadVersion){$('reload').disabled=false;loginGate?.update();}}
}
function demoConfig(expanded){config=normalizeConfig({version:2,symbols:expanded?BASE:['ㄅ','ㄆ','ㄇ','ㄉ','ㄧ','ㄠ'],compounds:expanded?COMPOUNDS:[],seats:Array.from({length:15},(_,i)=>String(i+1)),questions:10,spellingApproved:true});refreshHome();}
async function start(id){
 if(!config||pendingStart||!$('game').hidden)return;
 if(id==='zhuyin'&&duo)selectStyle('solo');
 const ticket={seat:$('seat').value,partner:$('partner').value,style:playStyle,config};
 const current=()=>pendingStart===ticket&&ticket.config===config&&ticket.seat===$('seat').value&&
  ticket.style===playStyle&&(!duo||ticket.partner===$('partner').value);
 pendingStart=ticket;
 const restarting=!$('result').hidden;
 if(restarting){
  $('again').disabled=true;
  $('next-round-status').textContent='正在準備下一回合…';
 }
 try{
  voiceHelp.stop();
  $('home-message').textContent='';
  if(['spelling','zhuyin'].includes(id)&&!catalog.length){
   $('home-message').textContent='正在讀取拼音題目…';
   const ready=await ensureCatalog();if(!current())return;
   $('home-message').textContent=ready?'':'拼音題目還沒下載好，請再點一次關卡。';
   if(!ready)return;
  }
  await startRound(id,current);
 }catch{
  if(current())$('home-message').textContent='這一關還沒準備好，請再點一次。';
 }finally{
  if(restarting&&pendingStart===ticket){
   $('again').disabled=false;
   $('next-round-status').textContent=$('result').hidden?'':($('home-message').textContent||'這回合還沒準備好，請再試一次。');
  }
  if(pendingStart===ticket)pendingStart=null;
 }
}
async function startRound(id,current){
 // A coached run plays the regular board and current class pool. No live
 // encounter, farm task, progress, report or score is opened for this run.
 if(guide?.active()&&!duo&&playStyle==='solo'&&['single','spelling'].includes(id)){
  const pool=poolFor(id,config,catalog);
  if(!pool.length||id==='spelling'&&!config.spellingApproved)return;
  mode=id;currentPool=pool;session++;active=0;seats=[$('seat').value];latestIds=[];
  const r=new Round(questionDeck(pool,config.questions));
  Object.assign(r,{coach:guide,encounterId:crypto.randomUUID(),monsterId:MONSTERS[0].id,monsterWins:0,monsterLevels:[],monsterRequiredLevels:[],monsterCollected:false});
  rounds=[r];screen('game');
  guide.begin(id,()=>({...r.current,id,index:r.index,locked:r.locked,selected,audioReady,failed:/喇叭|無法|沒有播完/.test($('audio-status').textContent)}));
  renderQuestion();return;
 }
 if(!demo&&playStyle!=='solo'){
  if(!await auth.ensure($('seat').value)||!current())return;
  auth.setPrimary($('seat').value);farmProgress.restore();
  location.href=classUrl('online.html?mode='+encodeURIComponent(playStyle)+'&lesson='+encodeURIComponent(id));return;
 }
 seats=[$('seat').value];if(duo)seats.push($('partner').value);
 if(seats.some(s=>!config.seats.includes(s))||new Set(seats).size!==seats.length){$('home-message').textContent=duo?'請先選好兩位不同的小朋友座號。':'請先選擇你的座號。';$('seat').focus();return;}
 if(!demo&&!config.verifiedWrites){$('home-message').textContent='請老師先更新後台再開始，才能確認成績有成功儲存。';return;}
 for(const seat of seats)if(!await auth.ensure(seat)||!current())return;
 if(demo)await profiles.refresh();
 if(!current())return;
 mode=id;
 currentPool=mode==='zhuyin'
  ?await loadWords()
  :poolFor(mode,config,catalog);
 if(!current())return;
 if(!currentPool.length||(mode==='spelling'&&!config.spellingApproved)){
  $('home-message').textContent='這一關還沒有可以練習的題目。';
  return;
 }
 if(playStyle==='race'){
  if(currentPool.length<2){$('home-message').textContent='搶答至少需要兩種已教聲音。請先用單人或輪流練習。';return;}
  if(!demo&&!config.raceWrites){$('home-message').textContent='老師提醒：搶答紀錄需要新版後台，目前可先在老師試玩體驗。';return;}
  promptPlayer.stop();session++;latestIds=[];teamUI.start({seats,mode,questionPool:currentPool,questions:config.questions,choices});return;
 }
 const startSession=++session,newRounds=seats.map(()=>Object.assign(new Round(questionDeck(currentPool,mode==='zhuyin'?5:config.questions)),{encounterId:crypto.randomUUID()}));
 if(demo&&mode==='zhuyin'&&location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).get('sample')==='1'){
  const samples=['抵抗','第一個'].map(text=>currentPool.find(q=>q.text===text)).filter(Boolean);
  newRounds[0].deck=[...samples.map(q=>({...q})),...newRounds[0].deck.filter(q=>!samples.some(sample=>sample.id===q.id))].slice(0,5);
 }
 try{for(const [i,r] of newRounds.entries()){const encounter=demo?startDemoMonster(seats[i],r.encounterId,mode):await auth.request({kind:'monster-start',monsterCatalog:'20261004-villains1',mode,seat:seats[i],encounter:r.encounterId});if(!current()||session!==startSession)return;if(encounter.error||!MONSTERS.some(c=>c.id===encounter.monsterId))throw Error('encounter');Object.assign(r,encounter);}if(session!==startSession)return;rounds=newRounds;active=0;latestIds=[];}catch{if(current())$('home-message').textContent=$('result').hidden?'怪物挑戰尚未連線，請按關卡再試一次。':'暫時連不上，請再按「再玩一次」。';return;}
 for(const [i,r] of rounds.entries())beginIslandFarmRound({roundId:r.encounterId,mode,seat:seats[i]},{demo,verified:auth.verified(seats[i])});
 screen('game');renderQuestion();
}
function setAnswerEnabled(enabled){enabled=enabled&&!tutor.open;document.querySelectorAll('.option,.tile,.slot').forEach(b=>b.disabled=!enabled);$('check-spelling').disabled=!enabled||selected.initial===undefined||selected.final===undefined;pad.lock(enabled&&mode==='zhuyin');submitAll.disabled=!enabled||!selected.answer;tutorButton.disabled=!canShowTutor(rounds[active])||tutor.open;}
async function play(){
 if(tutor.open)return;
 if(practiceController){stopPracticeReview();void reviewSpellingAnswer();return;}
 voiceHelp.stop();
 const currentSession=session,question=rounds[active]?.current;
 if(!question)return;
 $('audio-status').textContent='仔細聽…';
 try{if(!await promptPlayer.play())return;if(session!==currentSession||rounds[active]?.current!==question)return;audioReady=true;setAnswerEnabled(!rounds[active].locked);$('audio-status').textContent='';}
 catch{if(session!==currentSession||rounds[active]?.current!==question)return;audioReady=false;setAnswerEnabled(false);$('audio-status').textContent='請按喇叭播放聲音；若仍無聲音，請確認音量與網路。';}
}
audio.addEventListener('error',()=>{if(!audio.error||$('game').hidden||tutor.open||practiceController)return;audioReady=false;setAnswerEnabled(false);$('audio-status').textContent='這段聲音暫時無法播放，請再按一次喇叭。';});
const opponent=createOpponent();$('game').classList.add('battle-layout');$('game').append(opponent);
const practiceBattle=createBattle(opponent,()=>$('player-turn'));
function renderQuestion(){
 stopPracticeReview();
 spellingTouch=lastTileRelease=null;questionReport.refresh();$('game').classList.toggle('np-practice',!!rounds[active]?.coach);$('game').classList.remove('answered');
 practiceBattle.reset();clearCharacters($('player-turn'));
 tutor.close();tutorButton.hidden=!['spelling','zhuyin'].includes(mode)||(!demo&&!config.tutorWrites);
 const r=rounds[active];updateOpponent(opponent,MONSTERS.find(c=>c.id===r.monsterId),r.deck.length,r.index,{wins:r.monsterWins,levels:r.monsterLevels,requiredLevels:r.monsterRequiredLevels,collected:r.monsterCollected,perfect:r.mistakes===0});r.deck[r.index]=spellingParts(r.current);const q=r.current;document.getElementById('game').classList.toggle('spelling-active',mode==='spelling');r.questionStarted=Date.now();selected={};promptPlayer.stop();audio.src=audioSource(q.audio);audioReady=false;
 $('world-title').textContent=names[mode];$('question-number').textContent=`${r.index+1} / ${r.deck.length}`;
 $('progress-fill').style.width=`${r.index/r.deck.length*100}%`;$('player-turn').classList.toggle('profile-playing',!duo);if(duo)$('player-turn').replaceChildren();else profiles.renderPlayer($('player-turn'),seats[active]);
 $('instruction').textContent=mode==='spelling'?'拼出聲音':'選出注音';$('feedback').textContent='';$('next').hidden=true;$('options').replaceChildren();$('spelling').hidden=mode!=='spelling';
 const allSounds=mode==='zhuyin';
 $('game').classList.toggle('za-game',allSounds);
 pad.reset(allSounds,q.text);submitAll.hidden=!allSounds;
 if(allSounds){$('instruction').textContent='點國字，打注音，選聲調'}
 else if(mode!=='spelling'){for(const option of optionsFor(q,currentPool,choices)){const b=document.createElement('button');b.className='option';b.textContent=option.label;b.onclick=()=>answer(option.label,b);$('options').append(b);}}
 else{showSpellingTone(document.querySelector('#spelling .slots'),q);document.querySelectorAll('.slot').forEach(b=>{b.hidden=false;b.textContent=b.dataset.slot==='initial'?'聲符':'韻符';b.classList.remove('filled','blank-choice');b.setAttribute('aria-label',b.dataset.slot==='initial'?'聲符位置':'韻符或結合韻位置');});$('tiles').replaceChildren();const questionTiles=tileChoices(q,currentPool);for(const kind of ['initial','final']){const row=document.createElement('div');row.className='tile-row';const tiles=questionTiles;for(const value of tiles[kind]){const b=document.createElement('button');b.className='tile';setVerticalSymbols(b,value);b.setAttribute('aria-label',value||'空白：這一格不需要注音');b.dataset.kind=kind;b.dataset.value=value;b.draggable=true;b.onclick=clickSpellingTile;b.ondragstart=e=>e.dataTransfer.setData('text/plain',JSON.stringify({kind,value}));row.append(b);}$('tiles').append(row);}}
 setAnswerEnabled(false);if(duo)teamUI.turnPrompt(active,seats,()=>{r.questionStarted=Date.now();play();});else play();
}
function place(kind,value){if(!audioReady||rounds[active].locked||selected[kind]===value)return;if(!['initial','final'].includes(kind)||![...document.querySelectorAll('.tile')].some(b=>b.dataset.kind===kind&&b.dataset.value===value))return;selected[kind]=value;if(kind==='final')document.querySelector('#spelling .slots').dataset.finalLength=String(Math.max(value.length,rounds[active].current.final.length));const b=document.querySelector(`[data-slot="${kind}"]`);setVerticalSymbols(b,value);b.setAttribute('aria-label',(kind==='initial'?'聲符：':'韻符：')+(value||'空白'));b.classList.add('filled');$('check-spelling').disabled=selected.initial===undefined||selected.final===undefined;}
function answer(value,button){
 if(!audioReady)return;const r=rounds[active],outcome=r.answer(value);if(outcome.ignored)return;practiceBattle.answer(outcome.correct);updateOpponent(opponent,MONSTERS.find(c=>c.id===r.monsterId),r.deck.length,r.index+(outcome.correct?1:0),{wins:r.monsterWins,levels:r.monsterLevels,requiredLevels:r.monsterRequiredLevels,collected:r.monsterCollected,perfect:r.mistakes===0});
 if(!outcome.correct){if(button){button.classList.add('wrong');button.disabled=true;} $('feedback').textContent='🔁 👂';if(mode==='spelling'||mode==='zhuyin')void reviewSpellingAnswer();else play();return;}
 if(mode==='zhuyin'){submitAll.hidden=true;pad.reveal(r.current)}if(button)button.classList.add('correct');setAnswerEnabled(false);$('game').classList.add('answered');$('audio-status').textContent='';
 $('feedback').textContent=outcome.firstCorrect?'⭐ ✨':'✅ ⭐';
 $('next').textContent=outcome.finished&&active===rounds.length-1?'🎉 →':duo?`${teamUI.character((active+1)%2)} 下一題 ▶`:'下一題 ▶';$('next').hidden=false;$('next').focus();
}
function next(){const r=rounds[active];if(!r?.locked||!r.current||$('next').hidden||$('game').hidden)return;$('next').hidden=true;r.next();if(rounds.every(x=>x.index>=x.deck.length)){finish();return;}active=(active+1)%rounds.length;if(rounds[active].index>=rounds[active].deck.length)active=(active+1)%rounds.length;renderQuestion();}
function foldReview(){
 const chips=$('result-details').querySelector('.review-chips');
 if(!chips)return;
 const box=document.createElement('details'),summary=document.createElement('summary');
 box.className='recap-fold recap-review';
 summary.textContent='再聽錯題 · '+chips.childElementCount+' 題';
 chips.before(box);
 box.append(summary,chips);
}
function finish(){stopPracticeReview();practiceBattle.reset();clearCharacters($('player-turn'));promptPlayer.stop();teamUI.stop();screen('result');let html='';const results=[];
 rounds.forEach((r,i)=>{const correct=r.deck.length-r.mistakes;html+=`<h2>${safe(seats[i])} 號${r.mistakes===0?' · 全部答對！':''}</h2><div class="metrics"><div><strong>${correct}<small> / ${r.deck.length}</small></strong><span>第一次就答對</span></div><div><strong>${r.mistakes}</strong><span>需要再練習</span></div></div>`;const weak=[...new Set(r.rows.filter(x=>!x.firstCorrect).map(x=>x.target))];if(weak.length)html+='<p class="small">這幾個聲音，再當一次好朋友</p><div class="review-chips">'+weak.map(x=>`<button class="review-chip" data-review="${safe(x)}">${safe(x)} ♪</button>`).join('')+'</div>';
  if(r.coach){results.push({mode,total:r.deck.length,mistakes:r.mistakes,results:r.rows});return;}
  const progress=read('zhuyin.progress.v2',{});progress[seats[i]]??={};progress[seats[i]][mode]=Math.max(progress[seats[i]][mode]||0,correct);write('zhuyin.progress.v2',progress);const key=`zhuyin.attempt.${seats[i]}`,attempt=read(key,0)+1;write(key,attempt);results.push({roundId:r.encounterId,monsterBattle:1,seat:seats[i],attempt,total:r.deck.length,mistakes:r.mistakes,mode,seconds:Math.round((Date.now()-r.started)/1000),results:r.rows});});
 if(duo){const a=-rounds[0].mistakes,b=-rounds[1].mistakes;html+=`<p>${a===b?'兩隊平手，一起完成探險！':`${safe(seats[a>b?0:1])} 號得到較多星星，兩位都完成了探險！`}</p>`;}
 $('result-details').innerHTML=html;
 const compact=!duo&&!rounds[0]?.coach;
 const panel=$('result-details').closest('.result-card');
 panel.classList.remove('round-outcome-panel');
 panel.classList.toggle('practice-recap',compact);
 if(compact)foldReview();
 const headings=$('result-details').querySelectorAll('h2');
 rounds.forEach((r,i)=>{const original=r.rows.filter(row=>!row.tutorReviewOf&&!row.tutorSpacer);const host=document.createElement('div');headings[i].after(host);showRoundOutcome(host,original.filter(row=>row.firstCorrect).length,original.length,r.encounterId,profiles.identity(seats[i]).character?.id,r.monsterId);});
 document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>{
  const group=b.closest('.review-chips');
  let message=group.querySelector('.review-notice');
  if(!message){
   message=document.createElement('span');message.className='review-notice';
   message.setAttribute('role','status');group.append(message);
  }
  const q=currentPool.find(x=>(x.displayLabel||x.label)===b.dataset.review);
  if(!q){message.textContent='找不到這題的聲音。';return;}
  message.textContent='';promptPlayer.stop();audio.src=audioSource(q.audio);
  promptPlayer.play().catch(()=>{message.textContent='複習聲音無法播放，請再點一次。';});
 });
 if(duo){const competition={kind:'turn',seats:[...seats],rounds:results.map(({total,mistakes,results})=>({total,mistakes,results}))};results.forEach(r=>r.competition=competition);}
 if(rounds[0]?.coach){
  $('save-status').textContent='';$('retry-save').hidden=true;
  rounds[0].coach.finish({stage:mode,round:rounds[0].encounterId,stars:practiceStars(results[0]),rows:results[0].results},home);
  return;
 }
 persistResults(results);
}
function persistResults(results){
 const awards=rewards.credit(results);if(demo)for(const result of results){if(result.monsterBattle===1){const award=awards.find(a=>a.seat===result.seat);if(award)Object.assign(award,creditDemoMonster(result.seat,result.roundId,result.mistakes===0,result.mode));}}
 if(awards?.length){const rewardLine=document.createElement('div');rewardLine.className='round-awards';rewardLine.innerHTML=awards.map(a=>`<p>🔢 ${safe(a.seat)}　⭐ +${a.stars}　${safe(dailyAwardMessage(a))}</p>`).join('');$('result-details').append(rewardLine);for(const a of awards){showAwardActor(rewardLine,a);const result=results.find(r=>r.seat===a.seat)||results[0];celebrateReward('star',a.stars,result.roundId+':'+a.seat,{anchor:rewardLine,recipient:awards.length>1?a.seat:null});}}
 if(demo){if(!duo&&results.length===1&&results[0].kind!=='race')document.dispatchEvent(new CustomEvent('guide-practice-complete',{detail:{stage:results[0].mode,round:results[0].roundId,stars:awards?.[0]?.stars}}));$('save-status').textContent='這是老師試玩，沒有傳送學生成績。';$('retry-save').hidden=true;return;}
 latestIds=results.map(x=>x.roundId);const stored=outbox.append(results);$('save-status').textContent=stored?'正在確認老師是否收到紀錄…':'此裝置無法暫存，請保持頁面開啟，等待確認傳送。';flushPending();
}
function showAwardActor(root,award){
 const group=document.createElement('div');
 group.className='round-reward-scene';
 const character=profiles.identity(award.seat).character;
 function render(){
  showMonsterReward(group,award);
  const scene=awardCharacter(group,character,award.stars);
  if(scene){
   const label=document.createElement('span');
   label.className='award-seat';label.textContent=award.seat+' 號';
   scene.prepend(label);
  }
 }
 if(!duo&&$('result-details').closest('.practice-recap')){
  const monster=MONSTERS.find(c=>c.id===award.monsterId);
  if(!monster&&!(award.stars>0))return;
  const box=document.createElement('details'),title=document.createElement('summary');
  box.className='recap-fold recap-reward';
  title.textContent=monster?(award.monsterUnlocked?'收服成功！':'查看卡片 · ')+monster.name:'查看獎勵';
  box.append(title,group);root.append(box);
  // A second set of rigs and the large card art are needed only on demand.
  box.addEventListener('toggle',()=>{
   if(box.open&&box.isConnected&&!group.childElementCount)render();
  });
 }else{root.append(group);render();}
}
async function send(payload){const status=await auth.request(payload);if(status.saved!==true)throw new Error(status.error||'unconfirmed');farmProgress.confirmed(payload);if(!$('result').hidden&&latestIds.includes(payload.roundId)&&Array.isArray(status.awards)&&!document.getElementById('award-'+payload.roundId)){const line=document.createElement('div');line.id='award-'+payload.roundId;line.className='round-awards';for(const award of status.awards){const p=document.createElement('p');p.textContent=(duo?`🔢 ${award.seat}　`:'')+`⭐ +${award.stars}　${dailyAwardMessage(award)}`;line.append(p);showAwardActor(line,award);}$('result-details').append(line);
 for(const a of status.awards)celebrateReward('star',a.stars,payload.roundId+':'+a.seat,{anchor:line,recipient:status.awards.length>1?a.seat:null});}}
// Keep the retry action available for this learner after leaving a round.
function showPendingPractice(){
 const retry=$('home-retry-practice'),seat=$('seat').value;
 retry.hidden=demo||!seat||!auth.verified(seat)||!outbox.snapshot().some(row=>row.seat===seat);
 retry.disabled=saving;
}
$('home-retry-practice').onclick=async()=>{
 if(saving||demo)return;
 const seat=$('seat').value;
 if(!seat||!auth.verified(seat))return;
 await flushPending();
 if($('seat').value===seat&&auth.verified(seat)&&!$('home').hidden){
  $('home-message').textContent=$('home-retry-practice').hidden?'練習紀錄已送出。':'還沒有送出，請等網路恢復再試。';
 }
};
window.addEventListener('student-session-change',showPendingPractice);
async function flushPending(){
 if(saving||demo||!config?.verifiedWrites)return;
 const canSend=p=>auth.verified(p.seat)&&(!p.competition||p.competition.seats?.every(seat=>auth.verified(seat)));
 const rows=outbox.snapshot(),batch=rows.filter(canSend);
 if(!batch.length){
  showPendingPractice();
  if(rows.some(p=>latestIds.includes(p.roundId))){
   $('save-status').textContent='登入已逾時，請重新登入原來的學號，再儲存這次成績。';
   $('retry-save').hidden=false;
  }
  return;
 }
 saving=true;$('retry-save').disabled=true;$('home-retry-practice').disabled=true;
 const attempted=new Set();
 try{
  for(const payload of batch){
   attempted.add(payload.roundId);
   try{await send(payload);outbox.acknowledge(payload.roundId);}
   catch{/* Keep failed rounds and try the others. */}
  }
 }finally{
  saving=false;$('retry-save').disabled=false;
  const stored=outbox.persist(),pending=outbox.snapshot();
  showPendingPractice();
  const outstanding=pending.some(x=>latestIds.includes(x.roundId));
  if(latestIds.length){
   $('retry-save').hidden=!outstanding;
   $('save-status').textContent=outstanding?(stored?'紀錄已暫存在這台裝置，尚未確認存入後台。':'此裝置無法暫存，請勿關閉頁面。')+'請保持連線並重新傳送。':'老師已收到這次的完整紀錄！';
  }
  void rewards.refresh();
  if(pending.some(x=>canSend(x)&&!attempted.has(x.roundId)))void flushPending();
 }
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode));
function selectStyle(style){playStyle=style;duo=style!=='solo';for(const id of ['solo','duo','race']){const selected=id===(style==='turn'?'duo':style);$(id).classList.toggle('selected',selected);$(id).setAttribute('aria-pressed',String(selected));}$('partner-label').hidden=!duo||!demo;teamUI.setStyle(style);if(config)refreshHome();if(demo&&style!=='solo'&&$('partner').value&&!auth.verified($('partner').value))$('partner').onchange();}
async function enterOnlineBattle(style){
 pendingStart=null;
 if(demo){selectStyle(style);return;}
 voiceHelp.stop();stopPracticeReview();promptPlayer.stop();
 if(!await auth.ensure($('seat').value))return;
 auth.setPrimary($('seat').value);
 location.href=classUrl('online.html?mode='+encodeURIComponent(style));
}
$('solo').onclick=()=>selectStyle('solo');$('duo').onclick=()=>enterOnlineBattle('turn');$('race').onclick=()=>enterOnlineBattle('race');
const selectedIdentities={seat:'',partner:''};
for(const id of ['seat','partner'])$(id).onchange=async()=>{pendingStart=null;const seat=$(id).value;
 if(id==='partner'&&seat&&seat===$('seat').value){$('partner').value='';$('home-message').textContent='請選另一位小朋友的座號，不能和自己一樣喔。';return;}
 if(id==='seat'){clearGuide();auth.forgetAll();profiles.clearSeat(selectedIdentities.partner);$('partner').value='';selectedIdentities.partner='';}else{auth.forget(selectedIdentities[id]);auth.forget(seat);}
 profiles.clearSeat(selectedIdentities[id]);profiles.clearSeat(seat);selectedIdentities[id]=seat;
 if(seat&&!await auth.ensure(seat))$(id).value='';else if(id==='seat')auth.setPrimary(seat);
 await Promise.all([rewards.refresh(),profiles.refresh()]);if(config)refreshHome();renderIdentity();if(!demo)flushPending();};
$('listen').onclick=play;$('check-spelling').onclick=()=>answer((selected.initial||'')+(selected.final||''));$('next').onclick=next;$('reload').onclick=load;$('demo-basic').onclick=()=>demoConfig(false);$('demo-expanded').onclick=()=>demoConfig(true);$('again').onclick=()=>start(mode);$('retry-save').onclick=async()=>{
 if(saving||demo)return;
 const row=outbox.snapshot().find(p=>latestIds.includes(p.roundId));
 if(row&&!auth.verified(row.seat)){
  if($('seat').value!==row.seat||!await auth.ensure(row.seat)){
   $('save-status').textContent='請用原來的學號登入，再按重新傳送。';
   return;
  }
  auth.setPrimary(row.seat);
 }
 await flushPending();
};
function home(){pendingStart=null;if(new URLSearchParams(location.search).get('from')==='daily'){location.href=classUrl('daily.html');return;}stopPracticeReview();practiceBattle.reset();clearCharacters($('player-turn'));clearCharacters($('result-details'));session++;tutor.close();promptPlayer.stop();teamUI.stop();screen('home');if(config)refreshHome();guide?.home();}
$('back-home').onclick=home;$('leave').onclick=()=>{$('leave-dialog').showModal();};$('stay').onclick=()=>$('leave-dialog').close();$('confirm-leave').onclick=()=>{$('leave-dialog').close();home();};
// Home is an in-app action, not a document reload that discards the current round/session.
document.querySelector('.brand').onclick=e=>{e.preventDefault();if(!$('game').hidden||!$('race-game').hidden)$('leave-dialog').showModal();else home();};
const changeStudent=document.createElement('button');changeStudent.id='change-student';changeStudent.type='button';changeStudent.textContent='🔄 換人登入';changeStudent.hidden=true;$('seat').parentElement.after(changeStudent);
loginGate=setupStudentLoginGate({auth,getSeat:()=>$('seat').value,getSeats:()=>config?.seats||[],selectSeat:async seat=>{$('seat').value=seat;await $('seat').onchange();},onRetry:load,onHome:home});
if(!demo&&currentClass==='main'&&document.documentElement.hasAttribute('data-arrival')){
 void import('./island-intro.js?v=20261231-lobby1')
  .then(({arrive})=>arrive({signed:()=>!!auth.currentSeat(),login:()=>loginGate.open()}))
  .catch(()=>document.documentElement.removeAttribute('data-arrival'));
}
changeStudent.onclick=()=>{clearGuide();auth.forgetAll();for(const id of ['seat','partner']){profiles.clearSeat(selectedIdentities[id]);selectedIdentities[id]='';$(id).value='';}rewards.refresh();renderIdentity();home();loginGate.open();};
// Even before the lesson finishes loading, a child can always reach the sign-in guide.
document.querySelectorAll('[data-mode]').forEach(b=>b.disabled=false);
document.querySelectorAll('.slot').forEach(b=>{b.onclick=()=>{if(rounds[active].locked||!audioReady)return;delete selected[b.dataset.slot];b.setAttribute('aria-label',b.dataset.slot==='initial'?'聲符位置':'韻符或結合韻位置');if(b.dataset.slot==='final')showSpellingTone(document.querySelector('#spelling .slots'),rounds[active].current);b.classList.remove('filled','blank-choice');b.textContent=b.dataset.slot==='initial'?'聲符':'韻符';$('check-spelling').disabled=true;};b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();try{const item=JSON.parse(e.dataTransfer.getData('text/plain'));if(item.kind===b.dataset.slot)place(item.kind,item.value);}catch{}};});
// Pointer capture makes drag-and-drop work on touch tablets as well as mouse devices.
// One active contact. A drag outside the matching slot must not turn into
// a tap, and "空白" is a caption whose stored spelling is the empty string.
let spellingTouch=null,lastTileRelease=null;
function clickSpellingTile(event){
 const tile=event.currentTarget;
 // Keep keyboard activation and taps on devices without pointer capture.
 if(event.detail&&event.pointerType!=='mouse'&&lastTileRelease?.tile===tile&&
    Math.abs(event.timeStamp-lastTileRelease.at)<600)return;
 place(tile.dataset.kind,tile.dataset.value);
}
$('tiles').addEventListener('pointerdown',e=>{
 const tile=e.target.closest('.tile');
 if(!tile||tile.disabled||e.pointerType==='mouse'||e.isPrimary===false)return;
 lastTileRelease=null;
 try{tile.setPointerCapture(e.pointerId);}catch{return;}
 e.preventDefault();
 spellingTouch={tile,id:e.pointerId,x:e.clientX,y:e.clientY};
});
$('tiles').addEventListener('pointerup',e=>{
 if(!spellingTouch||e.pointerId!==spellingTouch.id)return;
 const {tile,x,y}=spellingTouch;spellingTouch=null;
 lastTileRelease={tile,at:e.timeStamp};
 if(tile.hasPointerCapture(e.pointerId))tile.releasePointerCapture(e.pointerId);
 if(!tile.isConnected||tile.disabled)return;
 const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
 if(slot?.dataset.slot===tile.dataset.kind||Math.hypot(e.clientX-x,e.clientY-y)<12){
  place(tile.dataset.kind,tile.dataset.value);
 }
});
for(const type of ['lostpointercapture','pointercancel']){
 $('tiles').addEventListener(type,e=>{if(e.pointerId===spellingTouch?.id)spellingTouch=null;});
}
window.addEventListener('online',flushPending);window.addEventListener('beforeunload',e=>{if(!demo&&outbox.snapshot().some(p=>latestIds.includes(p.roundId))){e.preventDefault();e.returnValue='';}});mountFarmReturn();load();
import {beginIslandFarmRound,practiceFarmProgress,mountFarmReturn,resumeFarmLesson} from './farm-learning.bundle.js?v=20261220-health1';
