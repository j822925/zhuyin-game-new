import test from 'node:test';
import assert from 'node:assert/strict';
import {FURNITURE,furnitureFor} from '../data/home-furniture.js';
import {isSeat,homeHeight} from '../home-floor-space.js';
import {seatPose,seatHitPath,drawSeatedPlayer,seatApproach} from '../home-seats.js';
import {freshState,ROOM_ENTRY,roomWalkable} from '../adventure-model.js';

const frame={x:620,y:614},art={pieces:{sofa:{},living:{}}};
const all=FURNITURE.filter(isSeat);

test('Every seat and duplicate uses the same cushion and preserves the identity of its copy',()=>{
 assert(all.length>=36);
 for(const f of all)for(let turn=0;turn<8;turn++){
   const p={...frame,id:f.id,turn};
   const pose=seatPose(p,art),copy=seatPose({...p,id:f.id+'__2'},art);
   assert.deepEqual({...copy,id:f.id},pose);
   assert.equal(copy.id,f.id+'__2');
   assert(pose.height>=homeHeight(p.y)*.8&&pose.height<=homeHeight(p.y));
   assert(pose.y<p.y&&pose.y>p.y-230,f.id);
   const s=freshState();s.layout=[p];
   const at=seatApproach(s,'room',p,ROOM_ENTRY,art);
   assert(at&&roomWalkable(at.x,at.y,s),f.id+' turn '+turn);
 }
});

test('Back and rear diagonals show the back of a character and occlude it only on seats with a backrest',()=>{
 for(const turn of [3,4,5]){
   for(const id of ['moon-sofa','spatial-moon-dining-chair','honey-sofa','collection-watch-2']){
     const pose=seatPose({...frame,id,turn},art);
     assert.equal(pose.direction,2,id);
     assert(pose.back,id);
   }
   for(const id of ['daisy-stool','collection-watch-7','collection-bud-10']){
     const pose=seatPose({...frame,id,turn},art);
     assert(!pose.back&&!pose.frame,id);
   }
 }
});

test('The section facing the camera is painted in front of the sitter, not over the entire seat in profile',t=>{
 const noop=()=>{},draws=[];
 const ctx={setTransform:noop,clearRect:noop,save:noop,restore:noop,translate:noop,transform:noop,ellipse:noop,beginPath:noop,fill:noop,moveTo:noop,lineTo:noop,scale:noop,clip:()=>draws.push('clip'),drawImage:image=>draws.push(image===art.pieces.sofa?'sofa':'sitter')};
 const prev=globalThis.document;
 t.after(()=>{if(prev===undefined)delete globalThis.document;else globalThis.document=prev;});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 const s=freshState(),scene={area:'room',player:frame,reduced:{matches:true},drawPlayer:noop,art};
 for(let turn=0;turn<8;turn++){
   scene.seated={...seatPose({...frame,id:'moon-sofa',turn},art),area:'room',start:0};
   draws.length=0;
   assert(drawSeatedPlayer(ctx,scene,s,1000));
   assert.equal(draws[0],'sitter');
   assert.equal(draws.at(-1)==='sofa',turn>=2&&turn<=6);
   assert.equal(draws.includes('clip'),turn===2||turn===6);
 }
});

test('The L sofa tap outline flips with the chaise, leaving the recess clear',()=>{
 const f=furnitureFor('moon-sofa');
 const points=turn=>[...seatHitPath(f,{turn}).matchAll(/(\d+)% (\d+)%/g)].map(([,x,y])=>[Number(x),Number(y)]);
 for(const t of [1,2,3]){
   assert(points(t).length>=7);
   assert.deepEqual(points(8-t),points(t).map(([x,y])=>[100-x,y]));
 }
 assert.equal(seatHitPath(f,{facing:'left'}),seatHitPath(f,{turn:6}));
});
