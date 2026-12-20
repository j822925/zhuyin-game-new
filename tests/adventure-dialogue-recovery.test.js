import test from 'node:test';
import assert from 'node:assert/strict';
import {speakDialogue,stopDialogueVoice} from '../adventure-dialogue-voice.js';
import {forestMusic} from '../adventure-music.js';
import {QUESTS} from '../adventure-chapter-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {neighborhoods} from '../data/island-neighborhoods.js';

test('dialogue releases the guide on a lost playback, missed speech callbacks, or an unavailable device voice',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let audio,resolveLate,ends=0,cancelled=0;
 const spoken=[];
 const globals={
  document:new EventTarget(),window:new EventTarget(),
  MutationObserver:class{observe(){} disconnect(){}},
  guideTrial:{current:()=>true},
  Audio:class{
   constructor(){audio=this;}
   play(){return new Promise(resolve=>{resolveLate=resolve;});}
   pause(){this.paused=true;}
  },
  SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
  speechSynthesis:{speak:u=>spoken.push(u.text),cancel:()=>cancelled++,getVoices:()=>[]}
 };
 Object.assign(globalThis,globals);
 t.after(()=>{stopDialogueVoice();for(const key of Object.keys(globals))delete globalThis[key];});
 document.addEventListener('guide-line-ended',()=>ends++);
 const line={isConnected:true,closest:()=>null};
 const resident=neighborhoods[ZONES[0].id];
 speakDialogue(line,resident.resident,resident.lines[0]);
 assert.equal(forestMusic.state().held,1);
 assert.match(audio.src,/island-voices-v1/);
 t.mock.timers.tick(10000);
 assert.equal(audio.paused,true);assert.deepEqual(spoken,[resident.lines[0]]);
 resolveLate();await Promise.resolve();t.mock.timers.tick(91000);
 assert.equal(forestMusic.state().held,0);assert.equal(ends,1);
 assert.equal(guideTrial.stopLine,null);assert.equal(cancelled,1);

 const q=QUESTS[0],speaker=ZONES.find(z=>z.id===q.id).boss;
 speakDialogue(line,speaker,q.request);
 assert.equal(spoken.at(-1),q.request);
 stopDialogueVoice(line);assert.equal(ends,2);
 speechSynthesis.getVoices=()=>{throw Error('unavailable');};
 speakDialogue(line,speaker,q.ending);
 assert.equal(ends,3);assert.equal(forestMusic.state().held,0);
 t.mock.timers.tick(100000);assert.equal(ends,3);
});
