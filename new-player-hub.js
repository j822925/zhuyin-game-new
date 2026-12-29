import {lessons,createTrial,destination,guideAccess} from './new-player-model.js?v=20261221-entry1';
import {currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {createApiClient} from './api-client.js?v=20261220-health1';
import {journeyProgress} from './new-player-route.js?v=20261220-guidepath3';
const $=id=>document.getElementById(id),params=new URL(location.href).searchParams;
const ordinary='index.html?class=main&v=20261221-entry1';
const stopVoice=()=>globalThis.speechSynthesis?.cancel();
function message(text,canRetry=false){
 const panel=$('np-wait')||document.createElement('main');
 panel.id='np-wait';panel.hidden=false;
 const p=document.createElement('p'),a=document.createElement('a');p.textContent=text;a.href=ordinary;a.textContent='回學習廣場';
 panel.replaceChildren(p,a);
 if(canRetry){const b=document.createElement('button');b.textContent='再試一次';b.onclick=()=>location.reload();panel.append(b);}
 document.body.replaceChildren(panel);document.body.className='np-page';document.documentElement.removeAttribute('data-adventure-boot');
}
async function launch(){
 if(currentClass!=='main'||params.getAll('class').length>1)return message('請回到自己的學習廣場。');
 const id=params.get('lesson');
 if(!id||id==='single'||id==='spelling'){
  const href=new URL(destination(id));href.searchParams.set('startGuide','1');
  location.replace(href);return;
 }
 const tab=sessionStorage,disk=localStorage;
 const sessions=createStudentSession({storage:tab,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
 const user=sessions.read();
 if(!user){location.replace(ordinary);return;}
 const owner=()=>{const active=sessions.read();return active?.seat===user.seat&&active.token===user.token;};
 const endpoint='https://zhuyin-api.j822925.workers.dev/api';
 const profile=await createApiClient(endpoint,{timeoutMs:15000}).post({kind:'profile',seat:user.seat,token:user.token});
 if(!owner())return location.replace(ordinary);
 if(profile.error==='authentication_required'){sessions.clear();location.replace(ordinary);return;}
 if(profile.error)return message('暫時連不上學習廣場，請再試一次。',true);
 const access=guideAccess(profile,user.seat,currentClass,params);
 if(!access)return message('請回學習廣場，重新開啟新手教學。');
 const trial=createTrial(disk,tab,owner,access.space);
 const active=()=>trial.current()&&trial.session.getItem('guiding')==='1'&&
  trial.disk.getItem('paused')!=='1'&&!journeyProgress(trial.disk).has('done');
 if(!active()){location.replace(ordinary);return;}
 const check=()=>{if(!active())location.replace(ordinary);};
 addEventListener('storage',check);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload();else check();});
 addEventListener('pagehide',()=>{stopVoice();document.body.hidden=true;});
 const selected=lessons.find(x=>x.id===id)||(id==='island'?{id,page:'adventure-preview.html'}:null);
 const allowed=['demo','v','class','lesson',id==='island'?'returnFarm':'guideFarm'];
 if(!selected||params.get('demo')!=='1'||[...params.keys()].some(k=>!allowed.includes(k)||params.getAll(k).length!==1)){
  location.replace(destination(selected?.id));return;
 }
 // Keep the login in this closure. Only the verified island needs a
 // reader for the class's currently enabled battle lessons.
 if(id==='island'){
  const {guideBattleReader}=await import('./new-player-battle.js?v=20261219-guidebattle1');
  trial.readBattle=guideBattleReader({current:trial.current,session:sessions.read,endpoint});
 }
 const {openLesson}=await import('./new-player-stage.js?v=20261229-stride3');
 if(active())await openLesson(selected,trial);
}
launch().catch(()=>message('新手教學還沒載入完成，請再試一次。',true));
