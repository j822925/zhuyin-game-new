import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {nextFriend,walkFile,frameBounds,meadow,routeToEdge,welcomeParty} from '../island-lobby-scene.js';
import {groupFor,cardsFor,offerPlazaLook} from '../island-lobby.js';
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
  assert.deepEqual(groupFor('school'),['.setup']);
  assert(groupFor('friends').includes('#island-challenge'));
  assert(groupFor('options').includes('#change-student'));
  assert.deepEqual(groupFor('missions'),[]);
  assert.deepEqual(groupFor('bad'),[]);
  const code=read('island-lobby.js');
  for(const name of ['marker.replaceWith(control)','student-session-change','data-np-trial','scene.dispose()','visibilitychange'])assert(code.includes(name));
});
test('class gets practice and exam only, missions keeps the notebook, collections and both helpers',()=>{
  const link=path=>new URL(path,'https://example.test/zhuyin-game-new/');
  const practice=link('guided-practice.html?v=lesson1&class=main'),exam=link('exam.html?v=lesson1');
  const daily=link('daily.html'),stars=link('star-cards.html'),collection={tagName:'BUTTON'},book=link('notebook.html');
  const zhuyin=link('zhuyin-helper.html?class=main'),hanzi=link('hanzi-helper.html?class=main');
  const cards=[daily,exam,stars,collection,book,practice,zhuyin,hanzi];
  const school=cardsFor('school',cards),missions=cardsFor('missions',cards);
  assert.deepEqual(school,[practice,exam]);
  assert.deepEqual(missions,[daily,stars,collection,book,zhuyin,hanzi]);
  assert.equal(new Set([...school,...missions]).size,cards.length);
  assert.deepEqual(cardsFor('school',[book,exam]),[exam]);
  assert.deepEqual(cardsFor('friends',cards),[]);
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
test('only existing walk sheets are eligible and a profile image cannot stand in',()=>{
  const supported=PROFILE_CHARACTERS.filter(c=>walkFile(c.id));
  assert.ok(supported.length>=48);
  assert.doesNotMatch(read('island-lobby-scene.js'),/optimizedImage|person\.image|art\.still|rider\(/);
  assert.match(walkFile('rabbit'),/rabbit\/base\.webp/);
  assert.equal(walkFile('not-a-character'),'');
});
test('the opening uses a fixed public cast and one complete nine-row walk atlas',()=>{
  const ids=welcomeParty.map(a=>a.id);
  assert.equal(new Set(ids).size,9);
  for(const person of welcomeParty){
    assert.ok(walkFile(person.id));
    assert.ok([0,1,3].includes(person.dir));
    assert.ok(person.y-person.size>.35&&person.y<.81);
  }
  const bytes=readFileSync(new URL('../assets/island-lobby-v1/welcome-walk-1.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
  assert.equal(bytes.readUIntLE(24,3)+1,9*240);
  assert.equal(bytes.readUIntLE(27,3)+1,9*312);
});
test('walkers cross the actual bridge and lane and go completely off both edges',()=>{
  const left=routeToEdge(1536,1024,true,.32,.605),right=routeToEdge(1536,1024,false,.75,.603);
  assert(left.some(p=>p.x===285&&p.y===511));
  assert(right.some(p=>p.x===1293&&p.y===541));
  for(const [w,h] of [[1024,590],[1024,768],[1366,1024],[768,1024],[390,844],[320,568],[844,390]]){
    for(const toLeft of [true,false]){
      const path=routeToEdge(w,h,toLeft,toLeft ? .3 : .74,.605);
      assert.equal(path[0].d,0);
      for(let j=1;j<path.length;j++){
        assert(path[j].d>path[j-1].d);
        assert(toLeft?path[j].x<path[j-1].x:path[j].x>path[j-1].x);
        assert(path[j].y>.40*h&&path[j].y<.8*h);
      }
      const pad=Math.min(w*.225,h*.21)*.9;
      assert(toLeft?path.at(-1).x < -pad:path.at(-1).x>w+pad);
    }
  }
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
  const lead={id:'rabbit'};
  stage.cast(lead,[lead,{id:'fox'}]);
  stage.cast(lead,[lead]);
  assert.doesNotThrow(()=>watch());
  stage.run(false);assert.equal(pending.size,0);
  stage.run(true);assert.equal(pending.size,1);
  stage.dispose();assert.equal(pending.size,0);assert.equal(watch,null);
});
