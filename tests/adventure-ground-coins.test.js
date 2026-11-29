import test from 'node:test';
import assert from 'node:assert/strict';
import {coinDay,dailyGroundCoins,collectGroundCoin} from '../adventure-ground-coins.js';
import {freshState,sanitizeState} from '../adventure-model.js';
import {retainTurnsInStableBuild} from '../home-turn-compat.js';
import {districtLayout} from '../data/neighborhood-landmarks.js';
import {laneContains} from '../adventure-district-paths.js';
import {islandWalkable} from '../adventure-exploration-model.js';
test('five reachable points across the whole island, repeatable by account and Taipei date',()=>{
 for(let d=20000;d<20100;d++){
  const a=dailyGroundCoins('demo-a',d);assert.equal(a.length,5);assert.equal(new Set(a.map(c=>c.scene+','+c.x+','+c.y)).size,5);
  assert.equal(new Set(a.map(c=>c.scene.split('/')[0])).size,4);
  assert.deepEqual(a,dailyGroundCoins('demo-a',d));assert.notDeepEqual(a,dailyGroundCoins('demo-b',d));
  for(const c of a){const [kind,id]=c.scene.split('/');if(kind==='map')assert(islandWalkable(c.x,c.y));
   else if(kind==='home')assert(c.x>=38&&c.x<=66&&c.y>=74&&c.y<=94);
   else assert(laneContains(districtLayout(id),c,kind==='community'));}
 }
});
test('save both the coin and receipt together; no repeat across refresh, stable switch or midnight',()=>{
 const now=Date.parse('2026-11-29T23:59:59+08:00'),day=coinDay(now),a=dailyGroundCoins('demo-a',day);
 let state=freshState();const initial=state.stars;
 assert.equal(collectGroundCoin(state,a[0],now,()=>false),false);assert.equal(state.stars,initial);assert(!state.groundCoins);
 for(const c of a){assert(collectGroundCoin(state,c,now,()=>true));state=sanitizeState(JSON.parse(JSON.stringify(state)));assert(!collectGroundCoin(state,c,now,()=>true));}
 assert.equal(state.stars,initial+5);assert.equal(state.groundCoins.mask,31);
 let saved;const student={state,save:s=>{saved=s;return true;}};retainTurnsInStableBuild(student);student.save({stars:initial+5});assert.deepEqual(saved.groundCoins,state.groundCoins);
 assert(!collectGroundCoin(state,a[0],now+1000,()=>true));assert.equal(coinDay(now+1000),day+1);
 assert(collectGroundCoin(state,dailyGroundCoins('demo-a',day+1)[0],now+1000,()=>true));
 assert(!collectGroundCoin(state,a[1],now,()=>true));
});
