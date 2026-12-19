import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrial} from '../new-player-model.js';
import {farmDestination,guideFarm,leaveFarmLesson} from '../new-player-farm.js';
import {CROPS,CROP_LESSONS,harvestCrop} from '../adventure-life-model.js';

const base='https://example.test/game/new-player.html?class=main&lesson=island&demo=1';
function memory(){
 const m=new Map();
 return {get length(){return m.size;},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,
  setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
function fixture(crops=['carrot','corn','tomato']){
 const disk=memory(),session=memory();let owner=true;
 const trial=createTrial(disk,session,()=>owner);
 disk.setItem('zhuyin.forest-adventure.v1','untouched');
 session.setItem('zhuyin.farm-learning-trip.v1','original');
 const plots=crops.map((crop,i)=>({crop,plantId:'plant'+i,watered:true,ready:false}));
 const read=()=>JSON.parse(trial.disk.getItem('island'));
 const save=s=>trial.disk.setItem('island',JSON.stringify(s));
 save({stars:12,guideAwarded:0,life:{plots,farmUnlocked:true,harvest:{carrot:0}},layout:['plant']});
 const open=mode=>{
  const url=new URL(farmDestination(trial,mode,base));
  const stage=url.searchParams.get('guideFocus')||url.searchParams.get('lesson');
  return {url,stage,trip:guideFarm(trial,stage,url)};
 };
 return {trial,read,save,open,disk,session,logout(){owner=false;}};
}
const results=(correct,total=10)=>Array.from({length:total},(_,i)=>({firstCorrect:i<correct}));
test('the two plaza activities never navigate to the teacher demo or a real farm lesson',()=>{
 for(const mode of ['single','spelling']){
  const {open}=fixture(),{url,trip}=open(mode);
  assert.equal(url.pathname,'/game/index.html');
  assert.equal(url.searchParams.get('guideFocus'),mode);
  for(const key of ['demo','farmLesson','seat','token'])assert(!url.searchParams.has(key));
  assert.equal(trip.mode,mode);
  const back=new URL(trip.back);
  assert.equal(back.pathname,'/game/new-player.html');assert.equal(back.searchParams.get('returnFarm'),'1');
  assert.equal(back.searchParams.get('lesson'),'island');
 }
});
test('carrots can retry after 6, qualify at 7 and be harvested only once, without touching other saves',()=>{
 const {trial,read,save,open,disk,session}=fixture();
 const {trip}=open('single');
 const finish=(round,n)=>trip.finish({round,stage:'single',rows:results(n)});
 const original=read();finish('low',6);assert(trip.retry);assert.deepEqual(read(),original);
 const updated=read();updated.layout.push('new');updated.stars=5;
 updated.life.plots.push({plantId:'later',crop:'carrot',watered:true,ready:false});save(updated);
 finish('pass',7);assert(!trip.retry);
 const s=read();assert.deepEqual(s.life.plots.map(p=>p.ready),[true,true,false,false]);
 assert.deepEqual(s.layout,updated.layout);assert.equal(s.stars,5);
 assert.equal(harvestCrop(s,0),'carrot');assert.equal(s.life.harvest.carrot,6);
 save(s);finish('pass',7);assert.equal(read().life.plots[0],null);
 assert.equal(harvestCrop(read(),0),false);
 assert.equal(disk.getItem('zhuyin.forest-adventure.v1'),'untouched');
 assert.equal(session.getItem('zhuyin.farm-learning-trip.v1'),'original');
 assert(!trial.disk.getItem('zhuyin.forest-adventure.v1'));
});
test('a trip cannot mature a new batch, a different lesson, a dry plot or an incomplete round',()=>{
 const {trial,open,read,save}=fixture(['carrot','carrot']);
 const s=read();s.life.plots[1].watered=false;save(s);
 const {url,trip}=open('single');
 assert(!guideFarm(trial,'spelling',url));
 trip.finish({stage:'spelling',round:'wrong',rows:results(10)});
 trip.finish({stage:'single',round:'partial',rows:results(9,9)});
 assert.deepEqual(read(),s);
 s.life.plots[0].plantId='replanted';s.life.plots[1].watered=true;save(s);
 trip.finish({stage:'single',round:'late',rows:results(10)});assert.deepEqual(read(),s);
});
test('old links expire on return, a new trip, another tab, account change or reset',()=>{
 const f=fixture(),{trial,open}=f;
 const {trip,url}=open('single');
 assert(!guideFarm(createTrial(f.disk,memory(),()=>true),'single',url));
 open('spelling');assert(!trip.current());
 leaveFarmLesson(trial);assert(!guideFarm(trial,'single',url));
 const prior=open('single').trip;trial.reset();assert(!prior.current());
 const g=fixture(),before=g.open('single');g.logout();assert(!before.trip.current());
 assert.equal(farmDestination(g.trial,'single',base),null);
});
test('all current crops enter the corresponding activity and use the same first-attempt threshold',()=>{
 for(const [crop,{lesson:mode}] of Object.entries(CROPS)){
  const f=fixture([crop]),{trip,stage}=f.open(mode);
  const total=CROP_LESSONS[mode].questions||2;
  const expected=Math.ceil(total*.7);
  const finish=n=>trip.finish({stage,mode:mode.replace('hanzi-',''),round:crop+n,rows:results(n,total)});
  finish(expected-1);assert(!f.read().life.plots[0].ready,crop);
  finish(expected);assert(f.read().life.plots[0].ready,crop);
 }
});
test('spelling tutor replay and filler questions cannot inflate the first-try score',()=>{
 const f=fixture(),{trip}=f.open('spelling');
 const rows=results(6);Object.assign(rows[9],{tutorUsed:true,target:'last'});
 rows.push({tutorSpacer:true,firstCorrect:true},{tutorReviewOf:10,target:'last',firstCorrect:true});
 trip.finish({stage:'spelling',round:'tutor',rows});assert(trip.retry);assert(!f.read().life.plots[2].ready);
 rows[6].firstCorrect=true;
 trip.finish({stage:'spelling',round:'again',rows});assert(f.read().life.plots[2].ready);
});
