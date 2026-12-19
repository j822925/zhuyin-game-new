import {lessons,places,createTrial,destination} from './new-player-model.js?v=20261219-guide1';
import {currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {createApiClient} from './api-client.js?v=20260926-classes1';
const $=id=>document.getElementById(id),params=new URL(location.href).searchParams;
const ordinary='index.html?class=main',login=ordinary+'&startGuide=1&v=20261219-guide1';
const stopVoice=()=>globalThis.speechSynthesis?.cancel();
function message(text,canRetry=false){
 const panel=$('np-wait')||document.createElement('main');
 panel.id='np-wait';panel.hidden=false;
 const p=document.createElement('p'),a=document.createElement('a');p.textContent=text;a.href=ordinary;a.textContent='回學習廣場';
 panel.replaceChildren(p,a);
 if(canRetry){const b=document.createElement('button');b.textContent='再試一次';b.onclick=()=>location.reload();panel.append(b);}
 document.body.replaceChildren(panel);document.body.className='np-page';document.documentElement.removeAttribute('data-adventure-boot');
}
function render(trial){
 const done=trial.claimed(),next=lessons.find(s=>!done.includes(s.id));
 $('np-count').textContent=done.length+' / 6';
 $('np-trail').replaceChildren(...lessons.map(s=>{
  const el=document.createElement('i');if(done.includes(s.id))el.className='won';return el;
 }));
 $('np-start').textContent=next?(done.length?'繼續挑戰　›':'帶我出發　›'):'去冒險　›';
 $('np-start').href=destination(next?.id||'island');
 if(!next)$('np-summary').textContent='六關都完成了！去小屋玩吧！';
 $('np-island').href=destination('island');
 const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 $('np-levels').replaceChildren(...lessons.map((s,i)=>{
  const a=document.createElement('a'),t=el('span',s.name),icon=el('i',s.icon);
  a.href=destination(s.id);a.dataset.lesson=s.id;
  icon.setAttribute('aria-hidden','true');
  if(done.includes(s.id))a.className='done';
  t.append(el('small',done.includes(s.id)?'✓ 已領取 1 枚星幣':s.hint));
  a.append(icon,t,el('b',done.includes(s.id)?'★':String(i+1)));return a;
 }));
 $('np-more').replaceChildren(...places.map(([icon,name,text])=>{
  const b=el('button',icon+' '+name);b.onclick=()=>{$('np-note').textContent=text;};return b;
 }));
 $('np-voice').onclick=()=>{
  if(!globalThis.speechSynthesis){$('np-note').textContent='點一個想玩的圖案，跟著棉花兔做做看。';return;}
  stopVoice();const utterance=new SpeechSynthesisUtterance('我是棉花兔！跟我一起聽注音、拼一拼、選聲調、讀詞語、算數學、認國字。完成一關，就送你一枚試玩星幣。');
  utterance.lang='zh-TW';utterance.rate=.88;speechSynthesis.speak(utterance);
 };
 $('np-reset').onclick=()=>{stopVoice();$('np-confirm').showModal();$('np-cancel').focus();};
 $('np-cancel').onclick=()=>$('np-confirm').close();
 $('np-yes').onclick=()=>{if(trial.reset())location.replace(destination());};
 $('np-wait').hidden=true;$('np-main').hidden=false;
}
async function launch(){
 if(currentClass!=='main'||params.getAll('class').length>1)return message('請回到自己的學習廣場。');
 const tab=sessionStorage,disk=localStorage;
 const sessions=createStudentSession({storage:tab,key:classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live')});
 const user=sessions.read();
 if(!user){location.replace(login);return;}
 const owner=()=>{const active=sessions.read();return active?.seat===user.seat&&active.token===user.token;};
 const profile=await createApiClient('https://zhuyin-api.j822925.workers.dev/api',{timeoutMs:15000}).post({kind:'profile',seat:user.seat,token:user.token});
 if(!owner())return location.replace(ordinary);
 if(profile.error==='authentication_required'){sessions.clear();location.replace(login);return;}
 if(profile.error)return message('暫時連不上學習廣場，請再試一次。',true);
 if(profile.newPlayerPreview!==true||profile.seat!==user.seat)return message('新手教學還在試玩中，請回學習廣場。');
 const trial=createTrial(disk,tab,owner);
 const check=()=>{if(!trial.current())location.replace(ordinary);};
 addEventListener('storage',check);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload();else check();});
 addEventListener('pagehide',()=>{stopVoice();document.body.hidden=true;});
 const id=params.get('lesson');
 if(!id)return render(trial);
 const selected=lessons.find(x=>x.id===id)||(id==='island'?{id,page:'adventure-preview.html'}:null);
 if(!selected||params.get('demo')!=='1'||params.getAll('demo').length!==1||[...params.keys()].some(k=>!['demo','v','class','lesson'].includes(k))){
  location.replace(destination(selected?.id));return;
 }
 const {openLesson}=await import('./new-player-stage.js?v=20261219-guide1');
 if(trial.current())await openLesson(selected,trial);
}
launch().catch(()=>message('新手教學還沒載入完成，請再試一次。',true));
