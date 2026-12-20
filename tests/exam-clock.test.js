import test from 'node:test';
import assert from 'node:assert/strict';
import {canRecoverAnswer,createExamClock} from '../exam-clock.js';

const round=()=>({exam:{id:'mock',ends:10100},question:{index:2},attemptNo:2});
const answer=()=>({kind:'exam-answer',examId:'mock',index:2,attemptNo:2});

test('reconnection can recover only a pending answer from the current question and attempt',()=>{
 assert.equal(canRecoverAnswer(round(),answer()),true);
 for(const state of [null,{...round(),finished:true},{...round(),review:{}},{...round(),question:null}]){
  assert.equal(canRecoverAnswer(state,answer()),false);
 }
 for(const pending of [null,{kind:'exam-start'},...['index','attemptNo','examId'].map(k=>({...answer(),[k]:10}))]){
  assert.equal(canRecoverAnswer(round(),pending),false);
 }
});
test('clock suspends and expires once on return, even after a repeat refresh with old data',t=>{
 let now=8000,timer=null,finished=0;
 t.mock.method(globalThis,'setTimeout',(cb,ms)=>{timer={cb,ms};return timer;});
 t.mock.method(globalThis,'clearTimeout',()=>{timer=null;});
 const output={textContent:''};
 const clock=createExamClock(output,()=>{finished++;return true;},()=>now);
 clock.show(null);assert.equal(timer,null);
 clock.show(round());assert.equal(timer.ms,100);assert.match(output.textContent,/3 秒/);
 now+=100;timer.cb();assert.match(output.textContent,/2 秒/);
 clock.stop();assert.equal(timer,null);now+=5000;
 clock.show(round());clock.show(round());assert.equal(timer,null);assert.equal(finished,1);
 clock.show({...round(),attemptNo:3});assert.equal(finished,2);
 clock.show({...round(),finished:true});assert.equal(output.textContent,'');
});
test('an active submission or review does not consume the one expiry attempt',()=>{
 let busy=true,closed=0;
 const clock=createExamClock({textContent:''},()=>{if(busy)return false;closed++;return true;},()=>20000);
 clock.show(round());busy=false;clock.show({...round(),review:{}});assert.equal(closed,0);
 clock.show(round());clock.show(round());assert.equal(closed,1);
});
