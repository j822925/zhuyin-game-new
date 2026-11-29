import test from 'node:test';
import assert from 'node:assert/strict';
import {communityStreets} from '../data/community-streets.js';
import {residentHomeFloors} from '../data/resident-home-floors.js';
import {onHomeFloor,homeRoute,crossesHomeDoor,homeConversationRoute} from '../adventure-resident-floor.js';
import {roamingHeight} from '../adventure-roaming-depth.js';
import {laneContains,followLaneEdge} from '../adventure-district-paths.js';
import {districtLayout} from '../data/neighborhood-landmarks.js';

const point = ([x,y]) => ({x,y});
const homes = Object.values(communityStreets).flatMap(s => s.homes);

test('all twenty painted floors are connected, keep furniture solid and separate entry from exit', () => {
  assert.equal(homes.length, 20);
  assert.equal(Object.keys(residentHomeFloors).length, homes.length);
  for (const home of homes) {
    const room = residentHomeFloors[home.art], spawn = point(room.spawn), door = point(room.door);
    assert(onHomeFloor(room,spawn) && onHomeFloor(room,door), home.name);
    assert(!onHomeFloor(room,{x:50,y:40}));
    assert(!onHomeFloor(room,{x:15,y:99}));
    assert(!crossesHomeDoor(room,spawn,{...spawn,y:spawn.y+.2}));
    assert(crossesHomeDoor(room,{...door,y:door.y-2},door));
    assert(!crossesHomeDoor(room,door,{...door,y:door.y-.1}));
    let cells=0;
    for(let y=51;y<99;y+=2)for(let x=3;x<99;x+=2) {
      const target={x,y};
      if(!onHomeFloor(room,target))continue;
      cells++;
      assert(homeRoute(room,spawn,target).length,home.name+' unreachable '+x+','+y);
    }
    assert(cells*4/100>14,home.name+' lost access to its foreground');
    for(const p of [[43,86],[57,85],[52,79]]) assert(onHomeFloor(room,point(p)),home.name+' coin');
  }
});

test('hosts stay on actual floor throughout patrol and can talk side by side at any stop',()=>{
  for (const home of homes) {
    const room=residentHomeFloors[home.art],spawn=point(room.spawn);
    for(let i=1;i<room.patrol.length;i++){
      const [ax,ay]=room.patrol[i-1],[bx,by]=room.patrol[i];
      for(let t=0;t<=1;t+=.05){
        const host={x:ax+(bx-ax)*t,y:ay+(by-ay)*t};
        assert(onHomeFloor(room,host),home.name+' patrol');
        const route=homeConversationRoute(room,spawn,host);
        assert(route.length,home.name+' conversation');
        assert(Math.abs(route.at(-1).x-host.x)>10,home.name+' separation');
      }
    }
    const body=y=>roamingHeight('home',home.art,y);
    const leg=room.tableFoot-room.tabletop;
    assert(body(room.tableFoot)>leg*1.3&&body(room.tableFoot)<leg*1.5,home.name);
    assert(body(95)>body(80)&&body(80)>body(65),home.name);
  }
});

test('a tap route past the baskets and table corners stays on the floor for its entire movement',()=>{
  for(const [art,from,to] of [
    ['bud-1',[89,94],[43,74]],['stone-1',[19,94],[45,67]],
    ['sand-0',[19,94],[36,69]],['sail-0',[74,94],[58,73]],['shell-1',[84,94],[57,66]]
  ]){
    const room=residentHomeFloors['assets/resident-homes/'+art+'.webp'];
    let a=point(from);
    const path=homeRoute(room,a,point(to));
    assert(path.length);
    for(const b of path){
      for(let i=0;i<=500;i++)assert(onHomeFloor(room,{x:a.x+(b.x-a.x)*i/500,y:a.y+(b.y-a.y)*i/500}),art);
      a=b;
    }
  }
});

test('wide foreground roads allow gentle steering and keep narrow stairs and roofs protected',()=>{
  const wide=districtLayout('bridge');
  assert(laneContains(wide,{x:58.1,y:84},true));
  assert(!laneContains(wide,{x:47,y:84},true));
  const garden=districtLayout('bud');
  assert(!laneContains(garden,{x:80,y:28},true));
  for(const id of Object.keys(communityStreets)){
    const layout=districtLayout(id);
    for(const line of layout.streets)for(const coords of line){
      const from=point(coords),to={x:from.x+.3,y:from.y+.4};
      const p=followLaneEdge(layout,from,to,true);
      assert(laneContains(layout,p,true),id);
      assert(Math.hypot((p.x-from.x)*1.5,p.y-from.y)<=.62,id);
    }
  }
  const cliff=districtLayout('watch'),from={x:11.3,y:60.8};
  const glide=followLaneEdge(cliff,from,{x:11.3,y:60.55},false);
  assert(laneContains(cliff,glide)&&glide.y<from.y);
});
