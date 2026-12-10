import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {freshState} from '../adventure-model.js';
import {RAW_FOOD,RECIPES} from '../adventure-food-model.js';
import {beginChallenge,cleanChapter,currentChapter,eatChapterFood,freshChapter} from '../adventure-chapter-model.js';
import {missions} from '../data/baisha-places.js';

for(const journey of [false,true])test('every Baisha encounter saves a serving with its own round in '+(journey?'the replay':'the original chapter'),()=>{
  for(const id of Object.keys(missions)){
    const state=freshState();
    const chapter=Object.assign(freshChapter(),{island:'baisha',phase:id==='fog'?'star':'clear',stars:3,quests:{[id]:'active'}});
    state.chapter=journey?{...freshChapter(),openingRun:chapter}:chapter;
    state.expedition.level=50;
    assert(beginChallenge(state,chapter,id));
    const round=chapter.battle.roundId;
    Object.assign(chapter.battle,{heroHP:40,support:['bud','stone'],question:{prompt:'題目',choices:['甲','乙'],answer:'甲'}});
    state.life.nutrition.meals.soup=1;
    state.life.harvest.carrot=1;
    const before=structuredClone(state);
    assert.equal(eatChapterFood(state,'soup',true,()=>false,journey),'save-failed');
    assert.deepEqual(state,before);
    const get=()=>currentChapter(state.chapter,journey);
    assert.equal(eatChapterFood(state,'soup',true,()=>true,journey),'used');
    assert.equal(get().battle.heroHP,40+RECIPES.soup.hp);
    assert.equal(state.life.nutrition.meals.soup,0);
    assert.equal(get().battle.turn,'defend');assert.equal(get().battle.support,undefined);
    assert.equal(get().battle.question,null);assert.equal(get().battle.roundId,round);
    assert.equal(get().battle.hp,before.chapter.openingRun?.battle.hp??before.chapter.battle.hp);
    assert.equal(eatChapterFood(state,'carrot',false,()=>assert.fail(),journey),'defend');
    assert.equal(state.life.harvest.carrot,1);
    assert.deepEqual(cleanChapter(get()).battle,get().battle);
    get().battle.turn='attack';
    assert.equal(eatChapterFood(state,'carrot',false,()=>true,journey),'used');
    assert.equal(get().battle.heroHP,40+RECIPES.soup.hp+RAW_FOOD.carrot.hp);
    assert.deepEqual(state.expedition,before.expedition);
    if(journey)assert.equal(state.chapter.battle,null);
  }
});

test('all ten mission locations have separate WebP scenery',()=>{
  const unique=new Set();
  for(const id of Object.keys(missions)){
    const bytes=readFileSync(new URL('../assets/baisha-battles-v1/'+id+'.webp',import.meta.url));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    unique.add(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(unique.size,10);
});
