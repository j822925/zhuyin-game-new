import {actorFigure,actorLabel,countdown} from './class-actors.js?v=20261223-match1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {boardSocket} from './whiteboard-core.js?v=20261222-board1';
import {cycle,words,digital,drawClock,beginTurn} from './clock-face.js?v=20261223-clock1';
const $=id=>document.getElementById(id),face=$('clock'),cid='?class='+encodeURIComponent(currentClass);
const api='https://zhuyin-api.j822925.workers.dev/clock/';
$('back').href=(currentClass==='grade2'?'grade2':'index')+'.html'+cid;
let session,identity;
try{
 session=createStudentSession({storage:sessionStorage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
 identity=session.read();
}catch{}
const same=()=>identity&&session.read()?.token===identity.token;
let minutes=420,seconds=null,marks=false,turn=null,tick,round='',revision=0,dirty=false,inflight,timeout,delay,stopped=false;
let quiz=null,answer=0,submitting=false;
const timer=countdown($('remaining'),n=>{
 if(!n&&quiz&&!quiz.closed){turn=null;quiz.elapsed=true;showQuiz();render();}
});
function showPlayer(actor,pose='idle'){
 $('title').hidden=!!actor;$('self').hidden=!actor;
 $('player').replaceChildren();
 if(actor)$('player').append(actorFigure(actor,pose,54),document.createTextNode(actorLabel(identity.seat,actor)));
}
const frozen=()=>!!quiz&&(quiz.closed||quiz.elapsed||quiz.preview||quiz.rank!=null||submitting||!round||!link.ready);
function adjust(unit,delta){
 if(quiz?.mode!=='read'||frozen())return;
 const size=unit===60?12:unit===10?6:10;
 const part=Math.floor(answer/unit)%size;
 answer+=((part+delta+size)%size-part)*unit;
 paintAnswer();
}
for(const [id,unit,name] of [['hours',60,'小時'],['tens',10,'分鐘十位'],['ones',1,'分鐘個位']]){
 const control=delta=>{
  const b=document.createElement('button');
  b.textContent=delta>0?'▲':'▼';b.setAttribute('aria-label',name+(delta>0?'增加':'減少'));
  b.onclick=()=>adjust(unit,delta);return b;
 };
 $(id).append(control(1),document.createElement('strong'),control(-1));
}
function paintAnswer(){
 const [h,m]=digital(answer).split(':');
 $('hours').children[1].textContent=h;
 $('tens').children[1].textContent=m[0];
 $('ones').children[1].textContent=m[1];
}
function showQuiz(){
 $('question').hidden=!quiz;
 face.hidden=!!quiz?.final;
 document.getElementById('my-result')?.remove();
 document.body.toggleAttribute('data-final',!!quiz?.final);
 if(!quiz){
  timer(null);showPlayer(null);
  delete document.body.dataset.mode;delete document.body.dataset.locked;
  face.removeAttribute('aria-disabled');return;
 }
 const reading=quiz.mode==='read',locked=frozen();
 const won=quiz.final?quiz.total?.cheer:quiz.rank>0;
 const pose=quiz.closed||!quiz.duration&&quiz.rank!=null?(won?'win':'lose'):'idle';
 showPlayer(quiz.actor,pose);
 $('player').className=pose;
 document.body.dataset.mode=quiz.mode;
 document.body.toggleAttribute('data-locked',locked);
 face.setAttribute('aria-disabled',String(locked||reading));
 $('prompt').textContent=quiz.preview?'看老師撥鐘':reading?'現在是幾點？':'請撥到';
 $('goal').hidden=reading;$('goal').textContent=reading||quiz.final?'':digital(quiz.target);
 $('answer-clock').hidden=!reading||quiz.preview;
 paintAnswer();
 for(const b of $('answer-clock').querySelectorAll('button'))b.disabled=locked;
 $('confirm-answer').disabled=$('confirm-answer').hidden=locked;
 if(quiz.final){
  $('prompt').textContent='全班總結算';
  $('answer-clock').hidden=true;$('goal').hidden=false;
  $('goal').textContent=quiz.total.score+' 分';
  $('feedback').textContent='第 '+quiz.total.place+' 名　'+(won?'太棒了！':'下次再加油！');
  const figure=actorFigure(quiz.actor,pose,360);
  figure.id='my-result';face.after(figure);
  return;
 }
 if(quiz.closed){
  $('feedback').textContent=(won?'✓ 答對了！':quiz.submitted?'再接再厲！':'時間到！')+'　答案 '+digital(quiz.target);
  return;
 }
 if(quiz.duration&&(quiz.submitted||quiz.elapsed)){
  $('feedback').textContent=quiz.submitted?'已交卷，等揭曉':'時間到！';return;
 }
 $('feedback').textContent=quiz.rank!=null?(quiz.rank?'✓ 答對了！第 '+quiz.rank+' 名':'已交卷，等老師講解'):
  submitting?'送出中…':!round||!link.ready?'等待連線':quiz.preview?'等老師出題':reading?'':'↻ 順時針撥紅色長針';
}
$('confirm-answer').onclick=()=>{
 if(!quiz||frozen()||turn)return;
 if(!same()){link.stop();status('denied');return;}
 const value=quiz.mode==='read'?answer:minutes;
 submitting=true;showQuiz();
 if(!link.send({op:'submit',round,id:crypto.randomUUID(),minutes:value})){link.interrupt();return;}
 timeout=setTimeout(()=>link.interrupt(),6500);
};
// Wait for the classroom settings before showing a time to a signed-in child.
let showDigits=!identity,showWords=!identity;
function setReadouts(d={}){
 showDigits=d.digits!==false;showWords=d.words!==false;
 renderReadouts();
}
function renderReadouts(){
 $('reading').hidden=!showDigits&&!showWords;
 $('digital').hidden=!showDigits;$('words').hidden=!showWords;
 $('digital').textContent=showDigits?digital(minutes):'';
 $('words').textContent=showWords?words(minutes):'';
 const label=showWords?words(minutes):showDigits?digital(minutes):'';
 face.setAttribute('aria-label',quiz?.mode==='read'?'老師的鐘面':(label?label+'，':'')+'順時針撥動紅色長針');
}
function render(){
 drawClock(face,minutes,{seconds,marks,active:!!turn});
 renderReadouts();
}
function show(s,live=false,retry=false){
 $('status').textContent=s;document.body.dataset.live=String(live);$('retry').hidden=!retry;
}
function resetQueue(){
 clearTimeout(timeout);clearTimeout(delay);inflight=null;dirty=false;
}
function send(){
 clearTimeout(delay);
 if(quiz||!round||!dirty||inflight||!link.ready)return;
 if(!same()){link.stop();status('denied');return;}
 inflight={op:'time',id:crypto.randomUUID(),base:revision,round,minutes};
 dirty=false;
 if(!link.send(inflight)){link.interrupt();return;}
 timeout=setTimeout(()=>link.interrupt(),6000);
}
function setTime(value,finish=false){
 minutes=cycle(value);render();
 if(quiz||!round||!link.ready)return;
 dirty=true;
 if(finish)send();
 else if(!delay)delay=setTimeout(()=>{delay=null;send();},220);
}
function point(e){
 const r=face.getBoundingClientRect();
 return [(e.clientX-r.left)*400/r.width-200,(e.clientY-r.top)*400/r.height-200];
}
face.onpointerdown=e=>{
 if(turn||e.button!==0||quiz?.mode==='read'||frozen())return;
 const move=beginTurn(minutes,...point(e));if(!move)return;
 e.preventDefault();turn={id:e.pointerId,move};face.setPointerCapture(e.pointerId);render();
};
face.onpointermove=e=>{
 if(turn?.id!==e.pointerId||frozen())return;
 const m=turn.move(...point(e));if(m!==minutes)setTime(m);
};
function finish(e){
 if(turn?.id!==e.pointerId)return;
 if(e.type==='pointerup')face.onpointermove(e);
 turn=null;render();send();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])face.addEventListener(event,finish);
$('marks').onclick=()=>{marks=!marks;$('marks').setAttribute('aria-pressed',String(marks));render();};
function secondsOn(on){
 clearInterval(tick);seconds=on?0:null;
 $('seconds').setAttribute('aria-pressed',String(on));$('second-label').hidden=!on;
 if(on)tick=setInterval(()=>{
  if(turn||document.hidden)return;
  seconds=(seconds+1)%60;
  if(!seconds)setTime(minutes+1,true);else render();
 },1000);
 render();
}
$('seconds').onclick=()=>{if(!quiz)secondsOn(seconds===null);};
function receive(d){
 if(!same()){link.stop();status('denied');return;}
 if(d.type==='state'){
  const changed=d.round!==round;
  resetQueue();delay=null;turn=null;
  round=d.open?d.round:'';
  const keepDraft=round&&quiz?.round===round;
  submitting=false;
  quiz=round&&d.mode?{round,mode:d.mode,target:d.target,preview:d.preview,
   actor:d.actor,duration:d.duration,closed:d.closed,final:d.final,total:d.total,submitted:d.board.submitted,
   rank:d.duration?(d.board.submitted?Number(!!d.board.correct):null):d.board.rank}:null;
  timer(quiz?d:null);
  if(quiz){
   if(!keepDraft)answer=0;
   if(quiz.rank!=null)answer=d.board.lines[0][0];
   minutes=quiz.mode==='read'?quiz.target:quiz.rank!=null?answer:keepDraft?minutes:d.start;
   marks=false;$('marks').setAttribute('aria-pressed','false');
   setReadouts({digits:false,words:false});secondsOn(false);showQuiz();
   show(quiz.final?'已結算':quiz.closed?'已揭曉':quiz.rank!=null?'已交卷':quiz.preview?'跟著老師':'作答中',true);
   return;
  }
  showQuiz();
  if(round)showPlayer(d.actor);
  if(!round){setReadouts();show(d.excluded?'本輪自己練習':'自己練習');render();return;}
  revision=d.board.rev;minutes=d.board.lines[0]?.[0]??d.start??420;
  setReadouts(d);
  if(changed)secondsOn(false);else render();
  show(revision?'已同步':'全班練習',true);
 }else if(d.type==='guide'&&quiz?.preview&&round&&d.round===round){
  minutes=d.target;render();
 }else if(d.type==='readouts'&&!quiz&&round&&d.round===round){
  // Keep the current drag and any unacknowledged hand movement intact.
  setReadouts(d);
 }else if(d.type==='ack'&&d.round===round&&inflight?.id===d.id){
  clearTimeout(timeout);revision=d.rev;inflight=null;show('已同步',true);
  if(dirty&&!turn)send();
 }
}
function status(s){
 if(s==='ready')return;
 timer(null);
 resetQueue();delay=null;turn=null;round='';
 submitting=false;showQuiz();
 if(s==='denied'){showPlayer(null);if(!quiz)setReadouts();return show('自己練習 · 請先登入');}
 if(s==='replaced')return show('另一台已開啟');
 if(s==='offline'||s==='limit')return show('未連線',false,true);
 show(s==='retrying'?'重新連線中':'連線中');
}
const link=boardSocket({url:api+'socket'+cid,receive,status,issue:async()=>{
 if(!same())throw Error('denied');
 const r=await fetch(api+'join'+cid,{method:'POST',headers:{Authorization:'Bearer '+identity.token,'Content-Type':'application/json'},body:'{}',cache:'no-store'});
 if(r.status===403&&(await r.clone().json().catch(()=>null))?.error==='activity_unavailable'){
   link.stop();quiz=null;showQuiz();show('自己練習');setReadouts();render();throw Error('denied');
 }
 if([401,403].includes(r.status))throw Error('denied');
 if([429,503].includes(r.status))throw Error('limit');
 if(!r.ok)throw Error('network');
 return r.json();
}});
$('retry').onclick=()=>link.start();
function leave(){timer(null);stopped=true;link.stop();resetQueue();turn=null;submitting=false;showQuiz();secondsOn(false);}
function resume(){if(!document.hidden&&stopped){stopped=false;if(same())link.start();else{quiz=null;showQuiz();setReadouts();show('自己練習');}}}
addEventListener('pagehide',leave);addEventListener('pageshow',resume);
document.addEventListener('visibilitychange',()=>document.hidden?leave():resume());
render();if(identity)link.start();
