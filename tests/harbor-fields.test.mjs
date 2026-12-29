import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SIDE,PLANE,ENTRY,START_MINE,START_LOG,MARKS,terrain,coord,point,walkable,around,canBuild,distance,otherSide} from '../harbor-fields.js';
import {route,emptyWorld,emptyPack,nearby,landing,checkpoint,tidyDug,applyDelta,planAction,validStack,kit,ores,renew,sector,activeNode} from '../harbor-range.js';
const no=new Set();
test('two full layers have room to explore and enough resources for all materials',()=>{
 let volume=0,mine=0;
 const stock=new Map(),regions=new Set(),sectors=new Set();
 for(let i=0;i<PLANE*2;i++){
  const t=terrain(i);assert.equal(point(...coord(i)),i);
  if(canBuild(t,{}))volume++;
  if(t.wall)mine++;
  if(t.node)stock.set(t.node,(stock.get(t.node)||0)+1);
  sectors.add(sector(i));regions.add(t.type);
 }
 assert.equal(sectors.size,288);assert.equal(SIDE,192);assert.equal(regions.size,10);
 assert(volume>30000);assert(mine>4000);
 for(const x of Object.keys(ores))assert(stock.get(x)>200);
 assert.equal(terrain(ENTRY).water,false);
 assert.equal(terrain(START_MINE).node,'stone');assert.equal(terrain(START_LOG).node,'log');
 assert.equal(terrain(-1),null);assert.equal(terrain(2*PLANE),null);
});
test('a full surface cannot enclose the landing, any designated landmark or stairway',()=>{
 for(const z of [0,1]){
  const marks=MARKS.filter(m=>m.z===z);
  const queue=[marks[0].stand],visited=new Set(queue);
  const closed=i=>!walkable(terrain(i),{},{})||canBuild(terrain(i),{});
  for(let n=0;n<queue.length;n++)for(const other of around(queue[n])){
   if(visited.has(other)||closed(other))continue;
   visited.add(other);queue.push(other);
  }
  for(const m of marks){
   assert(visited.has(m.stand),m.key);
   if(['gate','ladder'].includes(m.kind))assert.equal(otherSide(otherSide(m.i).i).i,m.i);
  }
  if(!z)assert(visited.has(ENTRY));
 }
});
test('new arrivals distribute themselves and a class can get to camp or a mine',()=>{
 const w=emptyWorld(),peers=new Set();
 for(let i=0;i<24;i++){
  const cell=landing(w,peers);assert(!peers.has(cell));peers.add(cell);
  const path=route(cell,ENTRY,w);
  assert(path&&path.length<=14);assert.equal(path.at(-1)??cell,ENTRY);
 }
 for(const t of [START_LOG,START_MINE,MARKS[1].i]){
  const path=route(ENTRY,t,w,1);assert(path);
  assert.equal(distance(path.at(-1),t),1);assert(path.every(i=>walkable(terrain(i),{},{})));
 }
 assert.equal(route(ENTRY,point(96,177,1),w),null);
 assert.equal(route(ENTRY,point(0,0),w),null);
 assert.equal(checkpoint('bad',w,no,{}),-1);
});
test('mining and building use validated one-column deltas. A classmate cannot delete the column',()=>{
 const w=emptyWorld(),pk=emptyPack(),now=100;
 const mine=planAction(w,pk,'a',ENTRY,{i:START_MINE,kind:'mine'},no,now);
 assert(!mine.error);assert.equal(pk.bag.s,undefined);assert.equal(mine.next.bag.s,6);
 applyDelta(w,mine.delta);assert(!activeNode(terrain(START_MINE),w.dug,now));
 assert.equal(planAction(w,pk,'b',ENTRY,{i:START_MINE,kind:'mine'},no,now+1).error,'gone');
 const i=nearby(ENTRY,i=>canBuild(terrain(i),w.dug));
 assert(distance(i,ENTRY)<=2);
 const place={i,kind:'put',before:'',material:'s'};
 assert.equal(planAction(w,pk,'a',ENTRY,place,no,now).error,'need');
 assert.equal(planAction(w,mine.next,'a',ENTRY,place,new Set([i]),now).error,'occupied');
 const put=planAction(w,mine.next,'a',ENTRY,place,no,now);
 assert.equal(put.next.bag.s,5);assert.equal(put.next.amount,1);
 applyDelta(w,put.delta);assert.equal(w.cells[i][1],'a');
 assert.equal(planAction(w,mine.next,'b',ENTRY,place,no,now).error,'changed');
 const remove={i,kind:'take',before:'s'};
 assert.equal(planAction(w,mine.next,'b',ENTRY,remove,no,now).error,'owned');
 const take=planAction(w,put.next,'a',ENTRY,remove,no,now);applyDelta(w,take.delta);
 assert.equal(take.next.amount,0);assert.equal(take.next.bag.s,6);assert(!w.cells[i]);
 tidyDug(w.dug,now+renew);assert(activeNode(terrain(START_MINE),w.dug,now+renew));
});
test('dug tunnels persist and the two floors never overlap. Materials, height, public spaces and distance are enforced',()=>{
 const w=emptyWorld(),pack=emptyPack(),wall=point(99,167,1),cell=point(100,168,1);
 const act=m=>planAction(w,pack,'a',cell,m,no,100);
 const result=act({kind:'mine',i:wall});applyDelta(w,result.delta);
 tidyDug(w.dug,1e9);assert.equal(w.dug[wall],1);
 assert(canBuild(terrain(wall),w.dug));assert(walkable(terrain(wall),w.cells,w.dug));
 assert.equal(act({i:wall-PLANE,kind:'mine'}).error,'far');
 assert.equal(act({i:cell,kind:'put',before:'',material:'p'}).error,'path');
 assert.equal(act({i:wall,kind:'put',before:'',material:'oops'}).error,'tool');
 for(const x of kit)assert(validStack('p'+x.key));
 assert(!validStack('fpp')&&!validStack('p'.repeat(8)));
});