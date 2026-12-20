import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotebookSections} from '../notebook-sections.js';
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(timeout=1000){
 const incoming=[],display={},retries={};let owner='one';
 const view=key=>({
  load:({current})=>new Promise(resolve=>incoming.push({key,reply(n){
   if(current())display[key]=n;
   resolve(n);
  }})),
  clear(){delete display[key];},
  retry(again){retries[key]=again;}
 });
 const sections=createNotebookSections({hanzi:view('hanzi'),arithmetic:view('math')},id=>id===owner,timeout);
 return {incoming,display,retries,sections,login:id=>owner=id};
}
test('independent notebook sections start immediately and do not reload on the next sound',async()=>{
 const {incoming,sections,display}=fixture();let empty;
 const show=()=>sections.show('all','one',value=>empty=value);
 show();assert.deepEqual(incoming.map(t=>t.key),['hanzi','math']);
 incoming[1].reply(0);await tick();show();
 assert.equal(display.math,0);assert.equal(empty,false);assert.equal(incoming.length,2);
 incoming[0].reply(0);await tick();assert.equal(empty,true);assert.equal(sections.empty(),true);
});
test('late responses after switching students or subjects never reappear',async()=>{
 const {incoming,sections,login,display}=fixture();
 sections.show('all','one',()=>{});login('two');
 sections.show('hanzi','two',()=>{});
 incoming[2].reply(1);incoming[1].reply(3);incoming[0].reply(8);await tick();
 assert.deepEqual(display,{hanzi:1});
 sections.show('single','two',()=>{});assert.deepEqual(display,{});
});
test('retry only the failed subject, keeping completed work and suppressing the empty message',async()=>{
 const {incoming,sections,retries,display}=fixture();
 sections.show('all','one',()=>{});
 incoming[0].reply(4);incoming[1].reply(null);await tick();assert.equal(sections.empty(),false);
 retries.math();retries.math();assert.equal(incoming.length,3);
 incoming[2].reply(0);await tick();assert.deepEqual(display,{hanzi:4,math:0});
});
test('late list after a timeout cannot overwrite a successful retry',async()=>{
 const {incoming,sections,retries,display}=fixture(12);
 sections.show('hanzi','one',()=>{});await new Promise(resolve=>setTimeout(resolve,30));
 retries.hanzi();incoming[1].reply(2);await tick();incoming[0].reply(77);await tick();
 assert.deepEqual(display,{hanzi:2});
});
