import test from 'node:test';
import assert from 'node:assert/strict';
import {walkingGround,roamingHeight,stairPace,ladderVelocityX} from '../adventure-roaming-depth.js';
import {roamingStairs} from '../data/roaming-stairs.js';
import {communityStreets} from '../data/community-streets.js';
import {districtLayout} from '../data/neighborhood-landmarks.js';
import {laneContains} from '../adventure-district-paths.js';
import {ISLAND_WORLD,islandWalkable} from '../adventure-exploration-model.js';

const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
const onFlight=(f,t)=>[f.x+f.dx*t,f.y+f.dy*t];
const sites=[['island',null,roamingStairs.island],...['field','community'].flatMap(area=>
  Object.entries(roamingStairs[area]).map(([id,flights])=>[area,id,flights]))];

test('player and resident size varies continuously with painting depth, including the usable floor of a home',()=>{
  for(const id of Object.keys(communityStreets))for(const area of ['island','field','community','home']){
    const far=area==='home'?74:10,near=area==='home'?94:95;
    const small=roamingHeight(area,id,far),large=roamingHeight(area,id,near);
    assert(small>0&&large>small);
    if(area==='home')close(small/large,.9);
    let previous=small;
    for(let y=far;y<=near;y+=.25){
      const a=walkingGround(area,id,30,y,true),b=walkingGround(area,id,68,y,false);
      close(a.height,b.height);assert(a.height>=previous&&a.height-previous<.025);
      previous=a.height;
    }
  }
  close(roamingHeight('island',null,5)/roamingHeight('island',null,86),.8);
});

test('all surveyed treads are reachable and a stopped figure plants its sole on that tread',()=>{
  for(const [area,id,flights] of sites)for(const f of flights)for(const [i,t] of f.stops.entries()){
    const [x,y]=onFlight(f,t);
    const open=area==='island'?islandWalkable(x*ISLAND_WORLD.width/100,y*ISLAND_WORLD.height/100)
      :laneContains(districtLayout(id),{x,y},area==='community');
    assert(open,[area,id,i,x,y].join('/'));
    const sole=walkingGround(area,id,x,y,false);
    close(sole.x,x);close(sole.y,y);
    if(i+1<f.stops.length){
      const between=onFlight(f,t+(f.stops[i+1]-t)*.22);
      const resting=walkingGround(area,id,...between,false);
      close(resting.y,y);close(resting.x,x);
    }
  }
});

test('rung spacing controls gait going up and down, keeping sideways and level travel free',()=>{
  const ladder=roamingStairs.community.bud.at(-1);
  let previous=Infinity;
  for(let i=1;i<400;i++){
    const [x,y]=onFlight(ladder,i/400);
    const up=walkingGround('community','bud',x,y,true,1,-8);
    const down=walkingGround('community','bud',x,y,true,-1,8);
    close(up.y,down.y);close(up.x,down.x);
    assert(up.y<=previous+1e-10&&Number.isFinite(up.stride));previous=up.y;
    const speed=stairPace('community','bud',x,y,0,-22);
    assert(speed>0&&speed<1);close(speed,stairPace('community','bud',x,y,0,22));
    close(stairPace('community','bud',x,y,10,10*ladder.slope),1);
    close(ladderVelocityX('community','bud',x,y,0,-22),-22*ladder.dx/ladder.dy);
    close(ladderVelocityX('community','bud',x,y,16,0),16);assert(up.onLadder&&down.onLadder);
  }
  assert.deepEqual(walkingGround('home','bud',50,80,false),{x:50,y:80,height:roamingHeight('home','bud',80)});
  close(stairPace('community','bud',50,73,0,22),1);
});
