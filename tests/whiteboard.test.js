import test from 'node:test';
import assert from 'node:assert/strict';
import {addPoint,applyInk,paint,renderInk,colors} from '../whiteboard-core.js';

test('whiteboard: normalized points clamp to the board and repeated taps stay single dots',()=>{
 const line=[0,1];
 addPoint(line,-2,999);addPoint(line,0,640);addPoint(line,1200,25.6);
 assert.deepEqual(line,[0,1,0,640,1000,26]);
});
test('whiteboard: long pencil strokes keep endpoints and stay inside the message limit',()=>{
 const line=[2,2];
 for(let i=0;i<14000;i++){
  addPoint(line,i%1001,i%641);
  assert(line.length<=1026&&line.length%2===0);
 }
 assert.deepEqual(line.slice(0,4),[2,2,0,0]);
 assert.deepEqual(line.slice(-2),[13999%1001,13999%641]);
});
test('whiteboard: an eraser stroke can be undone and edits leave saved snapshots intact',()=>{
 const initial=[[0,2,3,4]];
 const erased=applyInk(initial,{op:'draw',line:[6,0,3,4]});
 assert.deepEqual(applyInk(erased,{op:'undo'}),initial);
 assert.deepEqual(applyInk(erased,{op:'clear'}),[]);
 assert.equal(initial.length,1);assert.equal(erased.length,2);
 assert.deepEqual(applyInk([],{op:'undo'}),[]);
});
test('whiteboard: dots, lines and in-progress erasures render in order in the same coordinate space',()=>{
 const ops=[];
 const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:(...p)=>ops.push([k,...p])});
 const canvas={width:500,height:320,getContext:()=>ctx};
 renderInk(canvas,[[1,1,10,100],[0,2,40,50,300,300]],[6,1,1,1]);
 assert.deepEqual(ops[0],['setTransform',0.5,0,0,0.5,0,0]);
 assert.deepEqual(ops.filter(([k])=>['fill','stroke'].includes(k)),[['fill'],['stroke'],['fill']]);
 assert.equal(ctx.lineWidth,48);assert.equal(ctx.fillStyle,'#ffffff');
 paint(ctx,[2,1,60,80]);assert.equal(ctx.strokeStyle,colors[2]);
});
