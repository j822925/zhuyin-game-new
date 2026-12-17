import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {audit,checkProject} from '../tools/check-polyphones.mjs';
import {PRONUNCIATIONS,PRONUNCIATION_SYLLABLES} from '../reading-pronunciation-data.js';
import {createWordLookup} from '../helper-core.js';
import {reviewedSequence,recordingKey,questionReading,lessonZhuyin,reviewedWords} from '../pronunciation-context.js';
import {definitionTokens} from '../hanzi-helper-reading.js';
import {HANZI_AUDIO} from '../data/hanzi-teacher-audio.js';
import {gradeReading,questionPool,splitBopomofo} from '../hanzi-bank.js';
import {questionsFor} from '../adventure-learning-access.js';
import {judge} from '../guided-grading.js';
import {weeklyReadings,weeklyAudio} from '../weekly-word-readings.js';
import {READING_WORDS} from '../reading-core.js';
import {classroomWord} from '../word-challenge-core.js';
import {poolFor} from '../tone-core.js';
import {questionPronunciationOK} from '../question-pronunciation.js';

const item={id:'ge',enabled:true,character:'個',bopomofo:'ㄍㄜˋ',lessonId:'test',
  examples:[
    {word:'這個',targetIndex:1,readings:['ㄓㄜˋ','ㄍㄜˋ'],hint:'銀行',hintReadings:['ㄧㄣˊ','ㄒㄧㄥˊ']},
    {word:'個人',targetIndex:0,readings:['˙ㄍㄜ','ㄖㄣˊ']}
  ]};
const bank={lessons:[{id:'test'}],items:[item]};
const input={word:'這個',character:'個',context:'這□',reading:'ㄍㄜˋ'};
const load=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url)));

test('word lookup uses the correct occurrence, preserving punctuation, senses and teacher tones',()=>{
  const lookup=createWordLookup(PRONUNCIATIONS,PRONUNCIATION_SYLLABLES,load('tone-questions.json').questions);
  for(const [word,expected] of [
    ['這個','ㄓㄜˋ ㄍㄜ˙'],['那個人','ㄋㄚˋ ㄍㄜ˙ ㄖㄣˊ'],['這個人','ㄓㄜˋ ㄍㄜ˙ ㄖㄣˊ'],
    ['一個','ㄧˊ ㄍㄜ˙'],['第一個','ㄉㄧˋ ㄧ ㄍㄜ˙'],['兩個人','ㄌㄧㄤˇ ㄍㄜ˙ ㄖㄣˊ'],
    ['一個人的個性','ㄧˊ ㄍㄜ˙ ㄖㄣˊ ㄉㄜ˙ ㄍㄜˋ ㄒㄧㄥˋ'],
    ['我有一個蘋果','ㄨㄛˇ ㄧㄡˇ ㄧˊ ㄍㄜ˙ ㄆㄧㄥˊ ㄍㄨㄛˇ'],
    ['伸個懶腰','ㄕㄣ ㄍㄜ˙ ㄌㄢˇ ㄧㄠ'],['畫一個愛心','ㄏㄨㄚˋ ㄧˊ ㄍㄜ˙ ㄞˋ ㄒㄧㄣ'],
    ['十二個月','ㄕˊ ㄦˋ ㄍㄜ˙ ㄩㄝˋ'],['全班有十四個人','ㄑㄩㄢˊ ㄅㄢ ㄧㄡˇ ㄕˊ ㄙˋ ㄍㄜ˙ ㄖㄣˊ'],
    ['這個人的個性','ㄓㄜˋ ㄍㄜ˙ ㄖㄣˊ ㄉㄜ˙ ㄍㄜˋ ㄒㄧㄥˋ'],['個子','ㄍㄜˋ ㄗ˙'],
    ['這，個人','ㄓㄜˋ ㄍㄜˋ ㄖㄣˊ'],['銀行','ㄧㄣˊ ㄏㄤˊ'],['行走','ㄒㄧㄥˊ ㄗㄡˇ'],
    ['音樂','ㄧㄣ ㄩㄝˋ'],['快樂','ㄎㄨㄞˋ ㄌㄜˋ'],['長短','ㄔㄤˊ ㄉㄨㄢˇ'],['長大','ㄓㄤˇ ㄉㄚˋ']
  ])assert.equal(lookup(word).choices[0].join(' '),expected,word);
  assert.equal(lookup('這個人').choices.length,1);
  assert.ok(lookup('好學').choices.length>1);
  assert.deepEqual(reviewedSequence('你好',['ㄋㄧˇ','ㄏㄠˇ']),['ㄋㄧˇ','ㄏㄠˇ']);
  for(const [w,r] of Object.entries(reviewedWords)){
    assert.equal([...w].length,r.split(' ').length);
    for(const s of r.split(' '))assert.doesNotThrow(()=>splitBopomofo(s));
  }
});

test('new curriculum, both battle modes, hints and grading use one word decision without changing source data',()=>{
  const before=JSON.stringify(bank);
  for(const mode of ['reading','writing']){
    const [light,fourth]=questionPool(bank,['test'],mode);
    assert.deepEqual(light.readings,['ㄓㄜˋ','˙ㄍㄜ']);
    assert.deepEqual(light.hintReadings,['ㄧㄣˊ','ㄏㄤˊ']);
    assert.equal(gradeReading(light,'ㄍㄜ˙').correct,true);
    assert.equal(gradeReading(light,'ㄍㄜˋ').correct,false);
    assert.equal(gradeReading(fourth,'ㄍㄜˋ').correct,true);
    const qs=questionsFor(mode,{catalog:bank,scope:{lessonIds:['test']},writingReadyItemIds:['ge']});
    assert.ok(qs.some(q=>q.word==='這個'&&q.bopomofo==='˙ㄍㄜ'));
    assert.ok(qs.some(q=>q.word==='個人'&&q.bopomofo==='ㄍㄜˋ'));
  }
  const pending=structuredClone(bank);pending.items[0].examples[0].reviewRequired=true;
  assert.deepEqual(questionPool(pending,['test']).map(x=>x.id),['ge:1']);
  assert.equal(JSON.stringify(bank),before);
});

test('teacher blanks and clip keys agree with the answer and do not infer names or ambiguous positions',()=>{
  for(const mode of ['read','listen']){
    assert.ok(judge({...input,mode},'˙ㄍㄜ').correct);
    assert.ok(!judge({...input,mode},'ㄍㄜˋ').correct);
  }
  assert.equal(questionReading({...input,word:undefined}),'ㄍㄜ˙');
  assert.equal(questionReading({...input,word:'這個人的個性',context:'這□人的個性'}),'ㄍㄜ˙');
  assert.equal(questionReading({...input,word:'這個人的個性',context:'這個人的□性'}),'ㄍㄜˋ');
  assert.equal(questionReading({...input,word:'這個個',context:undefined}),'ㄍㄜˋ');
  assert.equal(questionReading({...input,source:'personal-name'}),'ㄍㄜˋ');
  for(const raw of ['˙ㄍㄜ','ㄍㄜ˙','ㄍㄜ5'])assert.match(HANZI_AUDIO[recordingKey(raw)],/s1359\.mp3$/);
  assert.match(HANZI_AUDIO[recordingKey('ㄍㄜˋ')],/s1361\.mp3$/);
});

test('dictionary examples and weekly word clips consider the exact position',()=>{
  assert.equal(definitionTokens('這ㄓㄜˋ&&個ㄍㄜˋ&&人ㄖㄣˊ',new Map())[1].reading,'ㄍㄜ˙');
  assert.equal(definitionTokens('這ㄓㄜˋ&&，&&個ㄍㄜˋ&&人ㄖㄣˊ')[2].reading,'ㄍㄜˋ');
  for(const [id,ch] of [['15','纏'],['20','倔']]){
    const raw=JSON.stringify(load('data/hanzi-helper/'+id+'.json')[ch]);
    assert.match(raw,/這ㄓㄜˋ&&個˙ㄍㄜ&&人/);
  }
  assert.equal(weeklyReadings.船長,'ㄔㄨㄢˊ ㄓㄤˇ');
  assert.equal(weeklyReadings.星星,'ㄒㄧㄥ ㄒㄧㄥ˙');
  assert.equal(weeklyReadings.耳朵,'ㄦˇ ㄉㄨㄛ˙');
  assert.match(weeklyAudio.耳朵,/T0057\.mp3$/);
});

test('reading practice, review and exam display use the class pronunciation while retaining the original recording/ASR key',()=>{
  for(const [word,expected] of Object.entries({'寶寶':'ㄅㄠˇ ㄅㄠ˙','耳朵':'ㄦˇ ㄉㄨㄛ˙','嘴巴':'ㄗㄨㄟˇ ㄅㄚ˙','底下':'ㄉㄧˇ ㄒㄧㄚˋ','一起':'ㄧˋ ㄑㄧˇ','不要':'ㄅㄨˊ ㄧㄠˋ','等一下':'ㄉㄥˇ ㄧˊ ㄒㄧㄚˋ'})){
    const row=READING_WORDS.find(q=>q.word===word),before=JSON.stringify(row);
    assert.equal(lessonZhuyin(row),expected);
    assert.equal(JSON.stringify(row),before);
  }
});

test('preflight reports a mismatched answer, word sense, hint or tone, pending uncertainty separately',()=>{
  const result=audit({questions:[input,{...input,reading:'˙ㄍㄜ'}, {...input,source:'personal-name'},
    {text:'這個',zhuyin:'ㄓㄜˋ ㄍㄜ˙',lexicalTones:[4,4]}, {word:'好玩',readings:['ㄏㄠˇ','ㄨㄢˊ']},
    {word:'銀行',readings:['ㄧㄣˊ','ㄒㄧㄥˊ']}, {word:'長大',readings:['ㄓㄤˇ','ㄉㄚˋ'],hint:'個人',hintReadings:['ㄍㄜ˙','ㄖㄣˊ']}
  ]});
  assert.deepEqual(result.total,{source:'新題',checked:7,confirmed:2,review:1,errors:4,skipped:1});
  assert.equal(audit({questions:[{...input,context:'□個'}]}).total.errors,1);
  assert.equal(audit({questions:[{word:'音樂',zhuyin:'ㄧㄣ ㄩㄝˋ',reviewRequired:true}]}).total.review,1);
  const full=checkProject();
  assert.deepEqual(full.issues.filter(r=>r.state==='errors'),[]);
  assert.ok(full.dictionary.classifier>=150);
});

test('counters, lexical 個, ordinals and deliberately held questions remain distinct',()=>{
  for(const word of ['一個','三個','十個','三個人','好幾個人','半個','整個','伸個懶腰','畫一個愛心','給我一個','十幾個人','十二個月','吃個飯','找個人']){
    const q={word,character:'個',reading:'ㄍㄜˋ'};
    assert.equal(questionReading(q),'ㄍㄜ˙',word);
    assert.ok(judge({...q,mode:'read'},'˙ㄍㄜ').correct,word);
    assert.ok(!judge({...q,mode:'listen'},'ㄍㄜˋ').correct,word);
    assert.equal(audit([q]).total.errors,1,word);
  }
  for(const word of ['個','個人','個性','個子','大個子','他很有個性','我的個人資料','個體','個別','個位']){
    assert.equal(questionReading({word,character:'個',reading:'ㄍㄜˋ'}),'ㄍㄜˋ',word);
  }
  assert.equal(questionReading({word:'自個兒',character:'個',reading:'ㄍㄜˇ'}),'ㄍㄜˇ');
  assert.equal(questionReading({word:'一個',character:'一',reading:'ㄧ'}),'ㄧˊ');
  assert.equal(questionReading({word:'第一個人',character:'一',reading:'ㄧ'}),'ㄧ');
  const catalog=load('data/hanzi-curriculum.json');
  const pool=questionPool(catalog,catalog.lessons.map(l=>l.id));
  assert.equal(pool.find(q=>q.word==='三個').bopomofo,'˙ㄍㄜ');
  assert.deepEqual(pool.find(q=>q.word==='十個').readings,['ㄕˊ','˙ㄍㄜ']);
  assert.match(JSON.stringify(load('data/hanzi-helper/52.json')['年']),/十ㄕˊ&&二ㄦˋ&&個˙ㄍㄜ&&月ㄩㄝˋ/);
});

test('a mismatched whole-word recording is held out, and the approved forest words match teacher recordings',()=>{
  const invalid={id:'A',enabled:true,mode:'basic',text:'這個',zhuyin:'ㄓㄜˋ ㄍㄜˋ',lexicalTones:[4,4]};
  const valid={...invalid,id:'B',zhuyin:'ㄓㄜˋ ˙ㄍㄜ',lexicalTones:[4,5]};
  assert.deepEqual(poolFor({questions:[invalid,valid],disabledIds:[]}),[valid]);
  assert.ok(questionPronunciationOK({text:'你好',zhuyin:'ㄋㄧˇ ㄏㄠˇ',lexicalTones:[3,3],surfaceTones:[2,3]}));
  const bank=load('data/word-challenge-bank.json');
  for(const [word,clip] of Object.entries({'一共':'T0010','寶寶':'T0035','底下':'T0718'})){
    const row=bank.find(([w])=>w===word), original=row.slice();
    assert.deepEqual(classroomWord(row),[word,reviewedWords[word],clip]);
    assert.deepEqual(row,original);
  }
});
