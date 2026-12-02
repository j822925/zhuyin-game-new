import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {freshChapter,openingForTrial,currentChapter,withChapterProgress,eatEmpressFood,beginChallenge,cleanChapter} from '../adventure-chapter-model.js';
import {rebaseChapter} from '../adventure-chapter-sync.js';
import {galleryCollection,galleryLayout} from '../adventure-gallery-model.js';

const grant='baisha-v1:journey';
function tenCards(){
 const state=freshState();
 for(const zone of ZONES)state.expedition.cards[zone.id]={wins:1};
 return state;
}

test('only a verified journey with ten different cards can start a single new opening',()=>{
 const s=tenCards();
 for(const other of [undefined,'','baisha-v1:direct'])assert.equal(openingForTrial(s,other),null);
 const last=ZONES.at(-1).id;
 delete s.expedition.cards[last];
 assert.equal(openingForTrial(s,grant),null);
 s.expedition.cards[last]={wins:1};
 const newlyEligible=openingForTrial(s,grant);
 assert.equal(s.chapter,undefined);
 assert.equal(newlyEligible.openingRun.phase,'friends');
 s.chapter=newlyEligible;
 assert.equal(openingForTrial(s,grant),null);
});

test('a journey keeps the previous map and battle, unique gallery exhibits, and recruited postman',()=>{
 const s=tenCards(),old=freshChapter();
 Object.assign(old,{island:'baisha',phase:'clear',stars:3,quests:{bud:'done',sand:'active'},mail:{stage:'friend',letters:3,partner:true}});
 beginChallenge(s,old,'sand');
 old.seals={fog:true,bud:true};
 s.chapter=old;s.gallery={v:1,items:[{id:'relic-bud',caseId:'main',slot:0,row:0}]};
 const original=structuredClone(s);
 s.chapter=openingForTrial(s,grant);
 assert.deepEqual(currentChapter(s.chapter,true),{...freshChapter(),phase:'promise',mail:old.mail});
 assert.deepEqual(currentChapter(s.chapter,false).battle,old.battle);
 assert.deepEqual(galleryLayout(s),galleryLayout(original));
 let run=cleanChapter(s.chapter.openingRun);
 Object.assign(run,{phase:'clear',island:'baisha',stars:3,reachedShore:true,seals:{fog:true,sand:true},quests:{sand:'item'}});
 s.chapter=withChapterProgress(s.chapter,run,true);
 assert.deepEqual(s.chapter.battle,old.battle);
 assert.deepEqual(s.chapter.quests,old.quests);
 assert.deepEqual(s.chapter.seals,{fog:true,bud:true,sand:true});
 assert.equal(galleryCollection(s).filter(i=>i.id==='relic-fog').length,1);
 assert.deepEqual(galleryLayout(s),galleryLayout(original));
 assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))).chapter,s.chapter);
 assert.deepEqual(s.expedition,original.expedition);
});

test('food and resumed turns use the replay battle while the first battle stays intact',()=>{
 const s=tenCards();s.expedition.level=25;s.life.nutrition.meals.soup=2;s.life.nutrition.energy=55;
 s.chapter=freshChapter();beginChallenge(s,s.chapter,'empress');
 const previous=structuredClone(s.chapter.battle);
 s.chapter=openingForTrial(s,grant);
 const run=s.chapter.openingRun;beginChallenge(s,run,'empress');
 run.battle.heroHP=15;
 const round=run.battle.roundId,before=structuredClone(s);
 assert.equal(eatEmpressFood(s,'soup',true,()=>false,true),'save-failed');
 assert.deepEqual(s,before);
 assert.equal(eatEmpressFood(s,'soup',true,()=>true,true),'used');
 assert.deepEqual(s.chapter.battle,previous);
 assert.equal(s.chapter.openingRun.battle.roundId,round);
 assert.ok(s.chapter.openingRun.battle.heroHP>15);
 assert.equal(s.chapter.openingRun.battle.turn,'defend');
 assert.equal(s.life.nutrition.meals.soup,1);
});

test('a previously won duel opens with the commission, including an untouched older replay',()=>{
 const s=tenCards();
 for(const phase of ['promise','star','clear']){
  s.chapter={...freshChapter(),phase};
  assert.equal(openingForTrial(s,grant).openingRun.phase,'promise');
  s.chapter.openingRun=freshChapter();
  const fixed=openingForTrial(s,grant);
  assert.equal(fixed.openingRun.phase,'promise');
  assert.equal(s.chapter.openingRun.phase,'friends');
  s.chapter=fixed;
  assert.equal(openingForTrial(s,grant),null);
 }
 s.chapter.openingRun=freshChapter();
 beginChallenge(s,s.chapter.openingRun,'empress');
 assert.equal(openingForTrial(s,grant),null);
});

test('a pending result comes first, and a repeated relic is still marked after refresh',()=>{
 const s=tenCards();
 const snap={level:6,hp:35,xp:9,energy:60,stars:7,stats:{hp:70,attack:11,defense:3}};
 const report={id:'fog',roundId:'saved-fight',won:true,snapshot:snap,after:snap,remainingHP:12,repeatRelic:true};
 s.chapter={...freshChapter(),phase:'clear',report};
 assert.equal(openingForTrial(s,grant),null);
 assert.deepEqual(cleanChapter(s.chapter).report,report);
 delete s.chapter.report;
 assert.ok(openingForTrial(s,grant));
});

test('two devices merge replay progress independently of the old chapter and its prizes',()=>{
 const s=tenCards();s.chapter={...freshChapter(),phase:'clear',island:'baisha',stars:3,quests:{bud:'done'},seals:{fog:true,bud:true}};
 const before=structuredClone(s.chapter);
 const added=openingForTrial(s,grant),later=structuredClone(added);
 Object.assign(later.openingRun,{phase:'star',island:'baisha',stars:2,reachedShore:true});
 const merged=rebaseChapter(before,added,later);
 assert.deepEqual(merged.openingRun,later.openingRun);
 const oldTab=structuredClone(before);oldTab.quests.sand='active';
 const oldMerge=rebaseChapter(before,oldTab,later);
 assert.deepEqual(oldMerge.openingRun,later.openingRun);assert.equal(oldMerge.quests.sand,'active');
 const newer=structuredClone(added);newer.quests.sand='done';newer.seals.sand=true;
 const simultaneous=rebaseChapter(added,later,newer);
 assert.equal(simultaneous.quests.sand,'done');assert.equal(simultaneous.seals.sand,true);
 assert.deepEqual(simultaneous.openingRun,later.openingRun);
});
