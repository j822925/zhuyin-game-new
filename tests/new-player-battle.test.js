import test from 'node:test';
import assert from 'node:assert/strict';
import {guideBattleReader} from '../new-player-battle.js';
import {mixedSource} from '../adventure-mixed-questions.js';
import {createTrial} from '../new-player-model.js';
import {createStudentSession} from '../student-session.js';
import {freshState,sanitizeState} from '../adventure-model.js';
import {enterLocalEncounter,answerExpedition} from '../adventure-expedition-model.js';
import {questionsFor} from '../adventure-learning-access.js';

function memory(){
 const m=new Map();
 return {get length(){return m.size;},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,
  setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
const endpoint='https://test.invalid/api';
const signal=()=>new AbortController().signal;
function fixture(respond){
 const tab=memory(),storage=memory(),calls=[];
 const login=createStudentSession({storage:tab,key:'original',now:()=>1});
 const first={seat:'01',token:crypto.randomUUID(),expires:2};
 login.save(first);
 const trial=createTrial(storage,tab,()=>login.read()?.token===first.token);
 const fetchImpl=async(url,options)=>{
  calls.push({url,options});
  if(respond)return respond(url,options,calls.length);
  return Response.json({symbols:['ㄅ','ㄚ'],compounds:[],spellingApproved:true,seats:['01'],exams:['private'],rules:['18:sub:regroup']});
 };
 const read=guideBattleReader({current:trial.current,session:login.read,endpoint,fetchImpl});
 const access={current:trial.current,read};
 return {access,read,calls,login,trial,first};
}
test('a signed-in guide can read taught sounds with no live login in the trial store',async()=>{
 const {access,trial,calls,first}=fixture();
 assert.equal(trial.session.getItem('original'),null);
 const source=mixedSource(access,()=>.999);
 for(let i=0;i<3;i++){
  const q=await source.next(signal());
  assert.equal(q.mode,'single');assert.deepEqual(q.choices.sort(),['ㄅ','ㄚ']);
 }
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,endpoint+'?api=config&class=main');
 assert.equal(calls[0].options.headers,undefined);
 assert.equal(trial.session.length,0);assert.equal(trial.disk.length,0);
 assert(!JSON.stringify(access).includes(first.token));
});
test('only the two protected teaching scopes may use the verified session',async()=>{
 const {read,calls,first}=fixture();
 for(const route of ['profile','hanzi/submit','arithmetic/submit','hanzi/copy/classroom-choices','//other.invalid','__proto__','constructor']){
  await assert.rejects(read(route,signal()));
 }
 assert.deepEqual(await read('hanzi/copy/bootstrap',signal()),{nameReady:false});
 assert.deepEqual(await read('hanzi/weekly-set',signal()),{cards:[]});
 assert.equal(calls.length,0);
 assert.deepEqual(await read('arithmetic/island-scope',signal()),{rules:['18:sub:regroup']});
 assert(!Object.hasOwn(await read('hanzi/bootstrap',signal()),'exams'));
 assert.equal(calls.length,2);
 for(const {url,options} of calls){
  assert.equal(new URL(url).origin,new URL(endpoint).origin);
  assert(!url.includes(first.token));
  assert.equal(options.headers.Authorization,'Bearer '+first.token);
  assert.deepEqual(JSON.parse(options.body),{classId:'main'});
  assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');
 }
});
test('the map uses the same approved word position, reading and enabled sound scope',async()=>{
 const example={word:'這個',targetIndex:1,readings:['ㄓㄜˋ','˙ㄍㄜ']};
 const item={lessonId:'open',character:'個',enabled:true,id:'item',examples:[example]};
 const {read}=fixture(()=>Response.json({scope:{lessonIds:['open']},catalog:{lessons:[{id:'open'}],items:[item]},writingReadyItemIds:['item']}));
 const bank=await read('hanzi/bootstrap',signal());
 const q=questionsFor('reading',bank,{symbols:['ㄍ','ㄜ'],compounds:[]})[0];
 assert.equal(q.prompt,'這【個】');assert.equal(q.bopomofo,'˙ㄍㄜ');
 assert.equal(questionsFor('reading',bank,{symbols:['ㄍ'],compounds:[]}).length,0);
 assert.equal(questionsFor('writing',bank)[0].character,'個');
});
test('network failures can retry and are distinct from an expired login',async()=>{
 const {access}=fixture((u,o,n)=>n===1?new Response('',{status:503}):Response.json({symbols:['ㄅ','ㄚ']}));
 const source=mixedSource(access,()=>.999);
 await assert.rejects(source.next(signal()),/再試一次/);
 assert.equal((await source.next(signal())).mode,'single');
 const {read}=fixture(()=>new Response('',{status:401}));
 await assert.rejects(read('config',signal()),/登入/);
});
test('cancelled, swapped or reset accounts cannot obtain or answer stale questions',async()=>{
 const a=fixture(),controller=new AbortController();controller.abort();
 await assert.rejects(a.read('config',controller.signal));assert.equal(a.calls.length,0);
 const b=fixture(()=>{b.login.save({...b.first,token:crypto.randomUUID()});return Response.json({symbols:['ㄅ']});});
 await assert.rejects(b.read('hanzi/bootstrap',signal()),/登入/);
 await assert.rejects(b.read('config',signal()));assert.equal(b.calls.length,1);
 const cached=mixedSource(a.access,()=>.999);
 await cached.next(signal());assert(a.trial.reset());
 await assert.rejects(cached.next(signal()));assert.equal(a.calls.length,1);
});
test('the interrupted mushroom fight can resume after reload without a second energy charge',()=>{
 const first=freshState();first.stars=0;
 const initial=first.life.nutrition.energy;
 assert(enterLocalEncounter(first,'forest','mushroom'));
 const spent=first.life.nutrition.energy;assert.equal(spent,initial-8);
 const restored=sanitizeState(JSON.parse(JSON.stringify(first)));
 assert(enterLocalEncounter(restored,'forest','mushroom'));
 assert.equal(restored.life.nutrition.energy,spent);
 let result;
 for(let i=0;i<15&&!result?.won;i++)result=answerExpedition(restored,true);
 assert(result.won);assert.equal(restored.stars,result.stars);
 assert.equal(restored.life.nutrition.energy,spent);
});
