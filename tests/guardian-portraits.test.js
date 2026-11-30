import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ZONES} from '../data/adventure-zones.js';
import {GUARDIAN_PORTRAITS} from '../data/guardian-portraits.js';
import {paintFieldFigure} from '../adventure-painted-actors.js';

function canvas() {
  const calls=[], translations=[];
  const ctx={drawImage:(...args)=>calls.push(args),clearRect(){},save(){},restore(){},translate:(...xy)=>translations.push(xy),scale(){},beginPath(){},ellipse(){},clip(){}};
  return {width:384,height:448,dataset:{},calls,translations,getContext:()=>ctx};
}
test('four field guardians use their registered human portrait, with a fixed ground line and occasional blink',()=>{
  const original=globalThis.document;
  globalThis.document={createElement:canvas};
  try {
    for(const zone of ZONES) {
      const profile=GUARDIAN_PORTRAITS[zone.id];
      if(!profile){assert.match(zone.human,/jrpg-/);continue;}
      assert.equal(zone.human,profile.art);
      assert.equal(readFileSync(new URL('../'+profile.art,import.meta.url)).toString('ascii',8,12),'WEBP');
      const image={complete:false,naturalWidth:512,naturalHeight:494},target=canvas();
      target.dataset.figure=zone.id;
      const classes=new Set(['painted-guardian']);
      const host={firstElementChild:image,lastElementChild:target,style:{},classList:{contains:x=>classes.has(x),add:x=>classes.add(x)}};
      paintFieldFigure(host,0);
      assert.equal(classes.has('painted-ready'),false);
      image.complete=true;
      paintFieldFigure(host,0);
      assert.equal(target.calls[0][0],image);
      assert.equal(target.height,448);
      assert.deepEqual(target.translations[0],[target.width/2,439]);
      assert.equal(target.dataset.blink,'open');
      assert.ok(classes.has('painted-ready'));
      paintFieldFigure(host,0);
      assert.equal(target.calls.length,1);
      const dimensions=[target.width,target.height];
      const cycle=4.3+(profile.seed%4)*.63;
      const closedTime=cycle-profile.seed*.37+.078;
      paintFieldFigure(host,Math.ceil(closedTime*24)/24);
      assert.equal(target.dataset.blink,'closed');
      assert.deepEqual([target.width,target.height],dimensions);
      paintFieldFigure(host,0);
      assert.equal(target.dataset.blink,'open');
      assert.equal(target.calls.at(-1)[0],image);
      for(const [x,y,w,h] of profile.eyes)assert.ok(x>0&&x+w<512&&y>2&&y+h<120);
    }
  } finally {if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});
