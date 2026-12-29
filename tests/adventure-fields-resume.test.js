import test from 'node:test';
import assert from 'node:assert/strict';
import {studentAccess} from '../adventure-learning-access.js';
import {mixedSource} from '../adventure-mixed-questions.js';
import {mixedBattleWidget} from '../adventure-mixed-widget.js';
import {createBattlePresentation} from '../adventure-battle-presentation.js';

const symbolScope={symbols:['ㄍ','ㄜ'],compounds:[]};
const signal=()=>new AbortController().signal;
function student(t,read){
 const calls=[];
 let token='dummy';
 const globals={
  ForestStudent:{seat:'17',classId:'grade2'},
  location:{href:'https://example.invalid/game/adventure-preview.html?class=grade2'},
  sessionStorage:{getItem:key=>key.endsWith(':class:grade2')?JSON.stringify({seat:'17',token,expires:Date.now()+120000}):null},
  fetch:async(url,opt)=>{
   assert.equal(opt.redirect,'error');assert.equal(opt.credentials,'omit');
   const u=new URL(url),route=u.searchParams.get('api')||u.pathname.slice(1);
   assert.equal(u.searchParams.get('class')||JSON.parse(opt.body).classId,'grade2');
   calls.push(route);
   return read(route,opt);
  }
 };
 const prior=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 t.after(()=>{for(const [k,d] of prior)if(!d)delete globalThis[k];else Object.defineProperty(globalThis,k,d);});
 for(const [k,value] of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true});
 const source=mixedSource(studentAccess(),()=>.999);
 return {source,calls,swap:()=>token='other'};
}

test('an unreachable subject lends one question from this class and retries the original source next turn',async t=>{
 let bankCalls=0;
 const {source,calls}=student(t,route=>{
  if(route==='config')return Response.json(symbolScope);
  if(!bankCalls++)return new Response('',{status:503});
  return Response.json({scope:{lessonIds:['lesson']},catalog:{lessons:[{id:'lesson'}],items:[
   {id:'item',character:'個',lessonId:'lesson',enabled:true,examples:[{word:'這個',targetIndex:1,readings:['ㄓㄜˋ','˙ㄍㄜ']}]}
  ]}});
 });
 const first=await source.next(signal(),true);
 assert.equal(first.mode,'single');assert.deepEqual(first.choices.sort(),[...symbolScope.symbols].sort());
 const next=await source.next(signal(),true);
 assert.equal(next.mode,'reading');assert.equal(next.prompt,'這【個】');assert.equal(next.bopomofo,'˙ㄍㄜ');
 assert.deepEqual(calls,['config','hanzi/bootstrap','hanzi/bootstrap']);
});

test('a 200 HTML error does not leak parser output or poison subsequent turns',async t=>{
 const {source}=student(t,r=>r==='config'?Response.json(symbolScope):new Response('<html>oops</html>'));
 const q=await source.next(signal(),true);
 assert.equal(q.mode,'single');assert.ok(symbolScope.symbols.includes(q.answer));
});

test('a stalled JSON body is aborted in time to use this class’s listening pool',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let aborted=false;
 const {source}=student(t,(r,opt)=>{
  if(r==='config')return Response.json(symbolScope);
  opt.signal.addEventListener('abort',()=>aborted=true);
  return {ok:true,status:200,json:()=>new Promise(()=>{})};
 });
 const query=source.next(signal(),true);await new Promise(r=>setImmediate(r));
 t.mock.timers.tick(6000);
 assert.equal((await query).mode,'single');assert.ok(aborted);
});

test('no approved listening sounds means no replacement or legacy pool',async t=>{
 const {source}=student(t,r=>r==='config'?Response.json({symbols:[],compounds:[]}):new Response('',{status:502}));
 await assert.rejects(source.next(signal(),true),/暫時/);
});
test('a missing class configuration, expired login or explicit service refusal is not a temporary subject failure',async t=>{
 let status=500;
 const {source,calls}=student(t,r=>r==='config'&&status!==500?Response.json(symbolScope):new Response('',{status}));
 await assert.rejects(source.next(signal(),true),/暫時/);
 assert.deepEqual(calls,['config']);
 status=401;
 await assert.rejects(source.next(signal(),true),/登入/);
 status=429;
 await assert.rejects(source.next(signal(),true),/暫時/);
});
test('neither a cancelled scene nor a changed account gets a substitute question',async t=>{
 const cancel=new AbortController();
 const {source,swap}=student(t,r=>{
  if(r==='config')return Response.json(symbolScope);
  if(!cancel.signal.aborted)cancel.abort();else swap();
  return new Response('',{status:503});
 });
 await assert.rejects(source.next(cancel.signal,true),/重新/);
 await assert.rejects(source.next(signal(),true),/重新/);
});

import {forestMusic} from '../adventure-music.js';
class Widget {
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.classList={toggle(){}};}
 get isConnected(){return this.root||this.parent?.isConnected;}
 append(...children){for(const child of children){child.parent=this;this.children.push(child);}}
 replaceChildren(...children){for(const node of this.children)node.parent=null;this.children=[];this.append(...children);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null;}
 addEventListener(){} setAttribute(){} focus(){} showModal(){this.open=true;} close(){this.open=false;}
}
function widgets(t){
 const head=new Widget('head'),body=new Widget('body');head.root=body.root=true;
 t.mock.timers.enable({apis:['setTimeout']});
 globalThis.document={head,body,createElement:tag=>new Widget(tag)};
 globalThis.matchMedia=()=>({matches:true});
 t.after(()=>{delete globalThis.document;delete globalThis.matchMedia;});
 return body;
}
const delayed=()=>new Promise(resolve=>setImmediate(resolve));
const one={mode:'single',prompt:'聽一聽',audio:'test.wav',answer:'ㄍ',choices:['ㄍ','ㄜ']};

test('a broken bank offers one clear retry or an exit, detached controls cannot affect later turns',async t=>{
 const panel=widgets(t);
 let count=0,replies=0,exit=0;
 const widget=mixedBattleWidget(()=>({current:()=>true,next:async()=>{
  if(count++<2)throw Error('bad_data');
  return one;
 }}));
 await widget.show(panel,'a',()=>replies++,null,()=>exit++);
 const buttons=()=>panel.children[0].children[2].children;
 const [retry,pause]=buttons();
 assert.equal(pause.textContent,'先休息');
 assert.doesNotMatch(panel.children[0].children[1].textContent,/bad_data/);
 retry.onclick();await delayed();pause.onclick();assert.equal(exit,0);
 buttons()[1].onclick();assert.equal(exit,1);
 buttons()[0].onclick();await delayed();assert.equal(panel.children[0].dataset.mode,'single');
 pause.onclick();assert.equal(exit,1);assert.equal(replies,0);widget.reset();
});

test('a logged out student cannot keep answering a rendered prompt',async t=>{
 const panel=widgets(t);
 let current=true,answers=0;
 const widget=mixedBattleWidget(()=>({current:()=>current,next:async()=>one}));
 await widget.show(panel,'a',()=>answers++);
 const [prompt,note,controls]=panel.children[0].children;
 const answer=controls.children[1].children[0];
 current=false;answer.onclick();answer.onclick();
 assert.equal(answers,0);assert.equal(prompt.textContent,'');assert.match(note.textContent,/登入/);
 assert.equal(controls.children[0].textContent,'重新讀題');
 widget.reset();
});

test('new questions, replay, a blocked player and missing ended events all release music holds',async t=>{
 const panel=widgets(t);
 let player,mode='normal',holds=[];
 globalThis.Audio=class {
  constructor(src){this.src=src;player=this;}
  load(){}
  play(){
   this.paused=false;holds.push(forestMusic.state().held);
   if(mode==='bad')throw Error('blocked');
   if(mode==='stalled')return new Promise(()=>{});
   return Promise.resolve();
  }
  pause(){this.paused=true;}
 };
 const widget=mixedBattleWidget(()=>({current:()=>true,next:async()=>one}));
 t.after(()=>{widget.reset();delete globalThis.Audio;});
 await widget.show(panel,'a',()=>{});
 const play=()=>panel.children[0].children[2].children[0].onclick();
 const held=()=>forestMusic.state().held;
 assert.equal(held(),0);
 play();const firstEnded=player.onended;
 play();firstEnded();player.onpause();await delayed();
 assert.deepEqual(holds,[1,1]);assert.equal(held(),1);
 player.onended();assert.equal(held(),0);
 mode='bad';play();await delayed();assert.equal(held(),0);
 mode='stalled';play();assert.equal(held(),1);t.mock.timers.tick(8100);await delayed();assert.equal(held(),0);
 mode='normal';play();await delayed();t.mock.timers.tick(16000);assert.equal(held(),0);assert.ok(player.paused);
 play();await widget.show(panel,'b',()=>{});assert.equal(held(),0);assert.ok(player.paused);
 play();widget.reset();assert.equal(held(),0);
});

test('a missing character picture can never block settlement, nor can an old tap skip a level or exit twice',async t=>{
 const uiBody=widgets(t),ui=createBattlePresentation();
 const report=uiBody.children[0];
 let returns=0;
 const info=level=>({level,xp:1,stars:100,hp:8,energy:90,stats:{hp:10,attack:3,defense:2}});
 ui.show({before:info(1),after:info(2),result:{won:true,stars:3,xp:10},enemy:'測試',place:'村子',
  drawHero(){throw Error('missing');},onReturn:()=>returns++});
 const next=()=>report.children[0].children.at(-1);
 const old=next();
 assert.equal(report.dataset.page,'summary');old.onclick();old.onclick();
 assert.equal(report.dataset.page,'level');assert.notEqual(old,next());assert.ok(report.open);
 const back=next();back.onclick();back.onclick();await delayed();
 assert.equal(returns,1);assert.equal(ui.busy,false);
});
