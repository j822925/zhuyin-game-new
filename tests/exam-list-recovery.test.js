import test from 'node:test';
import assert from 'node:assert/strict';
import {readExamGroups} from '../exam-list.js';

test('a slow or missing subject does not block the other exams',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const events=[];
 const job=readExamGroups([
  {name:'base',read:()=>Promise.reject(Error('offline'))},
  {name:'math',read:()=>new Promise(()=>{})},
  {name:'hanzi',read:()=>[{id:'char1'}]}
 ],{current:()=>true,update:result=>events.push(result)});
 await new Promise(r=>setImmediate(r));
 assert.deepEqual(events.at(-1),{exams:[{id:'char1'}],missing:['base'],waiting:1});
 t.mock.timers.tick(15000);await job;
 assert.deepEqual(events.at(-1),{exams:[{id:'char1'}],missing:['base','math'],waiting:0});
});

test('late exam results or attempts never follow a change of student',async()=>{
 let valid=true,release;
 const events=[];
 const job=readExamGroups([
  {name:'base',read:()=>new Promise(resolve=>{release=resolve;})},
  {name:'math',read:()=>[{id:'math1'}]}
 ],{current:()=>valid,update:r=>events.push(r)});
 await new Promise(r=>setImmediate(r));valid=false;
 release([{id:'stale',attemptNo:3}]);await job;
 assert.equal(events.length,1);assert.deepEqual(events[0].exams,[{id:'math1'}]);
});

test('empty, invalid and out-of-order lists stay distinct',async()=>{
 let release;const events=[];
 const job=readExamGroups([
  {name:'base',read:()=>new Promise(done=>{release=done;})},
  {name:'empty',read:()=>[]},
  {name:'malformed',read:()=>[null]},
  {name:'math',read:()=>[{id:'m'}]}
 ],{current:()=>true,update:r=>events.push(r)});
 await new Promise(r=>setImmediate(r));release([{id:'a'}]);await job;
 assert.deepEqual(events.at(-1),{exams:[{id:'a'},{id:'m'}],missing:['malformed'],waiting:0});
});
