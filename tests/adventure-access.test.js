import test from 'node:test';
import assert from 'node:assert/strict';
import {createForestAccess} from '../adventure-access.js';

test('a synchronous connection error does not block later access checks',async()=>{
 let attempts=0;
 const notices=[];
 const gate=createForestAccess({fetchImpl:()=>{
  if(++attempts===1)throw Error('connection');
  return {ok:true,json:async()=>({enabled:true})};
 },onBlocked:reason=>notices.push(reason)});
 assert.equal(await gate.check(),false);
 const checks=await Promise.all([gate.check(),gate.check()]);
 assert.deepEqual(checks,[true,true]);
 assert.deepEqual(notices,['offline']);
 assert.equal(attempts,2);
});

test('a late access reply cannot revoke or authorize the next attempt',async()=>{
 let late,attempts=0;
 const messages=[];
 const access=createForestAccess({timeoutMs:12,onBlocked:s=>messages.push(s),fetchImpl:async()=>({
  ok:true,json:()=>++attempts===1?new Promise(resolve=>late=resolve):{enabled:true}
 })});
 assert.deepEqual(await Promise.all([access.check(),access.check()]),[false,false]);
 assert.equal(await access.check(),true);
 late({enabled:false});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(messages,['offline']);
 assert.equal(attempts,2);
});
