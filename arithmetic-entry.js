const mathStyle=document.createElement('link');mathStyle.rel='stylesheet';mathStyle.href=new URL('./arithmetic-hub.css?v=20261115-math3',import.meta.url).href;document.head.append(mathStyle);
import {withDeadline} from './game-requests.js?v=20261220-health1';
import {classUrl,currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
const demo=new URLSearchParams(location.search).get('demo')==='1';
let storage;try{storage=sessionStorage;}catch{}
const sessions=createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
let checked='',permitted=demo,active=null,expiry,retry;
function identity(session){return !session?'':session.seat+':'+session.token;}
function check(session){
 const controller=new AbortController();active=controller;
 withDeadline(async signal=>{
  const r=await fetch('https://zhuyin-api.j822925.workers.dev/arithmetic/access',{
   method:'POST',credentials:'omit',cache:'no-store',signal,
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.token},
   body:JSON.stringify({classId:currentClass})
  });
  if(r.status===401||r.status===403)return false;
  if(!r.ok)throw Error('access_unavailable');
  return (await r.json()).available===true;
 },12000,controller.signal).then(allowed=>{
  if(active===controller&&identity(sessions.read())===checked)permitted=allowed;
 },()=>{
  if(active!==controller||identity(sessions.read())!==checked)return;
  retry=document.createElement('button');retry.type='button';retry.id='arithmetic-access-retry';
  retry.textContent='加減玩未載入，點這裡重試';retry.className='secondary';
  retry.onclick=()=>{checked='';refresh();};
  document.querySelector('#home .worlds')?.after(retry);
 }).finally(()=>{if(active===controller){active=null;refresh();}});
}
function attach(){
 const worlds=document.querySelector('#home .worlds');if(!worlds)return;
 let link=document.getElementById('arithmetic-island-entry');
 const session=sessions.read(),key=identity(session);
 if(!demo&&checked!==key){
  active?.abort();active=null;clearTimeout(expiry);retry?.remove();retry=null;
  link?.remove();link=null;permitted=false;checked=key;
  if(session){
   expiry=setTimeout(refresh,Math.min(2147483647,Math.max(0,session.expires-Date.now()+5)));
   check(session);
  }
 }
 if(!permitted){link?.remove();return;}if(link)return;
 link=document.createElement('a');link.id='arithmetic-island-entry';link.className='world forest';link.href=classUrl('arithmetic.html'+(demo?'?demo=1':''));link.innerHTML='<h3 class="home-level-title">加減玩</h3><span class="world-art" aria-hidden="true"><img loading="eager" decoding="async" class="character-portrait" src="arithmetic-cover.svg?v=20261223-clock3" alt="" draggable="false" style="align-self:center;object-fit:contain;max-width:96%;max-height:98%"></span><span class="world-status">開始玩 →</span>';worlds.append(link);
}
function trial(){const grid=document.querySelector('#teacher-testing-hub .teacher-test-grid');if(!demo||!grid||grid.querySelector('[data-math-trial]'))return;const a=document.createElement('a');a.dataset.mathTrial='1';a.href=classUrl('arithmetic.html?demo=1');a.innerHTML='<b>＋ 加減玩</b><span>選範圍、計算打怪。</span>';grid.append(a);}
function refresh(){attach();if(demo)trial();}
refresh();
const home=document.getElementById('home');
if(home)new MutationObserver(refresh).observe(home,{childList:true,subtree:true});
window.addEventListener('pageshow',refresh);
window.addEventListener('student-session-change',refresh);
window.addEventListener('online',()=>{if(retry)retry.click();});
