import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {nextFriend,walkFile,frameBounds,meadow} from '../island-lobby-scene.js';
import {groupFor,offerPlazaLook} from '../island-lobby.js';
import {PROFILE_CHARACTERS} from '../student-profile.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('the invitation is optional, scoped to the first grade and fails open to the normal login',()=>{
  const script=read('index.html').match(/<script>([^<]*data-arrival[^<]*)<\/script>/)?.[1];
  assert.ok(script);
  for(const [search,teacher,welcome] of [
    ['?class=main',false,false],['?class=grade2&welcome=meadow',false,false],
    ['?class=main&welcome=meadow',true,false],['?class=main&welcome=meadow',false,true]
  ]){
    const attrs=new Set();let deadline;
    vm.runInNewContext(script,{URLSearchParams,location:{search},window:{schoolTeacherPreview:teacher},
      document:{documentElement:{setAttribute:n=>attrs.add(n),hasAttribute:n=>attrs.has(n),removeAttribute:n=>attrs.delete(n)}},
      setTimeout(fn){deadline=fn;}});
    assert.equal(attrs.has('data-arrival'),welcome);deadline?.();
    assert.equal(attrs.size,0);
  }
  assert.doesNotMatch(read('island-intro.js'),/offerPlazaLook|localStorage|sessionStorage|fetch\(|profile-save/);
});
test('the invitation cannot confer access to the signed-in screen',()=>{
  const app=read('app.js'),end=app.indexOf('offerPlazaLook(sameOwner,');
  const block=app.slice(app.indexOf('async function postJSON'),end);
  assert(end>0);
  for(const guard of ["!demo","currentClass==='main'","payload.kind==='profile'","payload.seat===auth.currentSeat()",
    "payload.seat==='115015'","out.seat===payload.seat","!out.error","if(sameOwner())",
    "auth.decorate({seat:payload.seat}).token===payload.token"])assert(block.includes(guard),guard);
  assert.doesNotMatch(block,/welcome=|get\('welcome'\)/);
  offerPlazaLook(()=>false,()=>assert.fail('must not read the roster'));
  for(const file of ['island-lobby.js','island-lobby-scene.js']){
    assert.doesNotMatch(read(file),/fetch\(|\.cloneNode\(|\.submit\(|localStorage|profile-save/);
  }
});
test('navigation presents the original controls, leaving login, lessons and event handlers intact',()=>{
  assert.deepEqual(groupFor('practice'),['.worlds']);
  assert(groupFor('school').includes('.setup'));
  assert(groupFor('friends').includes('#island-challenge'));
  assert(groupFor('options').includes('#change-student'));
  assert.equal(groupFor('missions').length,1);
  assert.deepEqual(groupFor('bad'),[]);
  const code=read('island-lobby.js');
  for(const name of ['marker.replaceWith(control)','student-session-change','data-np-trial','scene.dispose()','visibilitychange'])assert(code.includes(name));
});
test('visitors come only from the roster, skip the current cast and rotate without repetition',()=>{
  const recent=new Set(),owned=['fox','cat','rabbit','cat','panda','star-01-bo'];
  const cast=['rabbit','panda'];
  const seen=Array.from({length:3},()=>nextFriend(owned,cast,recent,()=>0));
  assert.deepEqual(seen,['fox','cat','star-01-bo']);
  assert.equal(nextFriend(owned,cast,recent,()=>0),'fox');
  assert.equal(nextFriend(['rabbit'],cast,recent),undefined);
  assert.equal(nextFriend([],[],recent),undefined);
});
test('every selectable player has walking art or a portrait for cloud travel',()=>{
  for(const c of PROFILE_CHARACTERS)assert(walkFile(c.id)||c.image,c.id);
  assert.match(walkFile('rabbit'),/rabbit\/base\.webp/);
  assert.equal(walkFile('not-a-character'),'');
});
test('characters have room between the horizon and the controls in both orientations',()=>{
  for(const [w,h] of [[1024,590],[1024,768],[1366,1024],[768,1024],[390,844],[320,568],[844,390]]){
    const {left,right,near,far}=frameBounds(w,h);
    assert(left>=.1&&right<=.9&&right-left>.5);
    assert(near<=.72&&near-far>.115&&far>.48);
  }
});

test('a meadow first shown at zero size resumes on resize and can lose a visitor',async t=>{
  let watch,next=0,frames=0;
  const pending=new Map();
  const fake={
    document:{hidden:false,addEventListener(){},removeEventListener(){}},
    matchMedia:()=>({matches:false}),devicePixelRatio:1,
    ResizeObserver:class{
      constructor(f){watch=f}
      observe(){}
      disconnect(){watch=null}
    },
    requestAnimationFrame(f){pending.set(++next,f);return next;},
    cancelAnimationFrame(id){pending.delete(id);}
  };
  for(const [key,value] of Object.entries(fake)){
    const prev=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{if(prev)Object.defineProperty(globalThis,key,prev);else delete globalThis[key];});
  }
  const rect={width:0,height:0},ctx=new Proxy({clearRect(){frames++;}},{
    get(obj,key){return obj[key]??(()=>{});}
  });
  const stage=meadow({
    getBoundingClientRect:()=>rect,getContext:()=>ctx,addEventListener(){},removeEventListener(){}
  });
  const tick=ms=>{
    for(const [id,f] of [...pending]){pending.delete(id);f(ms);}
  };
  stage.run(true);tick(45);
  assert.equal(pending.size,0);
  Object.assign(rect,{width:1024,height:640});
  watch();tick(90);
  assert.equal(pending.size,1);
  assert.ok(frames>1);
  const lead={id:'test-lead'};
  stage.cast(lead,[lead,{id:'test-friend'}]);
  stage.cast(lead,[lead]);
  assert.doesNotThrow(()=>watch());
  stage.run(false);assert.equal(pending.size,0);
  stage.run(true);assert.equal(pending.size,1);
  stage.dispose();assert.equal(pending.size,0);assert.equal(watch,null);
});
