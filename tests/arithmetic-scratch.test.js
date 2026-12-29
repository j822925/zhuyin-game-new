import test from 'node:test';
import assert from 'node:assert/strict';
import {mountScratch} from '../arithmetic-scratch.js';

function pad(){
 const gestures=[],listeners={},captures=new Set();
 const target={addEventListener:(type,f)=>{listeners[type]=f;},open:true};
 const ctx={
  beginPath(){},stroke(){},clearRect(){gestures.length=0;},
  moveTo(x,y){gestures.push([x,y]);},lineTo(x,y){gestures.at(-1).push(x,y);}
 };
 const canvas={
  getContext:()=>ctx,ownerDocument:{...target,defaultView:target},
  width:600,height:180,getBoundingClientRect:()=>({left:100,top:80,width:300,height:90}),
  setPointerCapture(id){captures.add(id);},
  hasPointerCapture:id=>captures.has(id),
  releasePointerCapture:id=>captures.delete(id)
 };
 const api=mountScratch(canvas,target);
 const at=(type,id,x=10,y=5,buttons=1)=>canvas['on'+type]({pointerId:id,clientX:100+x,clientY:80+y,button:0,buttons});
 return {gestures,canvas,target,api,at,listeners,captures};
}
test('palm cannot join, move, or stop the pencil path',()=>{
 const {gestures,at,captures}=pad();
 at('pointerdown',5);at('pointerdown',3,50,60);at('pointermove',3,200,50);
 at('pointerup',3);at('pointermove',5,22,15);at('pointerup',5);
 assert.deepEqual(gestures,[[20,10,20,10],[20,10,44,30]]);
 assert.equal(captures.size,0);
});
test('cancel, lost capture, missing up, collapse and changing apps require a new down',()=>{
 for(const event of ['pointercancel','lostpointercapture','nobutton','blur','toggle','visibilitychange','stop','clear']){
  const {api,canvas,at,target,listeners,captures,gestures}=pad();
  at('pointerdown',1);canvas.ownerDocument.hidden=true;target.open=false;
  if(listeners[event])listeners[event]();
  else if(api[event])api[event]();
  else if(event==='nobutton')at('pointermove',1,12,24,0);
  else at(event,1);
  assert.equal(captures.size,0,event);
  at('pointermove',1,35,30);
  assert.equal(gestures.length,event==='clear'?0:1,event);
  at('pointerdown',2);at('pointermove',2,25,20);at('pointerup',2);
  assert.deepEqual(gestures.at(-1),[20,10,50,40]);
 }
});
test('a vanished contact or hidden surface can never poison the next sum',()=>{
 const {canvas,at,gestures}=pad();
 const capture=canvas.setPointerCapture;
 canvas.setPointerCapture=()=>{throw Error('contact already released');};
 at('pointerdown',3);assert.deepEqual(gestures,[]);
 canvas.setPointerCapture=capture;at('pointerdown',4);canvas.getBoundingClientRect=()=>({width:0,height:0});
 at('pointermove',4);at('pointerdown',7);assert.equal(gestures.length,1);
});
