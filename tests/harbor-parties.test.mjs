import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseLane,baton,respawnAt,windAt,touched,windEvery,windDuration,dashTime,dashPosition,
 canPlay,settings,validGameSettings,openPoint,ferryTask,give,slotX,padY} from '../harbor-party-rules.js';
import {voiceForTable} from '../harbor-party-audio.js';

test('a teacher may choose two, one or no games without disabling exploration',()=>{
 assert.deepEqual(settings(),{open:'both',sound:'single',limit:10});
 for(const open of ['none','rescue','ferry','both'])for(const sound of ['single','pair','tone'])for(const limit of [10,20]){
  const x={open,sound,limit};assert(validGameSettings(x));
  for(const k of ['rescue','ferry'])assert.equal(canPlay(x,k),open==='both'||open===k);
  assert(!canPlay(x,'something'));
 }
 for(const p of [{sound:'quiz'},{sound:['single']},{limit:100},{limit:'10'},{open:'on'}])assert(!validGameSettings({...settings(),...p}));
});
test('1–56 helpers always have individual starting places, replacements use empty spots first',()=>{
 const all=[];
 for(let i=0;i<56;i++){
  const id='member'+i,assigned=chooseLane(all,id);
  assert.equal(assigned.team,Math.floor(i/4));assert.equal(assigned.seatNo,i%4);assert(openPoint(respawnAt(assigned.seatNo),.56));
  all.push({id,...assigned});
 }
 for(const n of [0,3,4,9,13,54]){
  const match=chooseLane(all,all[n].id,all[n].team);
  assert.equal(match.team,all[n].team);assert.equal(match.seatNo,all[n].seatNo);
 }
 assert.equal(baton(all.slice(0,4),{member0:1,member1:2,member2:1},'member0'),'member3');
 assert.equal(baton(all.slice(0,1),{},'member0'),null);
 for (const x of [NaN,1,Infinity,null,'0.54',-.012])assert(!openPoint(x,.5));
 for(let n=2;n<=3;n++)for(let i=0;i<n;i++)assert(openPoint(slotX(i,n),padY-.115));
});
test('each breeze crosses the grass, then leaves a long quiet period',()=>{
 for(let team=0;team<4;team++){
  assert.equal(windAt(100,100,team),null);
  for(let cycle=1;cycle<6;cycle++){
   const start=cycle*windEvery-6000;
   const first=windAt(0,start,team),middle=windAt(0,start+windDuration/2,team),last=windAt(0,start+windDuration,team);
   assert(touched(middle,middle));assert(!touched(null,first));
   assert.equal(middle.cycle,cycle);assert(Math.abs(first.x-last.x)>1);
   assert(!windAt(0,start+windDuration+100,team));
  }
 }
});
test('running checks the visible position, including a change of direction and reduced motion',()=>{
 const from={x:.23,y:.56},goal={x:.77,y:.69},at=50;
 const ms=dashTime(from,goal.x,goal.y),p={...goal,motion:{ax:from.x,ay:from.y,from:at,ms}};
 assert(ms>=140&&ms<=565);
 assert.deepEqual(dashPosition(p,0),from);
 const mid=dashPosition(p,at+.5*ms);
 assert(mid.x>from.x&&mid.x<goal.x);
 assert(!touched(goal,mid));assert(touched(mid,dashPosition(p,at+.51*ms)));
 const turned={x:.2,y:.55,motion:{ax:mid.x,ay:mid.y,from:at+.5*ms,ms:10}};
 assert.deepEqual(dashPosition(turned,at+.5*ms),mid);
 assert.deepEqual(dashPosition(turned,at+.5*ms+10),{x:.2,y:.55});
 assert.deepEqual(dashPosition(p,at+ms),goal);
});
test('10 and 20 range: every load can be completed and no subtraction goes negative',()=>{
 let seed=13;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(const k of [10,20]){
  const targets=new Set();
  for(let i=0;i<1600;i++){
   const t=ferryTask(k,i,undefined,rnd);
   assert.equal(t.minus,i%3===2);assert(t.target>0&&t.target<=k);targets.add(t.cap);
   assert.equal(new Set(t.options).size,3);
   for(const wrong of [false,3,-1,'2',null,1.1])assert(!give(t,wrong).ok);
   if(!t.minus){
    assert.equal(t.loaded,0);
    for(const [s,a] of t.options.entries()){
     const first=give(t,s,rnd);assert(first.ok&&!first.done);
     const next=first.task;assert.equal(next.loaded,a);assert(a>=1&&a<t.target);
     assert.equal(next.options.filter(b=>b+a===t.target).length,1);
     for(const [slot,b] of next.options.entries()){
      const p=give(next,slot,rnd);
      assert.equal(p.ok,b+a===t.target);if(p.ok)assert(p.done);else assert.equal(p.reason,a+b>t.target?'less':'more');
     }
    }
   }else{
    assert(t.loaded>t.target&&t.loaded<=k);
    assert.equal(t.options.filter(b=>t.loaded-b===t.target).length,1);
    for(const [slot,b] of t.options.entries()){
     const p=give(t,slot,rnd);assert(t.loaded-b>=0);assert.equal(p.ok,t.loaded-b===t.target);
     if(p.ok)assert(p.done);else assert.equal(p.reason,t.loaded-b>t.target?'more':'less');
    }
   }
  }
  assert.equal(targets.size,k===10?7:10);
 }
});
test('replaying a word, a denied gesture, and leaving the island all release the correct music hold',async()=>{
 const before=[globalThis.document,globalThis.window];globalThis.document=new EventTarget();globalThis.window=new EventTarget();
 try{
  let holds=0,paused=0,denied=false;const ui=[];
  document.addEventListener('island-listen-to-letter',e=>{holds++;e.detail.stop.addEventListener('abort',()=>holds--);});
  const player={play(){return denied?Promise.reject({name:'NotAllowedError'}):Promise.resolve();},pause(){paused++;},removeAttribute(){}};
  const ctl=voiceForTable(k=>ui.push(k),()=>player);
  ctl.play('audio/tone-teacher-20261011/T0505.mp3');assert.equal(holds,1);
  const late=player.onended;
  ctl.play('audio/teacher-20261212/L059.mp3');late();assert.equal(holds,1);
  player.onended();assert.equal(holds,0);assert.equal(ui.at(-1),'idle');
  denied=true;ctl.play('audio/teacher-20261018/s01.mp3');await Promise.resolve();
  assert.equal(ui.at(-1),'tap');assert.equal(holds,0);
  denied=false;ctl.play('audio/teacher-20261018/s01.mp3');player.onerror();assert.equal(holds,0);
  ctl.play('audio/teacher-20261018/s01.mp3');ctl.dispose();assert.equal(holds,0);assert(paused>=4);
 }finally{[globalThis.document,globalThis.window]=before;}
});
