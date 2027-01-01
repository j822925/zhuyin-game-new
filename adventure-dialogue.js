import {enableDialogueAudio,speakDialogue,stopDialogueVoice} from './adventure-dialogue-voice.js';
export {stopDialogueVoice} from './adventure-dialogue-voice.js';

export function loadDialogueStyle(){
 enableDialogueAudio();
 if(document.getElementById('island-dialogue-style'))return;
 const css=document.createElement('link');css.id='island-dialogue-style';css.rel='stylesheet';
 css.href=new URL('./adventure-dialogue.css?v=20261129-dialogue1',import.meta.url);document.head.append(css);
}
export function dialogueButton(label,act){
 const button=document.createElement('button');
 button.type='button';button.textContent=label;button.onclick=act;return button;
}
export function renderDialogue(host,{name,text,actions,speakerName=name,details=[],portrait,focus}){
 loadDialogueStyle();stopDialogueVoice();
 const speaker=document.createElement('strong'),line=document.createElement('p'),copy=document.createElement('div'),buttons=document.createElement('div');
 speaker.className='speech-name';speaker.textContent=name;
 line.className='speech-line';line.dataset.forestDialogue='';line.textContent=text;
 copy.className='speech-copy';copy.append(speaker,line);
 for(const detail of details.filter(Boolean)){
  const small=document.createElement('small');small.textContent=detail;copy.append(small);
 }
 buttons.className='speech-actions';
 const audio=dialogueButton('🔊 聽對話',()=>speakDialogue(line,speakerName,text,{replay:true}));
 audio.className='speech-listen';buttons.append(audio,...actions);
 const primary=focus||actions.at(-1);primary?.classList.add('speech-continue');
 for(const action of actions)action.addEventListener('click',()=>stopDialogueVoice(host),{capture:true});
 host.classList.add('scene-speech');host.setAttribute('aria-label',name+'的對話');host.setAttribute('aria-live','polite');
 host.replaceChildren(...(portrait?[portrait]:[]),copy,buttons);host.hidden=false;
 if(typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)renderDialogue.illustrate?.(host,{name,speakerName,copy,buttons,portrait});
 (primary||audio).focus({preventScroll:true});
 speakDialogue(line,speakerName,text);
}

// A separate top-layer strip keeps the current map mounted and makes its other
// controls inert until the child answers. Reserve its measured height in the map.
export function openDialogueDock(label,onCancel,className=''){
 loadDialogueStyle();const dock=document.createElement('dialog');dock.className=('scene-dialogue-modal '+className).trim();
 dock.setAttribute('aria-label',label);document.body.append(dock);
 function measure(){
  if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&dock.classList.contains('vn-stage'))return;
  if(dock.open)document.documentElement.style.setProperty('--island-speech-space',Math.ceil(dock.getBoundingClientRect().height)+'px');
 }
 const observer=new ResizeObserver(measure);
 dock.addEventListener('keydown',e=>e.stopPropagation());
 dock.addEventListener('cancel',event=>{event.preventDefault();onCancel();});
 dock.addEventListener('close',()=>{
  observer.disconnect();stopDialogueVoice(dock);dock.remove();
  if(!document.querySelector('.scene-dialogue-modal[open]')){
   document.documentElement.style.removeProperty('--island-speech-space');
  }
 },{once:true});
 dock.showModal();observer.observe(dock);measure();return dock;
}
