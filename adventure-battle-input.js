import {forestMusic} from './adventure-music.js';
import {createHandwriting} from './hanzi-handwriting.js';
import {readGameJson,createPromptPlayer} from './game-requests.js?v=20261220-health1';
import {gradeReading} from './hanzi-bank.js';
import {recordingKey} from './adventure-word-context.js';
import {HANZI_AUDIO} from './data/hanzi-teacher-audio.js?v=20261115-hanzi2';
import {answer as sumAnswer,hint as mathHint} from './arithmetic-core.js';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {appendToneTarget} from './adventure-tone-question.js';
import {showNameWritingPrompt} from './hanzi-name-prompt.js';
import {writingWordElement} from './adventure-writing-prompt.js';
import {PAINTED_ISLAND} from './adventure-island-pilot.js';
const node=(tag,txt,cls)=>{const e=document.createElement(tag);e.textContent=txt||'';if(cls)e.className=cls;return e;};
const button=(txt,fn)=>{const e=node('button',txt);e.type='button';e.onclick=fn;return e;};
const toneNames = new Map([['一聲','一聲'],['ˊ','二聲'],['ˇ','三聲'],['ˋ','四聲'],['˙','輕聲']]);
function toneKey(value, choose) {
  const key = button('', choose);
  key.className = 'study-tone-key';
  key.setAttribute('aria-label', toneNames.get(value));
  const sign = node('span', value === '一聲' ? 'ˉ' : value, 'study-tone-sign');
  sign.setAttribute('aria-hidden', 'true');
  key.append(sign, node('small', toneNames.get(value)));
  return key;
}
export function mountLearningInput(r,q,onAnswer,current){
 const controller=new AbortController(),signal=controller.signal,mode=q.mode==='weekly'?'reading':q.mode;
 if(q.hint && (mode==='writing'||mode==='reading'))r.note.textContent='提示：'+q.hint;
 const hasWritingWord=mode==='writing'&&Boolean(q.word)&&Number.isInteger(q.targetIndex);
 r.controls.classList.toggle('study-word-layout',hasWritingWord);
 if(r.prompt){
  if(mode==='name')showNameWritingPrompt(r.prompt,q.prompt);
  else r.prompt.textContent=hasWritingWord?'':q.prompt;
 }
 let board=null,audio=null,player=null,soundGeneration=0;
 const alive=()=>!signal.aborted&&current()&&r.controls.isConnected;
 function answer(ok,hint){if(alive())onAnswer(ok,hint);}
 let releaseSound,watchdog;
 function release(){
  clearTimeout(watchdog);
  if(audio)audio.onerror=audio.onended=audio.onpause=null;
  releaseSound?.();releaseSound=null;
 }
 function dispose(){controller.abort();board?.destroy();soundGeneration++;player?.stop();release();}
 function listen(src,message){
  if(!alive())return;
  // Acquire before releasing the previous hold. A rapid replay should not
  // briefly unmute the music or leave it paused if play() never resolves.
  const generation=++soundGeneration,releaseNew=forestMusic.hold();
  release();releaseSound=releaseNew;
  const finish=()=>{if(generation===soundGeneration)release();};
  const failed=()=>{
   if(generation!==soundGeneration)return;
   finish();
   if(alive())r.note.textContent=message;
  };
  try{
   if(!audio){audio=new Audio(src);player=createPromptPlayer(audio);}
   if(r.note.textContent===message)r.note.textContent=q.hint?'提示：'+q.hint:'';
   audio.onerror=failed;
   audio.onended=finish;
   // A queued pause from the previous replay can arrive after the next play.
   audio.onpause=()=>{if(audio.paused)finish();};
   watchdog=setTimeout(()=>{if(generation===soundGeneration){player.stop();failed();}},16000);
   void player.play().then(playing=>{if(!playing)finish();},failed);
  }catch{failed();}
 }
 function listenToCharacter(){
  // A device voice may choose a different reading for the same character.
  const src=HANZI_AUDIO[recordingKey(q.bopomofo)];
  if(!src){if(alive())r.note.textContent='這個字音還沒有錄音。';return;}
  if(alive())r.note.textContent=q.hint?'提示：'+q.hint:'';
  listen(new URL(audioSource(src),import.meta.url).href,'字音暫時無法播放，請再點一次。');
 }
 async function render(){
  if(!alive())return;
  board?.destroy();board=null;r.controls.replaceChildren();
  if(q.audio){
   const play=button('🔊 聽題目',()=>listen(audioSource(q.audio),'請再點一次聽題目。'));
   r.controls.append(play);if(q.mode==='tone')appendToneTarget(r.controls,q);
   const keys=node('div','','study-keys');
   keys.dataset.kind='choices';
   keys.setAttribute('role','group');
   r.controls.append(keys);
   function choices(list,expected,then){
     keys.setAttribute('aria-label',q.mode==='tone'?'選聲調':then?'選聲母':q.parts?'選韻母':'選注音');
     keys.replaceChildren();
     for(const option of list){
       const choose=()=>{
         if(!alive())return;
         if(option===expected&&then){then();return;}
         answer(option===expected,'再聽一次題目。');
       };
       keys.append(q.mode==='tone'?toneKey(option,choose):button(option||'空白',choose));
     }
   }
   if(q.parts)choices(q.parts.initial,q.initial,()=>{r.note.textContent=(q.initial||'空白')+' ＋ □';choices(q.parts.final,q.final);});else choices(q.choices,q.answer);
   return;
  }
    let input='',tone=null,locked=false,writing=false,interrupted=false;
    const actions=node('div','','study-actions'),keys=node('div','','study-keys'),value=node('output','');
    let alternatives=[];
    const strike=button('出招',submit);
    const toneButtons=new Map();
    const update=()=>{
      value.textContent=input+(tone||'')||'　';
      for(const [mark,key] of toneButtons)key.setAttribute('aria-pressed',String(mark===tone));
    };
    const clear=()=>{input='';tone=null;update();board?.clear();};
    function submit(){
      if(locked||!alive()||writing||board?.isTracePractice()||(board&&!board.getStrokes().length))return;

      let ok=false;
      if(mode==='math')ok=input!==''&&Number(input)===sumAnswer(q.q);
      else if(mode==='reading')ok=tone!==null&&gradeReading(q,input+tone).correct;
      else if(board&&!interrupted&&board.getStrokes().length)ok=board.grade({gradingPolicy:'automatic-v1',alternatives}).correct===true;
      if(!input&&!board&&mode!=='math')return;
      if((mode==='math'&&input==='')||(mode==='reading'&&tone===null))return;
      answer(ok,mode==='math'?mathHint(q.q):mode==='reading'?'再看看國字和聲調。':'再試著寫一次。');
    }
    if(mode==='math'||mode==='reading'){
      if(mode==='reading'){const listen=button('🔊 聽字音',listenToCharacter);listen.ariaLabel='聽「'+q.word+'」第'+(q.targetIndex+1)+'個字的字音';r.controls.append(listen);}
      keys.dataset.kind=mode;
      keys.setAttribute('role','group');
      keys.setAttribute('aria-label',mode==='math'?'數字鍵盤':'注音鍵盤');
      const labels=mode==='math'?'1234567890':'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
      for(const symbol of labels)keys.append(button(symbol,()=>{
        if(input.length<(mode==='math'?5:3))input+=symbol;
        update();
      }));
      if(mode==='reading'){
        const row=node('div','','study-tone-row');
        row.setAttribute('role','group');
        row.setAttribute('aria-label','選聲調');
        for(const option of toneNames.keys()){
          const mark=option==='一聲'?'':option;
          const key=toneKey(option,()=>{tone=mark;update();});
          key.setAttribute('aria-pressed','false');
          toneButtons.set(mark,key);
          row.append(key);
        }
        keys.append(row);
      }
      r.controls.append(value,keys);
    }else{
      const holder=node('div','','study-ink');r.controls.append(holder);
      if(hasWritingWord)r.controls.append(writingWordElement(q));
      let canUndo=false;
      const undo=button('↶ 復原上一筆',()=>{
        if(alive()&&!locked&&canUndo)board.undo();
      });
      undo.disabled=true;
      const updateUndo=available=>{canUndo=available;undo.disabled=locked||!canUndo;};
      const pad=createHandwriting(holder,{allowDemo:true,onUndoAvailability:updateUndo,translucentPaper:PAINTED_ISLAND,traceFeedbackElement:r.note,onChange:i=>{writing=i.isDrawing;interrupted=i.inputInterrupted||i.inputTooComplex;}});board=pad;
      pad.setDisabled(true);
      const preparing='正在準備筆順…';
      if(!r.note.textContent)r.note.textContent=preparing;
      try{
        const related=Array.from(new Set(q.similar||[])).map(async char=>{
          const url=new URL('./data/hanzi-strokes/U'+char.codePointAt(0).toString(16).toUpperCase()+'.json',import.meta.url);
          try{return await readGameJson(url,{signal});}
          catch(error){if(error.status===404)return null;throw error;}
        });
        const [reference,...templates]=await Promise.all([pad.load(q.character),...related]);
        if(!alive()||pad!==board)return;
        if(!reference)throw Error('reference-unavailable');
        alternatives=templates.filter(Boolean);
        if(r.note.textContent===preparing)r.note.textContent='';
        pad.setDisabled(false);
      }
      catch{if(alive()&&pad===board){
        pad.destroy();board=null;
        r.note.textContent='這個字的筆順暫時讀不到。';
        r.controls.replaceChildren(button('再試一次',()=>{r.note.textContent=q.hint?'提示：'+q.hint:'';void render();}));
      }return;}
      if(!alive())return;
      const demo=button('看筆順',async()=>{if(locked||pad.isTracePractice())return;locked=true;undo.disabled=true;try{await pad.showDemo();}finally{locked=false;undo.disabled=!canUndo;}});
      const trace=button('開啟淡色底字',()=>{
        if(locked||writing||!alive())return;
        const tracing=pad.setTracePractice(!pad.isTracePractice());
        trace.setAttribute('aria-pressed',String(tracing));
        trace.textContent=tracing?'關閉底字，自己寫':'開啟淡色底字';
        demo.hidden=tracing;
        strike.disabled=tracing;
        if(!tracing)r.note.textContent='換你自己從空白格寫一次。';
      });
      trace.setAttribute('aria-pressed','false');actions.append(demo,trace,undo);
    }
    actions.append(button('重寫',clear),strike);r.controls.append(actions);
  }
 void render();return dispose;
}
