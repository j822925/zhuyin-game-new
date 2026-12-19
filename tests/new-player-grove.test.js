import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,GROVE_PRICE,unlockGrove} from '../adventure-model.js';
import {eligibleTutorialFeatures} from '../adventure-tutorial-model.js';
import {groveGuideStep} from '../adventure-tutorial.js';

const gate='#trail-sign',confirm='.way-confirm[aria-label="前往星光林地"]',pay='#grove-unlock';
function guide(visible,opts={}){
 const find=selector=>visible.includes(selector)?selector:null;
 return groveGuideStep({area:'forest',dialog:false,unlocked:false,cost:GROVE_PRICE,find,...opts});
}

test('the locked grove uses the village path, never the visited map or another waypoint',()=>{
 const village=['#trail-open','#joystick',gate,'.way-confirm[aria-label="前往向日葵農場"]'];
 const step=guide(village);
 assert.equal(step.target,gate);
 assert.doesNotMatch(step.text,/地圖/);
 assert.match(step.text,/暖陽村右邊/);
 assert.equal(guide([...village,confirm]).target,confirm);
 assert.equal(guide(village,{area:'room'}),null);
 assert.equal(guide(village,{unlocked:true}),null);
});

test('when the path is off screen, guide movement until the entrance appears',()=>{
 const controls=['#trail-open','#joystick'];
 const step=guide(controls);
 assert.equal(step.target,'#joystick');
 assert.match(step.prompt,/往右/);
 assert.equal(guide([...controls,gate]).target,gate);
 assert.equal(guide(['#trail-open']),null);
 assert.equal(guide(controls,{dialog:true}),null);
});

test('unlock and enter are separate taps on the same button, only the actual purchase costs stars',()=>{
 const s=freshState(),offer=()=>eligibleTutorialFeatures(s).find(f=>f.id==='grove');
 s.stars=GROVE_PRICE-1;
 assert.equal(offer(),undefined);
 s.stars=GROVE_PRICE;
 const cost=offer().cost;
 const controls=['#trail-open',gate,confirm,pay];
 const ask=guide(controls,{dialog:true,cost});
 assert.equal(ask.target,pay);
 assert.ok(ask.text.includes(String(cost)));
 assert.equal(guide([gate]).target,gate);
 assert.equal(s.stars,GROVE_PRICE);
 assert.equal(unlockGrove(s),true);
 const enter=guide(controls,{dialog:true,unlocked:s.groveUnlocked});
 assert.equal(enter.target,pay);
 assert.match(enter.text,/進入星光林地/);
 assert.doesNotMatch(enter.text,/付|星幣/);
 assert.equal(offer(),undefined);
 assert.equal(unlockGrove(s),false);
 assert.equal(s.stars,0);
 assert.equal(guide(controls,{area:'grove',unlocked:true}),null);
});
