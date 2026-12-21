import {withDeadline} from './game-requests.js?v=20261220-health1';
import {destination,guideReturn} from './new-player-model.js?v=20261221-entry1';
import {mountHints} from './new-player-ui.js?v=20261220-welcome1';
import {narrateIsland} from './new-player-voice.js?v=20261220-guidepath3';
import {farmDestination,guideFarm,leaveFarmLesson} from './new-player-farm.js?v=20261220-welcome1';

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
 const html=await withDeadline(async signal=>{
  const res=await fetch('./'+page+'?v=20261220-health1',{cache:'no-cache',signal});
  if(!res.ok)throw Error('template');
  return res.text();
 });
 const src=new DOMParser().parseFromString(html,'text/html');
 src.querySelectorAll('script,base,link[rel="manifest"]').forEach(node=>node.remove());
 const styles=[...src.head.querySelectorAll('style,link[rel="stylesheet"]')];
 if(id==='island'){
  const css=document.createElement('link');css.rel='stylesheet';css.href='./adventure-tutorial.css?v=20261220-guidepath3';styles.push(css);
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
function bindExit(id,farm){
 const hub=farm?.back||guideReturn();
 const links=document.querySelectorAll('#home-link,#forest-home,a#back,a.brand,a.home,a#home,a#camp,#adventure-boot a');
 for(const a of links){
  a.href=hub;a.removeAttribute('target');
  if(!a.closest('#adventure-boot'))a.textContent=farm?'‹ 回農場':'‹ 學習廣場';
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(a?.href){
   const url=new URL(a.href,location.href);
   if(url.origin===location.origin&&url.pathname!==location.pathname&&url.searchParams.has('demo')){
    url.searchParams.delete('demo');url.searchParams.set('class','main');a.href=url.href;
   }
  }
  if(a&&Array.from(links).includes(a)||e.target.closest('#back-home,#confirm-leave')||
     id==='arithmetic'&&e.target.closest('#back')&&!document.getElementById('entry').hidden){
    e.preventDefault();e.stopImmediatePropagation();location.href=hub;
  }
 },true);
}
export async function openLesson(lesson,trial){
 const {id,name}=lesson;
 const url=new URL(location.href);
 if(url.searchParams.get('demo')!=='1')throw Error('preview_only');
 const farm=guideFarm(trial,id,url);
 if(url.searchParams.has('guideFarm')&&!farm){location.replace(destination('island'));return;}
 const handwriting=farm?.mode==='name-writing';
 containTrial(trial);
 await template(handwriting?{id,page:'hanzi-copy.html'}:lesson);
 if(farm)document.body.dataset.guideFarmMode=farm.mode;
 document.title=(name||'小屋探險')+'｜棉花兔帶你玩';
 if(id==='island'){
  leaveFarmLesson(trial);
  globalThis.guideTrial={...trial,departFarm(mode){
   try{
    const href=farmDestination(trial,mode);
    if(!href)return false;
    location.assign(href);return true;
   }catch{return false;}
  }};
  await import('./adventure-boot.js?v=20261013-entry2');
  await import('./adventure-gallery-door.js?v=20261220-health1');
  bindExit(id);
  await import('./adventure-guide.bundle.js?v=20261220-health1');
  narrateIsland(trial);
  if(trial.claimed().length===6)trial.disk.setItem('islandIntro','yes');
  return;
 }
 mountHints(lesson,trial,farm);
 if(id==='tone'){
  await import('./tone.js?v=20261220-health1');
 }else if(id==='reading'){
  await import('./reading.js?v=20261220-health1');
  const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(installed||!(globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition)){
   const mode=document.getElementById('input-mode-intro');
   mode.value='keyboard';mode.dispatchEvent(new Event('change'));
   document.getElementById('input-mode-intro-note').textContent='可以用鍵盤聽寫。想用一般錄音，請從 Safari 登入新手教學。';
  }
 }else if(id==='arithmetic'){
  await import('./split-box.js');
  await import('./arithmetic.js?v=20261220-health1');
 }else if(id==='hanzi'){
  if(handwriting){
   await import('./hanzi-copy.js?v=20261220-health1');
   document.getElementById('camp').hidden=true;
  }else{
   await import('./hanzi-board-fit.js?v=20261123-phone');
   await import('./hanzi.js?v=20261221-entry1');
  }
 }
 for(const note of document.querySelectorAll('#demo-note,#preview-note,#identity,#home-message,#preview')){
  if(/^(教師|老師)試玩/.test(note.textContent))note.textContent='新手教學 · 試玩不記成績';
 }
 bindExit(id,farm);
 document.dispatchEvent(new Event('guide-ready'));
}
