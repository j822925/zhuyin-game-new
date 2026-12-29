import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SPAWN, BEACONS, MAX_COLUMNS, buildable, point, starter, walkPath, land} from '../harbor-model.js';
import {landingFor,sharedOffset} from '../harbor-landing.js';
import {cellOrder,place,visibleStacks,foregroundTop,pick} from '../harbor-canvas.js';

test('14 simultaneous arrivals stand on different public sand, also on a full plot',()=>{
 const full={};
 for(let i=0;i<MAX_COLUMNS;i++)if(buildable(i))full[i]='wwwwwwwww';
 for(const cells of [{},starter('cottage'),full]){
  const people=[];
  for(let i=0;i<14;i++){
   const spot=landingFor(people,cells);
   assert(land(spot)&&!buildable(spot)&&!BEACONS.includes(spot));
   assert(!people.some(p=>p.cell===spot));
   assert.equal(landingFor(people.map(()=>({cell:SPAWN})),cells),spot);
   if(i)assert.equal(walkPath(SPAWN,spot,cells).at(-1),spot);
   people.push({cell:spot});
  }
  for(let turn=0;turn<4;turn++){
   const points=people.map(p=>place(p.cell,turn));
   for(const [i,[x,y]] of points.entries())for(const [u,v] of points.slice(i+1)){
    assert(Math.hypot(x-u,y-v)>65);
   }
  }
 }
});
test('the local marker stays at its real feet and moving characters do not drift sideways',()=>{
 assert.deepEqual(sharedOffset(0,false),[0,0]);
 for(let i=1;i<30;i++){
  assert.deepEqual(sharedOffset(i,true),[0,0]);
  const [x,y]=sharedOffset(i,false);assert(Math.abs(x)<60&&y<0);
 }
});
test('the closest roof hides distant lamps but can still be dismantled from all four directions',()=>{
 for(let turn=0;turn<4;turn++){
  const cells={},order=cellOrder(turn);
  const lamp=BEACONS.find(i=>place(i,turn)[1]<-100);
  const [x,y]=place(lamp,turn);
  const [inFront,u,v]=order.find(([i,a,b])=>a===x&&b>y&&buildable(i));
  assert.equal(foregroundTop([],x,y),y);
  cells[inFront]='rrrrrrr';
  const b=visibleStacks(order,cells,turn);
  assert(foregroundTop(b,x,y)<y-12);
  assert.equal(pick(order,cells,x,y),inFront);
  assert.equal(foregroundTop(b,u,v),v);
  assert.equal(pick(order,cells,x,y,true),lamp);
 }
});
test('only covered faces are culled and roof or garden props are retained',()=>{
 const cells={[point(7,7)]:'bbbc',[point(8,7)]:'vvv',[point(7,8)]:'vv'};
 const b=visibleStacks(cellOrder(0),cells,0);
 assert.equal(b.find(s=>s.i===point(7,7)).first,2);
 assert.equal(b.find(s=>s.i===point(8,7)).first,0);
});

test('the canopy and flags are tappable and the roof height includes ornaments',()=>{
 for(let turn=0;turn<4;turn++){
  const order=cellOrder(turn);
  const lamp=BEACONS.find(i=>place(i,turn)[1]<-100);
  const [x,y]=place(lamp,turn);
  const [tree,u,v]=order.find(([i,a,b])=>a===x&&b>y&&buildable(i));
  const cells={[tree]:'wh'};
  assert.equal(pick(order,cells,u,v-42-77),tree);
  assert(foregroundTop(visibleStacks(order,cells,turn),x,y)<=v-42-84);
  cells[tree]='wk';
  assert.equal(pick(order,cells,u+24,v-42-39),tree);
 }
});
test('arrivals work in different orders even with earlier classmates still landing',()=>{
 // Simulate every combination of in-flight moves the last of 14 may see.
 const settled=[];
 for(let i=0;i<13;i++)settled.push({cell:landingFor(settled,{})});
 for(let mask=0;mask<4096;mask++){
  const mixing=settled.map((s,i)=>i&&mask&(1<<(i-1))?{cell:SPAWN}:s);
  const cell=landingFor(mixing,{});
  assert(!settled.some(s=>s.cell===cell));
 }
});
