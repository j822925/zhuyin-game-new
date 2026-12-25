import {forestMusic} from './adventure-music.js';
import {playStory,storyTitles} from './adventure-baisha-cinema.js';
import {speakDialogue,stopDialogueVoice,enableDialogueAudio} from './adventure-dialogue-voice.js';
import {postScenes,postRoute} from './data/baisha-mail-story.js';
import {lampBadge,glowEnemy} from './adventure-baisha-lamps.js';
export const asset='assets/baisha-post/';
export function mountPostStyle(){
 if(document.getElementById('bs-post-style'))return;
 const link=document.createElement('link');link.id='bs-post-style';link.rel='stylesheet';
 link.href=new URL('./adventure-candidate-baisha-v1-mail.css?v=20261225-letters2',import.meta.url).href;
 document.head.append(link);
 enableDialogueAudio();
}
export function el(parent,tag,cls='',text=''){
 const node=document.createElement(tag);
 if(cls)node.className=cls;if(text)node.textContent=text;parent.append(node);return node;
}
export function action(parent,label,doIt,primary=false){
 const b=el(parent,'button',primary?'post-primary':'',label);
 b.type='button';b.onclick=()=>{if(b.isConnected&&!b.disabled)doIt();};return b;
}
export function sceneCopy(host,lines,choices,{picture,enemy,badge,side,room=false}={}){
 const stage=el(host,'div','post-scene');
 if(picture)stage.style.backgroundImage='url("'+picture+'")';
 const art=el(stage,'div','post-art');
 if(room)stage.classList.add('post-room');
 if(side){
  const figure=el(art,'img','post-artwork');figure.alt=enemy??'';figure.src=side;
  if(enemy)glowEnemy(figure,enemy);
 }
 if(badge){const sign=el(art,'div','post-crest');sign.append(lampBadge(badge));}
 const dialog=el(stage,'div','post-talk'),head=el(dialog,'div','post-speech-line'),title=el(head,'strong');
 const count=el(head,'span','post-no');
 const say=action(head,'聽對話',()=>speakDialogue(text,title.textContent,text.textContent,{replay:true}));
 const text=el(dialog,'div','post-words');text.setAttribute('aria-live','polite');
 const controls=el(dialog,'div','post-actions');
 let index=0;
 function show(){
  stopDialogueVoice();
  title.textContent=lines[index][0];text.textContent=lines[index][1];
  count.textContent=(index+1)+' / '+lines.length;controls.replaceChildren();
  if(index>0)action(controls,'上一句',()=>{index--;show()});
  if(index<lines.length-1)action(controls,'下一句 →',()=>{index++;show()},true);
  else choices.forEach(([label,run],i)=>action(controls,label,run,i===0));
  dialog.scrollTop=0;
  controls.querySelector('.post-primary')?.focus({preventScroll:true});
  speakDialogue(text,title.textContent,text.textContent);
 }
 show();
}
export function filmTitle(index){
 if(storyTitles[index])return storyTitles[index];
 if(index<4)return ['郵袋破了一個洞','女帝的晨星燈','霧裡的第二座橋','霧散，星翼女帝降臨'][index];
 if(index===31)return '寫給郵差的回信';
 const id=postRoute[Math.ceil(index/3)-1],s=postScenes[id];
 return s.place+' · '+['信送到了','借星燈','封印妖怪'][index%3];
}
export function playLetterFilm(host,index,complete){
 const release=forestMusic.hold();
 const finish=()=>{release();complete();};
 const clip=showFilm(host,index,finish);
 return {finish:clip.finish,dispose(){release();clip.dispose();}};
}
function showFilm(host,index,complete){
 const frame=el(host,'div','post-cinema');
 if(![0,2,3].includes(index))return playStory(frame,index,complete,{el,action});
 const v=el(frame,'video');v.muted=true;v.defaultMuted=true;v.playsInline=true;
 v.setAttribute('playsinline','');v.setAttribute('aria-label',filmTitle(index));v.preload='none';
 const status=el(frame,'div','post-status','正在展開故事…');status.setAttribute('role','status');
 const ctr=el(frame,'div','post-video-controls');
 const play=action(ctr,'播放',()=>v.paused?begin():v.pause());
 const replay=action(ctr,'重新播放',()=>{v.currentTime=0;begin()});
 action(ctr,'略過動畫',()=>finish(),true);
 let live=true,timer=0;
 function dispose(){
  if(!live)return;live=false;clearTimeout(timer);
  v.pause();v.removeAttribute('src');v.load();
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
    v.src=index===2?asset+'bridge-twins.mp4':index===3?'assets/baisha-films/starwing-mobile.mp4':asset+'F'+String(index).padStart(2,'0')+'.mp4';
  }
  message('');wait();
  v.play().catch(e=>{if(!live||e.name==='AbortError')return;
   if(e.name==='NotAllowedError'){clearTimeout(timer);message('點「播放」看這段故事。');}
   else failed();
  });
 }
 v.onended=finish;v.onerror=failed;v.onwaiting=()=>{if(live)wait()};
 v.onplaying=()=>{clearTimeout(timer);message('');play.textContent='暫停'};
 v.onpause=()=>{if(!live)return;clearTimeout(timer);play.textContent='繼續播放';};
 begin();
 return {finish,dispose};
}
