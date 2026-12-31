import test from 'node:test';
import assert from 'node:assert/strict';
import {findPath} from '../adventure-model.js';
import {ISLAND_ENTRY,ISLAND_WORLD,DESTINATIONS,islandWalkable} from '../adventure-exploration-model.js';
import {islandMapPoint} from '../data/island-map-space.js';
import {SHIP_STOP,createExitProximity} from '../adventure-exits.js';
import {hitsPierArt} from '../adventure-exploration-ui.js';
import {installHarbor} from '../harbor-entry.js';
import {HARBOR_ZONES} from '../harbor-model.js';
import {missionBook} from '../harbor-quests.js';
import {neighborhoods} from '../data/island-neighborhoods.js';
import {communityStreets} from '../data/community-streets.js';

const landing=DESTINATIONS.find(d=>d.kind==='visits').entry;
test('the painted boat and jetty lead to a reachable boarding point, clear of the lighthouse',()=>{
 for(const point of [[442,885],[510,842],[500,878]])assert(hitsPierArt(islandMapPoint(...point)));
 for(const point of [[643,772],[345,842],[540,558]])assert(!hitsPierArt(islandMapPoint(...point)));
 for(const start of [ISLAND_ENTRY,landing]){
  const path=findPath(start,SHIP_STOP,islandWalkable,ISLAND_WORLD);
  assert(path?.length);
  const foot=path.at(-1);
  assert(Math.hypot(foot.x-SHIP_STOP.x,foot.y-SHIP_STOP.y)<=SHIP_STOP.radius);
 }
});
test('only offer the pilot voyage at the ship, once per approach, leaving ordinary visits alone',()=>{
 const main=createExitProximity(true),ordinary=createExitProximity();
 for(const route of [main,ordinary])route.reset('island',ISLAND_ENTRY);
 assert.equal(ordinary.poll('island',landing)?.id,'harbor');
 assert.equal(main.poll('island',landing),null);
 assert.equal(main.poll('island',SHIP_STOP,true),null);
 assert.equal(main.poll('island',SHIP_STOP)?.id,'harbor');
 assert.equal(main.poll('island',SHIP_STOP),null);
 main.poll('island',landing);
 assert.equal(main.poll('island',SHIP_STOP)?.id,'harbor');
});
test('no floating launcher at install and only studio access enables residents',()=>{
 try{
  installHarbor({access:{play:false,studio:false}});
  assert.equal(globalThis.IslandHarbor,undefined);
  installHarbor({access:{play:true,studio:false}});
  assert(!globalThis.IslandHarbor.canVisit('bud'));
  delete globalThis.IslandHarbor;
  installHarbor({access:{play:false,studio:true}});
  const harbor=globalThis.IslandHarbor;
  assert(!harbor.open&&!harbor.canVisit('island'));
  assert.equal(HARBOR_ZONES.length,10);
  for(const id of HARBOR_ZONES){
   assert(harbor.canVisit(id)&&neighborhoods[id].resident);
   assert(communityStreets[id].homes.some(h=>h.host&&h.sprite));
  }
 }finally{delete globalThis.IslandHarbor;}
});
test('passport reflects original progress and cannot launch other districts',()=>{
 const node=tag=>({tag,dataset:{},children:[],setAttribute(){},append(...children){this.children.push(...children);}});
 const body=node('section'),done=['bud','sail'];
 globalThis.document={createElement:node};
 try{
  missionBook({page(){},done:()=>done,body},{zone:'bud'});
  const cards=body.children.at(-1).children;
  assert.deepEqual(cards.map(card=>card.dataset.zone),[...HARBOR_ZONES]);
  assert.deepEqual(cards.filter(c=>c.dataset.earned==='true').map(c=>c.dataset.zone),done);
  assert(cards.every(card=>card.tag==='div'&&!card.onclick));
 }finally{delete globalThis.document;}
});
