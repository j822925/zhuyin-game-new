import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {freshState,sanitizeState,findPath} from '../adventure-model.js';
import {freshChapter,currentChapter,withChapterProgress,cleanChapter,beginChallenge,eatChapterFood,mailbox,QUESTS,nextFogHint,chapterEvent} from '../adventure-chapter-model.js';
import {drinkCount,setDrinkCount,buyDrink,drinks,drinkAtShop,stallFoot,stallArt,stallHit,clearOfCounter,insideShape} from '../adventure-baisha-drinks.js';
import {rebaseChapter} from '../adventure-chapter-sync.js';
import {plazaStory} from '../data/baisha-plaza-story.js';
import {POST_HOME,POST_LETTERS,createPost} from '../adventure-chapter-post.js';
import {islandWalkable,ISLAND_WORLD,DESTINATIONS} from '../adventure-exploration-model.js';
import {makeTerrain,places} from '../adventure-shore-terrain.js';
import {startingFoot,missionGround,missions} from '../data/baisha-places.js';
import {floorRoute} from '../adventure-floor-route.js';
const state=()=>{const s=freshState();s.stars=16;s.expedition.level=30;s.expedition.hp=170;s.life.nutrition.energy=38;s.chapter={...freshChapter(),phase:'clear',stars:3,island:'baisha'};return s;};
const yes=()=>true;
test('a confirmed cup preserves the shared wallet and both routes, including regular-edition reloads',()=>{
 for(const nested of [false,true]){const s=state();if(nested)s.chapter.openingRun=structuredClone(s.chapter);
  for(const id of Object.keys(drinks)){const before=structuredClone(s);for(const fail of [()=>false,()=>{throw Error();}]){assert.equal(buyDrink(s,id,fail),'save-failed');assert.deepEqual(s,before);}
   assert.equal(buyDrink(s,id,yes),'bought');assert.equal(drinkCount(s.chapter,id),1);assert(existsSync(drinks[id].image));}
  assert.equal(s.stars,0);assert.equal(buyDrink(s,'cactus',yes),'insufficient');assert.equal(buyDrink(s,'__proto__',yes),'unavailable');
  const n=sanitizeState(s);n.chapter=withChapterProgress(n.chapter,cleanChapter(currentChapter(n.chapter,nested)),nested);assert.deepEqual(n.chapter.baishaDrinks,{cactus:1,kumquat:1});
 }
});
test('one drink at the counter changes both stats once and never consumes a full or unsaved serving',()=>{
 const s=state();buyDrink(s,'cactus',yes);const before=structuredClone(s);assert.equal(drinkAtShop(s,'cactus',()=>false),'save-failed');assert.deepEqual(s,before);
 assert.equal(drinkAtShop(s,'cactus',yes),'used');assert.equal(s.expedition.hp,198);assert.equal(s.life.nutrition.energy,70);assert.equal(drinkAtShop(s,'cactus',yes),'empty');
 s.expedition.hp=214;s.life.nutrition.energy=100;buyDrink(s,'kumquat',yes);assert.equal(drinkAtShop(s,'kumquat',yes),'full');assert.equal(drinkCount(s.chapter,'kumquat'),1);
});
test('a white-shore battle consumes only the active attack turn and clamps both stats on both releases',()=>{
 for(const j of [false,true]){const s=state();if(j)s.chapter.openingRun=structuredClone(s.chapter);let r=currentChapter(s.chapter,j);r.quests.bud='active';assert(beginChallenge(s,r,'bud'));r.battle.heroHP=208;r.battle.support=['bud'];r.battle.question={x:1};s.life.nutrition.energy=98;buyDrink(s,'cactus',yes);
  const before=structuredClone(s);assert.equal(eatChapterFood(s,'cactus',true,()=>false,j),'save-failed');assert.deepEqual(s,before);
  assert.equal(eatChapterFood(s,'kumquat',true,yes,j),'empty');assert.equal(eatChapterFood(s,'cactus',true,yes,j),'used');r=currentChapter(s.chapter,j);
  assert.equal(r.battle.heroHP,214);assert.equal(r.battle.turn,'defend');assert.equal(r.battle.question,null);assert(!r.battle.support);assert.equal(s.life.nutrition.energy,100);assert.equal(drinkCount(s.chapter,'cactus'),0);
  buyDrink(s,'kumquat',yes);assert.equal(eatChapterFood(s,'kumquat',true,yes,j),'defend');currentChapter(s.chapter,j).battle.turn='attack';assert.equal(eatChapterFood(s,'kumquat',true,yes,j),'full');assert.equal(drinkCount(s.chapter,'kumquat'),1);
 }
});
test('two devices cannot silently duplicate cups or merge two spends as one',()=>{
 const base=state().chapter,local=setDrinkCount(base,'cactus',1),remote={...base,reachedShore:true};assert.equal(drinkCount(rebaseChapter(base,local,remote),'cactus'),1);
 assert.equal(rebaseChapter(base,local,structuredClone(local)),null);assert.equal(drinkCount(rebaseChapter(base,remote,local),'cactus'),1);
});
test('the original direct chapter retains a separate journey when the same child returns to it',()=>{
 const s=state();s.chapter.openingRun={...freshChapter(),phase:'promise'};buyDrink(s,'kumquat',yes);
 const direct=cleanChapter(s.chapter);direct.quests.bud='active';const saved=withChapterProgress(s.chapter,direct,false);
 assert.equal(saved.openingRun.phase,'promise');assert.deepEqual(saved.openingRun.quests,{});assert.equal(saved.quests.bud,'active');assert.equal(drinkCount(saved,'kumquat'),1);
});
test('the stall, stone and entrance share walkable ground around a solid counter',()=>{
 assert(existsSync(stallArt));assert(insideShape(245,182,stallHit));assert(!clearOfCounter(237,207));assert(clearOfCounter(...stallFoot));
 const ok=(x,y)=>missionGround('fog',x,y)&&clearOfCounter(x,y);
 for(const [a,b] of [[startingFoot,stallFoot],[stallFoot,missions.fog.goal],[missions.fog.goal,startingFoot]]){assert(ok(...a)&&ok(...b));const route=floorRoute({x:a[0],y:a[1]},{x:b[0],y:b[1]},512,512,8,ok);assert(route.length);assert(Math.hypot(route.at(-1).x-b[0],route.at(-1).y-b[1])<12);}
});
test('all nine chores explicitly clear local fog, keep the old path graph and give the next destination',()=>{
 const c=state().chapter;assert.match(nextFogHint(c),/花芽原野找花冠之主/);assert.match(nextFogHint(c),/暖沙灣找耀沙守衛/);
 for(const q of QUESTS){assert.match(q.request,/霧/);assert.match(q.ending,/霧/);assert.match(plazaStory[q.id].request,/霧/);assert(plazaStory[q.id].request.includes(plazaStory[q.id].name));assert.equal(plazaStory[q.id].ending,q.ending);}
 c.island='xiyu';assert(chapterEvent(c,'quest','bud'));assert.match(nextFogHint(c),/通梁榕根路/);
 c.island='baisha';c.quests.bud='item';const before=makeTerrain(c);assert(chapterEvent(c,'deliver','bud'));const after=makeTerrain(c);
 let brighter=false;for(let x=215;x<650;x+=16)for(let y=320;y<620;y+=16)if(after.visibility(x,y)>before.visibility(x,y)+.01)brighter=true;assert(brighter);
 assert.equal(after.visibility(...places.deep),before.visibility(...places.deep));
});
test('postcards are separated, reachable via real island paths, away from doors, collectible once in either order',()=>{
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 assert(dist(...POST_LETTERS)>500);for(const p of POST_LETTERS){assert(dist(POST_HOME,p)>500);assert(DESTINATIONS.every(d=>dist(p,d.threshold||d)>56));const end={x:p.x,y:p.y+12};assert(islandWalkable(end.x,end.y));assert(findPath(POST_HOME,end,islandWalkable,ISLAND_WORLD)?.length);}
 for(const order of [POST_LETTERS,[...POST_LETTERS].reverse()]){const c=freshChapter();mailbox(c,'accept');let n=0;const post=createPost({mail:()=>c.mail,visitMail:id=>{assert(mailbox(c,id));n++;}},(at,arrive)=>{assert(islandWalkable(at.x,at.y));arrive();return true;});
  for(const l of order){assert(post.tap(l));assert.equal(post.tap(l),false);}assert.equal(n,2);assert.equal(c.mail.letters,3);assert(mailbox(c,'post'));assert(mailbox(c,'recruit'));assert(c.mail.partner);assert(mailbox(c,'toggle'));assert(!c.mail.partner);}
});
