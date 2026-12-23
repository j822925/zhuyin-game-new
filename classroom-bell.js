import {actorFigure,actorLabel,ownActor} from './class-actors.js?v=20261223-match1';
import {currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
const $=id=>document.getElementById(id),cid=encodeURIComponent(currentClass);
const host='zhuyin-api.j822925.workers.dev';
$('back').href=(currentClass==='grade2'?'grade2':'index')+'.html?class='+cid;
let identity=null,session;
try{
 session=createStudentSession({storage:sessionStorage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
 identity=session.read();
}catch{}
let ws,timeout,heartbeat,retryTimer,request,version=0,attempts=0,view,sending=false,last=0,running=false;
const same=()=>identity&&session.read()?.token===identity.token;
const profile=identity?ownActor(identity,currentClass).catch(()=>null):null;
function show(status,title,label,tip){
 document.body.dataset.state=status;
 $('status').textContent=title;$('tip').textContent=tip;
 $('bell').disabled=status!=='open';$('bell').querySelector('span').textContent=label;
 $('retry').hidden=status!=='offline'||!!retryTimer;
}
function render(){
 if(view.phase==='ended')show('ended','這輪已結束','休息一下','留在這裡，等老師開下一輪。');
 else if(view.phase==='waiting')show('waiting','等老師開鈴','準備好','聽老師問問題，開鈴再按。');
 else if(view.accepted)show('received','已收到','✓ 按好了','等老師點到你，再開口回答。');
 else if(sending)show('sending','確認中…','等一下','正在等老師那邊確認。');
 else show('open','可以搶答了！','按我！','按一次就好。');
}
function stop(){
 version++;running=false;clearTimeout(timeout);clearInterval(heartbeat);clearTimeout(retryTimer);retryTimer=null;
 request?.abort();request=null;ws?.close();ws=null;view=null;sending=false;
}
function login(){
 stop();show('login','請先登入','回廣場','請點左上角回學習廣場，用平常的帳號登入。');
}
function lost(auto=true){
 stop();
 if(auto&&!document.hidden&&navigator.onLine!==false&&attempts<2){
   attempts++;retryTimer=setTimeout(connect,attempts===1?1500:5000);
 }
 show('offline','連線中斷','暫停',retryTimer?'正在重新連線，先別按。':'請確認網路，再重新連線。');
}
function connect(){
 stop();if(document.hidden)return;
 if(!same())return login();
 if(navigator.onLine===false)return lost(false);
 running=true;const v=version;
 $('account').textContent=actorLabel(identity.seat);
 profile?.then(actor=>{
  if(!actor||!same())return;
  $('account').replaceChildren(actorFigure(actor),document.createTextNode(actorLabel(identity.seat,actor)));
 });
 show('waiting','正在連線…','等一下','請等畫面顯示可以搶答。');
 try{ws=new WebSocket('wss://'+host+'/bell/connect?class='+cid);}catch{return lost(false);}
 timeout=setTimeout(()=>lost(),12000);
 ws.onopen=()=>{if(v===version)ws.send(identity.token);};
 ws.onmessage=e=>{
   if(v!==version)return;
   last=Date.now();if(e.data==='pong')return;
   let next;try{next=JSON.parse(e.data);}catch{return lost(false);}
   if(next.version!=='bell-v2'||typeof next.accepted!=='boolean')return lost(false);
   if(!same())return login();
   if(next.roundId!==view?.roundId||next.accepted||next.phase==='ended'){request?.abort();request=null;sending=false;}
   if(!view){
    clearTimeout(timeout);
    // The platform answers ping without waking the room. Stop after an hour.
    const since=Date.now();
    heartbeat=setInterval(()=>{
      if(last< Date.now()-47000||Date.now()-since>=3600000)return lost(Date.now()-since<3600000);
      if(ws?.readyState===1)ws.send('ping');
    },20000);
   }
   view=next;render();
 };
 ws.onclose=e=>{if(v===version)e.code===4000?login():lost(![1008,1013].includes(e.code));};
}
$('bell').onclick=async()=>{
 if(!same())return login();
 if(!view||view.phase!=='open'||view.accepted||sending||ws?.readyState!==1)return;
 const v=version,roundId=view.roundId,ctrl=request=new AbortController();
 const current=()=>v===version&&request===ctrl;
 sending=true;render();
 const timer=setTimeout(()=>ctrl.abort(),9000);
 try{
   const r=await fetch('https://'+host+'/bell/hit',{method:'POST',cache:'no-store',signal:ctrl.signal,
     headers:{Authorization:'Bearer '+identity.token,'Content-Type':'application/json'},body:JSON.stringify({classId:currentClass,roundId})});
   if(!current())return;
   if([401,403].includes(r.status))return login();
   if(!r.ok)return lost(r.status===409);
   const result=await r.json();if(!current())return;
   if(result.roundId!==roundId||!result.accepted)return lost(false);
   view=result;sending=false;render();
 }catch{if(current())lost();}
 finally{clearTimeout(timer);if(current())request=null;}
};
$('retry').onclick=()=>{attempts=0;connect();};
addEventListener('offline',()=>lost(false));
addEventListener('online',()=>{if(!running&&!document.hidden&&attempts<2){attempts++;connect();}});
addEventListener('pagehide',stop);
addEventListener('pageshow',e=>{if(e.persisted&&!running)connect();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(!running)connect();});
connect();
