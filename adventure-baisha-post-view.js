import {forestMusic} from './adventure-music.js';
import {reelFor,reelSource} from './data/baisha-flow-films.js';
import {speakDialogue,stopDialogueVoice,enableDialogueAudio} from './adventure-dialogue-voice.js';
import {renderDialogue} from './adventure-dialogue.js';
import {installConversationPanels,pauseSceneMusic,dialogueScene,paintSpeaker,illustrateDialogue} from './adventure-dialogue-stage.js';
import {lampBadge} from './adventure-baisha-lamps.js';
export const asset='assets/baisha-post/';
export function mountPostStyle(){
 renderDialogue.illustrate=illustrateDialogue;
 if(document.getElementById('bs-post-style'))return;
 const link=document.createElement('link');link.id='bs-post-style';link.rel='stylesheet';
 link.href=new URL('./adventure-candidate-baisha-v1-mail.css?v=20270102-journal1',import.meta.url).href;
 document.head.append(link);
 installConversationPanels();enableDialogueAudio();
}
export function el(parent,tag,cls='',text=''){
 const node=document.createElement(tag);
 if(cls)node.className=cls;if(text)node.textContent=text;parent.append(node);return node;
}
export function action(parent,label,doIt,primary=false){
 const b=el(parent,'button',primary?'post-primary':'',label);
 b.type='button';b.onclick=()=>{if(b.isConnected&&!b.disabled)doIt();};return b;
}
export function sceneCopy(host,lines,choices,{picture,enemy,badge,side,player,room=false,pickup=false,bridge=false}={}){
 const stage=el(host,'div','post-scene vn-stage');
 const art=el(stage,'div','post-art vn-sky'),cast=el(art,'div','vn-cast');
 cast.setAttribute('aria-hidden','true');
 if(picture)art.style.backgroundImage='url("'+picture+'")';
 if(bridge)art.classList.add('post-bridge');
 if(room)art.classList.add('post-room');
 if(pickup)art.classList.add('post-pickup');
 if(badge){const sign=el(art,'div','post-crest');sign.append(lampBadge(badge));}
 const dialog=el(stage,'div','post-talk vn-panel'),head=el(dialog,'div','post-speech-line'),title=el(head,'strong');
 const count=el(head,'span','post-no');
 pauseSceneMusic(dialog);
 const voice=()=>title.textContent==='阿橘'?'郵差阿橘':title.textContent;
 action(head,'聽對話',()=>speakDialogue(text,voice(),text.textContent,{replay:true}));
 const text=el(dialog,'div','post-words');text.setAttribute('aria-live','polite');
 const controls=el(dialog,'div','post-actions');
 let index=0;
 function show(){
  stopDialogueVoice();
  title.textContent=lines[index][0];text.textContent=lines[index][1];
  const scene=dialogueScene(title.textContent,{player,side,enemy,expression:lines[index][2]});
  paintSpeaker(stage,cast,title.textContent,scene);
  count.textContent=(index+1)+' / '+lines.length;controls.replaceChildren();
  if(index>0)action(controls,'上一句',()=>{index--;show()});
  if(index<lines.length-1)action(controls,'下一句 →',()=>{index++;show()},true);
  else choices.forEach(([label,run],i)=>action(controls,label,run,i===0));
  dialog.scrollTop=0;
  controls.querySelector('.post-primary')?.focus({preventScroll:true});
  speakDialogue(text,voice(),text.textContent);
 }
 show();
}
export const filmTitle=index=>reelFor(index)?.title||'送信的故事';
export function playLetterFilm(host,index,complete){
 const src=reelSource(index);
 let live=true,timer=0;
 if(!src){
  const dispose=()=>{live=false;};
  const finish=()=>{if(live){dispose();complete();}};
  queueMicrotask(finish);
  return {finish,dispose};
 }
 const release=forestMusic.hold();
 const frame=el(host,'div','post-cinema');
 const v=el(frame,'video');v.muted=true;v.defaultMuted=true;v.playsInline=true;
 v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('aria-label',filmTitle(index));v.preload='none';
 const status=el(frame,'div','post-status','正在展開故事…');status.setAttribute('role','status');
 const ctr=el(frame,'div','post-video-controls');
 const progress=el(ctr,'progress');progress.value=0;progress.setAttribute('aria-label','播放進度');
 const play=action(ctr,'播放',()=>v.paused||v.error?begin():v.pause());
 const replay=action(ctr,'重播',()=>{if(!v.error)v.currentTime=0;begin()});
 action(ctr,'略過動畫',()=>finish(),true);
 function dispose(){
  if(!live)return;live=false;clearTimeout(timer);
  v.onended=v.onerror=v.onwaiting=v.onplaying=v.onpause=v.ontimeupdate=null;
  v.pause();v.removeAttribute('src');v.load();frame.remove();release();
 }
 function finish(){if(!live)return;dispose();complete();}
 function message(text){if(!live)return;status.hidden=!text;status.textContent=text;}
 function wait(){
  clearTimeout(timer);
  timer=setTimeout(()=>message('讀取較慢，可以重新播放或略過。'),9000);
 }
 function failed(){if(!live)return;clearTimeout(timer);message('動畫暫時讀不到，請重試或略過。');play.textContent='重試';}
 function begin(){
  if(!live)return;
  if(!v.hasAttribute('src')||v.error){
    v.src=src;progress.value=0;
  }
  message('正在展開故事…');wait();
  v.play().catch(e=>{if(!live||e.name==='AbortError')return;
   if(e.name==='NotAllowedError'){clearTimeout(timer);message('點「播放」看這段故事。');play.textContent='播放';}
   else failed();
  });
 }
 v.onended=finish;v.onerror=failed;v.onwaiting=()=>{if(live)wait()};
 v.onplaying=()=>{clearTimeout(timer);message('');play.textContent='暫停'};
 v.ontimeupdate=()=>{if(v.duration>0)progress.value=v.currentTime/v.duration;};
 v.onpause=()=>{if(!live||v.error)return;clearTimeout(timer);message('');play.textContent='繼續播放';};
 begin();
 return {finish,dispose};
}
