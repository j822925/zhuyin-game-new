import {createPracticeOutbox} from './practice-outbox.js?v=20261220-health1';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {lessonZhuyin} from './pronunciation-context.js?v=20261217-polyphone2';
import {createQuestionReport} from './question-report.js?v=20261011-reports2';
import {createReadingFarm,renderReadingFarm} from './reading-farm.bundle.js?v=20261220-health1';
import {createReadingBattle} from './reading-battle.js?v=20261127-defeat1';
import {startDemoMonster,creditDemoMonster} from './monster-cards-ui.js?v=20261123-starenvoys1';
import {readingPool,readingLessonDeck,readingTaughtSymbols} from './reading-lesson.js?v=20261217-polyphone2';
import './asset-cache.js?v=20261220-health1';
import {readingStars,readingAttemptDecision,READING_WORDS} from './reading-core.js?v=20261024-retire1';
import {dailyAwardMessage} from './learning-rewards.js?v=20261007-ipad1';
import {createReadingSpeech,supportsReadingAudioTrack} from './reading-speech.js?v=20261220-health1';
import {readSpeechAutoFinish,saveSpeechAutoFinish,speechDiagnostic,readReadingInputMode,saveReadingInputMode} from './reading-speech-mode.js?v=20261030-keyboard1';
import {createKeyboardReadingInput} from './reading-keyboard-input.js?v=20261030-keyboard1';
import {mountDictationTrial} from './reading-dictation-trial.js?v=20261029-dictation1';
import {createMicCheck,clearMicPlayback} from './reading-mic-check.js?v=20261220-health1';
import {createMicPreference} from './reading-mic-preference.js?v=20260928-all1';
import {classStorageKey,classUrl} from './class-context.js?v=20261023-exam1';
import {createApiClient} from './api-client.js?v=20261220-health1';
import {createStudentAuth} from './student-auth.js?v=20261220-health1';
const $=id=>document.getElementById(id),demo=new URLSearchParams(location.search).get('demo')==='1';
const localPreview=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const guidedPreview=demo&&location.pathname.endsWith('/new-player.html')&&document.body.dataset.guideStage==='reading';
const allowMicCheck=!demo||localPreview||guidedPreview;
const client=createApiClient('https://zhuyin-api.j822925.workers.dev/api');
let config,eligibleWords=[],lessonReady=false,seat='',deck=[],rows=[],started=0,questionStarted=0,locked=false,currentPayload=null,saving=false,starting=false,micBusy=false;
const profileClient=createApiClient('https://zhuyin-api.j822925.workers.dev/api',{timeoutMs:5000});
const auth=createStudentAuth({demo,getConfig:()=>config,post:d=>(d.kind==='profile'?profileClient:client).post(d)});
const farmProgress=practiceFarmProgress(auth,demo);
let farmStorage;try{farmStorage=localStorage;}catch{}
const readingFarm=createReadingFarm({href:location.href,storage:farmStorage,request:p=>auth.request(p)});
const questionReport=createQuestionReport({parent:document.querySelector('.reading-question'),demo,request:p=>auth.request(p),getQuestion:()=>{const q=deck[locked?rows.length-1:rows.length];return q?{seat,mode:'reading',questionId:q.id}:null;}});
const readingBattle=createReadingBattle({play:$('play'),result:$('result')});let readingRoundId='';
const Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
const supported=globalThis.isSecureContext&&!!Recognition;
const sharedMicrophone=supportsReadingAudioTrack(navigator);
const storageKey=classStorageKey('zhuyin.reading.pending.v1');
const outbox=createPracticeOutbox(
 ()=>{try{return JSON.parse(localStorage.getItem(storageKey)||'[]');}catch{return [];}},
 rows=>{try{localStorage.setItem(storageKey,JSON.stringify(rows));return true;}catch{return false;}}
);
function show(id){$('home-link').hidden=appleMobile&&id==='result';$('return-guide').hidden=true;if(id==='play')$('reading-farm-result')?.remove();document.body.classList.toggle('reading-battle-active',id==='play');for(const name of ['intro','play','result'])$(name).hidden=name!==id;window.scrollTo(0,0);}
for(const link of document.querySelectorAll('#home-link,a.home'))link.href=classUrl(demo?'./?demo=1':'./');
const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let autoFinish=appleMobile&&readSpeechAutoFinish(),inputMode=readReadingInputMode();
function modeLabel(){return autoFinish?'↩️ 改回按送出':'🔄 試用相容錄音';}
$('speech-mode-settings').hidden=!appleMobile||inputMode==='keyboard';
$('speech-mode').textContent=modeLabel();
$('speech-mode').setAttribute('aria-pressed',String(autoFinish));
const standalone=appleMobile&&(navigator.standalone===true||globalThis.matchMedia?.('(display-mode: standalone)').matches);
const browserReadingUrl=classUrl('reading.html?v=20261021-farm1&speech=native'+(readingFarm.active?'&farmLesson=reading':''));
for(const link of document.querySelectorAll('[data-reading-browser]'))link.href=browserReadingUrl;
$('standalone-help').hidden=true;
$('desktop-return').hidden=appleMobile;
const errors={
 'not-allowed':'請允許這個網站使用麥克風與語音辨識，再試一次。',
 'no-result':'瀏覽器尚未回傳辨識文字，這次不計分，請再試一次。',
 'aborted':'辨識中止，這題不計分。請找老師查看「給大人」。',
 'permission-denied':'請允許這個網站使用麥克風，再點一下錄音。',
 'permission-timeout':'等待麥克風權限逾時，這次不計分，請再試一次。',
 'record-error':'麥克風未能錄音，請檢查權限或選擇的麥克風。這次不計分。',
 'record-timeout':'錄音沒有完成，這次不計分，請重新錄音。',
 'silence':'錄音太小聲或沒有足夠聲音，這次不計分。請靠近麥克風再讀一次。',
 'too-short':'錄音太短，這次不計分。請讀完整個詞語後再送出。',
 'too-long':'錄音超過時間，這次不計分，請重新讀一次詞語。',
 'no-speech':'沒有辨識到完整詞語，這次不計分，請重新讀一次。',
 'authentication_required':'登入已到期，這題不計分。請按「先休息」返回，再登入開始。',
 'timeout':'等候結束仍未收到完整辨識結果，這題不計分。請找老師查看「給大人」。',
 'network':'網路連線失敗，這次不計分，請確認網路後再試。'
};
const speechOptions={
 onInput(label){$('speech-device').textContent='朗讀收音：'+label;},
 onState(state){
  if(state==='starting'){$('speech-help').hidden=true;$('speech-device').textContent='正在開啟選擇的麥克風…';}
  $('tap-record').dataset.state=state;
  $('tap-record').disabled=locked||micBusy||['starting','processing'].includes(state)||(autoFinish&&state!=='idle');
  $('speech-mode').disabled=state!=='idle';
  $('tap-record').textContent=state==='idle'?'🎙️ 開始錄音':state==='starting'?'準備麥克風…':state==='processing'?'正在辨識…':autoFinish?'👂 正在聽':'✅ 讀完了，送出';
  $('speech-status').textContent=({starting:'🎙️ 準備中…',listening:'👂 正在聽',hearing:'👂 正在聽',processing:'⏳ 等一下',idle:'點一下，開始讀'})[state];
  if(autoFinish&&['listening','hearing'].includes(state))$('speech-status').textContent='🗣️ 讀完整個詞語，停一下';
 },
 onResult:answer,
 onError(code,details){$('speech-status').textContent=errors[code]||'這次無法完成辨識，不計分，請重新錄音。';$('speech-help').hidden=false;$('speech-diagnostic').textContent=speechDiagnostic(code,details);}
};
const speech=supported?createReadingSpeech({...speechOptions,Recognition,continuous:appleMobile,finalGraceMs:appleMobile?1200:0,stopDelayMs:appleMobile?350:0,getAudioStream:sharedMicrophone?deviceId=>navigator.mediaDevices.getUserMedia({audio:deviceId?{deviceId:{exact:deviceId}}:true}):undefined}):null;
function press(){if(inputMode==='keyboard'||locked||micBusy||$('play').hidden||!speech)return;clearClip();speech.start({deviceId:allowMicCheck?$('mic-device').value:'',autoFinish});}
$('speech-mode').onclick=()=>{if(speech?.busy||micBusy)return;autoFinish=!autoFinish;const saved=saveSpeechAutoFinish(autoFinish);$('speech-mode').textContent=modeLabel();$('speech-mode').setAttribute('aria-pressed',String(autoFinish));$('speech-status').textContent=autoFinish?'🎙️ 點一下，讀完後停一下':'🎙️ 點一下，讀完再送出';$('speech-mode-note').textContent=saved?'這台裝置已記住設定。相容模式仍在試用，可隨時改回。':'此頁已切換；瀏覽器無法記住設定，重開後需再選一次。';};
$('tap-record').onclick=()=>{if(locked||micBusy)return;speech?.busy?speech.release():press();};
let micCheck,clipUrl='';
function clearClip(){clearMicPlayback($('mic-playback'),clipUrl);clipUrl='';}
function cancel(){speech?.cancel();micCheck?.cancel();clearClip();keyboard.reset();readingBattle.reset();}
const keyboard=createKeyboardReadingInput($('keyboard-reading'),text=>{if(inputMode==='keyboard'&&!micBusy)answer(text);});
function syncInputMode(){
 for(const id of ['input-mode','input-mode-intro']){$(id).value=inputMode;$(id).disabled=starting;}
 keyboard.setVisible(inputMode==='keyboard'&&!locked);keyboard.setEnabled(!locked&&!micBusy&&!$('play').hidden);
 $('tap-record').hidden=inputMode==='keyboard'||locked;$('tap-record').disabled=locked||micBusy||!supported;
 $('speech-mode-settings').hidden=!appleMobile||inputMode==='keyboard';
}
function changeInputMode(event){
 if(starting)return;
 speech?.cancel();micCheck?.cancel();clearClip();keyboard.reset();
 inputMode=event.target.value==='keyboard'?'keyboard':'speech';const saved=saveReadingInputMode(inputMode);syncInputMode();
 $('speech-help').hidden=true;
 $('speech-status').textContent=locked?'':inputMode==='keyboard'?'':'🎙️ 點一下，開始讀';
 const note=saved?'已記住這台裝置的選擇。':'此頁已切換，重開後需要再選一次。';
 $('input-mode-note').textContent=note;$('input-mode-intro-note').textContent=note;
 if(!$('intro').hidden&&!lessonReady)load();
}
$('input-mode').onchange=changeInputMode;$('input-mode-intro').onchange=changeInputMode;syncInputMode();
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
window.addEventListener('pagehide',cancel);
// Permission prompts may blur the window. Only leaving/hiding the page cancels.
$('mic-check').hidden=!(demo&&localPreview);
if(allowMicCheck){
 $('mic-routing-note').textContent=sharedMicrophone?'上方朗讀與下方回放檢查都使用這個選單選擇的麥克風。':'iPad／Safari 朗讀每次都使用系統預設麥克風，不必在這裡重選。此選單只設定回放檢查，無法更改朗讀收音或麥克風權限。iPad 請用 Safari，並保持 Siri／聽寫可用。';
 const preference=createMicPreference();
 function showPreference(){
  const choice=preference.choice,scope=sharedMicrophone?'朗讀與回放':'回放檢查';
  $('mic-preference-note').textContent=!choice?`選擇後會自動記住這台裝置、這個瀏覽器的${scope}麥克風。`:preference.saved?`已記住${scope}麥克風：${choice.label||'所選麥克風'}。下次進來會自動選回來。`:`這次已選用${scope}麥克風，但瀏覽器無法儲存設定，下次可能需要重新選擇。`;
 }
 const remembered=preference.choice;
 if(remembered?.deviceId){$('mic-device').append(new Option(remembered.label||'已記住的麥克風',remembered.deviceId));$('mic-device').value=remembered.deviceId;}
 showPreference();
 let deviceRefresh=0;
 async function refreshMicrophones(){
  const request=++deviceRefresh;
  try{
   const inputs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');
   if(request!==deviceRefresh)return;
   const selected=$('mic-device').value,options=[new Option('瀏覽器預設麥克風','')];
   for(const [i,d] of inputs.entries())if(d.deviceId)options.push(new Option(d.label||`麥克風 ${i+1}（允許權限後顯示名稱）`,d.deviceId));
   const missing=selected&&!inputs.some(d=>d.deviceId===selected);
   if(missing)options.push(new Option(`${preference.choice?.label||'已選擇的麥克風'}（暫時找不到）`,selected));
   $('mic-device').replaceChildren(...options);$('mic-device').value=selected;
   $('mic-device-note').textContent=missing?'暫時找不到已選擇的麥克風。請確認已連接、允許麥克風後更新清單；必要時重新選擇。系統會保留原本的選擇。':inputs.some(d=>d.label)?'筆電請選 Microphone Array／內建麥克風。Steam Streaming 是虛擬裝置。':'若清單沒有裝置名稱，請先按一次測試並允許麥克風，再選擇裝置重錄。';
  }catch{$('mic-device-note').textContent='無法讀取麥克風清單，請檢查這個網站的麥克風權限。';}
 }
 const messages={permission:'請允許麥克風；允許後會錄四秒。',recording:'正在錄四秒：請說「一、二、三，測試」。',ready:'錄好了，請按下方播放。若仍無聲，請確認上方實際收音裝置，再選 Microphone Array 重錄；也請確認播放音量沒有靜音。',idle:'檢查已取消。',denied:'麥克風權限被拒絕，請在網址列的網站權限允許麥克風。',missing:'找不到選擇的麥克風，請更新清單並重新選擇。',error:'無法錄音，請確認麥克風沒有被其他程式獨占。',empty:'錄音沒有收到資料，請檢查電腦選用的輸入裝置。','permission-timeout':'等待麥克風權限逾時，可以再按一次測試。'};
 micCheck=createMicCheck({getUserMedia:constraints=>navigator.mediaDevices.getUserMedia(constraints),Recorder:globalThis.MediaRecorder,onStream(stream){
  const track=stream.getAudioTracks()[0];$('mic-active-device').textContent=`這次收音裝置：${track?.label||'瀏覽器未提供名稱'}`;refreshMicrophones();
 },onState(state){
  micBusy=['permission','recording'].includes(state);$('mic-test').disabled=micBusy;$('mic-cancel').hidden=!micBusy;$('mic-device').disabled=micBusy;$('mic-refresh').disabled=micBusy;
  $('tap-record').disabled=locked||micBusy||!supported;keyboard.setEnabled(!locked&&!micBusy&&!$('play').hidden);
  $('mic-status').textContent=messages[state];
 },onClip(blob){clearClip();clipUrl=URL.createObjectURL(blob);$('mic-playback').src=clipUrl;$('mic-playback').hidden=false;}});
 $('mic-test').onclick=()=>{speech?.cancel();keyboard.reset();clearClip();$('mic-active-device').textContent='正在開啟選擇的麥克風…';micCheck.start({deviceId:$('mic-device').value});};$('mic-cancel').onclick=()=>micCheck.cancel();
 $('mic-device').onchange=()=>{clearClip();const select=$('mic-device');preference.select(select.value,select.selectedOptions[0]?.textContent||'所選麥克風');showPreference();$('mic-active-device').textContent='已選擇新裝置，請按測試重新錄音。';refreshMicrophones();};
 $('mic-refresh').onclick=refreshMicrophones;
 navigator.mediaDevices?.addEventListener?.('devicechange',refreshMicrophones);
 if(navigator.mediaDevices?.enumerateDevices)refreshMicrophones();
 if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder){$('mic-test').disabled=true;$('mic-status').textContent='這個瀏覽器無法進行麥克風回放檢查，請改用 Chrome。';}
}
function renderQuestion(){
 $('speech-help').hidden=true;
 cancel();locked=false;$('tap-record').hidden=false;$('tap-record').disabled=false;$('tap-record').textContent='🎙️ 開始錄音';$('tap-record').dataset.state='idle';
 questionReport.refresh();$('feedback').textContent='';$('next').hidden=true;$('speech-status').textContent='點一下，開始讀';
 $('progress').textContent=`第 ${rows.length+1} / 5 題`;$('dots').replaceChildren();
 for(let i=0;i<5;i++){const dot=document.createElement('span');dot.className='dot '+(i===rows.length?'current':i<rows.length?rows[i].firstCorrect?'correct':'wrong':'');$('dots').append(dot);}
 const word=deck[rows.length];$('word').replaceChildren();
 for(const value of lessonZhuyin(word).split(' ')){const group=document.createElement('span');group.className='syllable';group.setAttribute('aria-label',value);const tone=value.match(/[ˊˇˋ˙]/)?.[0]||'';for(const symbol of value.replace(/[ˊˇˋ˙]/g,'')){const s=document.createElement('span');s.textContent=symbol;group.append(s);}if(tone){const t=document.createElement('span');t.className='tone'+(tone==='˙'?' neutral':'');t.textContent=tone;group.append(t);}$('word').append(group);}
 questionStarted=Date.now();syncInputMode();if(inputMode==='keyboard')$('speech-status').textContent='';
}
function answer(text){
 if(locked||$('play').hidden)return;const word=deck[rows.length],decision=readingAttemptDecision(word,text);
 if(decision==='retry'){
  $('feedback').textContent='沒聽清楚，再讀一次（不扣分）';
  $('speech-status').textContent=inputMode==='keyboard'?'⌨️ 再試一次':'🎙️ 再試一次';
  $('tap-record').disabled=false;$('next').hidden=true;return;
 }
 locked=true;keyboard.setEnabled(false);keyboard.setVisible(false);const correct=decision==='correct';rows.push({wordId:word.id,target:word.zhuyin,firstCorrect:correct,seconds:Math.round((Date.now()-questionStarted)/1000)});
 $('tap-record').disabled=true;$('tap-record').hidden=true;$('feedback').textContent=correct?'⭐ 讀對了！':`再練習「${word.word}」`;
 $('speech-status').textContent='';
 readingBattle.answer(correct,rows.length,rows.every(r=>r.firstCorrect));
 $('next').textContent=rows.length===5?'看看我的星星 →':'下一題 →';$('next').hidden=false;
}
async function refreshLesson(){
 lessonReady=false;
 const latest=guidedPreview?await import('./core.js?v=20261009-accounts1').then(({BASE,COMPOUNDS})=>({symbols:BASE,compounds:COMPOUNDS,seats:[],readingWrites:true})):await client.get({api:'config'});
 if(!Array.isArray(latest.symbols)||!Array.isArray(latest.compounds)||!Array.isArray(latest.seats)||typeof latest.readingWrites!=='boolean')throw Error('invalid_lesson');
 config=demo?{...latest,seats:['01']}:latest;
 eligibleWords=readingPool(config);lessonReady=true;
 const taught=readingTaughtSymbols(config);
 $('lesson-symbols').textContent=taught.length?'老師已勾選：'+taught.join('、'):'老師目前尚未勾選注音。';
 $('lesson-status').textContent=eligibleWords.length>=5?`依老師勾選的注音，可出 ${eligibleWords.length} 題。這回合只從符合範圍的詞語抽五題。`:`符合範圍的詞語只有 ${eligibleWords.length} 題，不足五題，這回合改從全部題庫隨機抽五題。`;
 $('reload').hidden=true;
 return config.readingWrites===true;
}
async function start(){
 if(starting||(!supported&&inputMode!=='keyboard')||(demo&&!localPreview&&!guidedPreview))return;starting=true;$('seat').disabled=true;$('start').disabled=true;$('reload').disabled=true;
 try{
  $('home-message').textContent='正在確認老師最新勾選的注音…';
  if(!await refreshLesson()){$('home-message').textContent='第四關目前尚未開放。請等待老師通知。';return;}
  seat=$('seat').value;if(!seat){$('home-message').textContent='請先選擇你的座號。';return;}
  if(!demo){if(!await auth.ensure(seat)){$('home-message').textContent='請先完成登入，再開始朗讀。';return;}auth.setPrimary(seat);}
  $('home-message').textContent='正在準備朗讀夥伴與反派…';
  readingRoundId=crypto.randomUUID();
  const farmRound={roundId:readingRoundId,mode:'reading',seat};
  if(readingFarm.active){
   $('home-message').textContent='🌱 正在連結你的農場…';
   try{await readingFarm.begin(farmRound);}catch{ $('home-message').textContent='🌱 尚未連結農場。請確認萵苣已澆水、農場已保存，並使用同一班級與學號；再按開始重試。';return; }
  }else beginIslandFarmRound(farmRound,{demo,verified:!demo&&auth.verified(seat)});
  const [profile,encounter]=await Promise.all([
   demo?Promise.resolve({avatar:'rabbit'}):auth.request({kind:'profile',seat}).catch(()=>null),
   demo?Promise.resolve(startDemoMonster(seat,readingRoundId,'reading')):auth.request({kind:'monster-start',monsterCatalog:'20261004-villains1',mode:'reading',seat,encounter:readingRoundId})
  ]);
  if(!encounter?.monsterId||encounter.error)throw Error('encounter_unavailable');
  readingBattle.begin(profile,encounter);
  currentPayload=null;deck=readingLessonDeck(eligibleWords);rows=[];started=Date.now();$('round-scope').textContent=eligibleWords.length>=5?'本回合：老師已勾選的注音範圍。':'符合詞語不足五題，本回合從全部題庫出題。';show('play');renderQuestion();
 }catch{lessonReady=false;$('lesson-status').textContent='尚未取得最新的注音設定。';$('home-message').textContent='還沒連上老師的任務，請確認網路後按「再試一次」。';$('reload').hidden=false;}
 finally{starting=false;syncInputMode();$('seat').disabled=false;$('start').disabled=!lessonReady||config?.readingWrites!==true;$('reload').disabled=false;}
}
function finish(){
 cancel();show('result');readingBattle.result(0);const correct=rows.filter(r=>r.firstCorrect).length,stars=readingStars(correct);readingBattle.outcome(correct,readingRoundId);
 $('score').textContent=`通過 ${correct} / 5 題`;$('stars').textContent=demo?(stars?'⭐'.repeat(stars):'再接再厲'):'星星正在確認…';
 $('review').replaceChildren();for(const row of rows){const word=READING_WORDS.find(w=>w.id===row.wordId),p=document.createElement('p');p.textContent=`${row.firstCorrect?'✓':'再練練'}　${word.word}　${lessonZhuyin(word)}`;$('review').append(p);}
 if(demo){if(rows.length===5)document.dispatchEvent(new CustomEvent('guide-practice-complete',{detail:{stage:'reading',round:readingRoundId,rows:rows.map(r=>({firstCorrect:r.firstCorrect})),stars}}));$('return-guide').hidden=guidedPreview||!appleMobile;celebrateReward('star',stars,readingRoundId,{anchor:$('stars')});readingBattle.result(stars,creditDemoMonster(seat,readingRoundId,correct===5,'reading'));$('save-status').textContent=`老師試玩：本回合 ${stars} 顆星星，不傳送學生成績。`;$('retry-save').hidden=true;return;}
 currentPayload={kind:'round',mode:'reading',roundId:readingRoundId,monsterBattle:1,seat,total:5,mistakes:5-correct,seconds:Math.round((Date.now()-started)/1000),results:rows,...(readingFarm.active?{farmReading:1}:{})};
 const stored=outbox.append([currentPayload]);$('save-status').textContent=stored?'正在儲存紀錄與星星…':'此裝置無法暫存，請保持頁面開啟，等待儲存完成。';flushPending();
}
async function flushPending(){
 if(saving||demo||!seat)return;
 const owner=seat;
 const batch=outbox.snapshot().filter(p=>p.seat===owner);
 if(!batch.length)return;
 const attempted=new Set();
 saving=true;$('retry-save').disabled=true;
 try{
  if(!await auth.ensure(owner)||seat!==owner)return;
  for(const payload of batch){
   if(seat!==owner)break;
   attempted.add(payload.roundId);
   try{
    const {saved:out,farm:farmResult}=await readingFarm.deliver(payload,p=>auth.request(p));
    if(!farmResult)farmProgress.confirmed(payload);
    if(outbox.acknowledge(payload.roundId))readingFarm.acknowledge(payload);
    if(seat===owner&&payload.roundId===currentPayload?.roundId){
     if(farmResult)renderReadingFarm(farmResult,readingFarm.returnUrl);
     $('return-guide').hidden=!appleMobile;
     const award=out.awards?.[0];
     if(!Number.isInteger(award?.stars)){
      $('stars').textContent='已儲存';$('save-status').textContent='請回學習廣場確認星幣。';continue;
     }
     $('stars').textContent=`⭐ +${award.stars}`;
     $('save-status').textContent=`紀錄已儲存，獲得 ${award.stars} 顆星星！${dailyAwardMessage(award)}`;
     readingBattle.result(award.stars,award);celebrateReward('star',award.stars,payload.roundId,{anchor:$('stars')});
    }
   }catch(error){
    // Keep a failed farm receipt for retry. It must not hold later rounds hostage.
    const stored=outbox.persist();
    const message=error.message==='farm_save_pending'?'朗讀成績已儲存，農場尚未確認。請按「重新儲存紀錄」，成功後再回農場。':
     stored?'紀錄已暫存，星星尚未確認入帳。請重新儲存。':'紀錄尚未儲存，請勿關閉此頁，請重新儲存。';
    if(owner===seat){
     if(payload.roundId===currentPayload?.roundId)$('save-status').textContent=message;
     else $('home-message').textContent=message;
    }
    if(!auth.verified(owner))break;
   }
  }
  if(owner===seat&&!currentPayload&&!hasUnsaved())$('home-message').textContent='之前暫存的朗讀紀錄已儲存。';
 }finally{
  saving=false;$('retry-save').disabled=false;
  const left=outbox.snapshot().filter(p=>p.seat===seat);
  $('retry-save').hidden=!left.length;
  $('recover-pending')?.remove();
  if(left.length&&!currentPayload){
   const b=document.createElement('button');b.id='recover-pending';b.className='secondary';b.textContent='儲存先前的朗讀紀錄';b.onclick=flushPending;$('home-message').after(b);
  }
  if(auth.verified(seat)&&left.some(p=>!attempted.has(p.roundId)))void flushPending();
 }
}
async function load(){
 $('wordbank-count').textContent=`題庫共有 ${READING_WORDS.length.toLocaleString('zh-TW')} 個生活常用兩至三字詞語，每回合隨機抽 5 題。`;
 $('reload').hidden=true;$('reload').disabled=true;$('start').disabled=true;lessonReady=false;
 if(demo&&!guidedPreview){$('home-message').textContent='請從正式遊戲選座號並登入，再開始朗讀。';return;}
 if(!supported&&inputMode!=='keyboard'){$('home-message').textContent=globalThis.isSecureContext?'這個瀏覽器不支援一般錄音辨識，可以在上方選用鍵盤聽寫。':'錄音需要安全連線，請以 HTTPS 遊戲網址開啟。';return;}
 try{await refreshLesson();
 if(!config.readingWrites){$('home-message').textContent='第四關已準備好，目前尚未開放。請等待老師通知。';return;}
 $('mic-check').hidden=false;
 $('seat').replaceChildren(new Option('選擇座號',''));for(const s of config.seats)$('seat').append(new Option(s+' 號',s));
 $('seat').value=demo?'01':auth.currentSeat();seat=$('seat').value;$('seat-label').hidden=demo;farmProgress.restore();
 $('home-message').textContent=demo?'老師試玩，不記錄成績。':'';$('start').disabled=false;
 if(!demo&&seat&&outbox.snapshot().some(p=>p.seat===seat))flushPending();
 }catch{lessonReady=false;$('lesson-status').textContent='尚未取得最新的注音設定。';$('home-message').textContent='還沒連上老師的任務，請確認網路後重試。';$('reload').hidden=false;}
 finally{$('reload').disabled=false;}
}
function leave(){cancel();$('leave-dialog').showModal();}
function home(){cancel();readingBattle.clear();show('intro');currentPayload=null;}
function hasUnsaved(){return outbox.snapshot().some(p=>p.seat===seat);}
window.addEventListener('beforeunload',e=>{if(!$('play').hidden||hasUnsaved()){e.preventDefault();e.returnValue='';}});
document.querySelectorAll('#home-link,a.home').forEach(a=>a.addEventListener('click',e=>{if(!$('play').hidden){e.preventDefault();leave();}}));
window.addEventListener('online',()=>{if(hasUnsaved())flushPending();});
window.addEventListener('pageshow',()=>{if(!$('play').hidden&&!locked&&!micBusy&&!speech?.busy)$('tap-record').disabled=!supported;});
 $('seat').onchange=()=>{seat=$('seat').value;if(seat!==auth.currentSeat())auth.forgetAll();if(outbox.snapshot().some(p=>p.seat===seat))flushPending();};
 $('start').onclick=start;$('reload').onclick=load;$('next').onclick=()=>{if(!locked||$('play').hidden||$('next').hidden)return;rows.length===5?finish():renderQuestion();};
 $('leave').onclick=leave;$('stay').onclick=()=>$('leave-dialog').close();$('confirm-leave').onclick=()=>{$('leave-dialog').close();home();};
 $('again').onclick=()=>{
  if(currentPayload&&!readingFarm.hasScore(currentPayload)&&outbox.snapshot().some(p=>p.roundId===currentPayload.roundId)){
   $('save-status').textContent='請先儲存這次紀錄，再開始下一回合。';return;
  }
  home();start();
 };
 $('retry-save').onclick=flushPending;
mountDictationTrial({trigger:$('dictation-trial'),beforeOpen:cancel});
mountFarmReturn();load();
import {beginIslandFarmRound,practiceFarmProgress,mountFarmReturn} from './farm-learning.bundle.js?v=20261220-health1';
