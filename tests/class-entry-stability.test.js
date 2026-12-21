import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {guideRequested,guideReturn} from '../new-player-model.js';

const script=fs.readFileSync(new URL('../school-launch.js',import.meta.url),'utf8');
const root='https://j822925.github.io/zhuyin-game-new/';
function tablet(){
 const data=new Map();
 const sessionStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};
 return {
  sessionStorage,
  launch(relative,standalone=false){
   const window={sessionStorage},location={href:new URL(relative,root).href,replace(u){this.href=u;}};
   const history={replaceState(a,b,u){location.href=u;}};
   vm.runInNewContext(script,{URL,location,history,window,navigator:{standalone}});
   return {preview:window.schoolTeacherPreview,params:new URL(location.href).searchParams};
  }
 };
}
test('ordinary launches never resume a guide based on previous progress or a blank wallet',()=>{
 const {sessionStorage:session}=tablet(),trial={session};
 const params=new URL(guideReturn(root)).searchParams;
 assert.equal(guideRequested(trial,params,null),false);
 session.setItem('guiding','1');
 assert.equal(guideRequested(trial,new URLSearchParams('class=main'),null),false);
 assert.equal(guideRequested(trial,new URLSearchParams('startGuide=1&source=homescreen'),null),false);
 assert.equal(guideRequested(trial,new URLSearchParams('startGuide=1'),null),true);
 assert.equal(guideRequested(trial,params,null),true);
 assert.equal(guideRequested(trial,new URLSearchParams('class=main'),{}),true);
});
test('saved demo links and installed apps open the real classroom',()=>{
 const device=tablet();
 for(const path of ['index.html','hanzi.html','hanzi-copy.html','hanzi-classroom.html','weekly-hanzi.html','word-challenge.html']){
  for(const installed of [false,true]){
   const {params,preview}=device.launch(path+'?demo=1&class=main',installed);
   assert(!preview);assert(!params.has('demo'));assert.equal(params.get('class'),'main');
  }
 }
 const icon=device.launch('?class=main&source=homescreen&demo=1&teacherPreview=1&startGuide=1',true);
 assert(!icon.preview);assert(!icon.params.has('demo'));assert(!icon.params.has('startGuide'));
});
test('intentional teacher trials stay in their tab and stop on normal entry or a live student session',()=>{
 const device=tablet(),teacher='?demo=1&teacherPreview=1';
 assert(device.launch(teacher).preview);
 assert(device.launch('hanzi-classroom.html?demo=1').preview);
 assert(!tablet().launch('hanzi-classroom.html?demo=1').preview);
 assert(!device.launch('?class=main').preview);
 assert(!device.launch('?demo=1').preview);
 device.sessionStorage.setItem('zhuyin.student-session.v1:/zhuyin-game-new/:live','active');
 assert(!device.launch(teacher).preview);
});
test('student classroom home is safe before JS loads and every public Chinese practice page runs the routing guard first',()=>{
 const html=file=>fs.readFileSync(new URL('../'+file+'.html',import.meta.url),'utf8');
 assert(!html('classroom').includes('?demo=1'));
 for(const file of ['index','grade2','hanzi','hanzi-copy','hanzi-classroom','weekly-hanzi','word-challenge']){
  const text=html(file),pos=text.indexOf('school-launch.js?v=');
  assert(pos>=0&&pos<text.indexOf('type="module"'),file);
 }
});
