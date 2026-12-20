import test from 'node:test';
import assert from 'node:assert/strict';
import {createArithmeticClient,roundStorage,startRejected} from '../arithmetic-client.js';

function store(){
 let raw=null;
 return {getItem:()=>raw,setItem:(_,value)=>{raw=value;},removeItem:()=>{raw=null;}};
}
test('an authoritative refusal frees the start, an unanswered request stays retryable',()=>{
 for(const message of ['task_closed','scope_closed','invalid_config','scope_too_small'])
  assert.equal(startRejected(Object.assign(Error(message),{status:403})),true);
 for(const message of ['authentication_required','service_unavailable','request_timeout'])
  assert.equal(startRejected(Error(message)),false);
 assert.equal(startRejected(Object.assign(Error('scope_closed'),{status:503})),false);
});
test('a closed exam keeps its original answers while another practice finishes',()=>{
 const storage=store();let seat='first';
 const create=()=>roundStorage({storage,key:'round',owner:()=>seat});
 const exam={run:{id:'exam'},rows:[{first:0,final:2}],submitId:'one'};
 const first=create();first.save(exam);first.hold(exam);
 const reload=create();
 assert.equal(reload.read(),null);assert.deepEqual(reload.held(),[exam]);
 reload.save({run:{id:'practice'}});reload.complete('practice');
 seat='other';assert.deepEqual(reload.held(),[]);reload.clear();
 seat='first';assert.deepEqual(reload.held(),[exam]);
 reload.hold(exam);assert.equal(reload.held().length,1);
 reload.complete('exam');assert.equal(storage.getItem(),null);
});
test('refused tab storage still allows a retry within the same page',()=>{
 const saved=roundStorage({owner:()=>'first'});
 const attempt={pending:{data:{requestId:'original'}}};
 assert.equal(saved.save(attempt),false);
 assert.deepEqual(saved.read(),attempt);
 saved.clear();assert.equal(saved.read(),null);
});
test('an expired session cannot receive a previous account response',async()=>{
 let student={seat:'first',token:'one',expires:Date.now()+60000};
 const client=createArithmeticClient({endpoint:'https://example.invalid',getSession:()=>student,
  fetchImpl:async()=>({ok:true,json:async()=>{
   student={...student,seat:'second',token:'two'};
   return {run:{seat:'first'}};
  }})});
 await assert.rejects(client.request('practice-start'),/authentication_required/);
});
test('a stalled body returns control without retrying the submission',async()=>{
 let calls=0;
 const client=createArithmeticClient({endpoint:'https://example.invalid',timeoutMs:20,
  getSession:()=>({seat:'first',token:'one',expires:Date.now()+10000}),
  fetchImpl:async()=>{calls++;return {ok:true,json:()=>new Promise(()=>{})};}});
 await assert.rejects(client.request('submit'),/service_unavailable/);
 assert.equal(calls,1);
});
