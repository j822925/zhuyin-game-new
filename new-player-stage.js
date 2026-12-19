import {destination} from './new-player-model.js?v=20261219-guide1';
import {mountHints} from './new-player-ui.js?v=20261219-guide1';

// The authenticated guide has its own top-level document, so iPad audio, pen and
// microphone gestures stay on the page. Never run the ordinary login or island entry here.
function containTrial(trial){
 const get=window.fetch.bind(window);
 Object.defineProperties(window,{
  localStorage:{configurable:true,value:trial.disk},
  sessionStorage:{configurable:true,value:trial.session}
 });
 window.fetch=(input,options={})=>{
  const url=new URL(input?.url??input,location.href);
  const verb=(options.method||input?.method||'GET').toUpperCase();
  if(!trial.current()||!['GET','HEAD'].includes(verb)||url.origin!==location.origin)
    return Promise.reject(Error('preview_read_only'));
  return get(input,options);
 };
}
async function template({id,page}){
 const res=await fetch('./'+page+'?v=20261219-guide1',{cache:'no-cache'});
 if(!res.ok)throw Error('template');
 const src=new DOMParser().parseFromString(await res.text(),'text/html');
 src.querySelectorAll('script,base,link[rel="manifest"]').forEach(node=>node.remove());
 const styles=[...src.head.querySelectorAll('style,link[rel="stylesheet"]')];
 if(id==='island'){
  const css=document.createElement('link');css.rel='stylesheet';css.href='./adventure-tutorial.css?v=20261219-guide1';styles.push(css);
 }
 const ready=styles.map(node=>node.tagName!=='LINK'?Promise.resolve():new Promise(resolve=>{
  const timer=setTimeout(resolve,8000);
  const stop=()=>{clearTimeout(timer);resolve();};
  node.addEventListener('load',stop,{once:true});node.addEventListener('error',stop,{once:true});
 }));
 document.head.prepend(...styles);await Promise.all(ready);
 if(id==='island')document.documentElement.setAttribute('data-adventure-boot','');
 document.body.className=src.body.className;
 document.body.dataset.guideStage=id;
 document.body.replaceChildren(...src.body.childNodes);
}
function bindExit(id){
 const hub=destination();
 const links=document.querySelectorAll('#home-link,#forest-home,a#back,a.brand,a.home,#adventure-boot a');
 for(const a of links){
  a.href=hub;a.removeAttribute('target');
  if(!a.closest('#adventure-boot'))a.textContent='‹ 新手教學';
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(a&&Array.from(links).includes(a)||e.target.closest('#back-home,#confirm-leave')||
     id==='arithmetic'&&e.target.closest('#back')&&!document.getElementById('entry').hidden){
    e.preventDefault();e.stopImmediatePropagation();location.href=hub;
  }
 },true);
}
export async function openLesson(lesson,trial){
 const {id,name}=lesson;
 if(new URL(location.href).searchParams.get('demo')!=='1')throw Error('preview_only');
 containTrial(trial);
 await template(lesson);
 document.title=(name||'小屋探險')+'｜棉花兔帶你玩';
 if(id==='island'){
  globalThis.guideTrial=trial;
  await import('./adventure-boot.js?v=20261013-entry2');
  await import('./adventure-gallery-door.js?v=20261215-homeorder1');
  bindExit(id);
  await import('./adventure-guide.bundle.js?v=20261219-guide1');
  return;
 }
 mountHints(lesson,trial);
 if(id==='single'||id==='spelling'){
  // Only the demo session is in this isolated store. No PIN and no real account.
  trial.session.setItem('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':demo',
   JSON.stringify({seat:'01',token:'demo-01',expires:Date.now()+7200000}));
  await import('./app.js?v=20261219-guide1');
  const choice=document.querySelector('[data-mode="'+id+'"]');
  const label=choice.querySelector('strong')||choice;
  if(label!==choice)label.textContent=name;
  const home=document.getElementById('home');
  const leave=document.getElementById('leave');
  leave.textContent='‹ 新手教學';
  const exit=Object.assign(document.createElement('a'),{className:'np-exit',href:destination(),textContent:'‹ 新手教學'});
  const title=Object.assign(document.createElement('h1'),{className:'np-ready',textContent:name});
  home.querySelector('.worlds').before(exit,title);
 }else if(id==='tone'){
  await import('./tone.js?v=20261219-guide1');
 }else if(id==='reading'){
  await import('./reading.js?v=20261219-guide1');
  const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(installed||!(globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition)){
   const mode=document.getElementById('input-mode-intro');
   mode.value='keyboard';mode.dispatchEvent(new Event('change'));
   document.getElementById('input-mode-intro-note').textContent='可以用鍵盤聽寫。想用一般錄音，請從 Safari 登入新手教學。';
  }
 }else if(id==='arithmetic'){
  await import('./split-box.js');
  await import('./arithmetic.js?v=20261219-guide1');
 }else if(id==='hanzi'){
  await import('./hanzi-board-fit.js?v=20261123-phone');
  await import('./hanzi.js?v=20261219-guide1');
 }
 bindExit(id);
 document.dispatchEvent(new Event('guide-ready'));
}
