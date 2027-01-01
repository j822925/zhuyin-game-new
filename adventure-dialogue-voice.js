import {forestMusic} from './adventure-music.js';
import {cueId,dialogueVoice} from './data/island-dialogue-cast.js';
import {recordedLines} from './data/island-voice-index.js';

// Reuse one media element: Safari grants playback after a gesture on that element.
let player,active,installed=false,priming=false,unlocked=false;
const silentWav='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
function media(){return player??=new Audio();}
function visible(line){return line.isConnected&&!document.hidden&&!line.closest('[hidden],dialog:not([open])');}
export function enableDialogueAudio(){
 if(installed||typeof document==='undefined')return;
 installed=true;
 const gesture=e=>{
  if(!e.isTrusted)return;
  if(active?.retry){active.retry();return;}
  if(unlocked||priming||active||typeof Audio==='undefined')return;
  priming=true;
  const audio=media();audio.src=silentWav;
  audio.play().then(()=>{unlocked=true;},()=>{}).finally(()=>{priming=false;});
 };
 for(const event of ['touchend','pointerup','click','keydown'])document.addEventListener(event,gesture,{capture:true,passive:true});
 window.addEventListener('pagehide',()=>stopDialogueVoice());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDialogueVoice();});
}
export function stopDialogueVoice(owner){
 const prior=active;
 if(!prior||(owner&&owner!==prior.line&&!owner.contains(prior.line)&&owner!==prior.owner))return;
 active=null;
 clearTimeout(prior.timer);
 prior.observer.disconnect();
 if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&player)player.onpause=null;
 if(player){player.onended=player.onerror=null;player.pause();}
 if(prior.utterance){
  prior.utterance.onend=prior.utterance.onerror=null;
  try{globalThis.speechSynthesis?.cancel();}catch{/* Still release the guide. */}
 }
 prior.release();
 if(prior.guide){
  prior.guide.stopLine=null;
  document.dispatchEvent(new Event('guide-line-ended'));
 }
}
const names={male:/zhi.?wei|zh[iì].?w[eě]i|志威|致偉|誌偉|yun.?zhe|雲哲|云哲|guo.?yu|國語男/i,
 female:/ya.?ting|雅婷|han.?han|涵涵|mei.?jia|美佳|美嘉|hsiao|曉/i};
function nativeVoice(role){
 const voices=(globalThis.speechSynthesis?.getVoices()||[]).filter(v=>/^zh|^cmn/i.test(v.lang)&&!/^zh[-_]HK|yue/i.test(v.lang));
 const ranked=voices.map(v=>({v,score:(/TW|台灣|臺灣/i.test(v.lang)?4:0)+(names[role].test(v.name)?12:0)+(v.localService?2:0)}));
 return ranked.sort((a,b)=>b.score-a.score)[0]?.v;
}
export function speakDialogue(line,speaker,text,{replay=false}={}){
 enableDialogueAudio();
 const owner=line.parentElement?.closest('.scene-speech')||line.parentElement;
 // A gesture used to unlock audio can also be the click on the listen button.
 // Keep the single current request until it ends or the child changes lines.
 if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&active?.line===line&&active.text===text){
  if(active.retry)active.retry();
  else if(active.utterance){
   const synth=globalThis.speechSynthesis;
   if(synth?.paused)synth.resume?.();
   else if(replay&&synth?.speaking===false)active.wake?.();
  }
  return;
 }
 if(!replay&&active?.line===line&&active.text===text)return;
 stopDialogueVoice();
 if(!text||!visible(line))return;
 const voice=dialogueVoice(speaker),id=cueId(voice,text);
 const observer=new MutationObserver(()=>{if(active===session&&!visible(line))stopDialogueVoice();});
 const session={line,owner,text,observer,release:forestMusic.hold(),retry:null,utterance:null};
 active=session;
 if(globalThis.guideTrial?.current()){
  session.guide=globalThis.guideTrial;
  session.guide.stopLine=()=>stopDialogueVoice(line);
  document.dispatchEvent(new Event('guide-line-started'));
 }
 for(let node=line;node;node=node.parentElement)observer.observe(node,{childList:true,attributes:true,attributeFilter:['open','hidden']});
 function finish(){if(active===session)stopDialogueVoice();}
 function guard(ms,done=finish){
  clearTimeout(session.timer);
  session.timer=setTimeout(()=>{if(active===session)done();},ms);
 }
 function synthesize(){
  if(active!==session)return;
  const synth=globalThis.speechSynthesis;
  if(!synth||!globalThis.SpeechSynthesisUtterance){finish();return;}
  try{
   if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&line.closest?.('.vn-stage,.post-thought,.post-next,#island-hunger')){
    readInOrder({session,synth,voice,guard,finish});return;
   }
   const utterance=new SpeechSynthesisUtterance(text);
   const selected=nativeVoice(voice);
   if(selected)utterance.voice=selected;
   utterance.lang=selected?.lang||'zh-TW';utterance.rate=.88;
   session.utterance=utterance;
   utterance.onend=utterance.onerror=()=>{if(active===session){session.utterance=null;finish();}};
   // iOS may omit the final callback after an interruption or route change.
   guard(Math.min(90000,10000+text.length*500));
   synth.speak(utterance);
  }catch{finish();}
 }
 if(!recordedLines.has(id)||typeof Audio==='undefined'){synthesize();return;}
 const audio=media();
 audio.onended=finish;
 let failed=false;
 const fallback=()=>{
  if(failed||active!==session)return;
  failed=true;audio.onended=audio.onerror=null;audio.pause();synthesize();
 };
 if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&line.closest?.('.vn-stage,#island-hunger')){
  audio.onpause=()=>{
   if(active!==session||failed||audio.ended||!audio.paused||!visible(line))return;
   // Resume a suspended recording at its current time. Never restart the file.
   if(!session.resumed){session.resumed=true;play();}
   else{session.retry=play;guard(10000);}
  };
 }
 audio.onerror=fallback;
 audio.src=new URL('./assets/island-voices-v1/'+id+'.mp3',import.meta.url).href;
 function play(){
  session.retry=null;
  guard(10000,fallback);
  try{
   Promise.resolve(audio.play()).then(()=>{
    if(active!==session||failed)return;
    unlocked=true;
    guard(Number.isFinite(audio.duration)&&audio.duration>0?audio.duration*1000+8000:Math.min(90000,10000+text.length*500));
   },error=>{
    if(active!==session||failed)return;
    if(error?.name==='NotAllowedError'){
     if(session.guide)finish();else{session.retry=play;guard(10000);}
     return;
    }
    fallback();
   });
  }catch{fallback();}
 }
 play();
}

// Keep ownership of one line across its phrases. Old callbacks cannot
// advance a new sentence after a rapid tap, a shop exit or a change of view.
function readInOrder({session,synth,voice,guard,finish}){
 const {text,line}=session;
 const parts=[];
 let piece='';
 for(const ch of text){
  piece+=ch;
  if(/[。！？；]/.test(ch)||piece.length>=13&&/[，、]/.test(ch)||piece.length>=32){
   parts.push(piece);piece='';
  }
 }
 if(piece)parts.push(piece);
 const preferred=nativeVoice(voice);
 const local=synth.getVoices().find(v=>v.localService&&/^zh[-_]TW/i.test(v.lang));
 const selected=preferred?.localService?preferred:local||preferred;
 let index=0,remaining=parts[0],retried=false;
 function read(){
  if(active!==session||!visible(line)){finish();return;}
  const u=new SpeechSynthesisUtterance(remaining);
  if(selected&&!retried)u.voice=selected;
  u.lang=selected?.lang||'zh-TW';u.rate=.88;
  session.utterance=u;
  let started=false,boundary=0;
  const current=()=>active===session&&session.utterance===u&&visible(line);
  function detach(){
   u.onboundary=u.onstart=u.onend=u.onerror=null;
   session.utterance=null;session.wake=null;
  }
  function next(){
   if(!current())return;
   detach();
   if(++index===parts.length){finish();return;}
   remaining=parts[index];retried=false;
   guard(45,read);
  }
  function recover(offset=0){
   if(!current())return;
   const at=Math.max(boundary,offset||0);
   if(at>=remaining.length){next();return;}
   if(retried){finish();return;}
   // Resume only the unread part when the device supplies a character index.
   remaining=remaining.slice(at);retried=true;
   detach();try{synth.cancel();}catch{}
   guard(100,read);
  }
  const requested=Date.now();
  session.wake=()=>{
   if(synth.pending&&Date.now()-requested<1800)return;
   if(started&&Date.now()-requested<250)return;
   recover();
  };
  u.onboundary=e=>{if(current())boundary=Math.max(boundary,e.charIndex||0);};
  // Some devices go idle without an end or error event. Require two idle
  // checks before attempting recovery. No duplicate speech while playing.
  let idle=0;
  function check(){
   if(!current())return;
   if(synth.paused)synth.resume?.();
   idle=synth.speaking===false&&synth.pending===false?idle+1:0;
   if(idle>=2){recover();return;}
   if(Date.now()-requested>9000+remaining.length*750){finish();return;}
   guard(600,check);
  }
  u.onstart=()=>{if(current())started=true;};
  u.onend=e=>{
   if(!current())return;
   // Some engines report 0 even on success. Punctuation at the end can
   // be silent and must not cause a second reading.
   if(e?.charIndex>0&&/[一-鿿a-z0-9]/i.test(remaining.slice(e.charIndex)))recover(e.charIndex);
   else next();
  };
  u.onerror=e=>{
   if(!current())return;
   if(e.error==='not-allowed'){finish();return;}
   recover(e.charIndex);
  };
  try{
   if(synth.paused)synth.resume?.();
   guard(600,check);
   synth.speak(u);
  }catch{finish();}
 }
 read();
}
