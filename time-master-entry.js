import {currentClass,classUrl,classStorageKey} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
const demo=new URLSearchParams(location.search).get('demo')==='1';
let storage;try{storage=sessionStorage;}catch{}
const sessions=createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
const url=classUrl('time-master.html?v=20261223-time2'+(demo?'&demo=1':''));
function attach(){
 const worlds=document.querySelector('#home .worlds');
 if(!worlds)return;
 const s=sessions.read(),visible=demo||!!s&&s.seat===document.querySelector('#seat')?.value;
 let link=document.getElementById('time-master-entry');
 if(!visible){link?.remove();return;}
 if(!link){
  link=document.createElement('a');link.id='time-master-entry';link.className='world forest';link.href=url;
  link.style.textDecoration='none';
  link.innerHTML='<h3 class="home-level-title">時間達人</h3><span class="world-art" aria-hidden="true"><img class="character-portrait" src="time-master-cover.svg?v=20261223-clock3" alt="" draggable="false" style="align-self:center;object-fit:contain;max-width:96%;max-height:98%"></span><span class="world-status">開始玩 →</span>';
  worlds.append(link);
 }
 const math=document.getElementById('arithmetic-island-entry');
 if(math&&math.parentElement===worlds&&math.nextElementSibling!==link)math.after(link);
 const grid=document.querySelector('#teacher-testing-hub .teacher-test-grid');
 if(demo&&grid&&!grid.querySelector('[data-time-trial]')){
  const a=document.createElement('a');a.href=url;a.dataset.timeTrial='1';
  a.innerHTML='<b>時間達人</b><span>看鐘面，選時間。</span>';grid.append(a);
 }
}
new MutationObserver(attach).observe(document.body,{subtree:true,childList:true});
for(const event of ['student-session-change','pageshow','change'])window.addEventListener(event,attach);
attach();
