import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_ENERGY, RAW_FOOD, RECIPES} from '../adventure-food-model.js';
import {CLASS_MEALS} from '../data/guided-rewards.js';
import {SHOP_FOODS} from '../data/zone-shop-foods.js';
import {LESSON_RECIPES} from '../data/lesson-harvest-foods.js';

const cooked = Object.values(RECIPES).filter(food => !food.buyOnly && !food.rewardOnly);
const raw = Object.values(RAW_FOOD);
const shop = Object.values(SHOP_FOODS);

test('all 128 portions have their own explicit positive energy and HP values in the food catalog', () => {
  assert.deepEqual([raw.length, cooked.length, shop.length, CLASS_MEALS.length], [13,16,33,66]);
  const groups = [...raw, ...cooked, ...shop, ...CLASS_MEALS];
  assert.equal(new Set(groups).size, 128);
  assert.deepEqual(new Set(groups), new Set([...raw, ...Object.values(RECIPES)]));
  for (const food of groups) {
    for (const stat of ['energy','hp']) {
      assert.ok(Object.hasOwn(food,stat) && Number.isSafeInteger(food[stat]) && food[stat]>0, food.name+' '+stat);
    }
    assert.ok(food.energy <= MAX_ENERGY,food.name);
  }
  for (const reward of CLASS_MEALS) assert.equal(RECIPES[reward.id],reward);
  for (const [id,meal] of Object.entries(SHOP_FOODS)) assert.equal(RECIPES[id],meal);
});

test('raw harvests, homemade staples and restorative dishes serve different needs', () => {
  for (const food of raw) assert.ok(food.energy <= 10 && food.hp <= 8,food.name);
  assert.ok(Math.min(...cooked.map(food=>food.hp)) > Math.max(...raw.map(food=>food.hp)));
  const rice = LESSON_RECIPES['lesson-cabbage-rice'];
  const soup = LESSON_RECIPES['lesson-spinach-soup'];
  assert.ok(rice.energy > soup.energy && rice.hp < soup.hp);
  assert.ok(RAW_FOOD.corn.energy > RAW_FOOD.lettuce.energy && RAW_FOOD.corn.hp < RAW_FOOD.lettuce.hp);
  assert.deepEqual([rice.energy,rice.hp,soup.energy,soup.hp],[40,15,35,38]);
});

test('paying more never buys lower values on both stats, and the 8-coin meals offer a choice', () => {
  assert.deepEqual([...new Set(shop.map(food=>food.price))].sort((a,b)=>a-b),[8,10,12,14,16]);
  for (const cheaper of shop) for (const dearer of shop) {
    if (cheaper.price < dearer.price) {
      assert.ok(dearer.energy > cheaper.energy || dearer.hp > cheaper.hp, cheaper.name+' / '+dearer.name);
    }
  }
  const rice = SHOP_FOODS['collection-sand-1'], yam = SHOP_FOODS['collection-sand-2'];
  assert.ok(rice.price === yam.price && yam.energy > rice.energy && rice.hp > yam.hp);
  const picnic = SHOP_FOODS['collection-sand-12'];
  assert.deepEqual([picnic.price,picnic.energy,picnic.hp],[16,95,60]);
});

test('all classroom treats have substantial dual recovery and remain earned rewards', () => {
  assert.ok(new Set(CLASS_MEALS.map(food => food.hp)).size > 10);
  for (const food of CLASS_MEALS) {
    assert.ok(food.rewardOnly && food.giftOnly && food.price === 0,food.name);
    assert.ok(food.energy >= 70 && food.hp >= 44,food.name);
  }
  const tart = RECIPES['classmeal-apple-rose-tart'];
  assert.deepEqual([tart.energy,tart.hp],[100,80]);
});
