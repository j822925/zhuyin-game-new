import {readGameJson} from './game-requests.js?v=20261220-health1';
import {classUrl,classStorageKey} from './class-context.js?v=20261023-exam1';
import {readingLaunchEnvironment,readingLaunchPlan} from './reading-launch.js?v=20261025-homegallery1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
const $=id=>document.getElementById(id),el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
let storage;try{storage=sessionStorage;}catch{}
const sessions=createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
const endpoint=['localhost','127.0.0.1'].includes(location.hostname)?location.origin:'https://zhuyin-api.j822925.workers.dev';
let generation=0,activeRequest;
function launch(task){const mode=task.mode;if(mode==='time-master'){const u=new URL(classUrl('time-master.html'));u.searchParams.set('from','daily');if(task.timeLevel!=null)u.searchParams.set('timeLevel',task.timeLevel);return u.href;}if(mode==='reading'){const plan=readingLaunchPlan(location.href,readingLaunchEnvironment());return plan.safariUrl||plan.browserUrl;}if(['hanzi-copy','hanzi-name-writing','hanzi-name-copy'].includes(mode)){const u=new URL(classUrl('hanzi-copy.html'));u.searchParams.set('mode',mode.slice(6));u.searchParams.set('return','daily');return u.href;}let href=mode==='arithmetic'?'arithmetic.html':mode.startsWith('hanzi-')?'hanzi.html':mode==='tone'?'tone.html':mode==='reading'?'reading.html':'./';const url=new URL(classUrl(href));url.searchParams.set('from','daily');if(mode.startsWith('hanzi-'))url.searchParams.set('mode',mode.slice(6));if(['single','spelling','zhuyin'].includes(mode))url.searchParams.set('dailyMode',mode);if(task.config)for(const k of ['max','operation','skill','count'])url.searchParams.set(k,task.config[k]);return url.href;}
function card(host,task,href){const row=el('article');row.className='task'+(task.done>=task.requiredRounds?' done':'');const info=el('div'),title=el('h2',task.label||task.title),progress=el('progress');progress.max=task.requiredRounds;progress.value=Math.min(task.done,task.requiredRounds);progress.setAttribute('aria-label','已完成回合');info.append(title,el('p','已完成 '+task.done+'／'+task.requiredRounds+' 回合'));if(task.mode==='zhuyin')info.append(el('p','每回合 5 題，答對 3～4 題得 2 星，全對得 5 星。每天最多 50 星。'));if(task.config)info.append(el('p',task.config.max+' 以內 · '+({mix:'加減混合',add:'加法',sub:'減法'})[task.config.operation]+' · '+({mixed:'綜合',basic:'不進位／不退位',regroup:'進位／退位'})[task.config.skill]+' · '+task.config.count+' 題'));info.append(progress);const a=el('a',task.done>=task.requiredRounds?'完成了，再練一次':'開始任務 →');a.className='start';a.href=href;row.append(info,a);host.append(row);}
async function load(){
 activeRequest?.abort();
 const controller=new AbortController();
 activeRequest=controller;
 const ticket=++generation,session=sessions.read();
 $('reload').disabled=true;
 $('tasks').replaceChildren();$('assignments').replaceChildren();
 $('legacy').hidden=true;$('reward').textContent='';$('date').textContent='';
 $('status').textContent='讀取每日任務…';
 try{
  if(!session)throw Error('login');
  const data=await readGameJson(classUrl(endpoint+'/learning/daily'),{
   headers:{Authorization:'Bearer '+session.token},cache:'no-store',signal:controller.signal
  },15000);
  if(ticket!==generation)return;
  if(sessions.read()?.token!==session.token)throw Error('login');
  if(!Array.isArray(data?.tasks))throw Error('network');
  const tasks=data.tasks,assignments=Array.isArray(data.assignments)?data.assignments:[];
  const rows=document.createDocumentFragment(),extras=document.createDocumentFragment();
  for(const task of tasks)card(rows,task,launch(task));
  for(const t of assignments){
   const u=new URL(classUrl(t.game==='hanzi'?'hanzi.html':'arithmetic.html'));
   u.searchParams.set('task',t.id);u.searchParams.set('from','daily');card(extras,t,u.href);
  }
  $('date').textContent=data.day||'';
  $('status').textContent=data.exempt?'老師已設定今天免做，仍然可以自由練習。':!tasks.length?'今天沒有新的每日任務，可以到學習廣場自由練習。':tasks.every(t=>t.done>=t.requiredRounds)?'今天的任務全部完成了！':'完成一回合並儲存，就會記在這裡。';
  $('tasks').replaceChildren(rows);$('assignments').replaceChildren(extras);
  $('legacy').hidden=!assignments.length;
  if(data.reward?.earned!=null&&data.reward.limit!=null)$('reward').textContent='看注音寫國字首次寫對 3 題以上得 1 星，全對得 3 星。看國字拼注音全對得 3 星，加減玩全對得 2 星。兩關今天已獲得 '+data.reward.earned+'／'+data.reward.limit+' 星，達上限仍可繼續練習。';
 }catch(e){
  if(ticket!==generation)return;
  $('status').textContent=e.message==='login'||e.status===401||e.status===403?'請回學習廣場登入，再來查看每日任務。':'暫時讀不到任務，請按重新讀取。';
 }finally{
  if(ticket===generation){activeRequest=null;$('reload').disabled=false;}
 }
}
window.addEventListener('pagehide',()=>{generation++;activeRequest?.abort();});
$('home').href=classUrl('./');$('reload').onclick=load;load();window.addEventListener('pageshow',e=>{if(e.persisted)load();});
