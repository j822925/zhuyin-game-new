import {createReviewJournal} from './notebook-pending.js?v=20261229-classfix2';
import {createNotebookSections} from './notebook-sections.js?v=20261220-health1';
import {createPromptPlayer,withDeadline} from './game-requests.js?v=20261220-health1';
import {renderHanziNotebook} from './hanzi-hub.js?v=20261220-health1';
import {renderArithmeticNotebook} from './arithmetic-hub.js?v=20261220-health1';
import './asset-cache.js?v=20261220-health1';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {createApiClient} from './api-client.js?v=20261220-health1';
import {createStudentAuth} from './student-auth.js?v=20261220-health1';
import {classStorageKey,classUrl} from './class-context.js?v=20261023-exam1';
import {createToneInput} from './exam-tone-input.js?v=20261023-exam1';
import {readingNotebookLaunchPlan} from './notebook-launch.js?v=20261229-classfix2';
const $=id=>document.getElementById(id),client=createApiClient('https://zhuyin-api.j822925.workers.dev/api',{timeoutMs:15000}),readingPage=document.body.classList.contains('reading-page');
const names={single:'👂 聽音辨識',spelling:'🧩 拼音工坊',tone:'🎭 聲調劇場',reading:'🎙️ 朗讀錯題本'};
let config=null,seat='',question=null,selection={},heard=false,busy=false,pending=null,after='',afterMode='',mode=readingPage?'reading':'all',readingInput=null,view=0,audioEpoch=0;
const hanziRoot=document.createElement('section');hanziRoot.id='hanzi-notebook';hanziRoot.hidden=true;document.querySelector('main').append(hanziRoot);
const arithmeticRoot=document.createElement('section');arithmeticRoot.id='arithmetic-notebook';arithmeticRoot.hidden=true;document.querySelector('main').append(arithmeticRoot);
const auth=createStudentAuth({demo:false,getConfig:()=>config,post:d=>client.post(d)}),audio=new Audio();audio.preload='auto';
const promptPlayer=createPromptPlayer(audio);
function reviewSection(host,render){
 return {
  load:options=>render(host,options),
  clear(){host.hidden=true;host.replaceChildren();},
  retry(reload,failed){
   if(failed)host.replaceChildren('連線有點慢。');
   host.hidden=false;
   const button=document.createElement('button');button.type='button';button.className='secondary';
   button.textContent='重新連線';button.onclick=()=>{button.remove();reload();};host.append(button);
  }
 };
}
const sections=createNotebookSections({
 arithmetic:reviewSection(arithmeticRoot,renderArithmeticNotebook),
 hanzi:reviewSection(hanziRoot,renderHanziNotebook)
},owner=>seat===owner&&auth.currentSeat()===owner);
const toneInput=createToneInput($('tone-input'),()=>enable());
const messages={authentication_required:'請再輸入密碼，就能接著複習。',review_changed:'這題有新的錯題紀錄，請按重新連線。',review_unavailable:'這題已更新，請按重新連線。'};
const pendingKey=()=>classStorageKey('notebook-pending-v1:'+seat);
let journal,pendingStored=true;
const inMemory=new Map();
function savePending(){
 if(pending){
  pendingStored=journal.append(pending);
  if(!pendingStored)inMemory.set(seat,pending);
 }else{
  journal?.confirm();inMemory.delete(seat);pendingStored=true;
 }
}
function restorePending(){
 let storage;
 try{storage=localStorage;}catch{}
 journal=createReviewJournal(storage,pendingKey(),readingPage);
 pending=inMemory.get(seat)||journal.restore();
 pendingStored=!inMemory.has(seat);
}
async function request(d){const out=await withDeadline(()=>auth.request({...d,seat,notebookVersion:2}),16000);if(out.error)throw Error(out.error);return out;}
function stopAudio(){audioEpoch++;promptPlayer.stop();audio.removeAttribute('src');audio.load();}
function enable(){
 const ready=heard&&!busy&&!pending&&!!question;
 const complete=question?.mode==='single'?selection.answer!==undefined:question?.mode==='tone'?toneInput.complete():selection.initial!==undefined&&selection.final!==undefined;
 $('submit').disabled=!ready||!complete;document.querySelectorAll('[data-choice],.spelling-head button').forEach(b=>b.disabled=!ready);toneInput.setEnabled(ready);readingInput?.setEnabled(!document.hidden&&!busy&&!pending&&!!question&&question.mode==='reading'&&!$('practice').hidden);
 $('start').disabled=busy||!config;$('next').disabled=busy;$('listen').disabled=busy||!!pending;$('replay').disabled=busy;$('account').disabled=busy;$('seat').disabled=busy;document.querySelectorAll('[data-mode]').forEach(b=>{b.disabled=busy||!!pending;b.setAttribute('aria-pressed',String(b.dataset.mode===mode));});
}
async function run(fn){
 if(busy)return;
 busy=true;$('home-message').dataset.error='false';$('home-message').textContent='';enable();
 try{
  await fn();
  if(pending)throw Error('authentication_required');
  $('retry').hidden=true;
 }catch(e){
  const invalid=['review_changed','review_unavailable','invalid_review'].includes(e.message);
  if(invalid){
   pending=null;savePending();view++;stopAudio();readingInput?.cancel();
   question=null;selection={};heard=false;
   $('practice').hidden=$('feedback').hidden=true;after='';afterMode='';
  }
  $('home-message').dataset.error='true';
  $('home-message').textContent=pending&&!pendingStored?'這次答案還沒保存，請保持頁面開啟。':messages[e.message]||
   (invalid?'題目已更新，請重新讀題。':'還沒連上網路，請按重新連線。');
  $('retry').hidden=false;
 }finally{busy=false;enable();}
}
async function play(){
 if(document.hidden||!audio.getAttribute('src'))return;
 const epoch=++audioEpoch;
 try{
  if(!await promptPlayer.play()||epoch!==audioEpoch)return;
  heard=true;$('audio-status').textContent='';enable();
 }catch{if(epoch===audioEpoch)$('audio-status').textContent='請點喇叭再聽一次';}
}
function part(kind){for(const p of ['initial','final'])$(p+'-slot').dataset.active=String(p===kind);}
function options(id,values,kind){$(id).replaceChildren();for(const value of values){const b=document.createElement('button');b.type='button';b.textContent=value||'空白';b.dataset.choice=kind;b.onclick=()=>{selection[kind]=value;$(id).querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));if(kind!=='answer'){$(kind+'-slot').textContent=value||'空白';part(kind==='initial'&&selection.final===undefined?'final':kind);}enable();};$(id).append(b);}}
async function loadQuestion(){
 const render=++view;stopAudio();readingInput?.cancel();
 question=null;heard=false;selection={};
 for(const id of ['practice','feedback','empty'])$(id).hidden=true;
 let noAudioQuestions=false;
 sections.show(mode,seat,empty=>{if(render===view&&noAudioQuestions)$('empty').hidden=!empty;});
 if(mode==='hanzi'||mode==='arithmetic')return;
 const out=await request({kind:'notebook-list',mode,after,afterMode});if(render!==view)return;
 if(!Number.isSafeInteger(out.count)||out.count<0||(!out.question&&out.count!==0)||
  (out.question&&(readingPage?out.question.mode!=='reading':!['single','spelling','tone'].includes(out.question.mode))))throw Error('invalid_response');
 question=out.question;
 if(!question){noAudioQuestions=true;$('empty').hidden=!sections.empty();return;}
 $('practice').hidden=false;
 $('count').textContent='待複習 '+out.count+' 題';$('mode-label').textContent=names[question.mode];for(const [id,m] of [['choices','single'],['spelling','spelling'],['tone-input','tone'],['reading-input','reading']])$(id).hidden=question.mode!==m;
 $('submit').hidden=question.mode==='reading';$('listen').hidden=question.mode==='reading';$('audio-status').textContent='';
 if(question.mode==='single')options('choices',question.choices,'answer');
 else if(question.mode==='spelling'){for(const kind of ['initial','final']){$(kind+'-slot').textContent=kind==='initial'?'選聲符':'選韻符';options(kind+'-choices',question.choices[kind],kind);}part('initial');$('tone').textContent=question.toneMark;$('tone').parentElement.dataset.neutral=String(question.toneMark==='˙');}
 else if(question.mode==='tone')toneInput.show(question.text);
 else{
  if(!readingInput){
   try{
    const {createReadingExamInput}=await import('./exam-reading-input.js?v=20261229-classfix3');
    if(render!==view)return;
    readingInput=createReadingExamInput($('reading-input'),answer=>submit(answer));
   }catch(error){
    if(render!==view)return;
    question=null;$('practice').hidden=true;
    throw error;
   }
  }
  readingInput.show(question);heard=true;return;
 }
 audio.src=audioSource(question.audio);enable();await play();
}
async function sendPending(){if(!pending||auth.currentSeat()!==seat)throw Error('authentication_required');
 const sent={...pending},owner=seat;const out=await request(sent);
 if(seat!==owner||auth.currentSeat()!==owner)throw Error('authentication_required');
 if(out.saved!==true||typeof out.correct!=='boolean'||typeof out.answer!=='string')throw Error('invalid_response');
 pending=null;savePending();after=sent.target;afterMode=sent.mode;stopAudio();readingInput?.cancel();question=null;$('practice').hidden=true;$('feedback').hidden=false;$('feedback-icon').textContent=out.correct?'🌟':'🌱';$('feedback-title').textContent=out.correct?'答對了！這題畢業囉！':'再練一次就更熟悉！';$('correct-answer').textContent=out.answer;$('replay').hidden=!out.audio;if(out.audio){audio.src=audioSource(out.audio);if(!out.correct)await play();}}
function submit(answer){if(busy||pending||!question)return;stopAudio();readingInput?.cancel();pending={kind:'notebook-answer',mode:question.mode,target:question.target,revision:question.revision,answer};savePending();run(sendPending);}
async function open(){const selected=$('seat').value;if(!selected)return;if(seat!==selected){auth.forgetAll();after='';afterMode='';pending=null;}seat=selected;if(!await auth.ensure(seat))return;auth.setPrimary(seat);$('account').textContent=seat+' · 換人';$('account').hidden=false;$('login-area').hidden=true;restorePending();if(pending)await sendPending();else await loadQuestion();}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{if(busy||pending)return;mode=b.dataset.mode;after='';afterMode='';enable();if(seat&&$('login-area').hidden)run(loadQuestion);};
$('account').onclick=()=>{
 if(busy)return;
 view++;stopAudio();readingInput?.cancel();sections.clear();
 auth.forgetAll();seat='';journal=null;pending=null;pendingStored=true;
 question=null;selection={};heard=false;after='';afterMode='';
 $('seat').value='';$('account').hidden=true;$('account').textContent='';
 $('home-message').textContent='';$('retry').hidden=true;$('login-area').hidden=false;
 $('practice').hidden=$('feedback').hidden=$('empty').hidden=true;enable();
};
$('start').onclick=()=>run(open);$('listen').onclick=$('replay').onclick=play;$('next').onclick=()=>run(loadQuestion);$('initial-slot').onclick=()=>part('initial');$('final-slot').onclick=()=>part('final');
$('submit').onclick=()=>{if(!$('submit').disabled)submit(question.mode==='single'?selection.answer:question.mode==='tone'?toneInput.value():selection.initial+selection.final);};
$('retry').onclick=()=>run(async()=>{if(!config){await start();return;}if(!seat||!$('login-area').hidden){await open();return;}if(!await auth.ensure(seat))throw Error('authentication_required');auth.setPrimary(seat);if(pending)await sendPending();else await loadQuestion();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
window.addEventListener('pagehide',()=>{stopAudio();readingInput?.cancel();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){audioEpoch++;promptPlayer.stop();readingInput?.cancel();}else if(question?.mode==='reading'&&!pending&&!busy){readingInput?.show(question);enable();}else if(!heard&&question&&!pending&&!busy){$('audio-status').textContent='請點喇叭再聽一次';}});
if(!readingPage&&['arithmetic','hanzi'].includes(new URLSearchParams(location.search).get('mode')))mode=new URLSearchParams(location.search).get('mode');
const plan=readingNotebookLaunchPlan(location.href);$('home').href=classUrl('./');document.querySelector('#empty a').href=classUrl('./');
if(readingPage)document.querySelector('nav a').href=classUrl('notebook.html');
const readingLink=$('reading-link');if(readingLink){readingLink.href=plan.safariUrl||plan.browserUrl;if(plan.standalone&&!plan.safariUrl){readingLink.target='_blank';readingLink.rel='noopener';}}
async function start(){const result=await withDeadline(()=>client.get({api:'config'}),16000);if(!Array.isArray(result?.seats))throw Error('config');config=result;$('seat').replaceChildren(new Option('選擇學號',''));for(const s of config.seats)$('seat').append(new Option(s,s));seat=auth.currentSeat();if(seat)$('seat').value=seat;enable();if(seat)await open();}
if(readingPage&&plan.standalone){
 $('login-area').hidden=true;const panel=document.createElement('section');panel.id='reading-handoff';panel.innerHTML='<h2>🎙️ 到 Safari 朗讀</h2><a>開啟朗讀錯題本 ↗</a><details><summary>沒有開啟？</summary><p>請複製網址到 Safari，再選原學號登入。</p><input readonly aria-label="朗讀錯題本網址"><button>複製網址</button><p role="status"></p></details>';
 panel.querySelector('a').href=plan.safariUrl||plan.browserUrl;if(!plan.safariUrl){panel.querySelector('a').target='_blank';panel.querySelector('a').rel='noopener';}panel.querySelector('input').value=plan.browserUrl;panel.querySelector('button').onclick=async()=>{try{await navigator.clipboard.writeText(plan.browserUrl);panel.querySelector('[role=status]').textContent='已複製';}catch{panel.querySelector('input').select();panel.querySelector('[role=status]').textContent='請長按網址複製';}};document.querySelector('main').append(panel);
}else run(start);
