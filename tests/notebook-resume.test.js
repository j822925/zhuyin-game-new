import test from 'node:test';
import assert from 'node:assert/strict';
import {createReviewJournal} from '../notebook-pending.js';
const legacy='notebook-pending-v1:17';
const practice={kind:'notebook-answer',mode:'single',revision:1,target:'ㄇ',answer:'ㄇ'};
const reading={kind:'notebook-answer',mode:'reading',revision:2,target:'test',answer:'yes'};
function store(){
 const items=new Map();
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
}
test('two notebook pages cannot replay or clear each other’s offline answer',()=>{
 const storage=store();
 const a=createReviewJournal(storage,legacy,false),b=createReviewJournal(storage,legacy,true);
 assert.throws(()=>a.append(reading),/invalid_review/);assert.throws(()=>b.append(practice),/invalid_review/);
 assert.ok(a.append(practice));assert.ok(b.append(reading));
 assert.deepEqual(b.restore(),reading);assert.deepEqual(a.restore(),practice);
 assert.equal(createReviewJournal(storage,legacy+':class:grade2',false).restore(),null);
 assert.equal(createReviewJournal(storage,'notebook-pending-v1:18',false).restore(),null);
 a.confirm();assert.equal(a.restore(),null);
 assert.deepEqual(b.restore(),reading);
 b.confirm();assert.equal(b.restore(),null);
});
test('a pre-upgrade record is recovered by its own page, ignoring unrelated fields',()=>{
 const storage=store();
 storage.setItem(legacy,JSON.stringify({...reading,extra:'discard'}));
 const main=createReviewJournal(storage,legacy,false),read=createReviewJournal(storage,legacy,true);
 assert.equal(main.restore(),null);assert.ok(main.append(practice));
 assert.deepEqual(read.restore(),reading);read.confirm();
 assert.equal(storage.getItem(legacy),null);
 assert.deepEqual(main.restore(),practice);
});
test('receipt for a previous revision cannot clear a new local draft',()=>{
 const storage=store(),one=createReviewJournal(storage,legacy,false),two=createReviewJournal(storage,legacy,false);
 assert.ok(one.append(practice));assert.equal(two.append({...practice,revision:2}),false);
 assert.deepEqual(two.restore(),practice);
 one.confirm();assert.ok(one.append({...practice,revision:3}));
 two.confirm();assert.equal(two.restore().revision,3);
});
test('missing storage returns control without marking the answer durable',()=>{
 const j=createReviewJournal(undefined,legacy,false);
 assert.equal(j.restore(),null);assert.equal(j.append(practice),false);j.confirm();
 assert.throws(()=>j.append({...practice,answer:123}),/invalid_review/);
});
