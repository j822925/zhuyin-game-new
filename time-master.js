import {currentClass,classStorageKey,classUrl} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {levels,portrait,label,makeRound,roundFromId} from './time-master-core.js?v=20261223-time2';
import {drawClock,digital,words} from './clock-face.js?v=20261223-clock1';
const $=id=>document.getElementById(id),demo=new URLSearchParams(location.search).get('demo')==='1';
let storage;try{storage=sessionStorage;}catch{}
const session=createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
const original=session.read();
const allowed=()=>demo||!!original&&session.read()?.token===original.token;
const task=new URL(location.href).searchParams;
const home=task.get('from')==='daily'&&!demo?classUrl('daily.html'):classUrl((currentClass==='grade2'?'grade2':'index')+'.html'+(demo?'?demo=1':''));
$('home').href=$('return').href=home;
let level=0,questions=[],results=[],answered=false,reviewing=false;
// Send once after the last answer, even if the child goes straight home.
// Retrying a lost response uses the original round ID.
let runId='',claim=null;
async function collect(item){
 if(!item||item.busy||item.done||demo||!allowed())return;
 item.busy=true;
 $('claim').hidden=true;
 $('award').hidden=false;$('award').textContent='正在記錄…';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{
  const r=await fetch('https://zhuyin-api.j822925.workers.dev/time-master/claim?class='+encodeURIComponent(currentClass),{
   method:'POST',cache:'no-store',keepalive:true,signal:controller.signal,
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+original.token},
   body:JSON.stringify(item.payload)
  });
  if(claim!==item||!allowed())return;
  if(r.status===401){show('login');return;}
  if(!r.ok)throw Error('retry');
  const d=await r.json();
  if(claim!==item||!allowed())return;
  if(![0,1].includes(d.stars)||!Number.isInteger(d.earned))throw Error('retry');
  item.done=true;
  $('award').textContent=d.mistakes?'已完成一回合，全對可得一星。':d.stars?'⭐ +1　今天已領 '+d.earned+' / 30 顆星':'今天已領滿 30 顆星，明天再來！';
 }catch{
  if(item===claim&&allowed()){
   $('award').textContent='尚未確認紀錄，請再試一次。';$('claim').hidden=false;
  }
 }finally{clearTimeout(timer);item.busy=false;}
}
$('claim').onclick=()=>collect(claim);
function show(id){
 const view=allowed()?id:'login';
 for(const panel of document.querySelectorAll('main>section'))panel.hidden=panel.id!==view;
 $('pick').hidden=!['play','result'].includes(view);window.scrollTo(0,0);
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function choose(index){
 level=index;
 [...$('levels').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===level)));
}
levels.forEach((v,i)=>{
 const b=document.createElement('button'),c=document.createElement('canvas');
 c.width=c.height=350;c.setAttribute('aria-hidden','true');
 b.append(node('small','第 '+(i+1)+' 關'),c,node('strong',v.title),node('span',v.example));
 drawClock(c,v.face);
 b.onclick=()=>choose(i);$('levels').append(b);
});
function start(retry=false){
 if(!allowed())return show('login');
 reviewing=retry;claim=null;$('award').hidden=$('claim').hidden=true;
 runId=demo||retry?'':crypto.randomUUID();
 questions=retry?results.filter(r=>!r.ok).map(r=>r.q):demo?makeRound(level):roundFromId(level,runId);
 results=[];$('progress').replaceChildren(...questions.map(()=>node('i','')));
 $('helper').src=$('mascot').src=portrait(level);
 $('stage').textContent=retry?'再練錯題':levels[level].title;
 show('play');ask();
}
function ask(){
 answered=false;
 const n=results.length,q=questions[n];
 $('progress').children[n].className='current';
 $('count').textContent=(n+1)+' / '+questions.length;
 drawClock($('dial'),q.start);
 $('question').textContent=q.add?'再過 '+q.add+' 分鐘是幾點？':'現在是幾點？';
 $('feedback').textContent='';$('next').hidden=true;
 $('answers').className=q.isDigital?'digital':level<2?'short':'long';
 $('answers').replaceChildren();
 for(const value of q.options){
  const b=node('button',label(value,q.isDigital));b.dataset.value=String(value);
  b.onclick=()=>answer(value);$('answers').append(b);
 }
}
function answer(value){
 if(answered)return;
 if(!allowed())return show('login');
 answered=true;
 const n=results.length,q=questions[n],ok=value===q.answer;
 results.push({q,value,ok});
 if(!demo&&!reviewing&&runId&&results.length===10){
  claim={payload:{id:runId,level,record:true,answers:results.map(r=>r.value)}};
  void collect(claim);
 }
 $('progress').children[n].className=ok?'right':'wrong';
 for(const b of $('answers').children){
  b.disabled=true;
  if(+b.dataset.value===q.answer)b.className='right';
  else if(+b.dataset.value===value)b.className='wrong';
 }
 const intro=ok?'答對了！':'再看一下';
 const clue=q.add?digital(q.start)+' ＋ '+q.add+' 分 ＝ '+digital(q.answer):digital(q.answer)+'　'+words(q.answer);
 $('feedback').replaceChildren(node('strong',intro),node('span',clue));
 $('feedback').className=ok?'good':'look';
 $('next').textContent=n===questions.length-1?'看成績 ▶':'下一題 ▶';
 $('next').hidden=false;
}
function finish(){
 const mistakes=results.filter(r=>!r.ok);
 $('score').textContent='答對 '+(results.length-mistakes.length)+' / '+results.length+' 題';
 $('finish').textContent=mistakes.length?(reviewing?'訂正完成！':'挑戰完成！'):'全部答對了！';
 $('retry').hidden=!mistakes.length;
 $('review').replaceChildren();
 for(const {q,value} of mistakes){
  const card=node('article',''),clock=document.createElement('canvas');clock.width=clock.height=260;
  drawClock(clock,q.start);card.append(clock);
  const info=node('div','');if(q.add)info.append(node('b','再過 '+q.add+' 分鐘'));
  info.append(node('del',label(value,q.isDigital)),node('strong',digital(q.answer)+'　'+words(q.answer)));card.append(info);
  $('review').append(card);
 }
 show('result');
}
$('next').onclick=()=>{if(answered)results.length<questions.length?ask():finish();};
$('start').onclick=$('repeat').onclick=()=>start();
$('retry').onclick=()=>start(true);
$('pick').onclick=()=>show('entry');
addEventListener('pageshow',()=>{if(!allowed())show('login');});
if(demo)$('entry').querySelector('p').textContent='試玩每回合 10 題，不發星星。';
const pickLevel=Number(task.get('timeLevel'));choose(Number.isInteger(pickLevel)&&levels[pickLevel]?pickLevel:0);show('entry');
if(task.get('from')==='daily'&&!demo)$('home').textContent=$('return').textContent='↩ 每日任務';
