import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {colors,applyInk,renderInk,addPoint,boardSocket} from './whiteboard-core.js?v=20261222-board1';
const $=id=>document.getElementById(id),api='https://zhuyin-api.j822925.workers.dev/whiteboard/';
const cid='?class='+encodeURIComponent(currentClass),paper=$('paper');
$('back').href=(currentClass==='grade2'?'grade2':'index')+'.html'+cid;
let session,identity;
try{
 session=createStudentSession({storage:sessionStorage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
 identity=session.read();
}catch{}
const same=()=>identity&&session.read()?.token===identity.token;
let round='',open=false,confirmed=[],rev=0,live=null,pointer=null,queue=[],color=0,width=1,erase=false;
let timer,delay,due=0,liveTimer,frame,full=false,offline=false,notice='',stopped=false;
const commands=[...document.querySelectorAll('#edits button')];
const buttons=(parent,labels,select)=>{
 const out=labels.map((s,i)=>{
  const button=document.createElement('button'),mark=document.createElement('i');
  if(parent==='palette')mark.style.backgroundColor=colors[i];
  button.title=s;button.setAttribute('aria-label',s);button.append(mark);
  button.onclick=()=>{select(i);tools();};$(parent).append(button);commands.push(button);return button;
 });return out;
};
const palette=buttons('palette',['黑色','紅色','藍色','綠色','紫色','橘色'],i=>{color=i;erase=false;});
const sizes=buttons('sizes',['細筆','中筆','粗筆'],i=>{width=i;});
function draft(){return queue.reduce((list,item)=>applyInk(list,item),confirmed);}
function draw(){
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;renderInk(paper,draft(),live);});
}
function tools(){
 const locked=!open||!link.ready||!!live||offline;
 for(const button of commands)button.disabled=locked;
 if(!locked&&!draft().length)$('undo').disabled=$('clear').disabled=true;
 palette.forEach((b,i)=>b.setAttribute('aria-pressed',String(!erase&&color===i)));
 sizes.forEach((b,i)=>b.setAttribute('aria-pressed',String(width===i)));
 $('erase').setAttribute('aria-pressed',String(erase));
 paper.setAttribute('aria-disabled',String(!open||offline));
}
function cover(title,tip,canRetry=false){
 $('cover').hidden=false;$('title').textContent=title;$('guide').textContent=tip;
 $('status').textContent=title;$('retry').hidden=!canRetry;document.body.dataset.sync='';
 tools();
}
function show(){
 draw();tools();if(!open||offline)return;
 $('cover').hidden=true;$('retry').hidden=true;
 $('status').textContent=notice||(full?'快寫滿了，請復原或清空後繼續。':live?'正在畫…':queue.length?'正在同步…':rev?'✓ 已同步給老師':'可以寫了，老師會看到你的白板。');
 document.body.dataset.sync=queue.length||full||notice?'':'ok';
}
function cancel(){
 clearTimeout(liveTimer);liveTimer=0;live=null;pointer=null;
 clearTimeout(timer);clearTimeout(delay);
}
function status(s){
 if(s==='ready')return;
 cancel();offline=true;
 if(s==='denied'||s==='replaced'||s==='limit'){
  queue=[];open=false;confirmed=[];round='';rev=0;draw();
  if(s==='denied')return cover('請先登入','請點左上角回廣場，用原來的帳號登入。');
  if(s==='replaced')return cover('已在另一台開啟','請使用剛開啟的小白板。');
  return cover('暫停連線','請稍等再試。',true);
 }
 if(s==='offline')cover('連線中斷','請檢查網路，再重新連線。',true);
 else if(s==='retrying'||round)cover('正在重新連線','先停一下，等畫面恢復再寫。');
 else cover('正在連線…','老師開啟後，就可以畫圖或寫字。');
}
async function issue(){
 if(!same())throw Error('denied');
 const r=await fetch(api+'join'+cid,{method:'POST',headers:{Authorization:'Bearer '+identity.token,'Content-Type':'application/json'},body:'{}',cache:'no-store'});
 if([401,403].includes(r.status))throw Error('denied');
 if([429,503].includes(r.status))throw Error('limit');
 if(!r.ok)throw Error('network');
 return r.json();
}
function receive(d){
 if(!same()){link.stop();status('denied');return;}
 if(d.type==='state'){
  cancel();offline=false;
  if(d.round!==round||!d.open){queue=[];notice='';full=false;}
  round=d.round;open=d.open;rev=d.board?.rev||0;confirmed=d.board?.lines||[];
  if(!open){
    draw();
    if(d.excluded)return cover('這輪沒有加入','請讓老師確認班級和座號。');
    return cover(round?'這輪已結束':'等老師開啟','留在這裡，老師開啟後就能寫。');
  }
  // A lost receipt is reconciled first. Only the same unfinished action
  // may be sent once more, and never against a newer board revision.
  if(queue.length&&queue[0].id===d.board?.last)queue.shift();
  const next=queue[0];
  if(next?.attempts&&(next.base!==rev||next.attempts>=2)){
   queue=[];notice='已恢復最後同步的畫面，請確認後再寫。';
  }else if(next)next.sent=false;
  show();flush();return;
 }
 if(d.round!==round)return;
 if(d.type==='full'){queue=[];full=true;clearTimeout(timer);return;}
 if(d.type!=='ack'||d.id!==queue[0]?.id||d.rev!==rev+1)return;
 clearTimeout(timer);rev=d.rev;confirmed=applyInk(confirmed,queue.shift());show();flush();
}
const link=boardSocket({issue,url:api+'socket'+cid,status,receive});
function flush(){
 const item=queue[0];if(!item||item.sent||!link.ready||!open||offline)return;
 if(!same()){link.stop();status('denied');return;}
 if(due>Date.now()){clearTimeout(delay);delay=setTimeout(flush,due-Date.now()+1);return;}
 due=Date.now()+95;item.base=rev;item.sent=true;item.attempts++;
 const {id,op,line}=item;
 if(!link.send({id,round,op,line,base:rev})){item.sent=false;return link.interrupt();}
 timer=setTimeout(()=>link.interrupt(),6500);
}
function edit(op,line){
 if(!open||!link.ready||offline)return;
 if(op!=='draw')full=false;
 notice='';queue.push({id:crypto.randomUUID(),op,line,attempts:0});show();flush();
}
function sample(e){
 const box=paper.getBoundingClientRect();
 const events=e.getCoalescedEvents?.()||[];
 for(const point of events.length?events:[e])addPoint(live,1000*(point.clientX-box.left)/box.width,640*(point.clientY-box.top)/box.height);
 draw();
 if(!liveTimer&&!queue.length)liveTimer=setTimeout(()=>{
  liveTimer=0;
  if(live&&open&&!queue.length&&link.ready&&same())link.send({op:'live',line:live,base:rev,round});
 },155);
}
paper.addEventListener('pointerdown',e=>{
 if(!open||!link.ready||offline||live||!e.isPrimary||e.button!==0||full)return;
 if(!same()){link.stop();status('denied');return;}
 if(queue.length>=30){notice='正在同步，請稍等一下再寫。';show();return;}
 e.preventDefault();pointer=e.pointerId;paper.setPointerCapture(pointer);notice='';
 live=[erase?6:color,width];sample(e);show();
});
paper.addEventListener('pointermove',e=>{if(live&&pointer===e.pointerId){e.preventDefault();sample(e);}});
function finish(e){
 if(!live||e.pointerId!==pointer)return;
 if(e.type==='pointerup')sample(e);
 clearTimeout(liveTimer);liveTimer=0;const line=live;live=null;pointer=null;
 edit('draw',line);
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])paper.addEventListener(event,finish);
paper.addEventListener('contextmenu',e=>e.preventDefault());
$('erase').onclick=()=>{erase=!erase;tools();};
$('undo').onclick=()=>edit('undo');
$('clear').onclick=()=>{if(confirm('要清空自己的白板嗎？'))edit('clear');};
$('retry').onclick=()=>link.start();
function leave(){stopped=true;link.stop();cancel();offline=true;cover('暫停中','回到白板時會重新確認。');}
function resume(){if(stopped&&!document.hidden){stopped=false;if(same())link.start();else status('denied');}}
addEventListener('pagehide',leave);
addEventListener('pageshow',resume);
document.addEventListener('visibilitychange',()=>document.hidden?leave():resume());
if(identity){$('owner').textContent=identity.seat+' 號';link.start();}else status('denied');
