import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {cleanPlaceIds,travelPlaces,travelPlace,visitedPlaces,rememberPlace} from '../adventure-visited-places.js';
import {DESTINATIONS} from '../adventure-exploration-model.js';
import {mergeFarmProgress} from '../farm-learning-bridge.js';
import {islandSnapshot} from '../island-visits-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {communityStreets} from '../data/community-streets.js';

const ids=s=>visitedPlaces(s).map(x=>x.id);

test('fresh players only see the real start, and an unlocked door alone does not reveal the interior',()=>{
  const state=freshState();
  state.groveUnlocked=true;state.life.farmUnlocked=true;state.life.pondUnlocked=true;state.world.shops.push('clothes');
  assert.deepEqual(ids(state),['forest']);
  rememberPlace(state,'room');rememberPlace(state,'shop:clothes');rememberPlace(state,'farm');
  assert.deepEqual(new Set(ids(state)),new Set(['forest','room','shop:clothes','farm']));
  state.world.shops=[];state.life.farmUnlocked=false;
  assert.deepEqual(ids(state),['forest','room']);
});

test('all ten fields, communities, houses and regional shops have distinct valid routes',()=>{
  for(const z of ZONES){
    assert(DESTINATIONS.find(d=>d.zone===z.id)?.entry);
    for(const id of ['field:'+z.id,'community:'+z.id,'shop:region-'+z.id]){
      assert.equal(travelPlace(id).zone,z.id);
    }
    for(const [i,house] of communityStreets[z.id].homes.entries()){
      const p=travelPlace('home:'+z.id+':'+i);
      assert.equal(p.name,house.name);assert.equal(p.house,i);assert.equal(p.zone,z.id);
    }
  }
  assert.equal(travelPlaces.size,64);
});

test('safe, private discovery survives saving and the farming lesson or gift integration',()=>{
  const state=freshState(),other=freshState();
  assert(rememberPlace(state,'peer:123456:kitchen'));assert(!rememberPlace(state,'peer:123456:kitchen'));
  rememberPlace(state,'home:port:1');rememberPlace(state,'shop:region-port');rememberPlace(state,'community:port');
  const saved=sanitizeState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(saved.world.places,state.world.places);
  assert.deepEqual(mergeFarmProgress(state,saved).world,state.world);
  assert(!ids(other).includes('home:port:1'));assert(!JSON.stringify(islandSnapshot(saved)).includes('123456'));
  assert.deepEqual(cleanPlaceIds([null,{},'peer:123456:not-a-room','peer:invalid:room','peer:1234567:room','home:port:25','room','room','chapter-secret']),['room']);
});

test('older saves restore only provable visits, including fishing and bathroom usage',()=>{
  const state=freshState();state.world.visited=true;state.groveUnlocked=true;
  state.life.pondUnlocked=true;state.life.farmUnlocked=true;
  state.life.fishFound[Object.keys(state.life.fishFound)[0]]=1;
  state.homeRest.toilet.count=1;
  state.expedition.cards.port={};
  assert.deepEqual(new Set(ids(state)),new Set(['forest','island','grove','pond','room','bedroom','bathroom','field:port']));
  assert(!ids(state).includes('community:port'));assert(!ids(state).includes('farm'));
  assert(visitedPlaces(state,{items:[{}]}).some(p=>p.id==='gallery'));
});
