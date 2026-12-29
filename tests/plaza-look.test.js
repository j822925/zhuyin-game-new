import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {offerPlazaLook} from '../plaza-look.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('the optional styles are gated by a live profile, grade, seat and session',()=>{
 const app=read('app.js'),start=app.indexOf('async function postJSON');
 assert.ok(start!==-1);
 const auth=app.slice(start,app.indexOf('offerPlazaLook(sameOwner)'));
 for(const guard of ["!demo","currentClass==='main'","payload.kind==='profile'","payload.seat===auth.currentSeat()","payload.seat==='115015'","out.seat===payload.seat","!out.error","if(sameOwner())"]){
  assert(auth.includes(guard),guard);
 }
 assert.match(auth,/auth\.decorate\(\{seat:payload\.seat\}\).token===payload\.token/);
 const layout=read('plaza-look.js');
 assert.doesNotMatch(layout,/fetch\(|\.cloneNode\(|\.submit\(/);
 for(const doc of ['index.html','grade2.html'])assert.doesNotMatch(read(doc),/plaza-look\.(js|css)/);
});

test('preview can switch to classic, survive a round and detach on logout without replacing a link',t=>{
 const classes=new Set(),listeners=new Map(),children=[],stored=new Map();
 const el=()=>({isConnected:true,hidden:false,setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},
   append(...nodes){children.push(...nodes);},remove(){this.removed=true;},
   insertAdjacentHTML(){},before(){},hasAttribute:()=>true});
 const body={classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k),remove:(...keys)=>keys.forEach(k=>classes.delete(k))}};
 const link=el(),header=el(),setup=el(),home=el(),heading=el(),worlds=el();let listener,active=true;
 home.querySelector=s=>s==='.setup'?setup:worlds;
 link['aria-label']='original';heading.textContent='學習廣場';
 const owner={home,'forest-entry':link,'learning-plaza-title':heading};
 const env={
  window:{addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)},
  sessionStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)},
  document:{head:el(),title:'original',querySelector:()=>header,getElementById:k=>owner[k],createElement:el,body},
  MutationObserver:class{constructor(fn){listener=fn;}observe(){}disconnect(){listener=null;}}
 };
 for(const [key,value] of Object.entries(env)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);globalThis[key]=value;
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
 }
 offerPlazaLook(()=>false);assert.equal(children.length,0);
 offerPlazaLook(()=>active);
 const layout=children.find(e=>e.rel==='stylesheet');layout.onload();
 const toggle=children.find(e=>e.className==='ct-switch');
 assert(classes.has('ct-plaza'));assert.equal(heading.textContent,'闖關練習');
 toggle.onclick();assert.equal(classes.size,0);assert.equal(link['aria-label'],'original');
 toggle.onclick();home.hidden=true;listener();
 assert.equal(toggle.hidden,true);assert(classes.has('ct-arena'));assert(!classes.has('ct-plaza'));
 home.hidden=false;listener();assert(!classes.has('ct-arena'));assert(classes.has('ct-plaza'));
 active=false;listeners.get('student-session-change')();
 assert.equal(classes.size,0);assert.equal(heading.textContent,'學習廣場');
 assert(layout.removed&&toggle.removed);assert.equal(listener,null);assert.equal(listeners.size,0);
 assert.equal(link['aria-label'],'original');assert.equal(env.document.title,'original');
});
