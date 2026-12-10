import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {battleStageLayout} from '../adventure-battle-layout.js';
import {stagBox} from '../adventure-baisha-stage.js';
import {arrivalPhase} from '../adventure-baisha-arrival.js';
import {storyBeats,vignetteKey} from '../adventure-baisha-vignettes.js';
import {shopkeeper} from '../adventure-baisha-shopkeeper.js';
import {missionGround,missions} from '../data/baisha-places.js';

test('the teacher can approach the shopkeeper from the floor while his body stays behind the wooden desk',()=>{
 assert(existsSync(new URL('../'+shopkeeper.image,import.meta.url)));
 assert.equal(missionGround('shop',355,178),true);assert.equal(missionGround('shop',shopkeeper.x,shopkeeper.top),false);
 assert(shopkeeper.top<71&&shopkeeper.top+shopkeeper.height>79);
});
test('stag hooves stay in the foreground grass, within the actor lane and outside the input',()=>{
 for(const [w,h,left,right,top,above] of [[1412,716,460,952,286,false],[768,921,130,638,599,false],[390,711,9,381,292,true],[844,319,341,839,5,false]]){
  const panel={left,right,top},layout=battleStageLayout(w,h,top,0,panel),box=stagBox(layout,panel,w,h,above);
  assert(box.x>=0&&box.y>=0&&box.width>35&&box.y+box.height<h);
  assert(above?box.y+box.height<=top-6:box.x+box.width<left);
  assert(Math.abs(box.y+box.height-(above?top-7:h*.87))<.01);
 }
});
test('star empress lands before the map clears and both roads appear before the dialogue',()=>{
 for(const speed of [1,4]){const sample=t=>arrivalPhase(t/speed,speed===4);
  assert.equal(sample(0).landing,0);assert.equal(sample(1600).landing,1);assert.equal(sample(1600).chart,0);
  assert(sample(2150).chart>0);assert(sample(3000).clear>0);assert.equal(sample(4200).clear,1);
  assert.equal(sample(4200).done,false);assert.equal(sample(4820).done,true);
 }
});
test('each later location shows its own change at the corresponding player action',()=>{
 const onSeal=new Set(['bud','watch','deep']);
 for(const id of Object.keys(missions).filter(id=>id!=='fog')){
  assert.equal(vignetteKey(id,onSeal.has(id)?'seal':'deliver'),id);
  assert.equal(vignetteKey(id,onSeal.has(id)?'deliver':'seal'),id==='deep'?'homeward':null);
  assert(storyBeats[id].text.length>8);
 }
 assert.equal(vignetteKey('fog','seal'),null);assert.equal(vignetteKey('port','seal'),null);
 assert.equal(vignetteKey('deep','deliver'),'homeward');
});
