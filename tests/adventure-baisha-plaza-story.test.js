import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {plazaStory,empressCommission} from '../data/baisha-plaza-story.js';
import {missions} from '../data/baisha-places.js';
import {CONCEPT_BATTLES} from '../data/concept-battle-catalog.js';
import {freshState} from '../adventure-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {openingForTrial,chapterEvent,beginChallenge,answerChallenge,openRoads,withChapterProgress} from '../adventure-chapter-model.js';

test('every White Sand encounter reuses a different existing Plaza portrait and its battle sheets',()=>{
 assert.deepEqual(Object.keys(plazaStory).sort(),Object.keys(missions).sort());
 assert.equal(new Set(Object.values(plazaStory).map(scene=>scene.actor)).size,10);
 for(const [id,scene] of Object.entries(plazaStory)){
  const original=CONCEPT_BATTLES.find(actor=>actor.id===scene.actor);
  assert.equal(scene.name,original.name);assert.equal(scene.image,original.image);
  for(const art of [original.image,original.attackImage,original.reactionsImage,'assets/battle-ipad-v1/'+scene.actor+'.webp'])
   assert.ok(existsSync(new URL('../'+art,import.meta.url)),art);
  assert.ok(scene.greeting.includes(scene.name));assert.ok(scene.aftermath.length);
  if(id!=='fog'){assert.ok(scene.request.includes(scene.name));assert.ok(scene.ending.length);}
 }
 assert.ok(empressCommission.some(line=>line.includes(plazaStory.fog.name)));
 assert.ok(plazaStory.deep.ending.includes('中屯'));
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
