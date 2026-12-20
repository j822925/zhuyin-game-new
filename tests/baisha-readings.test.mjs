import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
const base=new URL('../',import.meta.url),media=base;
const {reviewQuestion,reviewSavedQuestion,chapterSource,teacherRecording,checkTone}=await import('../adventure-baisha-readings.js');
const {gradeReading,questionPool,splitBopomofo}=await import('../hanzi-bank.js');
const {writingWordParts}=await import('../adventure-writing-prompt.js');
const {HANZI_AUDIO}=await import('../data/hanzi-teacher-audio.js');
const {toneTargetQuestion}=await import('../adventure-tone-question.js');
const {validateBank,poolFor}=await import('../tone-core.js');
const {nextQuestion,guidedQuestion}=await import('../adventure-chapter-questions.js');
await import('../adventure-chapter-ui.js');
const catalog=JSON.parse(readFileSync(new URL('data/hanzi-curriculum.json',base)));
const pool=questionPool(catalog,catalog.lessons.map(x=>x.id));
const tones=validateBank(JSON.parse(readFileSync(new URL('tone-questions.json',media))));
const active=poolFor(tones,'all','all');
const observed=new Set(['tone-questions.json']);
globalThis.fetch=async url=>{
  assert.match(String(url),/^tone-questions\.json\?/);
  return {ok:true,json:async()=>tones};
};
const ge={mode:'reading',word:'這個',targetIndex:1,character:'個',bopomofo:'ㄍㄜˋ',readings:['ㄓㄜˋ','ㄍㄜˋ'],
  hint:'看這個',hintReadings:['ㄎㄢˋ','ㄓㄜˋ','ㄍㄜˋ']};
test('這個、這個人、個人各自依詞句，題面、提示、輸入和錄音索引一致',async()=>{
  const original=structuredClone(ge);
  const src=chapterSource(()=>({current:()=>true,next:async()=>ge}))();
  assert.equal(src.current(),true);
  const q=await src.next();
  assert.equal(q.prompt,'這【個】');
  assert.equal(q.readings[1],'ㄍㄜ˙');
  assert.equal(q.hintReadings[2],'ㄍㄜ˙');
  assert.equal(gradeReading(q,'˙ㄍㄜ').correct,true);
  assert.equal(gradeReading(q,'ㄍㄜˋ').correct,false);
  assert.equal(reviewQuestion({...ge,mode:'writing'}).prompt,'這ㄍㄜ˙');
  assert.equal(reviewQuestion({...ge,word:'這個人',readings:['ㄓㄜˋ','ㄍㄜˋ','ㄖㄣˊ']}).bopomofo,'ㄍㄜ˙');
  const other=reviewQuestion({...ge,word:'個人',targetIndex:0,bopomofo:'˙ㄍㄜ',readings:['˙ㄍㄜ','ㄖㄣˊ']});
  assert.equal(gradeReading(other,'ㄍㄜˋ').correct,true);
  assert.equal(gradeReading(other,'ㄍㄜ˙').correct,false);
  assert.equal(other.hintReadings[2],'ㄍㄜ˙');
  assert.deepEqual(ge,original);
  for(const key of ['ㄍㄜ˙','˙ㄍㄜ','ㄍㄜ5']){
    assert.match(teacherRecording(key),/s1359\.mp3$/);
    observed.add(teacherRecording(key));
  }
  assert.match(teacherRecording(other.bopomofo),/s1361\.mp3$/);
  observed.add(teacherRecording(other.bopomofo));
});
test('無上下文、詞中位置矛盾、整句錄音與答案衝突時待核，不套用單字替換',()=>{
  for(const q of [{mode:'weekly',character:'個',bopomofo:'ㄍㄜˋ'},
    {...ge,word:'個',targetIndex:0,readings:['ㄍㄜˋ']},{...ge,targetIndex:0},
    {...ge,reviewRequired:true},{mode:'tone',label:'這個',targetIndex:1,audio:'sample.mp3',answer:'ˋ'}])
    assert.throws(()=>reviewQuestion(q),/待核/);
  assert.equal(reviewQuestion({...ge,word:'兩個人',readings:['ㄌㄧㄤˇ','ㄍㄜˋ','ㄖㄣˊ']}).bopomofo,'ㄍㄜ˙');
  for(const q of [{label:'這個',targetIndex:1,tone:5},{label:'三個',targetIndex:1,tone:5},{label:'個人',targetIndex:0,tone:4}])
    checkTone({...q,audio:'sample.mp3'});
  for(const mode of ['single','spelling','math','name']){const q={mode};assert.equal(reviewQuestion(q),q);}
});
test('舊題接續重算字音，舊聲調題缺少重字位置時待核',()=>{
  const stored={word:'這個',prompt:'替「這個」裡的「個」拼出讀音。',keys:['ㄍ','ㄜ'],answer:'ㄍㄜˋ',choices:['ㄍㄜˋ','ㄍㄜˇ']};
  const q=reviewSavedQuestion(stored);
  assert.equal(q.answer,'ㄍㄜ˙');assert.ok(q.choices.includes(q.answer));assert.equal(stored.answer,'ㄍㄜˋ');
  assert.throws(()=>reviewSavedQuestion({prompt:'聽「爸爸」，「爸」是第幾聲？',answer:'4',audio:'x'}),/待核/);
});
test('白沙情境題、引路星與重字聲調題',async()=>{
  for(const [id,answer] of [['stone','帆船'],['watch','一直不動的'],['deep','兩面旗之間']]){
    const q=await nextQuestion(id);assert.ok(q.choices.includes(answer));assert.equal(q.answer,answer);
  }
  const guide=guidedQuestion();assert.ok(guide.choices.includes(guide.answer));
  const saved=Math.random;
  try{
    const idx=active.findIndex(row=>row.text==='爸爸');
    for(const i of [0,1]){
      const seq=[(idx+.5)/active.length,(i+.5)/2];Math.random=()=>seq.shift();
      const q=await nextQuestion('empress');
      assert.ok(q.prompt.includes('第'+(i+1)+'字'));assert.equal(q.answer,i?'5':'4');
      assert.equal(reviewSavedQuestion(q).answer,q.answer);
    }
  }finally{Math.random=saved;}
});
test('本機國字例詞的讀音、國字題、評分與字音檔',()=>{
  let missingBefore=0;
  for(const item of pool){
    if(!HANZI_AUDIO[item.bopomofo])missingBefore++;
    const q=reviewQuestion({...item,mode:'reading'}),w=reviewQuestion({...item,mode:'writing'});
    assert.ok(gradeReading(q,item.bopomofo).correct);
    assert.equal(writingWordParts(w)[item.targetIndex],q.bopomofo);
    assert.equal(q.readings[item.targetIndex],q.bopomofo);
    assert.ok(teacherRecording(q.bopomofo));observed.add(teacherRecording(q.bopomofo));
  }
  assert.equal(pool.length,168);assert.equal(missingBefore,13);
  assert.equal(pool.find(q=>q.word==='三個').bopomofo,'˙ㄍㄜ');
  assert.match(teacherRecording(pool.find(q=>q.word==='三個').bopomofo),/s1359\.mp3$/);
});
test('白沙引用的聲調題逐字檢查標音、題面字位、聲調和音檔鍵',()=>{
  let positions=0,ambiguous=0;
  for(const row of active){
    const parts=row.zhuyin.trim().split(/\s+/u),letters=Array.from(row.text);
    assert.equal(parts.length,letters.length);
    if(letters.some((c,i)=>letters.some((d,j)=>c===d&&row.lexicalTones[i]!==row.lexicalTones[j])))ambiguous++;
    observed.add(row.audioUrl);
    for(const [i,part] of parts.entries()){
      const q=checkTone(toneTargetQuestion(row,i,tones.version));
      assert.equal(q.targetCharacter,letters[i]);assert.equal(q.tone,Number(splitBopomofo(part).tone));
      assert.equal(q.audio.split('?')[0],row.audioUrl);positions++;
    }
  }
  assert.deepEqual([active.length,positions,ambiguous],[998,2542,16]);
});
test('同字在不同詞的聲調依各詞保留',()=>{
  const words=new Map(active.map(t=>[t.text,t]));
  for(const [text,ch,reading] of [
    ['你好','好','ㄏㄠˇ'],['好奇','好','ㄏㄠˋ'],['校長','長','ㄓㄤˇ'],['長方形','長','ㄔㄤˊ'],
    ['快樂','樂','ㄌㄜˋ'],['音樂','樂','ㄩㄝˋ'],['銀行','行','ㄏㄤˊ'],['旅行','行','ㄒㄧㄥˊ'],
    ['掃把','掃','ㄙㄠˋ'],['掃地','掃','ㄙㄠˇ'],['歌曲','曲','ㄑㄩˇ'],['曲線','曲','ㄑㄩ'],
    ['高興','興','ㄒㄧㄥˋ'],['興奮','興','ㄒㄧㄥ'],['兒子','子','˙ㄗ'],['原子筆','子','ㄗˇ'],
    ['多少','少','ㄕㄠˇ'],['老老少少','少','ㄕㄠˋ']
  ]){
    const i=Array.from(text).indexOf(ch),row=words.get(text);
    const q=checkTone(toneTargetQuestion(row,i,tones.version));
    assert.equal(row.zhuyin.split(/\s+/)[i],reading);assert.equal(q.tone,Number(splitBopomofo(reading).tone));
  }
});
test('稀疏副本缺的素材與白沙基準 Git 物件逐檔比對，不連線',()=>{
  const tree=execFileSync('git',['ls-tree','-r','HEAD','--','audio/tone-teacher-20261011','audio/teacher-20261018','tone-questions.json'],
    {cwd:fileURLToPath(base),encoding:'utf8',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
  const index=new Map(tree.trim().split(/\r?\n/).map(line=>{const [meta,name]=line.split('\t');return [name,meta.split(' ')[2]];}));
  for(const path of observed){
    const raw=readFileSync(new URL(path,media));
    // Git checks out this text file with CRLF on Windows. Audio stays byte-for-byte.
    const bytes=path==='tone-questions.json'?Buffer.from(raw.toString('utf8').replace(/\r\n/g,'\n')):raw;
    const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(sha,index.get(path),path);
  }
  console.log('已核對的檔案數',observed.size);
});
