import {showClock} from './time-question.js?v=lesson1';
import {createPad} from './zhuyin-all.js?v=words2';
import {readExamGroups} from './exam-list.js?v=20261220-health1';
import {createPromptPlayer,withDeadline} from './game-requests.js?v=20261220-health1';
import {createExamClock,canRecoverAnswer} from './exam-clock.js?v=20261220-health1';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {showRoundOutcome} from './round-outcome.js?v=20261127-defeat1';
import {hanziTasks,hanziLaunch} from './hanzi-hub.js?v=20261220-health1';
import {arithmeticTasks,arithmeticLaunch} from './arithmetic-hub.js?v=20261220-health1';
import {offerReadingExamHandoff} from './exam-reading-launch.js?v=20261023-readingexam1';
import {createQuestionReport} from './question-report.js?v=20261011-reports2';
import './asset-cache.js?v=20261220-health1';
import {createToneInput} from './exam-tone-input.js?v=20261023-exam1';
import {classStorageKey,classUrl} from './class-context.js?v=20261023-exam1';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {createApiClient} from './api-client.js?v=20261220-health1';
import {createStudentAuth} from './student-auth.js?v=20261220-health1';
import {createStarCollection} from './star-cards-ui.js?v=20261220-health1';
import {PROFILE_CHARACTERS} from './student-profile.js?v=20261127-defeat1';
import {portrait} from './characters.js?v=20261123-starenvoys1';
import {createExamReview} from './exam-review.js?v=20261220-health1';
import {mountCharacter,reactCharacter,clearCharacters,prepareCharacters,awardCharacter,motionPortrait} from './character-motion.js?v=20261127-defeat1';
import {MONSTERS} from './data/monsters.js?v=20261004-villains1';
import {showMonsterReward} from './monster-cards-ui.js?v=20261123-starenvoys1';
import {createOpponent,createBattle,updateOpponent} from './character-battle.js?v=20261127-defeat1';
const $=id=>document.getElementById(id),client=createApiClient('https://zhuyin-api.j822925.workers.dev/api');
let config=null,seat='',examId=new URLSearchParams(location.search).get('id')||'',state=null,exams=[],busy=false,heard=false,selection={},offset=0,renderVersion=0;
const listClient=createApiClient('https://zhuyin-api.j822925.workers.dev/api',{timeoutMs:15000});
const pendingMemory=new Map();
function examStatus(e){return e.retake?'🔄 重考・':e.status==='finished'?'✅ 已完成・':e.status==='working'?'▶ 接續・':e.starts>Date.now()+offset?'🕒 未開始・':'📝 可作答・';}
let readingInput=null,readingModule=null;const readingRoot=document.createElement('div');readingRoot.hidden=true;$('spelling-area').after(readingRoot);
const readingReportRoot=document.createElement('div');readingReportRoot.hidden=true;document.querySelector('.exam-work').append(readingReportRoot);const readingReport=createQuestionReport({parent:readingReportRoot,request:d=>request(d),getQuestion:()=>{const q=state?.review||state?.question;return state?.exam.mode==='reading'&&q?.id?{seat,mode:'reading',questionId:q.id}:null;}});
const readingNext=document.createElement('button');readingNext.textContent='下一題 →';readingNext.hidden=true;$('review-play').after(readingNext);readingNext.onclick=()=>run(async()=>render(await request({kind:'exam-review',index:state.review.index})));
async function submitReading(answer){if(busy||!state?.question||state.exam.mode!=='reading'||readPending())return;return run(async()=>{const payload={kind:'exam-answer',seat,examId,attemptNo:state.attemptNo??1,reviewEnabled:true,index:state.question.index,answer};savePending(payload);const out=await request(payload);clearPending();render(out,true);});}
async function mountReading(question,version){
 const flight=readingModule??=import('./exam-reading-input.js?v=20261229-classfix3');
 try{
  const module=await withDeadline(()=>flight);
  if(version!==renderVersion||document.hidden)return;
  $('audio-status').hidden=true;
  readingInput??=module.createReadingExamInput(readingRoot,submitReading);
  readingInput.show(question);heard=true;enable();
 }catch{
  if(readingModule===flight)readingModule=null;
  if(version!==renderVersion||document.hidden)return;
  const retry=document.createElement('button');retry.type='button';retry.textContent='重新載入朗讀';
  retry.onclick=()=>{retry.disabled=true;void mountReading(question,version);};
  $('audio-status').hidden=false;
  $('audio-status').replaceChildren('朗讀介面未能載入。',retry);
 }
}
function stopReading(){readingInput?.cancel();}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopReading();promptPlayer.stop();reviewPlayer.interrupt();clock.stop();}
 else{
  refreshClock();
  if(state?.exam.mode==='reading'&&state.question&&!busy)mountReading(state.question,renderVersion);
 }
});
window.addEventListener('pagehide',stopReading);
const toneRoot=document.createElement('div');toneRoot.id='exam-tone-area';toneRoot.hidden=true;$('spelling-area').after(toneRoot);
const pad=createPad($('spelling-area'),value=>{selection.answer=value;enable()});
const toneInput=createToneInput(toneRoot,answer=>{selection.answer=answer;enable();});
const auth=createStudentAuth({demo:false,getConfig:()=>config,post:d=>client.post(d)}),audio=new Audio();audio.preload='auto';
const promptPlayer=createPromptPlayer(audio);
window.addEventListener('pagehide',()=>promptPlayer.stop());
const starCollection=createStarCollection({root:$('star-collection'),request});
const examPlayer=document.createElement('aside');examPlayer.id='exam-player';examPlayer.className='profile-playing exam-companion';examPlayer.setAttribute('aria-label','陪我作答的角色');examPlayer.hidden=true;document.querySelector('.exam-layout').append(examPlayer);
const reviewPlayer=createExamReview({audio,button:$('review-play'),status:$('review-status'),onDone:index=>run(async()=>render(await request({kind:'exam-review',index})))});
const examOpponent=createOpponent(),examLayout=document.querySelector('.exam-layout');examLayout.classList.add('battle-layout');examLayout.prepend(examOpponent);const examBattle=createBattle(examOpponent,()=>examPlayer);let examCharacter=null,examMonster=null;
const rewardActor=document.createElement('div');rewardActor.id='exam-reward-actor';$('stars').after(rewardActor);
const otherExams=document.createElement('a');otherExams.href=classUrl('exam.html?v=20261023-readingexam1');otherExams.textContent='📝 選其他小考';otherExams.className='reading-exam-primary';$('stars').after(otherExams);
function showExamAward(){clearCharacters(rewardActor);rewardActor.replaceChildren();if(state?.finished){if(examCharacter)awardCharacter(rewardActor,examCharacter,state.stars);showMonsterReward(rewardActor,{seat,...state});}}
let identityVersion=0;
async function showExamIdentity(){const version=++identityVersion,root=examPlayer;root.hidden=false;clearCharacters(root);root.replaceChildren();examCharacter=null;const label=document.createElement('strong');label.textContent=seat+' 號';root.append(label);try{const p=await request({kind:'profile'});if(version!==identityVersion)return;const c=PROFILE_CHARACTERS.find(c=>c.id===p.avatar);label.textContent=seat+' 號・'+(p.nickname||p.name||'我的小考');if(c){const art=document.createElement('span');art.className='playing-character';root.prepend(art);examCharacter=c;mountCharacter(art,c);showExamAward();}}catch{/* A cosmetic profile outage must not block or lose the exam. */}}
const messages={client_update_required:'遊戲有新題型，請重新整理後再開始小考。',exam_attempt_changed:'老師已開放新一輪重考，請按恢復進度。',exam_closed:'目前不是這場小考的作答時間。',exam_unavailable:'這場小考不存在或已取消。',exam_not_started:'尚未開始這場小考。',exam_sequence:'進度已更新，請按恢復進度。',id_conflict:'這一題已送出，不能改答案。請按恢復進度。',authentication_required:'請重新驗證密碼，再接續小考。'};
const key=()=>classStorageKey(`zhuyin.exam.pending.${examId}.${seat}`);
function readPending(){try{const p=pendingMemory.has(key())?pendingMemory.get(key()):JSON.parse(localStorage.getItem(key()));return p?.kind==='exam-answer'&&p.examId===examId&&p.seat===seat&&Number.isInteger(p.index)&&typeof p.answer==='string'?p:null;}catch{return null;}}
function savePending(p){pendingMemory.set(key(),p);try{localStorage.setItem(key(),JSON.stringify(p));}catch{}}
function clearPending(){pendingMemory.delete(key());try{localStorage.removeItem(key());}catch{}}
async function request(d){const out=await auth.request({attemptNo:state?.attemptNo??1,...d,seat,examId,catalogVersion:3,zhuyinExamVersion:2,timeExamVersion:1,toneExamVersion:1,readingExamVersion:1});if(out.error)throw Error(out.error);return out;}
async function run(fn){if(busy)return;++listVersion;myExams.disabled=true;$('seat').disabled=true;$('exam-select').disabled=true;busy=true;readingInput?.setEnabled(false);readingNext.disabled=true;$('submit').disabled=true;$('start').disabled=true;$('recover').disabled=true;$('home-message').textContent='正在保存／讀取，請稍候…';try{await fn();if($('home-message').textContent==='正在保存／讀取，請稍候…')$('home-message').textContent='';$('recover').hidden=true;}catch(e){$('home-message').textContent=messages[e.message]||'連線尚未確認，請按「恢復進度」。不要重新開始或換座號，尚未送達的答案須在結束前恢復連線。';$('recover').hidden=false;}finally{busy=false;myExams.disabled=false;$('seat').disabled=false;$('exam-select').disabled=false;readingNext.disabled=false;$('recover').disabled=false;$('start').disabled=!config||!$('exam-select').options.length;enable();refreshClock();}}
function enable(){const enabled=!!(heard&&!busy&&!readPending()&&state&&!state.finished&&!state.review&&Date.now()+offset<state.exam.ends);document.querySelectorAll('[data-choice]').forEach(b=>b.disabled=!enabled);pad.lock(enabled&&state?.exam.mode==='zhuyin');toneInput.setEnabled(enabled&&state?.exam.mode==='tone');readingInput?.setEnabled(enabled&&state?.exam.mode==='reading');$('submit').disabled=!enabled||!(state?.exam.mode==='tone'?toneInput.complete():['single','zhuyin','time-master'].includes(state?.exam.mode)?selection.answer:selection.initial!==undefined&&selection.final!==undefined);}
async function listen(){if(!state?.question||state.finished||state.review||['reading','time-master'].includes(state.exam.mode)||document.hidden)return;const version=renderVersion;try{if(!await promptPlayer.play()||version!==renderVersion)return;heard=true;$('audio-status').textContent=state.exam.mode==='zhuyin'?'':'聽清楚再選，還可以再聽一次。';enable();}catch{if(version===renderVersion)$('audio-status').textContent='請按喇叭播放聲音，確認音量與網路。';}}
function choose(kind,value,button){selection[kind]=value;for(const b of document.querySelectorAll(`[data-choice="${kind}"]`))b.classList.toggle('selected',b===button);if(kind!=='answer'){$(kind+'-slot').textContent=value||'空白';$(kind+'-slot').dataset.blank=String(value==='');}enable();}
function buttons(id,values,kind){$(id).replaceChildren();for(const value of values){const b=document.createElement('button');b.type='button';b.textContent=value||'空白';b.dataset.choice=kind;b.dataset.value=value;b.dataset.blank=String(value==='');b.setAttribute('aria-label',value||'空白：這一格不需要注音');b.onclick=()=>choose(kind,value,b);$(id).append(b);}}
function render(out,justSubmitted=false){const wasInProgress=Boolean(state&&!state.finished&&state.exam?.id===out.exam.id);stopReading();const reading=out.exam.mode==='reading',timed=out.exam.mode==='time-master';$('time-prompt')?.remove();document.body.classList.toggle('time-exam',timed);if(reading&&offerReadingExamHandoff({id:examId})){state=null;return;}document.body.classList.toggle('reading-exam',reading);readingRoot.hidden=!reading||!!out.finished||!!out.review;readingNext.hidden=!(reading||timed)||!out.review;$('review-play').hidden=reading||timed;readingReportRoot.hidden=!reading||!!out.finished;$('listen').hidden=reading||timed;$('submit').hidden=reading;document.body.classList.toggle('za-exam',(timed||out.exam.mode==='zhuyin')&&!out.finished);document.body.classList.toggle('tone-exam',out.exam.mode==='tone');const total=out.total??out.exam.questions??25;examBattle.reset();updateOpponent(examOpponent,MONSTERS.find(c=>c.id===examMonster?.monsterId)||MONSTERS[0],total,out.correctCount||0,{wins:examMonster?.monsterWins||0,levels:examMonster?.monsterLevels,requiredLevels:examMonster?.monsterRequiredLevels,collected:examMonster?.monsterCollected,perfect:out.correctCount===out.answered});renderVersion++;reviewPlayer.stop();state=out;readingReport.refresh();offset=out.serverNow-Date.now();promptPlayer.stop();heard=false;selection={};$('login-area').hidden=true;$('result').hidden=!out.finished;$('question-area').hidden=!!out.finished;$('exam-review').hidden=!out.review;$('question-controls').hidden=!!out.review;
 if(out.finished||out.review)pad.reset(false);if(out.finished){showRoundOutcome($('result'),out.correct,total,examId+':'+out.attemptNo,examCharacter?.id,examMonster?.monsterId);examBattle.reset();showExamAward();clearPending();$('score').textContent=`答對 ${out.correct}／${total} 題，${out.correct*100/total} 分${out.unanswered?`；${out.unanswered} 題未作答`:''}。`;$('stars').textContent=`⭐ 獲得 ${out.stars} 顆星星（本場只發一次，不另加練習獎勵）。${out.starTicket?' 滿分！可以在下方抽一張限定星使卡片。':''}`;$('clock').textContent='已交卷';$('star-collection').hidden=!out.starTicket;if(out.attemptNo>1)$('stars').textContent='這是第 '+out.attemptNo+' 次作答：不重複發獎，第一次未領取的滿分資格仍保留。';if((justSubmitted||wasInProgress)&&(out.attemptNo??1)===1)celebrateReward('star',out.stars,examId+':'+seat,{anchor:$('stars')});if(out.starTicket)starCollection.load();return;}
 $('exam-title').textContent=out.exam.title;
 if(out.review){$('progress').textContent=`第 ${out.review.index+1}／${total} 題・答案已保存，正在複習`;$('review-answer').textContent=out.exam.mode==='zhuyin'&&out.review.text?out.review.label.replace(' ','\n'):out.review.label;enable();if(timed){$('review-status').textContent='看一看正確時間，再到下一題。';}else if(reading){$('review-status').textContent='這題已保存，可回報判讀疑問，不會改分或跳題。';}else reviewPlayer.show({...out.review,mode:out.exam.mode==='zhuyin'&&!out.review.text?'spelling':out.exam.mode},{autoplay:!document.hidden});return;}
 $('progress').textContent=`第 ${out.question.index+1}／${total} 題・已保存 ${out.answered} 題`;$('audio-status').hidden=reading;$('audio-status').textContent='請先聽題目';if(!reading&&!timed)audio.src=audioSource(out.question.audio);else audio.removeAttribute('src');
 $('choices').hidden=out.exam.mode!=='single';$('spelling-area').hidden=out.exam.mode!=='spelling';
 toneRoot.hidden=out.exam.mode!=='tone';
 if(reading){enable();mountReading(out.question,renderVersion);return;}
 pad.reset(out.exam.mode==='zhuyin',out.question.text);
 if(timed){const box=document.createElement('div');box.id='time-prompt';$('choices').before(box);$('audio-status').hidden=true;$('choices').hidden=false;buttons('choices',out.question.choices,'answer');showClock(box,out.question,$('choices'));heard=true;enable();return;}
 if(out.exam.mode==='tone')toneInput.show(out.question.text);else if(out.exam.mode==='single')buttons('choices',out.question.choices,'answer');else if(out.exam.mode==='spelling'){for(const kind of ['initial','final']){$(kind+'-slot').textContent='';$(kind+'-slot').hidden=false;$(kind+'-choices').hidden=false;buttons(kind+'-choices',out.question.choices[kind],kind);}$('tone').textContent=out.question.toneMark;$('tone').parentElement.dataset.neutral=String(out.question.toneMark==='˙');}
 enable();listen();
}
async function resume(){if(!seat||!examId)return;if(examId.startsWith('hanzi:')){if(!await auth.ensure(seat))return;auth.setPrimary(seat);location.href=hanziLaunch({task:examId.slice(6),from:'exams'});return;}if(examId.startsWith('math:')){if(!await auth.ensure(seat))return;auth.setPrimary(seat);location.href=arithmeticLaunch({task:examId.slice(5),from:'exams'});return;}if(exams.find(e=>e.id===examId)?.mode==='reading'&&offerReadingExamHandoff({id:examId}))return;if(!await auth.ensure(seat))return;auth.setPrimary(seat);if(!examMonster||state?.exam.id!==examId){examMonster=await request({kind:'monster-start',monsterCatalog:'20261004-villains1',encounter:'exam:'+examId});showExamIdentity();}const pending=readPending();if(pending){let out;try{out=await request({...pending,attemptNo:pending.attemptNo??1});}catch(e){if(!['id_conflict','exam_sequence','exam_attempt_changed'].includes(e.message))throw e;out=await request({kind:'exam-resume'});if(e.message!=='exam_attempt_changed'&&!out.finished&&out.answered<=pending.index)throw e;}clearPending();render(out,true);}else render(await request({kind:'exam-start'}));}
$('start').onclick=()=>{if(busy)return;seat=$('seat').value;examId=$('exam-select').value;if(!seat||!examId){$('home-message').textContent='請選座號與小考。';return;}history.replaceState(null,'',classUrl('?id='+encodeURIComponent(examId)));run(resume);};
$('recover').onclick=()=>run(resume);$('listen').onclick=listen;
$('submit').onclick=()=>{if(!state?.question||state.review||$('submit').disabled)return;run(async()=>{const payload={kind:'exam-answer',seat,examId,attemptNo:state.attemptNo??1,reviewEnabled:true,index:state.question.index,answer:state.exam.mode==='spelling'?selection.initial+selection.final:selection.answer};savePending(payload);const out=await request(payload);clearPending();render(out,true);if(!out.finished)examBattle.answer(!out.review);});};
const clock=createExamClock($('clock'),expired=>{
 if(state!==expired||busy||document.hidden)return false;
 enable();void run(async()=>render(await request({kind:'exam-resume'})));return true;
});
function refreshClock(){if(!document.hidden)clock.show(state,offset);}
window.addEventListener('pagehide',()=>{clock.stop();reviewPlayer.interrupt();});
window.addEventListener('pageshow',e=>{if(e.persisted)refreshClock();});
window.addEventListener('online',()=>{
 if(!busy&&!document.hidden&&seat&&examId&&seat===auth.currentSeat()&&canRecoverAnswer(state,readPending()))void run(resume);
});
let listVersion=0,preferredExam=examId,publicExams=[];
function displayExams(rows){
 exams=rows;
 const picker=$('exam-select');
 const options=rows.map(e=>new Option(examStatus(e)+e.title+(e.hanzi||e.arithmetic?'':'（'+(e.mode==='reading'?'朗讀':e.mode==='tone'?'聲調':e.mode==='time-master'?'時間達人':e.mode==='zhuyin'?'注音大挑戰':e.mode==='spelling'?'拼音':'聽音')+'・'+(e.questions??25)+' 題）'),e.id));
 if(examId&&!rows.some(e=>e.id===examId))options.push(new Option('接續／查看原小考',examId));
 picker.replaceChildren(...options);
 if(preferredExam&&options.some(o=>o.value===preferredExam))picker.value=preferredExam;
 $('start').disabled=busy||!config||!options.length;
 $('exam-rules').textContent='';
 showRules();
}
async function load(){
 const version=++listVersion;
 myExams.disabled=true;$('start').disabled=true;
 $('home-message').textContent='正在讀取小考…';
 try{
  const c=await listClient.get({api:'config'});
  if(version!==listVersion)return;
  if(!Array.isArray(c.seats))throw Error('invalid_response');
  config=c;
  $('seat').replaceChildren(new Option('選擇學號',''),...c.seats.map(s=>new Option(s+' 號',s)));
  if(c.seats.includes(auth.currentSeat())){
   $('seat').value=auth.currentSeat();
   return await loadMine();
  }
  const list=await listClient.get({api:'exams'});
  if(version!==listVersion)return;
  if(!Array.isArray(list.exams))throw Error('invalid_response');
  publicExams=list.exams;displayExams(publicExams);
  $('home-message').textContent=$('exam-select').options.length?'':'請選學號查看我的小考。';
 }catch{
  if(version===listVersion)$('home-message').textContent='小考暫時讀不到，請按「查看我的小考／重考」再試一次。';
 }finally{if(version===listVersion)myExams.disabled=false;}
}
function showRules(){const e=exams.find(e=>e.id===$('exam-select').value);if(!e)return;if(e.hanzi){$('exam-rules').textContent=(e.includeName?(e.questions?e.questions+' 題課次生字，加上自己的姓名。':'寫自己的姓名，每字一題。'):(e.hanziMode==='writing'?'看注音寫國字':'看國字拼注音')+'・'+e.questions+' 題。')+'依老師設定記錄成績與滿分卡片。';return;}if(e.arithmetic){$('exam-rules').textContent='加減玩小考'+'・'+e.questions+' 題。'+'只記錄本次成績。';return;}if(e.mode==='zhuyin'&&!e.retake){$('exam-rules').textContent='5 題。每個字都要打字、選聲調，整題答對才得分。答對 3 題得 3 星，4 題得 9 星，滿分 15 星和星使卡。';return;}const total=e.questions??25;$('exam-rules').textContent=e.retake?`老師已開放第 ${e.attemptNo} 次作答，共 ${total} 題。重考不重複發獎。`:`共 ${total} 題。60 分 ⭐3、70 分 ⭐6、80 分 ⭐9、90 分 ⭐12、100 分 ⭐15；滿分可抽星使卡。${e.mode==='reading'?'看注音朗讀，每題10分；辨識不清可重試，已確認送出的答案不能更改。':e.mode==='tone'?'每題所有字的聲調都選對，才算答對一題。':''}`;}
$('exam-select').onchange=()=>{preferredExam=$('exam-select').value;showRules();};
$('seat').onchange=()=>{
 if(!seat&&!auth.currentSeat()||$('seat').value===auth.currentSeat()&&seat===$('seat').value)return;
 ++listVersion;
 auth.forgetAll();seat='';examId='';preferredExam='';
 displayExams(publicExams);
 $('recover').hidden=true;myExams.disabled=false;
 $('home-message').textContent='請按「查看我的小考／重考」。';
};
const myExams=document.createElement('button');myExams.type='button';myExams.textContent='🔄 查看我的小考／重考';$('start').before(myExams);
async function loadMine(){
 if(!config)return load();
 const selected=$('seat').value;
 if(!selected){$('home-message').textContent='請先選自己的學號。';return;}
 if(busy)return;
 const version=++listVersion;
 const current=()=>version===listVersion&&$('seat').value===selected;
 myExams.disabled=true;
 try{
  if(!await auth.ensure(selected)||!current())return;
  if(!auth.setPrimary(selected))return;
  seat=selected;
  $('home-message').textContent='正在讀取小考…';
  await readExamGroups([
   {name:'注音',read:async()=>(await request({kind:'exam-list'})).exams},
   {name:'加減玩',read:arithmeticTasks},
   {name:'國字森林',read:hanziTasks}
  ],{current,update:({exams:rows,missing,waiting})=>{
   if(auth.currentSeat()!==selected){
    displayExams([]);
    $('home-message').textContent='登入已過期，請重新登入。';
    return;
   }
   displayExams(rows);
   $('home-message').textContent=waiting?(rows.length?'':'正在讀取小考…'):
    missing.length?missing.join('、')+' 暫時讀不到，請按「查看我的小考／重考」重試。':
    $('exam-select').options.length?'':'目前沒有安排小考或重考。';
  }});
 }catch{
  if(current())$('home-message').textContent='請按「查看我的小考／重考」重新讀取。';
 }finally{if(current())myExams.disabled=false;}
}
myExams.onclick=()=>void loadMine();
const hanziResults=document.createElement('button');hanziResults.type='button';hanziResults.textContent='📋 國字小考成績與筆跡';myExams.after(hanziResults);hanziResults.onclick=()=>run(async()=>{seat=$('seat').value;if(!seat){$('home-message').textContent='請先選自己的學號。';return;}if(!await auth.ensure(seat))return;auth.setPrimary(seat);location.href=classUrl('hanzi.html?from=exam-history');});
void load();
