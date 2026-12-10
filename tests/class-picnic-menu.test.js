import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {freshState,sanitizeState} from '../adventure-model.js';
import {checkoutCart,quoteCart} from '../adventure-cart-model.js';
import {RECIPES,eatFood} from '../adventure-food-model.js';
import {CLASS_MEALS,drawClassRewards} from '../data/guided-rewards.js';
import {CLASS_ART} from '../data/guided-prize-art.js';
import {ZONE_SHOPS} from '../data/zone-shops.js';
import {rewardLabel} from '../guided-reward-view.js';
const gifts=JSON.parse(fs.readFileSync(new URL('../data/island-gift-catalog.json',import.meta.url)));
const shop=Object.entries(RECIPES).filter(([id])=>id.startsWith('picnic-'));
const awards=CLASS_MEALS.filter(i=>/^class(Garden|Sky|Harbor)Picnic$/.test(i.atlas));
test('six menu dishes go to their own store, checkout once, survive reload and can be given',()=>{
 assert.equal(shop.length,6);const regionCounts={};
 for(const [id,food] of shop){const shops=ZONE_SHOPS.filter(s=>s.products.some(p=>p.kind==='meal'&&p.id===id));
  assert.equal(shops.length,1);const place=shops[0].id;regionCounts[place]=(regionCounts[place]||0)+1;
  const item={id,kind:'meal',quantity:2},s=freshState();s.stars=200;s.expedition.level=100;s.expedition.hp=1;s.life.nutrition.energy=1;
  assert(!quoteCart(s,'region-port',[item]).ok);assert(quoteCart(s,place,[item]).ok);assert.equal(s.stars,200);
  assert(checkoutCart(s,place,[item]).ok);assert.equal(s.stars,200-food.price*2);assert.equal(s.life.nutrition.meals[id],2);
  const reloaded=sanitizeState(s);assert.equal(eatFood(reloaded,id,{cooked:true}),food.energy);
  assert.equal(reloaded.life.nutrition.meals[id],1);assert.equal(reloaded.expedition.hp,1+food.hp);
  assert(gifts.some(g=>g.id===id&&g.kind==='meal'&&!g.protected));
 }assert.deepEqual(regionCounts,{'region-sand':3,'region-shell':3});
});
test('each new classroom dish is drawn on completion, never sold, and has a readable dual-value receipt',t=>{
 assert.equal(awards.length,18);
 for(const meal of awards){const n=CLASS_MEALS.indexOf(meal);const mock=t.mock.method(Math,'random',()=>(n+.5)/CLASS_MEALS.length);
  assert.deepEqual(drawClassRewards(false).map(i=>i.id),[meal.id]);assert.equal(drawClassRewards(true)[0].id,meal.id);
  mock.mock.restore();assert(!ZONE_SHOPS.some(s=>s.products.some(p=>p.id===meal.id)));
  assert(!gifts.some(g=>g.id===meal.id));assert.equal(rewardLabel({id:meal.id,kind:'meal',name:meal.name,energy:meal.energy}), '完成獎：'+meal.name+'（體力 +'+meal.energy+'、生命 +'+meal.hp+'）');
 }
 assert.equal(new Set([...shop.map(([,x])=>x),...awards].map(x=>x.atlas+'/'+x.art)).size,24);
 for(const item of [...shop.map(([,x])=>x),...awards]){assert(CLASS_ART[item.atlas].cells[item.art].w>=120);assert(item.description.length>8);}
});
