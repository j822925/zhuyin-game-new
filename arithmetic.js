import {mountScratch} from './arithmetic-scratch.js?v=20261229-classfix3';
import {readGameJson} from './game-requests.js?v=20261220-health1';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {showRoundOutcome} from './round-outcome.js?v=20261127-defeat1';
import {createFarmLessonLink} from './farm-lesson-link.js?v=20261220-health1';
import {currentClass,classStorageKey,classUrl} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {PROFILE_CHARACTERS} from './student-profile.js?v=20261127-defeat1';
import {MONSTERS} from './data/monsters.js?v=20261004-villains1';
import {mountCharacter} from './character-motion.js?v=20261127-defeat1';
import {createOpponent,updateOpponent,createBattle} from './character-battle.js?v=20261127-defeat1';
import {answer,numeric,grade,hint,equation,configLabel,skillLabel} from './arithmetic-core.js?v=20261115-math2';
import {createArithmeticClient,demoClients,errorText,roundStorage,uid,startRejected} from './arithmetic-client.js?v=20261220-health1';
import {setupArithmeticAdmin} from './arithmetic-admin.js?v=20261115-math2';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),demo=params.get('demo')==='1',local=['127.0.0.1','localhost'].includes(location.hostname),fixture=local&&params.get('fixture')==='1';
const endpoint=local?location.origin:'https://zhuyin-api.j822925.workers.dev',base=new URL('.',location.href).pathname;
let storage;try{storage=sessionStorage;}catch{}
const sessions=createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+base+':live')});
let fixtureSession,client,bootstrap,screen='entry',level=10,run=null,rows=[],index=0,input='',first=null,hintUsed=false,tries=0,done=false,secondsAt=Date.now(),busy=false,pending=null,submitId='',resultSaved=false;
const getSession=()=>fixtureSession||sessions.read(),owner=()=>JSON.stringify([currentClass,demo?'demo':fixture?'fixture':'live',demo?'990001':getSession()?.seat||'']);let initialOwner;
const saved=roundStorage({storage,key:classStorageKey('arithmetic.round.v1:'+base+':'+(demo?'demo':fixture?'fixture':'live')),owner});
const farm=createFarmLessonLink({family:'arithmetic',demo,getSession,excluded:()=>params.has('review')||params.has('task')});
const opponent=createOpponent();$('opponent-slot').append(opponent);const battle=createBattle(opponent,()=>$('hero'));
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
const button=(text,fn,cls)=>{const b=el('button',text,cls);b.onclick=()=>guard(fn);return b;};
function show(name){scratch.stop();battle.reset();screen=name;farm.show(name);for(const id of ['entry','play','result'])$(id).hidden=id!==name;$('error').textContent='';window.scrollTo(0,0);}
function stillHere(){
 if(initialOwner===owner())return true;
 $('error').textContent=errorText(Error('authentication_required'));return false;
}
function showResume(){
 const current=saved.read(),held=saved.held();
 $('resume').hidden=!current&&!held.length;
 $('resume').textContent=current?'繼續上次練習 →':'查看未送出的作答 →';
 // More than one closed exam can be waiting. A second result is only
 // opened at the student's request, never automatically submitted.
 for(const b of document.querySelectorAll('[data-held-result]'))b.remove();
 if(!current)held.slice(1).forEach((v,i)=>{
  const b=button('查看未送出的作答 '+(i+2),()=>resume(v),'resume');
  b.dataset.heldResult='';$('entry').append(b);
 });
}
async function guard(fn){
 if(busy||!stillHere())return;
 busy=true;
 try{await fn();}catch(e){$('error').textContent=errorText(e);}
 finally{busy=false;if(stillHere()){if(screen==='entry')showResume();updateInput();}}
}
const snapshot=()=>({run,rows,index,input,first,hintUsed,tries,done,secondsAt,pending,submitId,resultSaved});
function persist(){
 if(!stillHere())return;
 const ok=saved.save(pending?{pending}:snapshot());
 $('storage-warning').textContent=ok?'':'這台裝置暫時無法保留進度，請保持本頁開啟，完成後儲存。';
}
async function enter(){
 bootstrap=await client.request('bootstrap');
 if(!stillHere())return;
 show('entry');drawLevels();showResume();
}
function drawLevels(){$('levels').replaceChildren();for(const max of [10,18,99,999,9999]){const b=button('',()=>{level=max;drawLevels();},'level-card');b.dataset.level=max;b.setAttribute('aria-pressed',String(max===level));b.append(el('strong',String(max)),el('span','以內'));$('levels').append(b);}}
function selectedConfig(){return {max:level,operation:$('operation').value,skill:$('skill').value,shape:'any',count:Number($('count').value)};}
async function start(task=null,review=null){if(saved.read()){show('entry');$('resume').hidden=false;$('error').textContent='先接著上次的探險，完成並儲存後就能開始新回合。';return;}
 if(task){const held=saved.held().find(d=>d.run.taskId===task.id);if(held)return resume(held);}
 const data=task?{taskId:task.id}:{config:review?.config||selectedConfig(),...(review?{questionIds:[review.questionId]}:{})};pending={action:task?.kind==='exam'?'exam-start':'practice-start',data:{...data,requestId:uid()}};persist();await continueStart();}
async function continueStart(){
 let out;
 try{out=await client.request(pending.action,pending.data);}
 catch(error){
  // A definite refusal created no attempt. A lost reply might have
  // created one, so the next tap must reuse the existing request ID.
  if(stillHere()&&startRejected(error)){pending=null;saved.clear();}
  throw error;
 }
 if(!stillHere())return;
 const next=out?.run;
 if(!next?.id||!next.questions?.length||!['started','submitted'].includes(next.status))throw Error('service_unavailable');
 if(next.status==='submitted'){
  if(!next.result||!Array.isArray(next.answers))throw Error('service_unavailable');
  pending=null;run=next;saved.clear();saved.complete(run.id);resultSaved=true;renderResult(run);return;
 }
 run=next;farm.start(run);pending=null;rows=[];index=0;input='';first=null;hintUsed=false;tries=0;done=false;submitId=uid();resultSaved=false;drawQuestion();
}
function q(){return run.questions[index];}
function refreshBattle(){const correct=rows.filter(r=>r.first===answer(run.questions.find(q=>q.id===r.questionId))).length,wrong=rows.length-correct;updateOpponent(opponent,MONSTERS[0],run.questions.length,correct,{requiredLevels:[]});opponent.querySelector('.opponent-remaining').textContent='答對 '+correct+'／'+run.questions.length+' 題';$('hero-hp').max=run.questions.length;$('hero-hp').value=run.questions.length-wrong;}
function clearScratch(){scratch.clear();}
function drawQuestion(restored=false){show('play');$('play-label').textContent=(run.kind==='exam'?'小考・':run.taskId?'作業・':'')+configLabel(run.config);$('counter').textContent=(index+1)+' / '+run.questions.length;$('progress').max=run.questions.length;$('progress').value=index;$('equation').textContent=equation(q());$('equation').parentElement.dataset.digits=String(run.config.max).length;$('hint-button').hidden=run.kind==='exam';$('scratch-panel').hidden=run.config.max<99;$('scratch-panel').open=false;clearScratch();$('scratch-equation').textContent=String(q().a).padStart(5)+'\n'+(q().op==='add'?'+':'−')+String(q().b).padStart(4)+'\n─────';
 if(!restored){input='';first=null;hintUsed=false;tries=0;done=false;secondsAt=Date.now();}$('feedback').textContent=done?'這一題完成了！':first!==null?'再試一次，慢慢想。':'';$('hint-panel').hidden=!hintUsed;if(hintUsed)drawHint();refreshBattle();updateInput();persist();}
function updateInput(){if(!$('submit'))return;$('answer').textContent=input||'?';$('submit').hidden=done;$('next').hidden=!done;$('next').textContent=run&&index===run.questions.length-1?'完成探險 →':'下一題 →';$('submit').disabled=busy||!input;for(const b of $('keypad').querySelectorAll('button'))b.disabled=done||busy;
 if(demo&&document.body.dataset.guideStage==='arithmetic'&&run?.kind!=='exam'&&run?.questions[index]){
  const target=String(answer(q()));
  const key=target.startsWith(input)?target[input.length]:'clear';
  document.dispatchEvent(new CustomEvent('guide-cue',{detail:{index,key}}));
 }
}
function key(k){if(screen!=='play'||done||busy||!stillHere())return;if(k==='clear')input='';else if(k==='backspace')input=input.slice(0,-1);else if(/^\d$/.test(k)&&input.length<5)input=input==='0'?k:input+k;updateInput();persist();}
for(const k of ['1','2','3','4','5','6','7','8','9','clear','0','backspace']){const b=el('button',k==='clear'?'清除':k==='backspace'?'⌫':k);b.dataset.key=k;b.setAttribute('aria-label',k==='backspace'?'刪除一位':k==='clear'?'清除答案':k);b.onclick=()=>key(k);$('keypad').append(b);}
function record(final){const row={questionId:q().id,first,final,hintUsed,seconds:(Date.now()-secondsAt)/1000};const i=rows.findIndex(x=>x.questionId===q().id);if(i>=0)rows[i]=row;else rows.push(row);}
function submit(){if(screen!=='play'||done||!input||busy||!stillHere())return;const value=numeric(input),correct=value===answer(q()),initial=first===null;tries++;if(initial)first=value;
 if(initial){record(value);refreshBattle();battle.answer(correct);}
 if(run.kind==='exam'||correct){done=true;record(value);$('feedback').textContent=correct?(initial?'答對了！': '訂正成功！第一次的紀錄會保留。'):'答案已記下，繼續挑戰下一題。';}
 else{hintUsed=true;record(value);drawHint();$('hint-panel').hidden=false;$('feedback').textContent=tries>=2?'答案是 '+answer(q())+'，請再輸入一次，記住這個算法。':'再試一次！可以看看下面的小提示。';input='';}
 updateInput();persist();}
function drawHint(){$('hint-text').textContent=hint(q());$('hint-visual').replaceChildren();if(Math.max(q().a,q().b,answer(q()))<=18){const count=q().op==='add'?q().a+q().b:q().a;for(let i=0;i<count;i++)$('hint-visual').append(el('span','', 'dot'+(q().op==='add'&&i>=q().a?' second':q().op==='sub'&&i>=q().a-q().b?' removed':'')));}}
function showHint(){if(busy||!stillHere()||run.kind==='exam')return;hintUsed=true;drawHint();$('hint-panel').hidden=false;if(first!==null)record(rows.find(a=>a.questionId===q().id)?.final??first);persist();}
async function next(){if(!done)return;if(index+1<run.questions.length){index++;drawQuestion();}else{persist();const provisional=grade(run.questions,rows,{exam:run.kind==='exam'});renderResult({...run,result:provisional.result,answers:provisional.rows},false);await save();}}
function setResultButtons(r,confirmed){
 const from=params.get('from');
 const again=$('math-again');
 const quiz=from==='exams'||r.kind==='exam';
 const practice=confirmed&&!quiz&&!r.taskId&&!params.has('review')&&!params.has('task')&&!from&&
  !document.body.dataset.guideStage&&[5,10,20].includes(r.questions.length);
 $('finish').textContent=from==='exams'?'回小考':from==='daily'?'回每日任務':from==='notebook'?'回錯題本':'選難度';
 $('finish').classList.toggle('primary',!practice||!again);
 if(again)again.hidden=!practice;
}
async function replayPractice(){
 if(screen!=='result'||!resultSaved||$('math-again')?.hidden!==false)return;
 level=run.config.max;
 for(const key of ['operation','skill','count'])$(key).value=String(run.config[key]);
 show('entry');drawLevels();showResume();
 await start();
}
function renderResult(r,savedResult=true){show('result');setResultButtons(r,savedResult);const v=r.result;showRoundOutcome($('result'),v.correct,v.total,r.id,$('hero').querySelector('[data-rig]')?.dataset.rig,opponent.dataset.monster);
 const replay=$('result').querySelector('.round-outcome-replay');
 if(replay)replay.textContent='↻ 重播動畫';
 $('result-score').textContent=v.correct+' / '+v.total+' 題';$('reward-status').textContent=savedResult?(v.stars?'⭐ '+(demo?'試玩':v.total>0&&v.correct===v.total?'全對！':'')+'獲得 '+v.stars+' 顆星'+(v.dailyReward?.capped?'（今天已達 150 星）':''):v.dailyReward?.capped?'今天已達 150 星，這回合仍有保存成績。':''):'';$('result-detail').textContent='第一次答對 '+v.correct+' 題・獨立答對 '+v.independent+' 題\n使用提示 '+v.assisted+' 題・訂正成功 '+v.corrected+' 題';$('save-status').textContent=savedResult?(demo?'試玩紀錄已儲存在這台裝置。':'學習紀錄已儲存。'):'正在儲存，請保持畫面開啟…';$('retry-save').hidden=savedResult;$('finish').disabled=!savedResult;$('result-rows').replaceChildren();for(const a of r.answers){const row=el('div',undefined,'result-row');row.append(el('b',a.firstCorrect?'✓':'↻'),el('span',equation(a.question)+'＝'+answer(a.question)),el('span','第一次：'+a.first+(a.hintUsed?'・有提示':'')+(a.corrected?'・已訂正':'')));$('result-rows').append(row);}if(savedResult)farm.complete(r);if(demo&&savedResult&&r.kind!=='exam'&&v.total&&r.answers.length>=v.total)document.dispatchEvent(new CustomEvent('guide-practice-complete',{detail:{stage:'arithmetic',round:r.id,rows:r.answers.map(a=>({firstCorrect:a.firstCorrect})),stars:v.stars}}));}
function showHeld(){
 $('save-status').textContent='這次作答未送出。可以先練習其他題目，等老師開放後再試。';
 $('retry-save').hidden=false;$('finish').disabled=false;
}
async function save(){
 let out;
 $('finish').disabled=true;$('retry-save').hidden=true;
 $('save-status').textContent='正在儲存，請保持畫面開啟…';
 const held=saved.held().some(v=>v.run.id===run.id);
 try{
  out=await client.request('submit',{roundId:run.id,requestId:submitId,answers:rows});
  if(!stillHere())return;
  if(out?.run?.id!==run.id||out.run.status!=='submitted'||!out.run.result||!Array.isArray(out.run.answers))throw Error('service_unavailable');
 }catch(e){
  if(!stillHere())return;
  if(held||['task_closed','not_found','request_conflict'].includes(e.message)&&e.status>=400&&e.status<500){
   if(!saved.hold(snapshot()))$('storage-warning').textContent='請先保留此頁面，這台裝置暫時無法保存進度。';
   showHeld();
  }else{
   $('save-status').textContent='還沒有儲存成功，答案已保留，請重試。';
   $('retry-save').hidden=false;$('finish').disabled=true;persist();
  }
  throw e;
 }
 resultSaved=true;run=out.run;saved.complete(run.id);renderResult(run);
 celebrateReward('star',run.result.stars,run.id,{anchor:$('reward-status')});
}
async function resume(v=saved.read()||saved.held()[0]){
 if(!v)return;
 if(v.pending){pending=v.pending;await continueStart();return;}
 ({run,rows,index,input,first,hintUsed,tries,done,secondsAt,pending,submitId,resultSaved}=v);
 if(!run?.questions?.[index])throw Error('invalid_answers');
 if(index===run.questions.length-1&&done&&rows.length===run.questions.length){
  const g=grade(run.questions,rows,{exam:run.kind==='exam'});
  renderResult({...run,answers:g.rows,result:g.result},false);
  if(saved.held().some(d=>d.run.id===run.id))showHeld();else await save();
 }else drawQuestion(true);
}
function back(){if(busy)return;if(params.get('from')==='daily'){location.href=classUrl('daily.html');return;}if(params.get('from')==='exams'||params.get('from')==='notebook'){location.href=classUrl(params.get('from')==='exams'?'exam.html':'notebook.html?mode=arithmetic');return;}if(screen==='entry')location.href=classUrl('./');else guard(enter);}
if($('math-again'))$('math-again').onclick=()=>guard(replayPractice);
$('start').onclick=()=>guard(()=>start());$('resume').onclick=()=>guard(resume);$('back').onclick=back;$('finish').onclick=back;$('submit').onclick=submit;$('next').onclick=()=>guard(next);$('hint-button').onclick=showHint;$('retry-save').onclick=()=>guard(save);$('clear-scratch').onclick=clearScratch;
window.addEventListener('keydown',e=>{if(screen!=='play'||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(/^\d$/.test(e.key)){e.preventDefault();key(e.key);}else if(e.key==='Backspace'){e.preventDefault();key('backspace');}else if(e.key==='Enter'&&!busy){e.preventDefault();done?guard(next):submit();}});
const scratch=mountScratch($('scratch'),$('scratch-panel'));
async function boot(){
 farm.mount();
 $('home-link').href=classUrl('./');$('demo-note').hidden=!demo;
 if(fixture){const r=await fetch('/arithmetic-fixture/session?class='+encodeURIComponent(currentClass));if(!r.ok)throw Error('authentication_required');fixtureSession=await r.json();}
 if(demo){let persistent;try{persistent=localStorage;}catch{}({student:client}=demoClients({storage:persistent,classId:currentClass}));$('identity').textContent='試玩小勇士';}

 else{if(!getSession())throw Error('authentication_required');client=createArithmeticClient({endpoint,classId:currentClass,getSession});$('identity').textContent=getSession().seat+' 號';}
 initialOwner=owner();let hero=PROFILE_CHARACTERS[0],heroName=hero.name;
 if(!demo&&!fixture){const s=getSession();try{const p=await readGameJson(classUrl(endpoint+'/api'),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({kind:'profile',seat:s.seat,token:s.token})},5000);hero=PROFILE_CHARACTERS.find(c=>c.id===p.avatar)||hero;heroName=p.nickname||p.name||hero.name;}catch{}}
 if(!stillHere())return;
 mountCharacter($('hero'),hero);$('hero-name').textContent=heroName;
 await enter();$('loading').hidden=true;if(!stillHere())return;
 const taskId=params.get('task'),reviewId=params.get('review');
 if(taskId){const task=[...bootstrap.exams,...bootstrap.assignments].find(t=>t.id===taskId);if(!task)throw Error('task_closed');await guard(()=>start(task));}
 else if(params.get('from')==='daily'){level=Number(params.get('max'))||10;for(const k of ['operation','skill','count'])if(params.has(k))$(k).value=params.get(k);drawLevels();await guard(()=>start());}
 else if(reviewId){const data=await client.request('notebook'),item=data.items.find(x=>x.questionId===reviewId);if(!item)throw Error('not_found');await guard(()=>start(null,item));}
}
boot().catch(e=>{
 $('loading').hidden=true;$('error').textContent=errorText(e);
 if(!bootstrap){
  const retry=button('重新載入',()=>location.reload(),'primary');
  retry.id='retry-boot';$('loading').after(retry);
 }
});
