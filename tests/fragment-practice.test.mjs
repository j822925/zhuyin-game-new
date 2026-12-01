import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {checkKaiShape} from '../fragment-shape.js';import {inkFor} from './fixtures/fragment-ink.mjs';
const json=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name,import.meta.url)));
test('all dictionary characters without local stroke models have Taiwan Kai recognition data',()=>{
 const supplemental=Object.assign({},...Array.from({length:32},(_,i)=>json('fragment-practice/'+i+'.json')));
 for(const [ch,,kind] of json('hanzi-helper/index.json'))assert.equal(Object.hasOwn(supplemental,ch),kind!==1,ch);
 for(const ch of ['桕','哞']){
   const ink=inkFor(ch),model=supplemental[ch];
   assert(checkKaiShape(ink,model));
   assert(!checkKaiShape(ink.slice(1),model));assert(!checkKaiShape(ink.toReversed(),model));
   assert(!checkKaiShape(ink.map(s=>s.map(()=>({x:.1,y:.1}))),model));
   assert(!checkKaiShape(ink.map(s=>s.map(p=>({x:p.x*.15,y:p.y*.15}))),model));
 }
});
