import test from 'node:test';
import assert from 'node:assert/strict';
import {guideWords,mandarinVoice,createNarrator} from '../new-player-voice.js';
import {createTrial,coinLesson,coinMessage} from '../new-player-model.js';
import {practiceStars} from '../learning-rewards.js';
import {readingStars} from '../reading-core.js';

const tw={name:'美嘉',lang:'zh-TW',localService:true};
test('Mandarin prompts prefer a local Taiwanese voice and leave the phonetic model to the teacher',()=>{
 assert.equal(mandarinVoice([{lang:'zh-HK'}, {lang:'zh-CN'},tw]),tw);
 assert.equal(mandarinVoice([{lang:'en-US'}, {lang:'zh-HK'}, {...tw,localService:false}]),undefined);
 assert.equal(guideWords('先點「聽音辨識」'),'先點聽音辨識');
 assert.equal(guideWords('聽一聽，點「ㄩㄥ」'),'點一下發亮的注音。');
 assert.equal(guideWords('再選韻符「ㄨㄞ」'),'再選發亮的韻符。');
 assert.equal(guideWords('先選聲符「ㄆ」'),'先選發亮的聲符。');
});
function fixture(){
 let id=0;const pending=new Map();
 const state={busy:false,current:true,spoken:[],cancel:0,status:''};
 const synth={getVoices:()=>[tw],speak:u=>{state.spoken.push(u);u.onstart();},cancel:()=>state.cancel++};
 const speaker=createNarrator({synth,Utterance:class{constructor(text){this.text=text;}},
  valid:()=>state.current,busy:()=>state.busy,status:v=>state.status=v,
  schedule:fn=>{pending.set(++id,fn);return id;},unschedule:i=>pending.delete(i)});
 const flush=()=>{for(const [k,fn] of [...pending])if(pending.delete(k))fn();};
 return {speaker,state,synth,flush};
}
test('the teacher recording plays first and taps during playback defer speech',()=>{
 const {speaker,state,flush}=fixture();
 state.busy=true;speaker.show('a','先點這裡');speaker.replay();flush();assert.equal(state.spoken.length,0);
 state.busy=false;speaker.resume();flush();assert.equal(state.spoken.length,1);
 speaker.interrupt();assert.equal(state.cancel,1);
 speaker.show('b','換你了');speaker.stop();flush();assert.equal(state.spoken.length,1);
});
test('only the newest instruction speaks, repeated renders are quiet and manual replay works',()=>{
 const {speaker,state,flush}=fixture();
 speaker.show('a','先點這裡');speaker.show('b','再點這裡');flush();
 for(let i=0;i<30;i++)speaker.show('b','再點這裡');
 flush();assert.deepEqual(state.spoken.map(x=>x.text),['再點這裡']);
 speaker.replay();assert.equal(state.spoken.length,2);state.spoken[0].onend();
 assert.equal(state.status,'speaking');speaker.clear();speaker.replay();assert.equal(state.spoken.length,2);
});
test('voice is optional and a denied automatic prompt can be replayed in a gesture',()=>{
 const {speaker,synth,flush,state}=fixture();const play=synth.speak;
 synth.speak=u=>u.onerror({error:'not-allowed'});speaker.show('a','點一下');flush();assert.equal(state.status,'retry');
 synth.speak=play;speaker.replay();assert.equal(state.status,'speaking');
 const silent=createNarrator({synth:null,Utterance:null});assert.equal(silent.supported,false);silent.show('a','點這裡');silent.replay();silent.dispose();
});
test('a new owner or closing the guide drops delayed prompts without cancelling unrelated speech',()=>{
 const {speaker,state,flush}=fixture();
 speaker.show('a','聽一聽');state.current=false;flush();state.current=true;
 speaker.show('b','下一題');speaker.dispose();flush();speaker.replay();
 assert.equal(state.spoken.length,0);assert.equal(state.cancel,0);
});
function memory(){
 const m=new Map();return {get length(){return m.size;},key:i=>[...m.keys()][i],setItem:(k,v)=>m.set(k,String(v)),getItem:k=>m.get(k)??null,removeItem:k=>m.delete(k)};
}
test('each completed stage adds its normal award and exactly one bonus to the same spendable balance',()=>{
 const store=memory(),tab=memory();const trial=createTrial(store,tab,()=>true);
 const examples=[['single',2],['spelling',3],['tone',3],['reading',3],['arithmetic',2],['hanzi',3]];
 let expected=0;
 for(const [stage,stars] of examples){
  const result={stage,round:'first',stars,correct:10,total:10,advanced:true};
  const receipt=trial.settle(result);expected+=stars+1;
  assert.deepEqual(receipt,{stars,bonus:1,firstPractice:true,total:stars+1,balance:expected});
  assert.match(coinMessage(result,receipt),/新手星幣/);
  assert.equal(trial.settle(result),null);assert.equal(trial.balance(),expected);
 }
 assert.equal(trial.balance(),22);
 trial.disk.setItem('island',JSON.stringify({stars:7,guideAwarded:22}));
 const next=createTrial(store,tab,()=>true);
 assert.equal(next.balance(),7);
 const nextReceipt=next.settle({stage:'spelling',round:'new',stars:3});
 assert.deepEqual(nextReceipt,{stars:3,bonus:0,firstPractice:false,total:3,balance:10});
 assert.equal(next.balance(),10);assert.equal(next.earned(),25);
 assert.equal(next.reset(),true);assert.equal(next.balance(),0);
});
test('the first completion can be bonus-only, then explain the first earned practice award separately',()=>{
 const trial=createTrial(memory(),memory(),()=>true);
 const a={stage:'single',round:'one',stars:0};const first=trial.settle(a);
 assert.equal(first.total,1);assert(!first.firstPractice);assert.match(coinMessage(a,first),/新手星幣/);
 assert.equal(trial.settle(a),null);
 const paid=trial.settle({...a,round:'two',stars:1});
 assert.equal(paid.balance,2);assert.equal(paid.bonus,0);assert(paid.firstPractice);
 assert.match(coinMessage(a,paid),/七題/);assert.doesNotMatch(coinMessage(a,paid),/新手/);
});
test('reward explanations match practice thresholds, including tone variants and handwriting',()=>{
 const practice=(mode,correct)=>practiceStars({mode,mistakes:10-correct,results:Array.from({length:10},(_,i)=>({firstCorrect:i<correct}))});
 assert.deepEqual([6,7,10].map(c=>practice('single',c)),[0,1,2]);
 assert.deepEqual([4,5,10].map(c=>practice('spelling',c)),[0,1,3]);
 assert.deepEqual([2,3,5].map(readingStars),[0,1,3]);
 for(const advanced of [true,false]){
  const trial=createTrial(memory(),memory(),()=>true);
  assert.deepEqual([2,3,5,10].map(correct=>trial.settle({stage:'tone',advanced,total:10,correct,round:String(correct)}).stars),advanced?[0,1,2,3]:[0,0,1,2]);
 }
 assert.match(coinLesson({stage:'hanzi',mode:'writing'}),/寫對三題/);
 assert.match(coinLesson({stage:'hanzi',mode:'reading'}),/拼音全對/);
});
