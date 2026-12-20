import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guideAccess,createTrial} from '../new-player-model.js';
import {journeyProgress} from '../new-player-route.js';

const seat='991101',space='a'.repeat(32);
const profile={seat,newPlayerGuide:{version:2,space,first:true}};
function memory(){
 const map=new Map();
 return {get length(){return map.size;},key:i=>Array.from(map.keys())[i],
  getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
}
test('guide entry requires a verified first grade profile and never intercepts regular farm or daily tasks',()=>{
 const params=new URLSearchParams('class=main&startGuide=1');
 assert.deepEqual(guideAccess(profile,seat,'main',params),{space,first:true});
 for(const other of [null,{seat},{...profile,seat:'991102'},{...profile,error:'authentication_required'},
  {seat,newPlayerGuide:{version:2,space:'legacy'}},{seat,newPlayerGuide:{version:3,space}}])
  assert.equal(guideAccess(other,seat,'main',params),null);
 assert.equal(guideAccess(profile,seat,'grade2',params),null);
 for(const suffix of ['class=main','class=grade2','farmLesson=single','dailyMode=single','from=daily'])
  assert.equal(guideAccess(profile,seat,'main',new URLSearchParams(params+'&'+suffix)),null);
 assert.equal(guideAccess({seat,newPlayerPreview:true},seat,'main',params).space,'legacy');
 assert.throws(()=>createTrial(memory(),memory(),()=>true,'../'));
});
test('two learners sharing a tablet cannot reset or inherit each other’s lessons, stars, homes or farm tickets',()=>{
 const disk=memory(),tab=memory(),other='b'.repeat(32);
 const run=k=>createTrial(disk,tab,()=>true,k);
 const pilot=run('legacy'),a=run(space),b=run(other);
 pilot.earn('spelling');
 const result={stage:'single',stars:2,round:'first'};
 assert.equal(a.settle(result).balance,3);
 a.disk.setItem('island',JSON.stringify({stars:1,guideAwarded:3}));
 a.session.setItem('farm-trip','example');
 journeyProgress(a.disk).mark('done');
 assert.equal(b.session.getItem('farm-trip'),null);
 assert.equal(b.disk.getItem('island'),null);
 assert.equal(journeyProgress(b.disk).has('done'),false);
 assert.deepEqual(b.claimed(),[]);
 assert.equal(b.settle(result).balance,3);
 assert.equal(run(space).settle(result),null);
 assert.equal(run(space).balance(),1);
 assert.equal(run(space).reset(),true);
 assert(!a.current());assert(b.current());
 assert.equal(run(space).balance(),0);assert.equal(run(other).balance(),3);
 assert.deepEqual(run('legacy').claimed(),['spelling']);
});
