import test from 'node:test';
import assert from 'node:assert/strict';
import {questionClock,reliableCommands,audioStore} from '../classroom-reliable.js';

function room(t){
 let time=10000;
 const sent=[],writes=[],timers=new Set(),errors=[];
 t.mock.method(globalThis,'setInterval',cb=>{timers.add(cb);return cb;});
 t.mock.method(globalThis,'clearInterval',cb=>timers.delete(cb));
 const state={code:'sample',index:1,version:2,phase:'question',mine:{answer:null},serverNow:10000,deadline:18000};
 const ws={readyState:1,send:v=>sent.push(JSON.parse(v))};
 const storage={getItem:()=>writes.at(-1),setItem:(_,v)=>writes.push(v),removeItem:()=>writes.push(null)};
 const create=()=>reliableCommands({getState:()=>state,getSocket:()=>ws,onChange(){},onError:e=>errors.push(e),storage,key:'answer',now:()=>time});
 return {create,state,sent,writes,errors,timers,ws,advance(ms){time+=ms;for(const tick of timers)tick();}};
}
test('classroom transports only retry one outstanding answer and leave no idle timer',t=>{
 const {create,state,sent,writes,timers,advance,ws}=room(t);
 const cmd=create();cmd.start();assert.equal(timers.size,0);
 const id=cmd.submit('answer',{value:'ㄚ'});
 assert.equal(cmd.submit('answer',{value:'ㄅ'}),id);
 ws.readyState=3;advance(3000);
 assert.equal(sent.length,1);assert.equal(timers.size,1);
 ws.readyState=1;advance(1000);assert.deepEqual(sent.map(s=>s.id),[id,id]);
 for(let i=0;i<10;i++)cmd.state(state);
 assert.equal(writes.length,2); // Both attempts count across a reload.
 cmd.receive({type:'ack',id});advance(3000);
 assert.equal(sent.at(-1).kind,'sync');
 state.mine.answer='ㄚ';cmd.state(state);
 assert.equal(timers.size,0);assert.equal(writes.at(-1),null);
 assert.equal(cmd.answer(),undefined);
});
test('classroom restores a pending receipt for this room only and drops it on the next question',t=>{
 const {create,state,sent,timers}=room(t);
 const old=create();old.start();const id=old.submit('answer',{value:'ㄚ'});old.stop();
 const retry=create();retry.start();retry.restore('another');assert.equal(retry.answer(),undefined);
 retry.restore('sample');retry.state(state);
 assert.equal(retry.answer().id,id);assert.equal(sent.at(-1).id,id);
 state.index++;retry.state(state);assert.equal(retry.answer(),undefined);assert.equal(timers.size,0);
});
test('a lost receipt never causes unlimited sends or syncs after restore',t=>{
 const r=room(t),cmd=r.create();cmd.start();cmd.submit('answer',{value:'ㄚ'});
 for(let i=0;i<20;i++)r.advance(1000);
 assert.deepEqual(r.sent.map(s=>s.kind),['answer','answer','sync']);
 assert.equal(r.timers.size,0);assert.equal(r.errors[0].message,'receipt_missing');
 const next=r.create();next.start();next.restore('sample');next.state(r.state);
 for(let i=0;i<50;i++)r.advance(1000);
 assert.equal(r.sent.length,3);
});
test('a receipt without the broadcast is queried only once',t=>{
 const r=room(t),cmd=r.create();cmd.start();const id=cmd.submit('answer',{value:'ㄚ'});
 for(let i=0;i<20;i++){cmd.receive({type:'ack',id});r.advance(1000);}
 assert.deepEqual(r.sent.map(s=>s.kind),['answer','sync']);assert.equal(r.timers.size,0);
});
test('the countdown wakes at second boundaries and stops while hidden or after the deadline',t=>{
 let now=10000,plan=null,writes=0,text='';
 const el={set textContent(s){writes++;text=s;},get textContent(){return text;}};
 t.mock.method(globalThis,'setTimeout',(cb,ms)=>{plan={cb,ms};return plan;});
 t.mock.method(globalThis,'clearTimeout',()=>{plan=null;});
 const clock=questionClock(el,()=>now);
 clock(12400);assert.match(text,/3 秒/);assert.equal(plan.ms,400);
 clock(12400);assert.equal(writes,1);
 now+=400;plan.cb();assert.match(text,/2 秒/);assert.equal(plan.ms,1000);
 clock(null);assert.equal(plan,null);assert.equal(text,'');
 now=12490;clock(12400);assert.match(text,/0 秒/);assert.equal(plan,null);
});
test('download, playback and repeated taps share audio. Closing a room cancels stalled bodies',async()=>{
 let fetches=0,signal;
 const store=audioStore({fetcher:async(url,opts)=>{
  fetches++;signal=opts.signal;
  return {ok:true,blob:()=>url.includes('stuck')?new Promise(()=>{}):Promise.resolve(new Blob(['ok']))};
 }});
 const [a,b]=await Promise.all([store.load('file.mp3'),store.load('file.mp3')]);
 assert.equal(a,b);assert.equal(fetches,1);
 const pending=store.load('stuck.mp3');await Promise.resolve();store.dispose();
 assert.equal(signal.aborted,true);await assert.rejects(pending,{name:'AbortError'});
 await assert.rejects(store.load('file.mp3'),/disposed/);assert.equal(fetches,2);
});
