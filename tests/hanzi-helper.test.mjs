import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {matches,normalized} from '../hanzi-helper-reading.js';
const base=new URL('../data/hanzi-helper/',import.meta.url),read=file=>JSON.parse(fs.readFileSync(new URL(file,base)));
const index=new Map(read('index.json').map(r=>[r[0],r]));
test('dictionary index, original per-reading annotations and practice sources are complete',()=>{
 assert.equal(index.size,4311);let entries=0;
 const parts=Array.from({length:64},(_,i)=>read(String(i).padStart(2,'0')+'.json'));
 for(const [ch,[,readings,kind]] of index){
   assert.match(ch,/^\p{Script=Han}$/u);
   const rows=parts[ch.codePointAt(0)%64][ch];
   entries+=rows.length;assert.equal(rows.map(r=>r[0]).join(' '),readings);
   const [,,,rad,count,sequence]=rows[0];assert(rad&&Number(count)>0);
   if(kind===0)assert.match(sequence,/^[1-5]+$/);
   if(kind===1)assert(fs.existsSync(new URL('../hanzi-strokes/U'+ch.codePointAt(0).toString(16).toUpperCase()+'.json',base)));
   for(const [,explanation,words] of rows){
     assert(explanation&&!explanation.includes('.gif;'));
     for(const [word,phones] of words)assert.equal([...word].length,phones.split(/\s+/).length);
   }
 }
 assert.equal(entries,4719);
 assert(index.has('𥑮'));
 assert.equal(index.get('哞')[2],0);
 assert.notEqual(index.get('桕')[2],0);
 assert(fs.existsSync(new URL('kai/32.woff2',base)));
});
test('tones, neutral tone variants, repeated characters and multi-reading searches',()=>{
 assert.deepEqual(matches(index,'漂漂樂'),['漂','樂']);
 assert(matches(index,'ㄌㄜˋ').includes('樂'));assert(matches(index,'ㄩㄝˋ').includes('樂'));
 assert(!matches(index,'ㄩㄝˇ').includes('樂'));
 assert(matches(index,'ㄅㄚ˙').includes('吧'));assert(matches(index,'˙ㄅㄚ').includes('吧'));
 assert(matches(index,'ㄏㄨㄚˉ').includes('花'));assert.equal(normalized('˙ㄌㄜ'),'ㄌㄜ˙');
});
