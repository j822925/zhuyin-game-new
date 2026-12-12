import test from 'node:test';
import assert from 'node:assert/strict';
import {freshChapter,chapterEvent,QUESTS} from '../adventure-chapter-model.js';
import {missionBook,practiceLog,recordKey,accuracy,duration,scoreSummary,practiceCSV} from '../adventure-baisha-logbook.js';
import {plazaStory} from '../data/baisha-plaza-story.js';

const book=(c,area)=>missionBook(c,id=>plazaStory[id].name,area);
const shore=()=>({...freshChapter(),phase:'clear',stars:3,island:'baisha'});

test('the book follows the playable chapter, ignoring earlier gallery trophies',()=>{
 const c={...shore(),phase:'star',stars:0,seals:{fog:true,bud:true}};
 assert.equal(book(c).sealed,0);
 for(let n=1;n<=3;n++){
  assert.equal(book(c).first.stage,'stars');
  assert.match(book(c).first.hint,new RegExp('還有'+(4-n)+'顆'));
  assert(chapterEvent(c,'light',n));
 }
 assert.match(book(c).first.hint,/霧森鹿王/);
 c.phase='clear';
 assert.equal(book(c).done,1);
 assert.equal(book(c).pages.length,10);
 assert.match(book(c).first.hint,/花芽原野找花冠之主/);
 assert.equal(book(c,'fog').first.id,'bud');
 assert.match(book(c).pages[2].hint,/暖沙灣找耀沙守衛/);
 assert.equal(book(c).pages[3].stage,'locked');
 assert.match(book(c).pages[3].hint,/通梁榕根路/);
});

test('paused combat, object pickup and unlocked errands have different next steps',()=>{
 const c=shore();
 c.quests={bud:'item',sand:'active'};c.battle={id:'sand'};
 assert.equal(book(c).first.stage,'paused');
 assert.equal(book(c).first.id,'sand');
 c.battle=null;
 assert.equal(book(c).first.id,'bud');
 assert.match(book(c).first.hint,/小苗的名牌/);
 assert.equal(book(c).done,1);
 assert.equal(book(c).sealed,2);
 assert.equal(book(c,'sand').first.id,'sand');
 assert(chapterEvent(c,'deliver','bud'));
 assert.equal(book(c).pages[3].stage,'offer');
 assert.equal(book(c).done,2);
 c.quests={bud:'done',sand:'done',stone:'active',sail:'done',shell:'item'};
 assert.equal(book(c).pages[8].stage,'full');
 assert.equal(book(c).pages[9].stage,'locked');
 assert.match(book(c).pages[9].hint,/後寮貝棚.*瞭望岸.*後寮候船棚/);
});

test('the last errand needs all three branches and reading the book never grants it',()=>{
 const c=shore();c.quests=Object.fromEntries(QUESTS.slice(0,-1).map(q=>[q.id,'done']));
 const before=structuredClone(c);
 assert.equal(book(c).first.id,'deep');
 assert.match(book(c).first.hint,/幻潮龍皇/);
 assert.deepEqual(c,before);
 c.quests.deep='item';
 assert.equal(book(c).done,9);
 assert(chapterEvent(c,'deliver','deep'));
 assert.equal(book(c).done,10);
 assert.equal(book(c).first.enemy,'迷途霧蛟');
});

function fixture(){
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const key=recordKey('test-owner',true);
 let t=0;
 return {key,data,create:(k=key)=>practiceLog(k,storage,()=>t),advance:ms=>{t+=ms;}};
}
const b={id:'bud',roundId:'test-round-a',question:{prompt:'sensitive',answer:'secret'}};
test('only visible question time counts, even with overlapping food and visibility pauses',()=>{
 const {create,advance}=fixture(),log=create();
 log.ready(b);advance(500);log.food(true);advance(7500);
 log.visible(false);advance(20000);log.food(false);advance(9000);
 log.visible(true);advance(1500);log.answered(b,true,'hit');
 advance(900);log.leave();advance(300000);
 log.ready(b);advance(1000);log.answered(b,false,'miss');
 assert.deepEqual(scoreSummary(log.snapshot().rows),{tries:1,ms:3000,answers:2,correct:1,wins:0,losses:0});
 assert.equal(accuracy(log.snapshot().rows.bud),'50%');
 assert.equal(duration(63200),'1 分 3 秒');
});

test('reloads and repeated rendering do not add tries, duplicates or failed saves',()=>{
 const {create,advance}=fixture(),log=create();log.ready(b);advance(1000);log.ready(b);
 log.answered(b,true,false);log.answered({...b,roundId:'wrong'},true,'won');
 log.leave();advance(240000);
 const next=create();next.ready(b);advance(1200);next.answered(b,false,'lost');next.answered(b,false,'lost');
 next.ready(b);advance(20000);next.answered(b,true,'won');
 const other={...b,roundId:'test-round-b'};next.ready(other);advance(300);next.answered(other,true,'won');
 next.ready({id:'empress',roundId:'bridge'});advance(500);next.leave();
 assert.deepEqual(scoreSummary(create().snapshot().rows),{ms:2500,tries:2,answers:2,correct:1,wins:1,losses:1});
});

test('records and exports stay separate by player and journey without question or profile text',()=>{
 const {create,advance,data,key}=fixture(),log=create();
 log.ready(b,30);advance(1234);log.leave();log.ready(b,31);log.answered(b,true,'won');
 assert.deepEqual(create(recordKey('test-owner',false)).snapshot().rows,{});
 assert.deepEqual(create(recordKey('other',true)).snapshot().rows,{});
 const csv=practiceCSV(book(shore()).pages,log.snapshot().rows);
 assert.equal(csv.charCodeAt(0),0xfeff);
 assert.equal(csv.trim().split('\r\n').length,11);
 assert.match(csv,/通梁榕根路,可接任務,1,1,0,1,1,100%,1.2,30/);
 assert.doesNotMatch(csv,/test-round/);
 assert.doesNotMatch(csv+data.get(key),/secret|sensitive|test-owner/);
});

test('malformed or unavailable storage cannot prevent an answer or expose another user’s record',()=>{
 const {key,data,create}=fixture();data.set(key,'{bad');
 assert.deepEqual(create().snapshot().rows,{});
 data.set(key,JSON.stringify({bud:{tries:2,answers:3,correct:99,ms:-5,round:'x'},unknown:{tries:8}}));
 const {rows}=create().snapshot();
 assert.equal(rows.bud.correct,3);assert.equal(rows.bud.ms,0);assert(!rows.unknown);
 for(const log of [create(null),practiceLog(key,{getItem:()=>null,setItem:()=>{throw Error('quota');}})]){
  log.ready(b);log.answered(b,true,'won');
  assert.equal(log.snapshot().local,false);assert.equal(log.snapshot().rows.bud.wins,1);
 }
});
