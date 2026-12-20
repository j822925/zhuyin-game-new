import test from 'node:test';
import assert from 'node:assert/strict';
import {createPromptPlayer,readGameJson,classroomRequest} from '../game-requests.js';

function clip(){
 return {src:'first',paused:false,reloads:0,play(){this.paused=false;return Promise.resolve();},
  pause(){this.paused=true;},load(){this.reloads++;this.error=null;}};
}
test('a stalled response body is aborted even after the header arrives',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const request=readGameJson('catalog',{},500,async (u,{signal})=>({ok:true,json:()=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>reject(Error('aborted')));
 })}));
 await Promise.resolve();t.mock.timers.tick(500);
 await assert.rejects(request,/request_timeout/);
});
test('a stuck body cannot ignore the deadline even if it ignores the abort event',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const job=readGameJson('catalog',{},200,async()=>({ok:true,json:()=>new Promise(()=>{})}));
 await Promise.resolve();t.mock.timers.tick(200);
 await assert.rejects(job,/request_timeout/);
});
test('leaving a question also cancels its subrequests without starting more',async()=>{
 const view=new AbortController();
 let hits=0,active;
 const run=()=>readGameJson('similar',{signal:view.signal},12000,async(u,{signal})=>{
  active=signal;hits++;return new Promise(()=>{});
 });
 const job=run();view.abort();
 await assert.rejects(job,{name:'AbortError'});
 await assert.rejects(run(),{name:'AbortError'});
 assert.equal(active.aborted,true);assert.equal(hits,1);
});
test('a classroom timeout cancels once without resubmitting or swallowing a correction code',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let attempts=0,current;
 const job=classroomRequest('submit',{method:'POST'},190,async(url,{signal})=>{
  attempts++;current=signal;return {ok:true,json:()=>new Promise(()=>{})};
 });
 await Promise.resolve();t.mock.timers.tick(200);
 await assert.rejects(job,{code:'request_timeout'});
 assert.equal(attempts,1);assert.equal(current.aborted,true);
 await assert.rejects(classroomRequest('submit',{},100,async()=>({
  ok:false,json:async()=>({code:'correction_required',error:'再寫一次'})
 })),{code:'correction_required',message:'再寫一次'});
});
test('a stalled prompt can be heard on retry and the old attempt never enables the next answer',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let release;const audio=clip(),player=createPromptPlayer(audio),original=audio.play;
 audio.play=()=>new Promise(done=>release=done);
 const first=player.play();t.mock.timers.tick(8000);
 await assert.rejects(first,/audio_timeout/);assert.equal(audio.paused,true);
 audio.play=original;assert(await player.play());assert.equal(audio.reloads,1);
 release();assert.equal(audio.paused,false);
});
test('cancelled and superseded starts finish promptly without pausing the new prompt',async()=>{
 const audio=clip(),player=createPromptPlayer(audio);
 let rejectFirst;
 const original=audio.play;audio.play=()=>new Promise((_,reject)=>{rejectFirst=reject;});
 const first=player.play();audio.src='second';audio.play=original;
 const second=player.play();rejectFirst(Error('old request'));
 assert.equal(await first,false);assert.equal(await second,true);assert.equal(audio.paused,false);
 audio.play=()=>new Promise(()=>{});
 const third=player.play();player.stop();
 assert.equal(await third,false);assert.equal(audio.paused,true);
});
test('reload a failed source once, never reload a healthy replay',async()=>{
 const audio=clip(),player=createPromptPlayer(audio);
 audio.error={code:2};
 assert(await player.play());assert(await player.play());assert.equal(audio.reloads,1);
 const original=audio.play;audio.play=()=>{throw Error('not allowed');};
 await assert.rejects(player.play(),/not allowed/);
 audio.play=original;assert(await player.play());assert.equal(audio.reloads,2);
});
