import test from 'node:test';
import assert from 'node:assert/strict';
import {createStudentAuth} from '../student-auth.js';

test('a delayed expiry from an older sign-in cannot clear a fresh session for the same seat',async t=>{
 const buttons=[1,2,3,4].map(pin=>({dataset:{pin:String(pin)}}));
 const nodes=new Map();
 const element=()=>({setAttribute(){},removeAttribute(){},addEventListener(){},close(){},showModal(){},querySelectorAll:()=>buttons});
 globalThis.document={body:{append(){}},createElement:element,getElementById:id=>{
  if(!nodes.has(id))nodes.set(id,element());
  return nodes.get(id);
 }};
 globalThis.window={addEventListener(){}};
 globalThis.location={href:'https://class.example.test/play/'};
 t.after(()=>{for(const k of ['document','window','location'])delete globalThis[k];});
 let attempts=0,release;
 const auth=createStudentAuth({getConfig:()=>({authRequired:true}),post:p=>{
  if(p.kind==='login')return {ok:true,token:'test-'+ ++attempts,expires:Date.now()+60000};
  return new Promise(done=>{release=done;});
 }});
 const login=async()=>{
  const result=auth.ensure('990099');buttons.forEach(b=>b.onclick());
  assert(await result);assert(auth.setPrimary('990099'));
 };
 await login();
 const old=auth.request({kind:'profile',seat:'990099'});
 auth.forgetAll();await login();
 release({error:'authentication_required'});
 await assert.rejects(old,/authentication_required/);
 assert.equal(auth.currentSeat(),'990099');
 const current=auth.request({kind:'profile',seat:'990099'});
 release({error:'authentication_required'});
 await assert.rejects(current,/authentication_required/);
 assert.equal(auth.currentSeat(),'');
});
