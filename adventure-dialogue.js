import {forestMusic} from './adventure-music.js';

let reading=null;
export function loadDialogueStyle(){
 if(document.getElementById('island-dialogue-style'))return;
 const css=document.createElement('link');css.id='island-dialogue-style';css.rel='stylesheet';
 css.href=new URL('./adventure-dialogue.css?v=20261129-dialogue1',import.meta.url);document.head.append(css);
}
export function stopDialogueVoice(){
 if(!reading)return;
 const {release}=reading;reading=null;
 globalThis.speechSynthesis?.cancel();release();
}
function readLine(text){
 if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance)return;
 stopDialogueVoice();
 const voice=new SpeechSynthesisUtterance(text),release=forestMusic.hold();
 reading={voice,release};voice.lang='zh-TW';voice.rate=.85;
 voice.onend=voice.onerror=()=>{if(reading?.voice===voice)reading=null;release();};
 try{speechSynthesis.speak(voice);}catch{stopDialogueVoice();}
}
export function dialogueButton(label,act){
 const button=document.createElement('button');
 button.type='button';button.textContent=label;button.onclick=act;return button;
}
export function renderDialogue(host,{name,text,actions,listen=readLine,details=[],portrait,focus}){
 loadDialogueStyle();stopDialogueVoice();
 const speaker=document.createElement('strong'),line=document.createElement('p'),copy=document.createElement('div'),buttons=document.createElement('div');
 speaker.className='speech-name';speaker.textContent=name;
 line.className='speech-line';line.dataset.forestDialogue='';line.textContent=text;
 copy.className='speech-copy';copy.append(speaker,line);
 for(const detail of details.filter(Boolean)){
  const small=document.createElement('small');small.textContent=detail;copy.append(small);
 }
 buttons.className='speech-actions';
 const audio=dialogueButton('🔊 聽對話',()=>listen(text));
 audio.className='speech-listen';buttons.append(audio,...actions);
 const primary=focus||actions.at(-1);primary?.classList.add('speech-continue');
 for(const action of actions)action.addEventListener('click',stopDialogueVoice,{capture:true});
 host.classList.add('scene-speech');host.setAttribute('aria-label',name+'的對話');host.setAttribute('aria-live','polite');
 host.replaceChildren(...(portrait?[portrait]:[]),copy,buttons);host.hidden=false;
 (primary||audio).focus({preventScroll:true});
}

// A separate top-layer strip keeps the current map mounted and makes its other
// controls inert until the child answers. Reserve its measured height in the map.
export function openDialogueDock(label,onCancel,className=''){
 loadDialogueStyle();const dock=document.createElement('dialog');dock.className=('scene-dialogue-modal '+className).trim();
 dock.setAttribute('aria-label',label);document.body.append(dock);
 function measure(){
  if(dock.open)document.documentElement.style.setProperty('--island-speech-space',Math.ceil(dock.getBoundingClientRect().height)+'px');
 }
 const observer=new ResizeObserver(measure);
 dock.addEventListener('keydown',e=>e.stopPropagation());
 dock.addEventListener('cancel',event=>{event.preventDefault();onCancel();});
 dock.addEventListener('close',()=>{
  observer.disconnect();dock.remove();
  if(!document.querySelector('.scene-dialogue-modal[open]')){
   stopDialogueVoice();document.documentElement.style.removeProperty('--island-speech-space');
  }
 },{once:true});
 dock.showModal();observer.observe(dock);measure();return dock;
}
