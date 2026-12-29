import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {reels,reelFor,reelSource,unlockedReels} from '../data/baisha-flow-films.js';
import {postRoute,postScenes} from '../data/baisha-mail-story.js';
import {LAMPS} from '../adventure-baisha-lamps.js';
import {freshMail,restoreMail} from '../adventure-baisha-mail-run.js';

test('post1 event numbers survive irregular screening order and both routes',()=>{
 const ids=Array.from({length:52},(_,i)=>i);
 assert.deepEqual(reels.map(r=>r.id).sort((a,b)=>a-b),ids);
 const legacy=restoreMail({...freshMail(),films:[50,0,1,3,2,50,5,4,6,11,10,12,31,46,51]});
 const copy=structuredClone(legacy);
 assert.deepEqual(unlockedReels(legacy.films).map(r=>r.number),[1,2,3,4,5,6,7,8,14,15,16,33,49,52]);
 assert.deepEqual(copy,legacy);
 assert.equal(reelFor(50).title,'阿橘跑過星門長橋');
 assert.equal(reelFor(10).title,'石堡公爵的回音燈');
 assert.equal(reelFor(11).title,'封印砂岩巨龜');
 assert.equal(reelFor(12).title,'阿公，船畫對了嗎？');
});

test('ready films are pinned on the asset host, never mapped to older cuts',()=>{
 const lock=JSON.parse(readFileSync(new URL('../tools/baisha-film-lock.json',import.meta.url)));
 const ready=reels.filter(r=>r.file);
 assert.deepEqual(ready.map(r=>r.number),[1,2,3,4,5,6,7,8,14,15]);
 assert.equal(new Set(ready.map(r=>r.file)).size,ready.length);
 for(const r of reels){
  const src=reelSource(r.id);
  if(!r.file){assert.equal(src,null);continue;}
  const url=new URL(src);
  assert.equal(url.origin,'https://zhuyin-island-static.j822925.workers.dev');
  assert.ok(r.file.startsWith('flow-'+String(r.number).padStart(2,'0')+'-'));
  const file=lock.find(row=>'/'+row.p===url.pathname);
  assert.ok(file.n>0 && file.n<=12*1024*1024);
  assert.match(file.h,/^[a-f0-9]{64}$/);
 }
 assert.equal(reelSource(52),null);
});

test('each route has a guardian, lamp, dialogue and objective without depending on video',()=>{
 for(const [i,id] of postRoute.entries()){
  const story=postScenes[id],lamp=LAMPS[id];
  assert.ok(story.ask.includes(lamp.lamp));
  assert.ok(story.after.length&&story.task&&story.done);
  assert.equal(reelFor(3*i+1).place,story.place);
  const seal=i===0?3:3*i+2;
  if(!reelSource(seal))assert.equal(story.after[0][0],lamp.guardian);
 }
});
