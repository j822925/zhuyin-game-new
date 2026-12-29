import test from 'node:test';
import assert from 'node:assert/strict';
import {travelFacing, slideFoot} from '../adventure-shore-walk.js';
import {stairFacing, walkingPose} from '../adventure-walking-pose.js';
import {drawIslandSheet,paintResidentCell} from '../adventure-island-walk-sheet.js';
import {islandWardrobe, outfitAsset} from '../data/island-wardrobe.js';
import {bindWalkPose,walkPose} from '../data/walk-retouch.js';
import {strideScale} from '../data/walk-assets.js';

test('shore paths turn toward the actual slide, including blocked corners',()=>{
  const start=[1,1],p=start.slice();
  assert.equal(slideFoot(p,4,3,5,(x,y)=>x<=1&&y<=4),true);
  assert.deepEqual(p,[1,4]);
  assert.equal(travelFacing(start,p,1),0);
  assert.equal(slideFoot(p,-4,3,5,(x,y)=>y<=4),true);
  assert.deepEqual(p,[-3,4]);
  assert.equal(travelFacing([1,4],p,0),3);
  assert.equal(slideFoot(p,4,3,5,()=>false),false);
  assert.equal(slideFoot(p,0,0,5,()=>true),false);
  assert.equal(slideFoot(p,4,3,0,()=>true),false);
  assert.deepEqual(p,[-3,4]);
  assert.equal(travelFacing(p,p,2),2);
  assert.equal(travelFacing(p,[2,4],2),1);
  assert.equal(travelFacing(p,[-3,3],1),2);
});

test('a routed stair turn settles as it moves, even if diagonal raw headings alternate',()=>{
  const avatar={},floor={onLadder:false};
  const look=(dir,x,now,moving=true,routed=true)=>stairFacing(avatar,floor,{x,y:1},dir,moving,routed,now);
  assert.equal(look(2,0,0),2);
  assert.equal(look(1,.04,16),2);
  const shown=[];
  for(let i=2;i<18;i++)shown.push(look(i%2?1:2,i*.06,i*16));
  assert.ok(shown.slice(-7).every(d=>d===1));
  assert.equal(look(3,1.01,290,false),3);
  assert.equal(look(2,1.02,310),2);
  assert.equal(look(1,1.03,326,true,false),1);
  assert.equal(look(3,1.04,340),3);
  assert.equal(look(2,1.04,660),2);
  assert.equal(stairFacing(avatar,{onLadder:true},{x:1,y:1},0,true,true,665),0);
});

test('feet cycle across level treads and wrapped clocks, stay planted when blocked, and reset on teleport',()=>{
  const avatar={};
  const advance=(x,step,phase,now,member='')=>walkingPose(avatar,{x,y:1,stride:step},x,1,phase,true,false,now,member).posePhase;
  let before=advance(0,3,6.2,100);
  for(const args of [[.05,3,.01,124],[.1,3,.16,140],[.2,6,.29,160],[.3,6.5,.32,190]]){
    const after=advance(...args);
    assert.ok(after>before && after-before<Math.PI/4);
    before=after;
  }
  assert.equal(advance(.3,6.5,.4,210),before);
  assert.equal(advance(.32,7,0,220,'friend'),0);
  assert.equal(advance(20,10,.1,236),.1);
  const floor={x:20,y:1,stride:10};
  assert.equal(walkingPose(avatar,floor,20,1,.6,true,true,250),floor);
  assert.equal(advance(20.01,10,.8,265),.8);
});

test('the very first idle render uses the same stable, legal cell as the resident and keeps explicit frame overrides',()=>{
  const ctx={save(){},restore(){},drawImage(){}};
  let stances=0;
  for(const role of islandWardrobe)for(const type of ['base','a','b','resident']){
    const src=outfitAsset(role.id,type),im={src,naturalWidth:3200,naturalHeight:2000};
    const key=src.split('island-wardrobe-v81/')[1];
    const setup=bindWalkPose({},key)?.data;
    if(!setup)continue;
    const node={style:{},src};
    strideScale(node,0,0);
    for(let row=0;row<4;row++){
      const col=setup.rest?.[row]??1;
      assert.ok(Number.isInteger(col)&&col>=0&&col<8,key);
      if(col!==1)stances++;
      const shot={x:80,y:150,height:105,direction:row,shadow:false};
      assert.equal(drawIslandSheet(ctx,{...im},shot),col,key);
      paintResidentCell(node,row);
      assert.equal(node.style.backgroundPosition,(col*100/7)+'% '+(row*100/3)+'%',key);
      assert.equal(drawIslandSheet(ctx,im,{...shot,frame:0}),0,key);
      assert.equal(walkPose(im).data,setup);
      for(let frame=0;frame<8;frame++){
        const shift=setup.offset?.[row]?.[frame];
        if(shift)assert.ok(shift.length===2&&shift.every(v=>Number.isFinite(v)&&Math.abs(v)<50),key);
        const actual=drawIslandSheet(ctx,im,{...shot,walking:true,phase:(frame+.1)*Math.PI/4});
        assert.equal(actual,frame,key);
      }
    }
  }
  assert.ok(stances>=200);
});
