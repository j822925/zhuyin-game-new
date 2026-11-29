import {findPath,clearSegment} from '../adventure-model.js';
import {laneContains,laneRoute} from '../adventure-district-paths.js';
import {battleStageLayout} from '../adventure-battle-layout.js';
import {streetActorLayer} from '../adventure-neighborhood.js';
import {ISLAND_WORLD,ISLAND_ROUTES,DESTINATIONS,islandWalkable} from '../adventure-exploration-model.js';
import {islandMapPoint} from '../data/island-map-space.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {AREA_EXITS,createExitProximity} from '../adventure-exits.js';
import {ZONES} from '../data/adventure-zones.js';
import {neighborhoods,neighborhoodArt,regionalBattleArt} from '../data/island-neighborhoods.js';
import {districtLayout} from '../data/neighborhood-landmarks.js';
import {fieldWalkable,fieldPoint} from '../adventure-expedition-field.js';

test('each expedition has a unique community, resident and three distinct landscapes',()=>{
 const names=new Set(),residents=new Set(),sources=new Set();
 for(const {id} of ZONES){
  const {name,sprite,lines}=neighborhoods[id];
  names.add(name);residents.add(sprite);assert.equal(lines.length,2);
  assert(existsSync(new URL('../assets/neighborhoods/resident-'+sprite+'.webp',import.meta.url)));
  for(const src of [neighborhoodArt(id),neighborhoodArt(id,true),regionalBattleArt(id)]){
   const data=readFileSync(new URL('../'+src,import.meta.url));
   assert.equal(data.toString('ascii',8,12),'WEBP');sources.add(data.toString('base64',0,1024));
  }
 }
 assert.equal(names.size,10);assert.equal(residents.size,10);assert.equal(sources.size,30);
});

test('every shop, guardian clearing and residential gate has a reachable approach',()=>{
 for(const {id} of ZONES){
  const layout=districtLayout(id);
  for(const [x,y] of [layout.shop,layout.boss,layout.gate,layout.entry]){
   const p=fieldPoint(id,{x,y});
   assert(fieldWalkable(id,p));assert(Math.hypot(x-p.x,y-p.y)<3.5,id);
  }
  assert(fieldWalkable(id,{x:layout.gateApproach[0],y:layout.gateApproach[1]}));
 }
});


test('open passages are reachable, shops stay solid and all painted routes connect',()=>{
 for(const d of DESTINATIONS){
  assert(islandWalkable(d.entry.x,d.entry.y),d.id);
  if(d.threshold)assert(islandWalkable(d.threshold.x,d.threshold.y),d.id);
  else if(d.id!=='harbor')assert(!islandWalkable(d.x,d.y),d.id);
 }
 for(const line of ISLAND_ROUTES)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/6);
  for(let j=0;j<=steps;j++)assert(islandWalkable(a.x+(b.x-a.x)*j/steps,a.y+(b.y-a.y)*j/steps));
 }
});
test('sandcastle lanes and dry beach stay open while painted obstacles stay solid',()=>{
 const feet=(x,y)=>{const p=islandMapPoint(x,y);return islandWalkable(p.x,p.y);};
 for(const [x,y] of [[696,625],[941,707],[980,711],[737,416],[536,554],[567,564],[582,569]])assert(feet(x,y),[x,y].join(','));
 // Sand towers, trees, flowers, lighthouse and shop roofs, and the house beyond the bridge.
 for(const [x,y] of [[719,620],[828,625],[917,580],[974,635],[843,699],[647,527],[640,727],[677,383],[927,430],[853,310],[1070,114],[1490,54],[974,743]])assert(!feet(x,y),[x,y].join(','));
});
test('the open beach, its narrow southern tip and island meadows connect to the main walking area',()=>{
 const start=islandMapPoint(932,713);
 for(const [x,y] of [[1009,708],[897,763],[890,702],[883,127],[1042,576],[751,805]]){
  const target=islandMapPoint(x,y);
  const path=findPath(start,target,islandWalkable,ISLAND_WORLD);
  assert(path?.length,'unreachable ground at '+[x,y]);
  assert.deepEqual(path.at(-1),target);
  let from=start;
  for(const to of path){assert(clearSegment(from,to,islandWalkable));from=to;}
 }
 // Cross the beach around the rock, inland of the breaking waves.
 const west=islandMapPoint(968,704),east=islandMapPoint(982,704);
 assert(!clearSegment(west,east,islandWalkable));
 assert(findPath(west,east,islandWalkable,ISLAND_WORLD)?.length>1);
 for(const [x,y] of [[884,723],[908,736],[890,747],[975,704],[1005,717],[975,740],[913,757],[887,84],[607,200],[851,150],[900,578],[1028,550]]){
  const p=islandMapPoint(x,y);
  assert(!islandWalkable(p.x,p.y),'walkable obstacle at '+[x,y]);
 }
});
test('ground navigation reaches every resident and shop',()=>{
 const point=([x,y])=>({x,y});
 for(const {id} of ZONES){
  const l=districtLayout(id);
  for(const [a,b,village] of [[l.spawn,l.shop,false],[l.spawn,l.boss,false],[l.spawn,l.gate,false],[l.villageSpawn,l.resident,true]]){
   const path=laneRoute(l,point(a),point(b),village);assert(path.length,id);
   assert(path.every(p=>laneContains(l,p,village)),id);
  }
 }
});
test('regional sparring keeps the far enemy and near hero above the answer panel',()=>{
 for(const [w,h] of [[1024,768],[768,1024],[844,390]]){
  const {foe,player}=battleStageLayout(w,h,h*.54,h*.12);
  assert(foe.x+foe.width<player.x-player.width/2);
  assert(foe.y>=h*.12&&foe.y+foe.height<player.y&&player.y<h*.54);
 }
});

test('a tall question leaves two separate fighter positions outside the card and HUD',()=>{
 for(const [w,h,left,right,top,hud] of [[1024,768,344,680,150,136],[768,1024,216,552,390,136],[667,375,323,659,79,86],[390,844,27,363,230,108]]){
  const {foe,player}=battleStageLayout(w,h,top,hud,{left,right});
  const heroLeft=player.x-player.width/2,heroTop=player.y-player.height;
  assert(foe.y>=hud&&heroTop>=hud&&foe.x+foe.width<=heroLeft);
  assert(foe.x+foe.width<=left||foe.y+foe.height<=top);
  assert(heroLeft>=right||heroLeft+player.width<=left||player.y<=top);
  assert(foe.height>=54&&player.height>=54);
 }
});

test('Lighthouse Street connects both upper stairways behind the red roofs to the quay',()=>{
 const port=districtLayout('port'),start={x:53,y:88};
 for(const [x,y] of [[58.8,42],[41,13.3],[68.6,25.3]]){
  const route=laneRoute(port,start,{x,y},true);
  assert(route.length>2);assert.deepEqual(route.at(-1),{x,y});
  for(const [i,p] of route.entries()){
   const from=route[i-1]||p;
   for(let k=0;k<=10;k++)assert(laneContains(port,{x:from.x+(p.x-from.x)*k/10,y:from.y+(p.y-from.y)*k/10},true));
  }
 }
 for(const [x,y] of [[45,53],[61,62],[48,28],[80,39],[33,90]])assert(!laneContains(port,{x,y},true));
 assert(streetActorLayer('port',58.8,42)<45);
 assert(streetActorLayer('port',53,88)>45);
 assert(streetActorLayer('bud',53,78)>streetActorLayer('bud',53,25));
});

test('walking into a district opens it once, with a separate landing on return',()=>{
 for(const d of DESTINATIONS){
  const exit=AREA_EXITS.island.find(e=>e.id===d.id);
  if(!d.zone){assert.equal(exit.interaction,'offer');continue;}
  const tracker=createExitProximity();
  tracker.reset('island',d.entry);
  assert.equal(tracker.poll('island',d.entry),null,d.id);
  assert.equal(tracker.poll('island',d.threshold)?.id,d.id);
  assert.equal(tracker.poll('island',d.threshold),null,d.id);
 }
});

test('the surveyed back lanes pass behind a painted house in every community and avoid the surrounding obstacles',()=>{
 const checks={
  bud:[[64.28,24.17],[50,73],[[17,45],[65,80]]],
  stone:[[34.64,45.67],[36,74],[[19,41],[80,55]]],
  sand:[[60.31,21.67],[42,86],[[21,58],[77,74]]],
  sail:[[22.58,39.38],[48,73],[[19,65],[68,82]]],
  shell:[[69.89,34.17],[27,84],[[49,69],[13,42]]],
  whale:[[20.64,51.25],[24,84],[[67,19],[89,86]]],
  watch:[[61.39,73.58],[39,89],[[61,62],[48,79]]],
  bridge:[[82.33,69.83],[56,82],[[36,79],[93,89]]],
  deep:[[26.25,45.13],[39,81],[[62,78],[41,67]]]
 };
 for(const [id,[rear,front,solid]] of Object.entries(checks)){
   const layout=districtLayout(id),[x,y]=rear;
   const route=laneRoute(layout,{x:front[0],y:front[1]},{x,y},true);
   assert.deepEqual(route.at(-1),{x,y},id);assert(streetActorLayer(id,...rear)<streetActorLayer(id,...front),id);
   for(const [x,y]of solid)assert.equal(laneContains(layout,{x,y},true),false,id+' '+x+','+y);
 }
});
