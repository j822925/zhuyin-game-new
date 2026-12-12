import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {walkFrame} from '../adventure-animation.js';
import {legacyLooks,warmOutfitSteps,outfitPose,outfitNeedsPaint} from '../adventure-outfit-steps.js';
import {walkingPose,stairFacing} from '../adventure-walking-pose.js';

test('Every legacy outfit can start with a half-step and stop without an extra stride',async t=>{
 const previous=globalThis.Image;
 t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
 const requests=[];
 globalThis.Image=class {
  naturalWidth=1152;
  naturalHeight=1440;
  async decode(){requests.push(this.src);}
 };
 assert.equal(legacyLooks.size,9);
 assert.equal(await warmOutfitSteps('daisy'),false);
 for(const id of legacyLooks){
  assert.equal(await warmOutfitSteps(id),true);
  const filename='assets/walk-steps-20261213/'+id+'.webp';
  assert.equal(requests.at(-1),filename);
  const bytes=readFileSync(new URL('../'+filename,import.meta.url));
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
  assert.equal(bytes.readUIntLE(24,3)+1,1152);
  assert.equal(bytes.readUIntLE(27,3)+1,1440);
  for(let d=0;d<4;d++)for(let last=0;last<8;last++){
   const ctx={},actor={};
   for(let i=0;i<=last;i++){
    const phase=45.25+(i+.05)*Math.PI/4;
    const pose=outfitPose(ctx,actor,id,d,phase,true,16*i);
    assert.equal(pose.slot,i);
    assert.equal(pose.direction,d);
    assert.equal(walkFrame(true,(i+.5)*Math.PI/4,8)-1,i);
   }
   assert.equal(outfitPose(ctx,{},id,d,0,false,16*last+3),null);
   assert.equal(outfitPose({},actor,id,d,0,false,16*last+3),null);
   const end=outfitPose(ctx,actor,id,d,0,false,16*last+4);
   assert.equal(end?.slot,[0,2,2,undefined,4,6,6,undefined][last]);
   assert.equal(outfitPose(ctx,actor,id,d,0,false,16*last+81),null);
   assert(!outfitNeedsPaint(ctx,actor));
  }
 }
 assert.equal(requests.length,9);
});

test('Stair poses preserve flat controls and do not change world coordinates',()=>{
 const owner={},ground=Object.freeze({x:0,y:1,height:4,onLadder:false,stride:3});
 const start=walkingPose(owner,ground,0,1,0,true,false,10);
 const end=walkingPose(owner,{...ground,stride:4},0,1,.12,true,false,26);
 assert(end.posePhase>start.posePhase&&end.posePhase-start.posePhase<Math.PI/4);
 assert.equal(stairFacing(owner,ground,ground,1,true,true,20),1);
 assert.equal(stairFacing(owner,ground,ground,3,true,true,26),1);
 assert.equal(stairFacing(owner,ground,ground,3,true,false,27),3);
 assert.equal(stairFacing(owner,{x:0,y:1},ground,0,true,true,28),0);
 assert.equal(walkingPose(owner,ground,0,1,0,false,true),ground);
 assert.deepEqual(ground,{x:0,y:1,height:4,onLadder:false,stride:3});
});
