import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {createBattlePlayer} from './game-requests.js?v=20261220-health1';
import {SUPPLIED_TUTOR_AUDIO} from './data/supplied-audio.js?v=20260928-all1';
import {BASE,COMPOUNDS} from './core.js?v=20261009-accounts1';
import {setVerticalSymbols,showSpellingTone} from './spelling-layout.js?v=20260928-all1';
import {TUTOR_TONES} from './data/tutor-tones.js?v=20260928-all1';
export function tutorClips(q){
 const symbolAudio=s=>SUPPLIED_TUTOR_AUDIO[s]||(BASE.includes(s)?'audio/audio_F'+(BASE.indexOf(s)+1)+'.WAV':'audio/compound/c'+String(COMPOUNDS.indexOf(s)+1).padStart(2,'0')+'.mp3');
 let {initial='',final='',tone=1}=q;
 if(!final&&(COMPOUNDS.includes(initial)||BASE.slice(21).includes(initial))){final=initial;initial='';}
 const tonal=final&&tone>1?TUTOR_TONES[final+tone]:null;
 // Never silently substitute a first-tone final for a missing toned recording.
 if(final&&tone>1&&!tonal)throw Error('Missing toned final: '+final+tone);
 return [...(initial?[symbolAudio(initial)]:[]),...(final?[tonal||symbolAudio(final)]:[]),q.audio];
}
export function createLittleTeacher({onReturn}){
 const dialog=document.createElement('dialog');dialog.id='tutor-dialog';dialog.setAttribute('aria-label','小老師拼音示範');
 dialog.innerHTML=`<div class="tutor-heading"><img src="assets/performance-v1/c04e012d62f20dfd.webp" alt="小老師"><span aria-hidden="true">🎓</span></div><div class="tutor-answer"><div class="tutor-part" data-part="0"></div><span class="spelling-tone" hidden></span><div class="tutor-part" data-part="1"></div></div><p class="tutor-status" role="status"></p><div class="tutor-actions"><button class="secondary" data-tutor-replay aria-label="再聽小老師示範">🔊 ↻</button><button class="primary" data-tutor-return aria-label="蓋住答案，換我拼">🙋 ▶</button></div>`;
 document.body.append(dialog);
 const voice=new Audio(),answer=dialog.querySelector('.tutor-answer'),parts=[...dialog.querySelectorAll('[data-part]')],status=dialog.querySelector('.tutor-status');let clips=[],generation=0,step=0,timer,spokenParts=[];
 const player=createBattlePlayer(voice);
 function stop(){generation++;clearTimeout(timer);player.stop();parts.forEach(p=>p.classList.remove('speaking'));answer.classList.remove('speaking');}
 async function playStep(token){
  if(token!==generation||!dialog.open)return;
  parts.forEach((p,i)=>p.classList.toggle('speaking',spokenParts[step]===i&&step<clips.length-1));answer.classList.toggle('speaking',step===clips.length-1);status.textContent=['① 👂','② 👂','③ 👂'][step];
  voice.src=audioSource(clips[step]);
  const finished=await player.play();
  if(token!==generation||!dialog.open)return;
  if(!finished){stop();status.textContent='🔇 請按 🔊 重試';return;}
  // Start only after ended: shorten just consonant -> final by 60 ms, never overlap.
  if(step<clips.length-1){
   const gap=clips.length===3&&step===0?90:150;
   step++;timer=setTimeout(()=>playStep(token),gap);
  }else{stop();status.textContent='🙋 ✨';}
 }
 function replay(){stop();step=0;playStep(generation);}
 function close(resume=true){const wasOpen=dialog.open;stop();dialog.close();if(wasOpen&&resume)onReturn();}
 dialog.querySelector('[data-tutor-replay]').onclick=replay;
 dialog.querySelector('[data-tutor-return]').onclick=()=>close();
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 return {get open(){return dialog.open;},show(q){stop();clips=tutorClips(q);spokenParts=[q.initial,q.final].map((v,i)=>v?i:-1).filter(i=>i>=0);setVerticalSymbols(parts[0],q.initial);setVerticalSymbols(parts[1],q.final);parts[1].hidden=false;parts[0].setAttribute('aria-label',q.initial||'空白');parts[1].setAttribute('aria-label',q.final||'空白');showSpellingTone(answer,q);dialog.showModal();replay();},close:()=>close(false)};
}
