import test from 'node:test';
import assert from 'node:assert/strict';
import {mixedBattleWidget} from '../adventure-mixed-widget.js';
import {createBattlePresentation} from '../adventure-battle-presentation.js';

class Element {
 constructor(){this.children=[];this.open=false;this.classList={toggle(){}};this.dataset={};this.style={};}
 get isConnected(){return this.root||this.parent?.isConnected;}
 append(...list){for(const child of list){child.parent=this;this.children.push(child);}}
 replaceChildren(...list){for(const child of this.children)child.parent=null;this.children=[];this.append(...list);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
 setAttribute(){} addEventListener(){} showModal(){this.open=true;} close(){this.open=false;}
}
function dom(t){
 const body=new Element();body.root=true;
 const head=new Element();head.root=true;
 t.mock.timers.enable({apis:['setTimeout']});
 globalThis.document={body,head,createElement:()=>new Element()};
 t.after(()=>{delete globalThis.document;});
 return body;
}
const question={mode:'single',prompt:'first',choices:['choice'],answer:'choice',audio:'test.wav'};
const children=panel=>panel.children[0].children;

test('a bank that ignores abort always gets a retry button, a late answer cannot overwrite the retry',async t=>{
 const panel=dom(t);let resolveStale,signal,n=0,ready=0;
 const widget=mixedBattleWidget(()=>({current:()=>true,next(s){
  if(n++===0){signal=s;return new Promise(resolve=>resolveStale=resolve);}
  return {...question,prompt:'fresh'};
 }}));
 const job=widget.show(panel,'a',()=>{},()=>{ready++;});
 t.mock.timers.tick(14000);await job;
 assert.equal(signal.aborted,true);
 const [,note,controls]=children(panel);
 assert.match(note.textContent,/連線/);
 assert.equal(controls.children[0].textContent,'重新讀題');
 controls.children[0].onclick();await new Promise(r=>setImmediate(r));
 resolveStale(question);await new Promise(r=>setImmediate(r));
 assert.equal(ready,1);assert.equal(panel.children.length,1);
 assert.equal(children(panel)[0].textContent,'fresh');
 widget.reset();
});

test('changing rounds cancels the previous request without replacing the current controls',async t=>{
 const panel=dom(t);let n=0,first;
 const widget=mixedBattleWidget(()=>({current:()=>true,next(s){
  if(n++===0){first=s;return new Promise(()=>{});}
  return question;
 }}));
 const stale=widget.show(panel,'a',()=>{});
 await widget.show(panel,'b',()=>{});await stale;
 assert.ok(first.aborted);assert.equal(panel.children.length,1);
 assert.equal(children(panel)[0].textContent,'first');
 widget.reset();assert.equal(panel.children.length,0);
});

test('a session change during a question read hides the question and offers recovery',async t=>{
 const panel=dom(t);let current=true;
 const widget=mixedBattleWidget(()=>({current:()=>current,next:()=>{current=false;return question;}}));
 await widget.show(panel,'a',()=>{});
 const [prompt,note,controls]=children(panel);
 assert.notEqual(prompt.textContent,question.prompt);
 assert.match(note.textContent,/登入/);
 assert.equal(controls.children[0].textContent,'重新讀題');
});

test('cancelled and stalled transition effects never eat a battle or return action',async t=>{
 const panel=dom(t);globalThis.matchMedia=()=>({matches:false});t.after(()=>{delete globalThis.matchMedia;});
 const presentation=createBattlePresentation(),curtain=panel.children[1];
 let transitions=0,changes=0;
 curtain.animate=()=>({finished:++transitions===1?Promise.reject(Error('interrupted')):new Promise(()=>{})});
 const job=presentation.changeScene(()=>{changes++;});
 await new Promise(r=>setImmediate(r));t.mock.timers.tick(700);await job;
 assert.equal(changes,1);assert.equal(curtain.open,false);assert.equal(presentation.busy,false);
});
