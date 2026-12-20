import test from 'node:test';
import assert from 'node:assert/strict';
import {islandFrameClock,hideIf,updateData} from '../adventure-frames.js';

test('screen refresh rate does not change player speed or idle rendering cost',()=>{
 for(const hz of [30,60,75,90,120,144]){
  for(const rate of [30,60]){
   const elapsed=islandFrameClock();let count=0,distance=0;
   elapsed(0,rate);
   for(let i=1;i<=hz*5;i++){
    const dt=elapsed(i*1000/hz,rate);
    if(dt)count++;
    distance+=dt*150;
   }
   assert(Math.abs(count-5*Math.min(rate,hz))<=1,JSON.stringify({count,hz,rate}));
   assert(Math.abs(distance-750)<4,JSON.stringify({distance,hz,rate}));
  }
 }
});
test('input wakes a slow frame immediately and returning from background never jumps',()=>{
 const time=islandFrameClock();
 time(0,10);assert.equal(time(15,10),0);assert(time(17,60)>0);
 assert(time(10000,60)<=.035);assert.equal(time(10001,60),0);
});
test('idle controls never write the same visibility or dataset twice',()=>{
 let count=0,hidden=false,tag;
 const node={get hidden(){return hidden;},set hidden(v){hidden=v;count++;},
  dataset:{get ready(){return tag;},set ready(v){tag=v;count++;}}};
 for(let i=0;i<120;i++){hideIf(node,true);updateData(node,'ready',false);}
 assert.equal(count,2);assert.equal(tag,'false');
 assert.equal(hideIf(node,0),false);assert.equal(count,3);
});
