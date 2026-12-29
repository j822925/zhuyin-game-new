import test from 'node:test';
import assert from 'node:assert/strict';
import {createForestSaveClient} from '../adventure-student.js';
import {openForestSync} from '../adventure-sync.js';

const endpoint='https://example.test/forest';
test('only small departing saves opt in, counted in UTF-8 bytes',async()=>{
 const calls=[];
 let hidden=false;
 const client=createForestSaveClient(endpoint,()=>hidden,async(url,init)=>{
  assert(!url.includes('example-session'));
  assert.equal(init.method,'POST');
  assert.equal(init.credentials,'omit');
  calls.push(init);
  return Response.json({ok:true});
 });
 const small={kind:'forest-save',state:{room:'小屋'},token:'example-session'};
 await client.post(small);
 hidden=true;await client.post(small);
 await client.post({...small,state:'島'.repeat(17000)});
 await client.post({...small,state:'x'.repeat(49152)});
 hidden=false;await client.post(small);
 assert.deepEqual(calls.map(x=>!!x.keepalive),[false,true,false,false,false]);
 assert.equal(calls[0].body,calls[1].body);
 assert.equal(calls[4].body,calls[1].body);
});
test('a lost departure receipt resumes with one operation and one balance update',async()=>{
 const cache=new Map();
 const storage={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
 const options={key:'test',storage,fresh:()=>({stars:9,room:'yard'})};
 const receipts=new Map(),writes=[];
 let closed=false,stars=9,revision=0;
 const client=createForestSaveClient(endpoint,()=>closed,async(url,init)=>{
  const data=JSON.parse(init.body);
  if(data.kind==='forest-load')return Response.json({ok:true,enabled:true,stars,revision});
  const {operationId,delta,state}=data;
  assert(operationId);
  writes.push([operationId,!!init.keepalive]);
  if(!receipts.has(operationId)){
   stars+=delta;
   receipts.set(operationId,{ok:true,enabled:true,stars,revision:++revision,state,saved:true,harbor:null});
   throw Error('interrupted');
  }
  return Response.json({...receipts.get(operationId),duplicate:true});
 });
 options.send=data=>data.kind==='forest-load'?Promise.resolve({ok:true,enabled:true,stars,revision}):client.post(data);
 const a=await openForestSync(options);
 assert(a.save({...a.state,room:'cabin'}));closed=true;
 assert.equal(await a.flush(),false);assert(JSON.parse(cache.get('test')).operation);
 closed=false;
 const b=await openForestSync(options);
 assert.equal(b.state.room,'cabin');assert.equal(b.revision,1);assert.equal(b.state.stars,9);
 assert.equal(receipts.size,1);assert.equal(writes.length,2);
 assert.equal(writes[0][0],writes[1][0]);
 assert.deepEqual(writes.map(x=>x[1]),[true,false]);
 assert.equal(await b.flush(),true);assert.equal(writes.length,2);
});
