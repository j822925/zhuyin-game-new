import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {gradeReading} from '../hanzi-bank.js';
import {HANZI_AUDIO} from '../data/hanzi-teacher-audio.js';
import {audioSource} from '../audio-source.js';
import {questionsFor} from '../adventure-learning-access.js';
import {battleWordPool, markTarget, recordingKey, toneContextOK, weeklyExample} from '../adventure-word-context.js';
import {mixedSource} from '../adventure-mixed-questions.js';
import {teacherToneDeck,toneTargetQuestion,toneTargetLabel} from '../adventure-tone-question.js';
import {challengePrompt} from '../adventure-encounters.js';

const fixture = (examples, character = '個') => ({
  catalog: {lessons:[{id:'unit',termId:'t'}], items:[{
    id:'a', character, lessonId:'unit', enabled:true, bopomofo:'ㄍㄜˋ', examples
  }]},
  scope:{lessonIds:['unit'],termId:'t'},writingReadyItemIds:['a']
});
const here = {word:'這個',targetIndex:1,readings:['ㄓㄜˋ','ㄍㄜˋ']};
const person = {word:'個人',targetIndex:0,readings:['˙ㄍㄜ','ㄖㄣˊ']};
const config = {symbols:['ㄍ','ㄜ'],compounds:[]};

test('word-specific feedback, handwriting and grading never change the shared bank',()=>{
  for(const [example,answer,marked,clue,wrong] of [
    [here,'˙ㄍㄜ','這【個】','這˙ㄍㄜ','ㄍㄜˋ'],
    [person,'ㄍㄜˋ','【個】人','ㄍㄜˋ人','ㄍㄜ˙'],
    [{word:'三個',targetIndex:1,readings:['ㄙㄢ','ㄍㄜˋ']},'˙ㄍㄜ','三【個】','三˙ㄍㄜ','ㄍㄜˋ'],
    [{word:'這個人',targetIndex:1,readings:['ㄓㄜˋ','ㄍㄜˋ','ㄖㄣˊ']},'˙ㄍㄜ','這【個】人','這˙ㄍㄜ人','ㄍㄜˋ']
  ]){
    const data=fixture([example]),before=structuredClone(data);
    const [q]=questionsFor('reading',data,config);
    assert.equal(q.prompt,marked);
    assert.equal(q.readings[q.targetIndex],answer);
    assert.equal(q.bopomofo,answer);
    assert(gradeReading(q,recordingKey(answer)).correct);
    assert(!gradeReading(q,wrong).correct);
    assert.equal(questionsFor('writing',data)[0].prompt,clue);
    assert.deepEqual(data,before);
  }
});

test('context covers neighboring characters and hint readings, not names',()=>{
  const data=fixture([{...here,targetIndex:0,hint:'個人',hintReadings:person.readings}],'這');
  const [q]=questionsFor('reading',data);
  assert.deepEqual(q.readings,['ㄓㄜˋ','˙ㄍㄜ']);
  assert.deepEqual(q.hintReadings,['ㄍㄜˋ','ㄖㄣˊ']);
  assert.equal(q.bopomofo,'ㄓㄜˋ');
  const group={items:[{id:'name:0',character:'個',reading:'ㄍㄜˋ',canWrite:true}]};
  assert.equal(questionsFor('name',{groups:[group]})[0].prompt,'ㄍㄜˋ');
});

test('bad rows and conflicting readings are withheld without renumbering valid examples',()=>{
  const reviews=[];
  const examples=[{...here,targetIndex:0},{...here,readings:['ㄓㄜˋ']},
    {...here,hint:'詞語',hintReadings:['ㄘˊ']},{...here,readings:['???','ㄍㄜ˙']},person,
    {word:'個把',targetIndex:0,readings:['ㄍㄜˋ','ㄅㄚˇ']},{word:'個把',targetIndex:0,readings:['ㄍㄜ˙','ㄅㄚˇ']}];
  const pool=battleWordPool(fixture(examples),'reading',r=>reviews.push(r));
  assert.deepEqual(pool.map(q=>q.id),['a:4']);
  assert.equal(reviews.length,6);
  assert(reviews.every(r=>r.status==='待核'));
});

test('weekly battles keep the exact approved word, index and hints through mixedSource',async()=>{
  for(const reading of ['ㄍㄜ˙','˙ㄍㄜ','ㄍㄜ5']){
    const bank=fixture([person,{...here,hint:'近處',hintReadings:['ㄐㄧㄣˋ','ㄔㄨˋ']}]);
    const routes={'hanzi/weekly-set':{cards:[{char:'個',reading,words:['這個']}]},'hanzi/bootstrap':bank,config};
    let n=0;
    const source=mixedSource({current:()=>true,read:async route=>routes[route]},()=>++n===2?0:.999);
    const q=await source.next(new AbortController().signal);
    assert.deepEqual([q.mode,q.word,q.targetIndex,q.prompt,q.bopomofo,q.hint],
      ['weekly','這個',1,'這【個】','˙ㄍㄜ','近處']);
    assert.equal(q.readings[1],q.bopomofo);
    assert(gradeReading(q,'ㄍㄜ˙').correct);
  }
});

test('weekly cards cannot substitute another word, term, lesson or untaught syllable',()=>{
  const data=fixture([here,person]);
  const taught=battleWordPool(data,'reading');
  assert.equal(weeklyExample({char:'個',reading:'ㄍㄜˋ',words:['這個']},taught),undefined);
  assert.equal(weeklyExample({char:'個',reading:'ㄍㄜˋ'},taught).prompt,'【個】人');
  assert.equal(weeklyExample({char:'個',reading:'ㄍㄜ˙',word:'這個',targetIndex:0},taught),undefined);
  assert.deepEqual(questionsFor('reading',data,{symbols:['ㄍ'],compounds:[]}),[]);
  assert.deepEqual(battleWordPool({...data,scope:{...data.scope,termId:'else'}},'reading'),[]);
  assert.deepEqual(battleWordPool({...data,scope:{lessonIds:[]}},'reading'),[]);
  data.catalog.items[0].enabled=false;
  assert.deepEqual(battleWordPool(data,'reading'),[]);
});

test('only the requested instance is marked even if a character has two readings in one sentence',()=>{
  const readings=['ㄍㄜˋ','ㄖㄣˊ','ㄒㄧˇ','ㄏㄨㄢ','ㄓㄜˋ','ㄍㄜˋ'];
  const data=fixture([0,5].map(targetIndex=>({word:'個人喜歡這個',readings,targetIndex})));
  const questions=battleWordPool(data,'reading');
  assert.deepEqual(questions.map(q=>q.bopomofo),['ㄍㄜˋ','˙ㄍㄜ']);
  assert.deepEqual(questions.map(q=>markTarget(q.word,q.targetIndex)),['【個】人喜歡這個','個人喜歡這【個】']);
  const star=fixture([{word:'星星',targetIndex:1,readings:['ㄒㄧㄥ','ㄒㄧㄥ˙']}],'星');
  assert.equal(questionsFor('writing',star)[0].prompt,'□˙ㄒㄧㄥ');
});

test('check the entire teacher recording against text and answer; preserve deliberate sandhi',()=>{
  const row={id:'T0001',text:'這個',zhuyin:'ㄓㄜˋ　ㄍㄜ˙',lexicalTones:[4,5],surfaceTones:[4,5],audioUrl:'sample.mp3'};
  assert.equal(toneTargetQuestion(row,1,'v').tone,5);
  for(const bad of [{lexicalTones:[4,4]},{surfaceTones:[4,4]},{zhuyin:'ㄓㄜˋ ㄍㄜˋ'},{zhuyin:'ㄓㄜˋ'},{zhuyin:undefined},{audioUrl:''},{zhuyin:'ㄓㄜˊ ㄍㄜ˙'}]){
    assert.throws(()=>toneTargetQuestion({...row,...bad},0,'v'),/待核/);
  }
  assert(!toneContextOK({...row,text:'個人',zhuyin:'˙ㄍㄜ ㄖㄣˊ',lexicalTones:[5,2],surfaceTones:[5,2]}));
  assert(toneContextOK({...row,text:'你好',zhuyin:'ㄋㄧˇ ㄏㄠˇ',lexicalTones:[3,3],surfaceTones:[2,3]}));
});

test('all available teacher tone targets keep their position, audio and written tone',()=>{
  const bank=JSON.parse(readFileSync(new URL('../tone-questions.json',import.meta.url)));
  for(const row of bank.questions.filter(q=>q.enabled&&!bank.disabledIds.includes(q.id))){
    assert(toneContextOK(row),row.id);
    for(const [i,c] of [...row.text].entries()){
      const q=toneTargetQuestion(row,i,bank.version);
      assert.equal(q.targetCharacter,c);
      assert.equal(q.tone,row.lexicalTones[i]);
      assert.equal(q.audio.split('?')[0],row.audioUrl);
      const round={deck:[q],index:0,spec:{mode:'tone'}};
      assert(challengePrompt(round).startsWith(markTarget(row.text,i)));
    }
  }
});

test('the curriculum and both versions of 個 resolve to existing teacher clips',()=>{
  const catalog=JSON.parse(readFileSync(new URL('../data/hanzi-curriculum.json',import.meta.url)));
  const pool=battleWordPool({catalog,scope:{lessonIds:catalog.lessons.map(l=>l.id)}},'reading',r=>assert.fail(r.reason));
  assert(pool.length);
  for(const q of [...pool,...battleWordPool(fixture([here,person]),'reading')]){
    const key=recordingKey(q.bopomofo),src=audioSource(HANZI_AUDIO[key]);
    assert(src && existsSync(new URL('../'+src.split('?')[0],import.meta.url)),key);
  }
  assert.match(HANZI_AUDIO[recordingKey('˙ㄍㄜ')],/s1359\.mp3/);
  assert.match(HANZI_AUDIO[recordingKey('ㄍㄜˋ')],/s1361\.mp3/);
});

test('teacher deck skips mismatched clips, then marks the second 爸 without changing its audio',async t=>{
  const rows=[
    {id:'T0001',text:'這個',zhuyin:'ㄓㄜˋ ㄍㄜˋ',lexicalTones:[4,4],surfaceTones:[4,4]},
    {id:'T0002',text:'爸爸',zhuyin:'ㄅㄚˋ ˙ㄅㄚ',lexicalTones:[4,5],surfaceTones:[4,5]}
  ].map(q=>({...q,enabled:true,mode:'basic',audioUrl:'audio/tone-teacher-20261011/'+q.id+'.mp3'}));
  const bank={version:'fixture',disabledIds:[],questions:rows};
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(String(url),/^tone-questions\.json/);
    return {ok:true,json:async()=>bank};
  });
  t.mock.method(Math,'random',()=>.99);
  const {deck:[q],pool}=await teacherToneDeck();
  assert.equal(pool.length,1);
  assert.equal(q.targetIndex,1);
  assert.equal(toneTargetLabel(q),'第2個字「爸」');
  assert.equal(q.tone,5);
  assert.match(q.audio,/T0002\.mp3/);
  assert.match(challengePrompt({index:0,deck:[q],spec:{mode:'tone'}}),/爸【爸】/);
});

test('shared reviewed senses apply to the precise character in word, hint and writing clue',()=>{
  for(const [word,index,readings,expected] of [
    ['銀行',1,['ㄧㄣˊ','ㄒㄧㄥˊ'],'ㄏㄤˊ'], ['行走',0,['ㄏㄤˊ','ㄗㄡˇ'],'ㄒㄧㄥˊ'],
    ['音樂',1,['ㄧㄣ','ㄌㄜˋ'],'ㄩㄝˋ'], ['快樂',1,['ㄎㄨㄞˋ','ㄩㄝˋ'],'ㄌㄜˋ'],
    ['數星星',0,['ㄕㄨˋ','ㄒㄧㄥ','ㄒㄧㄥ˙'],'ㄕㄨˇ'], ['數學',0,['ㄕㄨˇ','ㄒㄩㄝˊ'],'ㄕㄨˋ'],
    ['長大',0,['ㄔㄤˊ','ㄉㄚˋ'],'ㄓㄤˇ'], ['長短',0,['ㄓㄤˇ','ㄉㄨㄢˇ'],'ㄔㄤˊ'],
    ['還書',0,['ㄏㄞˊ','ㄕㄨ'],'ㄏㄨㄢˊ'], ['還有',0,['ㄏㄨㄢˊ','ㄧㄡˇ'],'ㄏㄞˊ'],
    ['種子',0,['ㄓㄨㄥˋ','ㄗˇ'],'ㄓㄨㄥˇ'], ['種花',0,['ㄓㄨㄥˇ','ㄏㄨㄚ'],'ㄓㄨㄥˋ']
  ]){
    const bank=fixture([{word,readings,targetIndex:index,hint:'這個',hintReadings:here.readings}],[...word][index]);
    const [q]=questionsFor('reading',bank);
    assert.equal(q.bopomofo,expected,word);
    assert.equal(q.hintReadings[1],'˙ㄍㄜ');
    assert(gradeReading(q,expected).correct);
    assert(questionsFor('writing',bank)[0].prompt.includes(expected));
  }
});

test('hold review flags, malformed hints and examples revealing the answer',()=>{
  const pending=[];
  const rows=[{...here,reviewRequired:true},{...here,hint:'個人',hintReadings:person.readings},
    {...person,hint:'聲音',hintReadings:[]},person];
  const pool=battleWordPool(fixture(rows),'reading',r=>pending.push(r));
  assert.deepEqual(pool.map(q=>q.id),['a:3']);
  assert.equal(pending.length,3);
  assert.equal(weeklyExample({char:'個',reading:'ㄍㄜˋ',reviewRequired:true},pool),undefined);
});

test('do not re-segment a quantity followed by a person into 個人',()=>{
  for (const first of ['一','兩']){
    const bank=fixture([{word:first+'個人',targetIndex:1,readings:[first==='一'?'ㄧˊ':'ㄌㄧㄤˇ','˙ㄍㄜ','ㄖㄣˊ']}]);
    assert.equal(questionsFor('reading',bank)[0].bopomofo,'˙ㄍㄜ');
  }
});
