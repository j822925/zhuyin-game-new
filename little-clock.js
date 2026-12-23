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
 face.setAttribute('aria-label',(label?label+'，':'')+'順時針撥動紅色長針');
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
 if(!round||!dirty||inflight||!link.ready)return;
 if(!same()){link.stop();status('denied');return;}
 inflight={op:'time',id:crypto.randomUUID(),base:revision,round,minutes};
 dirty=false;
 if(!link.send(inflight)){link.interrupt();return;}
 timeout=setTimeout(()=>link.interrupt(),6000);
}
function setTime(value,finish=false){
 minutes=cycle(value);render();
 if(!round||!link.ready)return;
 dirty=true;
 if(finish)send();
 else if(!delay)delay=setTimeout(()=>{delay=null;send();},220);
}
function point(e){
 const r=face.getBoundingClientRect();
 return [(e.clientX-r.left)*400/r.width-200,(e.clientY-r.top)*400/r.height-200];
}
face.onpointerdown=e=>{
 if(turn||e.button!==0)return;
 const move=beginTurn(minutes,...point(e));if(!move)return;
 e.preventDefault();turn={id:e.pointerId,move};face.setPointerCapture(e.pointerId);render();
};
face.onpointermove=e=>{
 if(turn?.id!==e.pointerId)return;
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
$('seconds').onclick=()=>secondsOn(seconds===null);
function receive(d){
 if(!same()){link.stop();status('denied');return;}
 if(d.type==='state'){
  const changed=d.round!==round;
  resetQueue();delay=null;turn=null;
  round=d.open?d.round:'';
  if(!round){setReadouts();show(d.excluded?'本輪自己練習':'自己練習');render();return;}
  revision=d.board.rev;minutes=d.board.lines[0]?.[0]??d.start??420;
  setReadouts(d);
  if(changed)secondsOn(false);else render();
  show(revision?'已同步':'全班練習',true);
 }else if(d.type==='readouts'&&round&&d.round===round){
  // Keep the current drag and any unacknowledged hand movement intact.
  setReadouts(d);
 }else if(d.type==='ack'&&d.round===round&&inflight?.id===d.id){
  clearTimeout(timeout);revision=d.rev;inflight=null;show('已同步',true);
  if(dirty&&!turn)send();
 }
}
function status(s){
 if(s==='ready')return;
 resetQueue();delay=null;turn=null;round='';
 if(s==='denied'){setReadouts();return show('自己練習 · 請先登入');}
 if(s==='replaced')return show('另一台已開啟');
 if(s==='offline'||s==='limit')return show('未連線',false,true);
 show(s==='retrying'?'重新連線中':'連線中');
}
const link=boardSocket({url:api+'socket'+cid,receive,status,issue:async()=>{
 if(!same())throw Error('denied');
 const r=await fetch(api+'join'+cid,{method:'POST',headers:{Authorization:'Bearer '+identity.token,'Content-Type':'application/json'},body:'{}',cache:'no-store'});
 if([401,403].includes(r.status))throw Error('denied');
 if([429,503].includes(r.status))throw Error('limit');
 if(!r.ok)throw Error('network');
 return r.json();
}});
$('retry').onclick=()=>link.start();
function leave(){stopped=true;link.stop();resetQueue();turn=null;secondsOn(false);}
function resume(){if(!document.hidden&&stopped){stopped=false;if(same())link.start();else{setReadouts();show('自己練習');}}}
addEventListener('pagehide',leave);addEventListener('pageshow',resume);
document.addEventListener('visibilitychange',()=>document.hidden?leave():resume());
render();if(identity)link.start();
