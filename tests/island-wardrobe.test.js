import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {islandWardrobe, residentRole, outfitAsset} from '../data/island-wardrobe.js';
import {companionReady,companionById,companionStatus,unlockCompanion,selectCompanion} from '../adventure-companions-model.js';
import {freshState,sanitizeState,defaultOutfit,equippedOutfit,equipOutfit} from '../adventure-model.js';
import {checkoutCart} from '../adventure-cart-model.js';
import {identityPortrait} from '../adventure-player-profile.js';
import {communityStreets} from '../data/community-streets.js';
import {neighborhoods} from '../data/island-neighborhoods.js';
import {ZONE_SHOPS} from '../data/zone-shops.js';
import {SHOP_ROOMS} from '../data/adventure-shop-rooms.js';
import {sheetColumn} from '../adventure-island-walk-sheet.js';
const installed=url=>existsSync(new URL('../'+url,import.meta.url));
test('67 original roles and 134 permanent costumes can be worn after buying once and reloading',()=>{
  assert.equal(islandWardrobe.length,67);
  assert.equal(new Set(islandWardrobe.flatMap(r=>r.outfits.map(o=>o.id))).size,134);
  for(const role of islandWardrobe){
    const s=freshState(),cards=[role.id];s.stars=1000;s.world.shops.push('clothes');
    assert(companionReady(companionById(role.id)));assert(installed(identityPortrait(role.id).image));
    if(role.id!=='rabbit'){
      assert.equal(companionStatus(s,role.id,[]),'card-needed');
      assert(unlockCompanion(s,role.id,cards));assert(!unlockCompanion(s,role.id,cards));assert(role.price>=100);
    }
    assert(selectCompanion(s,role.id,cards));assert.equal(equippedOutfit(s),defaultOutfit(role.id));
    assert(installed(outfitAsset(role.id,'base')));
    let price=role.price;
    for(const [i,look] of role.outfits.entries()){
      assert(look.price>=50&&look.price<=250);price+=look.price;
      const lines=[{kind:'clothes',id:look.id,quantity:1}];
      assert(checkoutCart(s,'clothes',lines).ok);assert(!checkoutCart(s,'clothes',lines).ok);
      assert(equipOutfit(s,look.id));const reload=sanitizeState(s);
      assert.equal(equippedOutfit(reload),look.id);assert.equal(reload.stars,1000-price);
      const kind=i?'b':'a';assert(installed(outfitAsset(role.id,kind)));assert(installed(outfitAsset(role.id,kind+'-card')));
    }
  }
});
test('resident costumes only exist for hosts and companions already placed on the island',()=>{
  const expected=new Set(['fox',...ZONE_SHOPS.map(s=>s.ownerId),...Object.values(SHOP_ROOMS).map(s=>islandWardrobe.find(r=>r.name===s.owner).id)]);
  const keys=[...Object.values(neighborhoods).map(n=>n.sprite),...Object.values(communityStreets).flatMap(s=>s.homes.map(h=>h.sprite))];
  for(const key of keys)if(key!=='rose-knight'){assert(residentRole(key),key);expected.add(residentRole(key).id);}
  for(const role of islandWardrobe)assert.equal(installed(outfitAsset(role.id,'resident')),expected.has(role.id));
  const phases=Array.from({length:8},(_,i)=>sheetColumn(true,(i+.5)*Math.PI/4));
  assert.deepEqual(phases,[0,1,2,3,4,5,6,7]);
});
