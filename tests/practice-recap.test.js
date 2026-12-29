import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {BattleSprite} from '../battle-sprite.js';
import {roundVictory} from '../round-outcome.js';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const slice=(from,to)=>{
 const a=source.indexOf(from),b=source.indexOf(to,a);
 assert(a>=0&&b>a);return source.substring(a,b);
};

test('a finished pose leaves the drawing clock and can replay, with or without reduced motion',t=>{
 const raf=new Map();let seq=0;
 const mock={document:{hidden:false,addEventListener(){},removeEventListener(){}},
  matchMedia:()=>({matches:false}),
  requestAnimationFrame:fn=>{raf.set(++seq,fn);return seq;},
  cancelAnimationFrame:id=>raf.delete(id)};
 for(const [key,val] of Object.entries(mock)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  globalThis[key]=val;
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
 }
 const tick=ms=>{for(const [key,fn] of [...raf]){raf.delete(key);fn(performance.now()+ms);}};
 for(const reduced of [true,false])for(const side of ['hero','enemy'])for(const action of ['victory','defeated']){
  const canvas={dataset:{},isConnected:true,getClientRects:()=>[{}],getContext:()=>({})};
  const sprite=new BattleSprite(canvas,{side,holdOutcome:true});
  sprite.reduced.matches=reduced;
  sprite.draw=(t)=>{canvas.end=t;};
  try{
   for(let i=0;i<2;i++){
    sprite.play(action);assert.equal(raf.size,1);
    tick((i+1)*3000);
    assert.equal(raf.size,0);assert.equal(canvas.end,1);
    assert.equal(canvas.dataset.action,action);
   }
   sprite.play('attack');tick(9500);
   assert.equal(canvas.dataset.action,'idle');
   assert.equal(raf.size,1);
  }finally{sprite.dispose();}
  assert.equal(raf.size,0);
  sprite.play('victory');assert.equal(raf.size,0);
 }
});

test('unchanged thresholds and repeatable review controls use question data, never display text',()=>{
 assert.equal(roundVictory(6,10),false);assert.equal(roundVictory(7,10),true);
 assert.equal(roundVictory(2,5),false);assert.equal(roundVictory(3,5),true);
 assert.equal(roundVictory(0,0),null);
 const finish=slice('function finish(){','function persistResults(');
 assert.match(finish,/r\.rows\.filter\(row=>!row\.tutorReviewOf&&!row\.tutorSpacer\)/);
 assert.match(finish,/if\(compact\)foldReview\(\)/);
 assert.match(finish,/x\.displayLabel\|\|x\.label/);
});

test('one tap, one empty token, canceled drops and a second pointer cannot submit the caption',()=>{
 const handlers={},calls=[];
 let hit;
 const tile={isConnected:true,dataset:{kind:'initial',value:''},textContent:'空白',setPointerCapture(){},hasPointerCapture:()=>false};
 const context={document:{elementFromPoint:()=>({closest:()=>hit})},
   $:()=>({addEventListener:(name,fn)=>{handlers[name]=fn;}}),place:(...args)=>calls.push(args)};
 vm.createContext(context);
 vm.runInContext(slice('let spellingTouch=',"window.addEventListener('online'"),context);
 const e={target:{closest:()=>tile},currentTarget:tile,pointerId:3,isPrimary:true,pointerType:'touch',clientX:8,clientY:5,timeStamp:50,detail:1,preventDefault(){}};
 handlers.pointerdown(e);handlers.pointerup(e);context.clickSpellingTile(e);
 assert.deepEqual(calls,[['initial','']]);
 handlers.pointerdown(e);
 handlers.pointerdown({...e,pointerId:4,isPrimary:false});
 handlers.pointerup({...e,pointerId:4,isPrimary:false});
 assert.equal(calls.length,1);
 hit={dataset:{slot:'final'}};
 handlers.pointerup({...e,clientX:100});
 context.clickSpellingTile(e);assert.equal(calls.length,1);
 hit.dataset.slot='initial';
 handlers.pointerdown(e);handlers.pointercancel(e);handlers.pointerup({...e,clientX:90});
 assert.equal(calls.length,1);
 handlers.pointerdown(e);handlers.pointerup({...e,clientX:90});assert.equal(calls.length,2);
 context.clickSpellingTile({...e,detail:0});assert.equal(calls.length,3);
});

test('a missing connection on replay is announced on the visible screen, then controls unlock',async()=>{
 const elements={result:{hidden:false},game:{hidden:true},seat:{value:'local'},partner:{value:''},'home-message':{},'next-round-status':{},again:{}};
 const context={config:{},pendingStart:null,duo:false,playStyle:'solo',voiceHelp:{stop(){}},$:id=>elements[id],
  startRound:async()=>{assert.equal(elements.again.disabled,true);elements['home-message'].textContent='重新連線';}};
 vm.createContext(context);
 vm.runInContext(slice('async function start(id)','async function startRound('),context);
 await context.start('single');
 assert.equal(elements['next-round-status'].textContent,'重新連線');
 assert.equal(elements.again.disabled,false);assert.equal(context.pendingStart,null);
});

test('home retry follows the authenticated seat, with no other learner information exposed',()=>{
 let current='first',verified=true;
 const retry={};
 const context={demo:false,saving:false,$:id=>id==='seat'?{value:current}:retry,auth:{verified:()=>verified},outbox:{snapshot:()=>[{seat:'first'}]}};
 vm.createContext(context);
 vm.runInContext(slice('function showPendingPractice()',"$('home-retry-practice').onclick"),context);
 context.showPendingPractice();assert.equal(retry.hidden,false);
 current='second';context.showPendingPractice();assert.equal(retry.hidden,true);
 verified=false;current='first';context.showPendingPractice();assert.equal(retry.hidden,true);
});
