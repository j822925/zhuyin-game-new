import test from 'node:test';
import assert from 'node:assert/strict';
import {keepPendingLocally} from '../home-conflict-recovery.js';
import {openForestSync} from '../adventure-sync.js';

const key='synthetic:room';
const old=JSON.stringify({revision:1,baseStars:93,state:{layout:[{id:'lamp'}],stars:65},dirty:true,operation:{operationId:'pending',revision:1,delta:-28,state:{stars:65}}});
function device(){
 const m=new Map([[key,old],['other:room','unchanged'],[key+':gift-operation','gift']]);
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m};
}
test('Opening the latest game from a conflict does not spend coins or replay the old operation',async()=>{
 const storage=device(),calls=[];
 const request=async data=>{
  calls.push(data.kind);
  return data.kind==='forest-load'?{enabled:true,state:{layout:[{id:'bed'}]},stars:101,revision:3}:{error:'forest_conflict'};
 };
 await assert.rejects(openForestSync({key,storage,send:request}),/forest_conflict/);
 assert.equal(storage.getItem(key),old);
 assert(keepPendingLocally(storage,key,old,'first'));
 const session=await openForestSync({key,storage,send:request});
 assert.equal(session.state.stars,101);assert.deepEqual(session.state.layout,[{id:'bed'}]);
 assert.equal(session.revision,3);assert(await session.flush());
 assert.deepEqual(calls,['forest-save','forest-load']);
 assert.equal(storage.getItem(key+':conflict:1:first'),old);
 assert.equal(storage.getItem('other:room'),'unchanged');
 assert.equal(storage.getItem(key+':gift-operation'),'gift');
});
test('Never lose a change in another tab, or continue if the held record cannot be verified',()=>{
 for(const reason of ['full','mismatch','newer','collision']){
  const storage=device(),held=key+':conflict:1:one';
  if(reason==='full')storage.setItem=()=>{throw new Error('full')};
  if(reason==='mismatch')storage.setItem=k=>storage.m.set(k,'truncated');
  if(reason==='newer')storage.setItem=(k,v)=>{storage.m.set(k,v);storage.m.set(key,'newer')};
  if(reason==='collision')storage.m.set(held,'older');
  const keep=()=>keepPendingLocally(storage,key,old,'one');
  if(reason==='full')assert.throws(keep,/full/);else assert.equal(keep(),false);
  assert.equal(storage.getItem(key),reason==='newer'?'newer':old);
  if(reason==='collision')assert.equal(storage.getItem(held),'older');
 }
});
