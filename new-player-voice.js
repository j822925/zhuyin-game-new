// The only input to the narrator is guide copy. Never synthesize what a child
// typed, their profile, or phonetic answers that already have teacher audio.
export function guideWords(text){
 return String(text||'')
  .replace(/聽一聽，點「[ㄅ-ㄩˊˇˋ˙]+」/gu,'點一下發亮的注音。')
  .replace(/(先選|再選)(聲符|韻符)「[ㄅ-ㄩˊˇˋ˙]+」/gu,'$1發亮的$2。')
  .replace(/[「」]/gu,'').replace(/70 分/g,'七十分').replace(/([！？])。/g,'$1').trim();
}

export function mandarinVoice(voices){
 const rank=v=>(/TW|臺灣|台灣/i.test(v.lang)?8:0)+(/mei.?jia|han.?han|ya.?ting|美嘉|涵涵|雅婷/i.test(v.name)?2:0)+(v.default?1:0);
 return voices.filter(v=>v.localService!==false&&/^(zh|cmn)(-|_|$)/i.test(v.lang)&&!/(?:HK|MO|yue)/i.test(v.lang))
  .sort((a,b)=>rank(b)-rank(a))[0];
}

// Keep at most one pending instruction and one owned utterance. Completion of
// an interrupted utterance must never clear a newer one on iPad.
export function createNarrator({
 synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,
 valid=()=>true,busy=()=>false,status=()=>{},schedule=setTimeout,unschedule=clearTimeout
}={}){
 let key='',words='',playing=null,timer=null,watch=null,waiting=false,disposed=false;
 const supported=!!synth&&typeof synth.speak==='function'&&typeof Utterance==='function';
 function stop(){
  waiting=false;unschedule(timer);timer=null;unschedule(watch);watch=null;
  const old=playing;playing=null;
  if(old){try{synth.cancel();}catch{}}
  status('idle');
 }
 function clear(){key=words='';stop();}
 function speak(){
  timer=null;
  if(!waiting||!words||disposed||!valid())return;
  if(busy()){status('waiting');return;}
  waiting=false;
  if(!supported){status('unavailable');return;}
  let current;
  function finish(state){
   if(playing!==current)return;
   playing=null;unschedule(watch);watch=null;status(state);
  }
  try{
   const list=synth.getVoices?.()||[];
   const voice=mandarinVoice(list);
   if(!voice&&list.length){status('unavailable');return;}
   current=new Utterance(words);
   if(voice)current.voice=voice;
   current.lang=voice?.lang||'zh-TW';current.rate=.87;current.pitch=1.07;
   playing=current;status('starting');
   current.onstart=()=>{
    if(playing!==current)return;
    if(!valid()||busy()){stop();return;}
    unschedule(watch);watch=null;status('speaking');
   };
   current.onend=()=>finish('idle');
   current.onerror=()=>finish('retry');
   // Some browsers silently ignore the first automatic request. Always
   // leave an obvious way to replay it directly from a trusted touch.
   watch=schedule(()=>{if(playing===current&&!synth.speaking){stop();status('retry');}},2600);
   synth.speak(current);
  }catch{if(playing)finish('retry');else status('unavailable');}
 }
 function resume(){
  if(!waiting||disposed||timer!==null||busy())return;
  timer=schedule(speak,165);
 }
 function show(id,text){
  const line=guideWords(text);
  if(disposed||!line||!valid()){clear();return;}
  if(id===key&&line===words)return;
  stop();key=id;words=line;waiting=true;resume();
 }
 function replay(){
  if(!key||!valid()||disposed)return;
  stop();waiting=true;speak();
 }
 function interrupt(){
  if(playing)stop();
  else if(timer!==null){unschedule(timer);timer=null;}
 }
 return {show,replay,clear,stop,interrupt,resume,supported,dispose(){disposed=true;clear();}};
}

const badge='<span class="np-sound" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.3" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 4q7 8 0 16"/></svg></span>';
export function rabbitSpeaker(){
 const button=document.createElement('button');button.type='button';button.className='np-voice';
 button.innerHTML='<img alt="棉花兔" src="assets/performance-v1/269d92a095f3e923.webp">'+badge;
 button.setAttribute('aria-label','再聽一次棉花兔的提示');
 return button;
}

export function connectVoice(button,{valid,media=[],stopHelp}){
 const doc=document,cleanup=[];
 function listen(target,name,fn,capture=false){
  target.addEventListener(name,fn,capture);cleanup.push(()=>target.removeEventListener(name,fn,capture));
 }
 const present=()=>!doc.hidden&&button.isConnected&&!button.closest('[hidden]')&&valid();
 const inUse=()=>!!globalThis.guideTrial?.stopLine||media.some(a=>a&&!a.paused&&!a.ended&&!a.error)||
  !!doc.querySelector('#tap-record[data-state]:not([data-state="idle"]):not([hidden]),#mic-cancel:enabled:not([hidden]),#keyboard-reading input:focus')||
  !![...doc.querySelectorAll('#mic-playback')].some(a=>!a.paused&&!a.ended);
 const narrator=createNarrator({valid:present,busy:inUse,status(state){
  if(button.dataset.voice!==state)button.dataset.voice=state;
  const label=state==='unavailable'?'請在裝置開啟中文語音':state==='retry'?'點棉花兔聽提示':'再聽一次棉花兔的提示';
  if(button.title!==label){button.title=label;button.setAttribute('aria-label',label);}
 }});
 const synth=globalThis.speechSynthesis;
 if(synth?.addEventListener)listen(synth,'voiceschanged',()=>{
  if(button.dataset.voice==='unavailable'&&present()&&mandarinVoice(synth.getVoices()))narrator.replay();
 });
 function replay(e){e.stopPropagation();stopHelp?.();narrator.replay();}
 listen(button,'click',replay);
 const interrupt=e=>{
  if(button.contains(e.target))return;
  // Pressing the stick already stopped the walking hint. Releasing it can
  // emit a click after the path has appeared and the next line has started.
  if(e.type==='click'&&e.target.closest?.('#joystick')&&button.closest('[data-guide-step="grove-access"]'))return;
  if(e.target.closest?.('a,button,input,select,#joystick,#world,.np-hand'))narrator.stop();
 };
 // Capture runs before a level starts playback or opens the microphone.
 for(const event of ['pointerdown','click','focusin'])listen(doc,event,interrupt,true);
 listen(doc,'guide-line-started',narrator.interrupt);
 listen(doc,'guide-line-ended',narrator.resume);
 for(const a of media.filter(Boolean)){
  for(const event of ['play','playing'])listen(a,event,narrator.interrupt);
  for(const event of ['pause','ended','error','emptied','abort'])listen(a,event,narrator.resume);
 }
 listen(window,'pagehide',narrator.clear);
 listen(doc,'visibilitychange',()=>{if(doc.hidden)narrator.clear();});
 return {show:narrator.show,clear:narrator.clear,stop:narrator.stop,dispose(){
  narrator.dispose();for(const remove of cleanup)remove();
 }};
}

export function narrateIsland(trial){
 // Observe the existing tutorial card only. It moves between the map and
 // dialogs, and the same text may be painted several times a second.
 const layer=document.getElementById('adventure-tutorial');
 const head=layer?.querySelector('.adventure-tutorial-head');
 if(!head){
  const wait=new MutationObserver(()=>{
   if(!document.querySelector('#adventure-tutorial .adventure-tutorial-head'))return;
   wait.disconnect();narrateIsland(trial);
  });
  wait.observe(document.body,{subtree:true,childList:true});
  window.addEventListener('pagehide',()=>wait.disconnect(),{once:true});return;
 }
 const button=rabbitSpeaker();head.prepend(button);
 const voice=connectVoice(button,{valid:()=>trial.current()&&!layer.hidden,
  stopHelp:()=>globalThis.guideTrial?.stopLine?.()});
 function read(){
  if(layer.hidden||!layer.isConnected||document.hidden){voice.clear();return;}
  const title=head.querySelector('strong').textContent;
  const line=layer.querySelector('.adventure-tutorial-card p').textContent;
  const next=layer.querySelector('.adventure-tutorial-next');
  const alternative=layer.hasAttribute('data-walk')&&layer.dataset.anchored==='true';
  const instruction=next.hidden||alternative?'':'點「'+next.textContent+'」。';
  const key=layer.dataset.guideStep;
  voice.show(key,title+'。'+line+instruction);
 }
 const observer=new MutationObserver(read);
 observer.observe(layer,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','data-guide-step']});
 document.addEventListener('visibilitychange',read);
 read();
}
