import test from 'node:test';
import assert from 'node:assert/strict';
import {connectForestStudent} from '../adventure-student.js';
import {forestSaveKey} from '../adventure-sync.js';

const key=forestSaveKey('main','17'),giftKey=key+':gift-operation';
const newGift={kind:'visit-claim',giftId:'synthetic-gift'};
const inFlight=JSON.stringify({...newGift,operationId:'test-operation',revision:4});
const loaded={stars:42,revision:5,enabled:true,state:{layout:['cloud']},harbor:null};
const receipt={...loaded,duplicate:true,giftId:newGift.giftId};
const edit=JSON.stringify({state:{layout:['desk'],stars:42},baseStars:42,revision:5,dirty:true});
function storage(){
 const data=new Map();
 return {setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)};
}
function element(tag){
 return {tagName:tag.toUpperCase(),style:{},inert:false,children:[],
  append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
  close(){this.open=false;},showModal(){this.open=true;},setAttribute(){}};
}
function setup(t,handle){
 const body=element('body'),host=element('main'),masked=element('div');
 masked.inert=true;body.append(host,masked);
 const get=id=>body.children.find(x=>x.id===id);
 const local=storage(),session=storage(),requests=[];
 const setSeat=seat=>session.setItem('zhuyin.student-session.v1:/game/:live',JSON.stringify({seat,token:'synthetic',expires:Date.now()+60000}));
 setSeat('17');
 const globals={
  localStorage:local,sessionStorage:session,
  location:{href:'https://example.invalid/game/adventure-preview.html?class=main'},
  document:{body,createElement:element,getElementById:get,querySelector(){},dispatchEvent(){},addEventListener(){}},
  window:{addEventListener(){},dispatchEvent(){}},
  fetch:async(_url,{body,signal})=>{
   const request=JSON.parse(body);
   requests.push(request);
   const data=await handle(request,signal);
   return {ok:true,json:async()=>data??loaded};
  }
 };
 const old=Object.fromEntries(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 t.after(()=>{for(const [k,d] of Object.entries(old)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}});
 for(const [k,value] of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true});
 t.mock.timers.enable({apis:['setTimeout']});
 return {local,setSeat,requests,host,masked,dialog:()=>get('forest-save-status'),status:()=>get('forest-saving-note')};
}

test('recovering a confirmed claim keeps a newer local room and uploads it once',async t=>{
 const {local,requests}=setup(t,d=>{
  if(d.kind==='visit-claim'){local.setItem(key,edit);return receipt;}
  if(d.kind==='forest-save')return {...loaded,revision:6,saved:true,state:d.state};
 });
 local.setItem(giftKey,inFlight);
 const s=await connectForestStudent();
 assert.equal(local.getItem(giftKey),null);
 assert.equal(local.getItem(key),edit);
 assert.deepEqual(s.currentState.layout,['desk']);
 assert.equal(await s.flush(),true);
 assert.deepEqual(requests.map(r=>r.kind),['visit-claim','forest-load','forest-save']);
 assert.equal(requests[0].operationId,'test-operation');
 assert.deepEqual(requests[2].state.layout,['desk']);
 assert.equal(JSON.parse(local.getItem(key)).dirty,false);
});

test('after gift recovery a divergent revision keeps both histories available',async t=>{
 const {local,dialog}=setup(t,d=>d.kind==='visit-claim'?receipt:{...loaded,revision:6});
 local.setItem(giftKey,inFlight);local.setItem(key,edit);
 assert.equal(await connectForestStudent(),null);
 assert.equal(local.getItem(key),edit);
 assert.equal(local.getItem(giftKey),null);
 assert.match(dialog().children[0].textContent,/兩份/);
});

test('recovery never deletes a concurrent operation in a second tab',async t=>{
 const other=JSON.stringify({...newGift,operationId:'other',revision:5});
 const {local,dialog}=setup(t,()=>{local.setItem(giftKey,other);local.setItem(key,edit);return receipt;});
 local.setItem(giftKey,inFlight);
 assert.equal(await connectForestStudent(),null);
 assert.equal(local.getItem(giftKey),other);
 assert.equal(local.getItem(key),edit);
 assert.equal(dialog().open,true);
 assert.match(dialog().children[1].textContent,/重新讀取/);
});

test('a lost or malformed reply is retryable, always with the original id',async t=>{
 let sends=0;
 const {local,requests}=setup(t,d=>{
  if(d.kind==='forest-load')return {...loaded,revision:4};
  ++sends;
  if(sends===1)throw Error('offline');
  if(sends===2)return {saved:true};
  if(sends===3)return {...receipt,giftId:'different'};
  return receipt;
 });
 const s=await connectForestStudent();
 await assert.rejects(s.visitTransfer(newGift),/network_error/);
 const raw=local.getItem(giftKey);assert.doesNotMatch(raw,/synthetic"|token/);
 await assert.rejects(s.visitTransfer(newGift),/pending_save/);
 for(let i=0;i<2;i++)await assert.rejects(s.visitTransfer({}),/forest_unconfirmed/);
 assert.equal(local.getItem(giftKey),raw);assert.equal(s.revision,4);
 const next=await s.visitTransfer({});
 assert.deepEqual(next.layout,['cloud']);
 assert.equal(s.revision,5);
 assert.equal(local.getItem(giftKey),null);
 assert.equal(new Set(requests.slice(1).map(d=>d.operationId)).size,1);
 await assert.rejects(s.visitTransfer({}),/pending_save/);
 assert.equal(sends,4);
});

test('an unconfirmed gift on launch remains durable and cannot clear a room',async t=>{
 const {local}=setup(t,()=>({}));
 local.setItem(giftKey,inFlight);local.setItem(key,edit);
 await assert.rejects(connectForestStudent(),/forest_unconfirmed/);
 assert.equal(local.getItem(giftKey),inFlight);
 assert.equal(local.getItem(key),edit);
});

test('a double tap issues one transfer and does not absorb later room edits from another tab',async t=>{
 const sent=Promise.withResolvers(),delay=Promise.withResolvers();
 const {requests,local,dialog}=setup(t,d=>{
  if(d.kind==='forest-load')return {...loaded,revision:4};
  sent.resolve();return delay.promise;
 });
 const s=await connectForestStudent(),first=s.visitTransfer(newGift);
 await assert.rejects(s.visitTransfer(newGift),/pending_save/);
 await sent.promise;
 local.setItem(key,edit);
 delay.resolve(receipt);
 await assert.rejects(first,/forest_tab_changed/);
 assert.equal(local.getItem(key),edit);
 assert.ok(s.getPendingGift());
 assert.equal(requests.length,2);
 assert.equal(dialog().open,true);
});

test('definitively refused gifts do not trap a child in the transfer drawer',async t=>{
 const {local}=setup(t,d=>d.kind==='visit-claim'?{error:'gift_claimed'}:loaded);
 const s=await connectForestStudent();
 await assert.rejects(s.visitTransfer(newGift),/gift_claimed/);
 assert.equal(local.getItem(giftKey),null);
 assert.equal(s.getPendingGift(),false);
 assert.equal(s.revision,5);
});

test('a switched account cannot use a previous receipt',async t=>{
 const {local,setSeat,dialog}=setup(t,d=>{
  if(d.kind==='forest-load')return {...loaded,revision:4};
  setSeat('18');return receipt;
 });
 const s=await connectForestStudent();
 await assert.rejects(s.visitTransfer(newGift),/authentication_required/);
 assert.ok(local.getItem(giftKey));assert.equal(local.getItem(key),null);
 assert.equal(local.getItem(forestSaveKey('main','18')),null);
 assert.match(dialog().children[0].textContent,/登入/);
});

test('a stuck save releases controls at 15s and manual retry preserves the operation and prior inert state',async t=>{
 let first;
 const {host,masked,dialog,status,local,requests}=setup(t,(d,signal)=>{
  if(d.kind==='forest-load')return loaded;
  if(!first){first=signal;return new Promise(()=>{});}
  return {...loaded,revision:6,saved:true,state:d.state};
 });
 const s=await connectForestStudent();
 assert.ok(s.save({...s.state,layout:['rug']}));
 const wait=s.flush();
 assert.ok(host.inert);assert.ok(masked.inert);
 t.mock.timers.tick(449);assert.ok(status().hidden);
 t.mock.timers.tick(1);assert.equal(status().hidden,false);
 t.mock.timers.tick(3500);assert.match(status().textContent,/比較慢/);
 t.mock.timers.tick(11050);
 assert.equal(await wait,false);assert.ok(first.aborted);
 assert.ok(status().hidden);assert.equal(host.inert,false);assert.ok(masked.inert);
 assert.equal(dialog().open,true);
 assert.equal(JSON.parse(local.getItem(key)).dirty,true);
 assert.equal(await s.flush(),true);
 assert.equal(dialog().open,false);assert.ok(status().hidden);
 assert.equal(host.inert,false);assert.ok(masked.inert);
 assert.equal(requests[1].operationId,requests[2].operationId);
 assert.equal(JSON.parse(local.getItem(key)).dirty,false);
});
