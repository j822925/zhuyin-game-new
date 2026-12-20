import test from 'node:test';import assert from 'node:assert/strict';import {createFixture} from './arithmetic-fixture.mjs';import {answer} from '../arithmetic-core.js';import {createArithmeticStore} from '../arithmetic-store.js';
const config={max:18,operation:'mix',skill:'mixed',count:5};
const answers=r=>r.questions.map(q=>({questionId:q.id,first:answer(q),final:answer(q),hintUsed:false,seconds:2}));
test('every new perfect practice credits two wallet stars exactly once below the shared limit',async()=>{const f=createFixture();try{for(let i=0;i<15;i++){const run=(await f.call('practice-start',{requestId:'reward-start-'+i,config})).data.run;const payload={roundId:run.id,requestId:'reward-submit-'+i,answers:answers(run)};const [a,b]=await Promise.all([f.call('submit',payload),f.call('submit',payload)]);assert.equal(a.status,200);assert.equal(b.status,200);assert.equal(a.data.run.result.stars,2);assert.equal((await f.call('submit',payload)).data.run.result.stars,2);assert.equal(f.sqlite.prepare('SELECT stars FROM wallets WHERE seat=?').get('990001').stars,2*(i+1));}assert.equal((await f.store.listRuns()).length,15);}finally{f.close();}});
test('wrong first answers, old rounds and exams do not receive the practice reward',async()=>{const f=createFixture();try{let r=(await f.call('practice-start',{requestId:'wrong-first-start',config})).data.run;let a=answers(r);a[0].first++;assert.equal((await f.call('submit',{roundId:r.id,requestId:'wrong-first-submit',answers:a})).data.run.result.stars,0);
 r=(await f.call('practice-start',{requestId:'old-round-start1',config})).data.run;delete r.rewardRule;f.sqlite.prepare('UPDATE arithmetic_runs SET data=? WHERE id=?').run(JSON.stringify(r),r.id);assert.equal((await f.call('submit',{roundId:r.id,requestId:'old-round-submit',answers:answers(r)})).data.run.result.stars,0);
 const task=(await f.call('exam-save',{title:'測試小考',config,studentSeats:[],startsAt:Date.now()-1000,endsAt:Date.now()+60000,enabled:true,requiredRounds:1,revision:0},'teacher')).data.task;r=(await f.call('exam-start',{taskId:task.id,requestId:'exam-reward-start'})).data.run;assert.equal((await f.call('submit',{roundId:r.id,requestId:'exam-reward-submit',answers:answers(r)})).data.run.result.stars,0);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM wallets').get().n,0);
 }finally{f.close();}});
test('wallet failure rolls back the saved round, and retry only awards once',async()=>{const f=createFixture();try{const r=(await f.call('practice-start',{requestId:'rollback-start-1',config})).data.run,p={roundId:r.id,requestId:'rollback-submit-1',answers:answers(r)};f.sqlite.exec("CREATE TRIGGER wallet_fail BEFORE UPDATE ON wallets BEGIN SELECT RAISE(ABORT,'wallet_unavailable');END;");assert.equal((await f.call('submit',p)).status,503);assert.equal((await f.store.getRun(r.id)).status,'started');assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM wallets').get().n,0);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM daily_usage').get().n,0);f.sqlite.exec('DROP TRIGGER wallet_fail');assert.equal((await f.call('submit',p)).data.run.result.stars,2);assert.equal(f.sqlite.prepare('SELECT stars FROM wallets').get().stars,2);}finally{f.close();}});
test('scoped wallet update cannot credit another class, and monthly records use Taipei dates',async()=>{const f=createFixture();try{f.sqlite.exec('CREATE TABLE c_grade2_wallets(seat TEXT PRIMARY KEY,stars INTEGER DEFAULT 0,revision INTEGER DEFAULT 0)');const scoped={prepare:sql=>f.db.prepare(sql.replace(/\bwallets\b/g,'c_grade2_wallets')),batch:f.db.batch};const store=createArithmeticStore(scoped,'grade2');const r={id:'class-isolated-round',seat:'990001',kind:'practice',taskId:null,status:'started',startRequestId:'class-request-1',revision:0,updatedAt:1};await store.createRun(r);await store.saveRun({...r,status:'submitted',result:{stars:1}},0,1);assert.equal(f.sqlite.prepare('SELECT stars FROM c_grade2_wallets').get().stars,1);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM wallets').get().n,0);
 const run=(await f.call('practice-start',{requestId:'monthly-start-1',config})).data.run;const data=answers(run);data[0].first++;await f.call('submit',{roundId:run.id,requestId:'monthly-submit-1',answers:data});const day=new Date(Date.now()+28800000).toISOString().slice(0,10);const out=await f.call('monthly',{from:day,to:day,seat:'990001',source:'all'},'teacher');assert.equal(out.status,200);assert.equal(out.data.runs.length,1);assert.equal(out.data.students[0].category.wrong,1);assert.equal((await f.call('monthly',{from:'bad',to:day},'teacher')).status,400);
 }finally{f.close();}});

test('character practice and arithmetic spend the same daily allowance, even on a duplicate submission',async()=>{
 const f=createFixture();
 try{
  f.sqlite.prepare('INSERT INTO hanzi_runs VALUES(?,?,?,?,?,?)')
   .run('main','990001','practice','submitted',JSON.stringify({stars:149}),Date.now());
  for(const [i,expected] of [1,0].entries()){
   const {data:{run}}=await f.call('practice-start',{requestId:'shared-limit-start-'+i,config});
   const request={roundId:run.id,requestId:'shared-limit-submit-'+i,answers:answers(run)};
   for(let attempt=0;attempt<2;attempt++){
    const {status,data}=await f.call('submit',request);
    assert.equal(status,200);
    assert.equal(data.run.result.stars,expected);
    assert.equal(data.run.result.dailyReward.remaining,0);
   }
  }
  assert.equal(f.sqlite.prepare('SELECT stars FROM wallets WHERE seat=?').get('990001').stars,1);
  assert.equal(f.sqlite.prepare('SELECT perfect FROM daily_usage WHERE seat=?').get('990001').perfect,150);
 }finally{f.close();}
});
