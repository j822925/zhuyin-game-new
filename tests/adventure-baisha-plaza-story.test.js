import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {plazaStory,empressCommission} from '../data/baisha-plaza-story.js';
import {missions} from '../data/baisha-places.js';
import {CONCEPT_BATTLES} from '../data/concept-battle-catalog.js';
import {shoreEnemies} from '../data/baisha-enemies.js';
import {foeLines} from '../data/baisha-challenge-lines.js';
import {battleStageLayout} from '../adventure-battle-layout.js';
import {dragonBox,focusDragon} from '../adventure-baisha-dragon.js';
import {freshState} from '../adventure-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {openingForTrial,chapterEvent,beginChallenge,answerChallenge,openRoads,withChapterProgress} from '../adventure-chapter-model.js';

test('the first nine encounters retain their Plaza cast and the tidal path uses the original dragon',()=>{
 assert.deepEqual(Object.keys(plazaStory).sort(),Object.keys(missions).sort());
 assert.deepEqual(Object.values(plazaStory).map(scene=>scene.actor).filter(Boolean),
  ['mist-stag','vine-mantis','coral-captain','sandstone-tortoise','storm-griffin','pearl-shell','nightmare-unicorn','mirror-countess','abyss-angler']);
 for(const [id,scene] of Object.entries(plazaStory)){
  if(id==='deep'){
   assert.equal(scene.id,id);assert.equal(scene.actor,undefined);
   assert.equal(scene.name,shoreEnemies.deep.name);assert.equal(scene.name,'迷途霧蛟');
   assert.equal(scene.image,'assets/baisha-minions/deep.webp');
   assert.ok(existsSync(new URL('../'+scene.image,import.meta.url)));
   assert.doesNotMatch(JSON.stringify(scene),/銀狼侯|mistblade-wolf/);
   assert.match(scene.aftermath,/回信星盤/);
   assert.ok(CONCEPT_BATTLES.some(actor=>actor.id==='mistblade-wolf'));
  }else{
   const original=CONCEPT_BATTLES.find(actor=>actor.id===scene.actor);
   assert.equal(scene.name,original.name);assert.equal(scene.image,original.image);
   for(const art of [original.image,original.attackImage,original.reactionsImage,'assets/battle-ipad-v1/'+scene.actor+'.webp'])
    assert.ok(existsSync(new URL('../'+art,import.meta.url)),art);
  }
  assert.ok(scene.aftermath.length);
  if(id!=='fog'){assert.ok(scene.request.includes(scene.name));assert.ok(scene.ending.length);}
 }
 assert.ok(empressCommission.some(line=>line.includes(plazaStory.fog.name)));
 assert.ok(plazaStory.deep.ending.includes('中屯'));
});

test('both casts speak as opponents in solo and party encounters, distinct from the map guide',()=>{
 for(const cast of [plazaStory,{}]){
  const seen=new Set();
  for(const id of Object.keys(missions)){
   const solo=foeLines(id,cast[id],0),team=foeLines(id,cast[id],1);
   assert.equal(solo[0],team[0]);assert.notEqual(team[1],solo[1]);assert.deepEqual(team,foeLines(id,cast[id],2));
   assert.doesNotMatch(solo.join(''),/你們|你帶了夥伴/);
   for(const line of [...solo,team[1]]){
    assert.ok(line.length&&line.length<75);assert.ok(!seen.has(line));seen.add(line);
    assert.doesNotMatch(line,/一起驅散|邀.*夥伴|準備好一起封印|回西嶼/);
   }
  }
 }
 assert.deepEqual(foeLines('deep',undefined,2),foeLines('deep',plazaStory.deep,2));
});

test('the dragon fits above or beside the question without taking the party lane',()=>{
 for(const [w,h,left,right,top,above] of [[1018,608,249,769,137,false],[384,688,14,370,130,true],[838,267,361,834,5,false],[762,855,121,641,315,true]]){
  const panel={left,right,top};
  const layout=battleStageLayout(w,h,top,0,panel);
  const boss=dragonBox(layout,panel,w,h,above);
  assert.ok(boss.x>=0&&boss.y>=0&&boss.y+boss.height<=h);
  assert.ok(boss.width>=layout.foe.height);
  assert.ok(above?boss.y+boss.height<top:boss.x+boss.width<left);
  assert.ok(boss.x+boss.width<=layout.player.x-layout.player.width/2);
 }
});

test('the whole party returns to the answer layout after a dragon counter, including on rotation',()=>{
 const actors=[{x:88,y:90,height:76},{x:270,y:121,height:64},{x:298,y:85,height:40},{x:245,y:72,height:38}].map(anchor=>({anchor}));
 focusDragon(actors,384,688,0,1330);
 for(const p of actors)assert.deepEqual(p.focus,p.anchor);
 for(const [w,h] of [[384,688],[838,267],[762,855],[1018,608]]){
  focusDragon(actors,w,h,670,660);
  const dragon=actors[0].focus;
  for(const {focus:p} of actors){
   assert.ok(p.y-p.height>0&&p.y<h&&p.x-p.height*.5>0&&p.x+p.height*.5<w);
   if(p!==dragon)assert.ok(p.x-.5*p.height>dragon.x+dragon.height*.5);
  }
 }
 focusDragon(actors,384,688,1330,0);
 for(const p of actors)assert.deepEqual(p.focus,p.anchor);
});

test('the replay completes the ten encounters on the existing map without advancing the original quests',()=>{
 const state=freshState();state.expedition.level=100;
 for(const zone of ZONES)state.expedition.cards[zone.id]={wins:1};
 state.chapter={version:1,phase:'clear',island:'baisha',stars:3,quests:{sail:'active'},seals:{fog:true},mail:{stage:'new',letters:0,partner:false},battle:null};
 const originalQuests=structuredClone(state.chapter.quests);
 state.chapter=openingForTrial(state,'baisha-v1:journey');
 const run=state.chapter.openingRun;
 assert.equal(run.phase,'promise');assert.ok(chapterEvent(run,'accept'));assert.ok(chapterEvent(run,'cross'));
 for(const n of [1,2,3])assert.ok(chapterEvent(run,'light',n));
 function win(id){
  assert.ok(beginChallenge(state,run,id),id);
  let steps=0,last;
  while(run.battle&&steps++<100){
   run.battle.question={prompt:'練習',answer:'好',choices:['好']};
   last=answerChallenge(state,run,true);
  }
  assert.equal(last,'won',id);
 }
 win('fog');
 assert.deepEqual(openRoads(run),['bud','sand']);
 for(const id of ['bud','sand','stone','sail','shell','whale','watch','port','deep']){
  assert.ok(chapterEvent(run,'return'));assert.ok(chapterEvent(run,'quest',id),id);
  assert.ok(chapterEvent(run,'cross'));win(id);assert.ok(chapterEvent(run,'deliver',id));
 }
 state.chapter=withChapterProgress(state.chapter,run,true);
 assert.equal(Object.values(run.quests).filter(v=>v==='done').length,9);
 assert.equal(Object.keys(run.seals).length,10);assert.deepEqual(state.chapter.quests,originalQuests);
});
