import test from 'node:test';
import assert from 'node:assert/strict';
import {roundFromId} from '../time-master-core.js';
import {createClockQueue} from '../time-master-queue.js';

const first='49c25c21-f38f-4d6a-89d2-596d5365cbf2',second='56ab58b1-fbad-4145-a585-5ee581fcb11d';
const answers=(id,level=0)=>roundFromId(level,id).map(q=>q.answer);
const receipt={stars:1,earned:3,mistakes:0,timeLevel:0};
function store(){
 const map=new Map();
 return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
function journal(send,options={}){
 const confirmed=[],updates=[],storage=store();
 const instance=createClockQueue({storage,key:'test',current:()=>true,send,confirmed:(id,r)=>confirmed.push([id,r]),update:info=>updates.push(info),...options});
 return {storage,confirmed,updates,...instance};
}
test('a response lost after commit reuses the same payload after refresh and never writes credentials',async()=>{
 const payloads=[];
 const a=journal(async d=>{payloads.push(d);throw Error('network');});
 await a.append(first,0,answers(first));
 assert.equal(a.updates.at(-1).count,1);
 const row=JSON.parse(a.storage.getItem('test'))[0];
 assert.deepEqual(Object.keys(row).sort(),['answers','level','roundId']);
 const b=journal(async d=>{payloads.push(d);return {...receipt,replay:true};},{storage:a.storage});
 await b.flush();await b.flush();
 assert.deepEqual(payloads,[{id:first,level:0,record:true,answers:answers(first)},payloads[0]]);
 assert.equal(a.storage.getItem('test'),undefined);
 assert.equal(b.confirmed.length,1);
});
test('a second clock round during submission cannot supersede the original response',async()=>{
 const response=Promise.withResolvers(),sent=[];
 const a=journal(async d=>{sent.push(d.id);return sent.length===1?response.promise:{...receipt,timeLevel:4,stars:0,mistakes:2};});
 const work=a.append(first,0,answers(first));
 a.append(second,4,answers(second,4));a.flush();
 assert.deepEqual(sent,[first]);
 response.resolve(receipt);await work;
 assert.deepEqual(sent,[first,second]);
 assert.deepEqual(a.confirmed.map(x=>x[0]),sent);
 assert.equal(a.updates.at(-1).count,0);
});
test('an account switch never renders a late reward, and a different class or child cannot submit it',async()=>{
 let active=true;
 const a=journal(async()=>{active=false;return receipt;},{current:()=>active});
 await a.append(first,0,answers(first));
 await a.flush();assert.deepEqual(a.confirmed,[]);
 const other=journal(()=>assert.fail('cross-class retry'),{key:'elsewhere',storage:a.storage});
 await other.flush();
 assert.equal(JSON.parse(a.storage.getItem('test'))[0].roundId,first);
});
test('an expired login shows the login route, incomplete and unrelated receipts cannot remove a round',async()=>{
 let expired=0,attempt=0;
 const replies=[{stars:1,earned:2},{...receipt,timeLevel:2},{...receipt,earned:30,stars:0}];
 const a=journal(async()=>{if(!attempt++)throw Error('login_required');return replies.shift();},{expired:()=>expired++});
 await a.append(first,0,answers(first));
 assert.equal(expired,1);
 for(let i=0;i<2;i++){await a.flush();assert.equal(a.updates.at(-1).count,1);}
 await a.flush();
 assert.equal(a.confirmed.length,1);
 assert.equal(a.confirmed[0][1].stars,0);
 assert.equal(a.updates.at(-1).count,0);
});
test('missing storage still permits retry on the page, with no invented or invalid scores',async()=>{
 let online=false;
 const a=journal(async()=>{if(online)return receipt;throw Error('offline');},{storage:undefined});
 assert.throws(()=>a.append(first,0,[1,2]),/invalid_round/);
 await a.append(first,0,answers(first));assert.equal(a.updates.at(-1).stored,false);
 online=true;await a.flush();assert.equal(a.confirmed.length,1);
});
