import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {letters,postcards} from '../harbor-party-data.js';
import {poolFor,createCatalog,BASE,COMPOUNDS} from '../core.js';
import {audioSource} from '../audio-source.js';
import {makeCourse,letterTask,give,tones,shareTask} from '../harbor-party-rules.js';

const json=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const exists=src=>fs.statSync(new URL('../'+src,import.meta.url)).size>1200;
const rules={symbols:BASE,compounds:COMPOUNDS},bank={letters,postcards};
test('mail uses only the 59 current approved listening recordings including retakes',()=>{
 const full=poolFor('single',rules,[]);
 assert.deepEqual(letters,full.map(q=>[q.label,audioSource(q.audio)]));
 assert.equal(letters.length,59);assert(letters.every(([k,f])=>exists(f)));
 for(const [symbol,version] of [['ㄚ','20261102'],['ㄩㄥ','20261212']])assert(letters.find(([k])=>k===symbol)[1].includes(version));
});
test('40 existing words agree with teacher recordings, original tones, spelling and character position',()=>{
 const syllables=poolFor('spelling',rules,createCatalog(json('data/syllables.json')));
 const words=json('data/word-challenge-bank.json'),tone=json('tone-questions.json');
 assert.equal(postcards.length,40);
 for(const [text,audio,...items] of postcards){
  const q=tone.questions.find(row=>row.text===text&&row.audioUrl===audio);
  assert(q.enabled&&exists(audio)&&!tone.disabledIds.includes(q.id));
  assert.equal(text.length,items.length);
  const row=words.find(([k,,id])=>k===text&&id===q.id);assert(row,text);
  assert.deepEqual(q.lexicalTones,q.surfaceTones);
  const marked=q.zhuyin.trim().split(/\s+/);
  assert.deepEqual(marked,row[1].trim().split(/\s+/));
  for(const [i,[a,b,t,src]] of items.entries()){
   assert.equal(q.lexicalTones[i],t);assert(t>=1&&t<=5);
   const raw=syllables.find(v=>v.initial===a&&v.final===b&&v.tone===t);
   assert(raw.enabled&&!raw.reviewRequired&&raw.displayLabel===marked[i],text+' '+i);
   assert.equal(src,audioSource(raw.audio));assert(exists(src));
  }
 }
});
test('all possible first, second and tone steps are correct, with substitutions rejected',()=>{
 for(const mode of ['pair','tone']){
  const deck=makeCourse({sound:mode},letters.map(([s])=>s),true,bank);
  for(const index of deck.words){
   const [word,audio,...entries]=postcards[index];
   const path=entries.flatMap(([i,f,t])=>mode==='tone'?[i,f,tones[t]]:[i,f]);
   let prev=null;
   for(let s=0;s<path.length;s++){
    const card=letterTask({...deck,words:[index]},bank,prev);
    assert.equal(card.at,Math.floor(s/(path.length/2)));
    assert.equal(card.text,word);assert.equal(card.audio,audio);assert.equal(card.read,entries[card.at][3]);
    assert.equal(card.answer,path[s]);assert.deepEqual(card.solved,path.slice(0,s));
    assert.equal(new Set(card.options).size,3);
    assert(!('answer' in shareTask(card)));
    for(const [j,v] of card.options.entries()){
     const reply=give(card,j);
     assert.equal(reply.ok,v===path[s]);
     if(reply.ok)assert.equal(reply.done,s===path.length-1);
    }
    prev=card;
   }
  }
 }
});
test('narrow scopes fall back to taught letters, never arbitrary examples',()=>{
 for(const [set,ok] of [[['ㄍ','ㄎ','ㄏ'],true],[letters.map(v=>v[0]),false]]){
  const deck=makeCourse({sound:'tone'},set,ok,bank);assert.equal(deck.mode,'single');
  let prev;
  for(let i=0;i<100;i++){
   const c=letterTask(deck,bank,prev);assert.notEqual(prev?.index,c.index);assert(c.options.every(x=>set.includes(x)));prev=c;
  }
 }
 const deck=makeCourse({sound:'pair'},['ㄇ','ㄠ','ㄅ','ㄧ'],true,bank);
 assert.deepEqual(deck.words.map(i=>postcards[i][0]),['毛筆']);
});
