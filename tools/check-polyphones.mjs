// Offline editorial check. No user answers, API, credentials or large dictionaries in the student download.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {PRONUNCIATIONS as dictionary, PRONUNCIATION_SYLLABLES as syllables} from '../reading-pronunciation-data.js';
import {recordingKey as key, reviewedAt, reviewedWords, targetOf, lessonZhuyin, classifierReading} from '../pronunciation-context.js';
import {splitBopomofo} from '../hanzi-bank.js';
import {HANZI_AUDIO} from '../data/hanzi-teacher-audio.js';
import {ACTIONS} from '../annual-challenge-bank.js';
import {cards} from '../weekly-hanzi-bank.js';
import {weeklyReadings, weeklyAudio} from '../weekly-word-readings.js';
import {READING_WORDS} from '../reading-core.js';
import {classroomWord} from '../word-challenge-core.js';

const file=f=>new URL('../'+f,import.meta.url);
const load=f=>JSON.parse(fs.readFileSync(file(f),'utf8'));
const phones=v=>Array.isArray(v)?v.map(key):typeof v==='string'&&v.trim()?v.trim().split(/\s+/u).map(key):[];
const dict=w=>!Object.hasOwn(dictionary,w)?[]:dictionary[w].split('|').map(r=>r.split('.').map(k=>key(syllables[parseInt(k,36)])));
const toneOf=r=>'ˊˇˋ˙'.indexOf(r.at(-1))+2;
const audioExists=f=>typeof f==='string' && /^audio\/[-\w/]+\.mp3$/u.test(f) && fs.existsSync(file(f));
const distinct=rows=>new Set(rows.map(r=>r.join(' ')));

export function audit(data, source='新題'){
  const issues=[], total={source,checked:0,confirmed:0,review:0,errors:0,skipped:0};
  function check(q,id){
    if(!q || typeof q!=='object')q={};
    if(q.source==='personal-name'||/^name:/.test(q.id||'')||q.mode==='math'){total.skipped++;return;}
    const target=targetOf(q), word=q.word||q.text||target?.word||'', chars=typeof word==='string'?Array.from(word):[];
    const rs=phones(q.readings??q.zhuyin), single=key(q.reading??q.bopomofo);
    const idx=target?.index??q.targetIndex;
    const errors=[], notes=[], n=++total.checked;
    if(q.reviewRequired || q.pendingReading)notes.push('題源已標為待核');
    if(!chars.length || !/^\p{Script=Han}+$/u.test(word))errors.push('缺完整詞語或含非國字，請先按句切詞');
    if(q.character && !target)errors.push('目標字與題面不符或缺字位');
    if(idx!=null && (!Number.isInteger(idx)||!chars[idx]))errors.push('目標超出詞語範圍');
    if(!rs.length && (!single || idx==null))errors.push('缺逐字標音或指定字的讀音');
    if(rs.length && rs.length!==chars.length)errors.push('字數與音節數不符');
    if(rs.length && single && idx!=null && rs[idx]!==single)errors.push('例詞與答案不符');
    const known=rs.length ? rs : chars.map((_,i)=>i===idx?single:null);
    const checkIndices=rs.length?chars.map((_,i)=>i):[idx];
    for(const i of checkIndices){
      if(!known[i]){errors.push('缺讀音');continue;}
      try{splitBopomofo(known[i]);}catch{errors.push('注音格式錯誤');continue;}
      const expected=reviewedAt(word,i);
      if(expected && key(expected)!==known[i])errors.push('第'+(i+1)+'字「'+chars[i]+'」應為 '+expected);
      if(q.requireClip && !audioExists(HANZI_AUDIO[known[i]]) && !audioExists(weeklyAudio[word]))errors.push('缺對應錄音 '+known[i]);
    }
    if(q.lexicalTones && (!Array.isArray(q.lexicalTones)||q.lexicalTones.length!==chars.length||
        known.some((s,i)=>s&&q.lexicalTones[i]!==toneOf(s))))errors.push('答案聲調和標音不符');
    if(q.audioUrl!=null && !audioExists(q.audioUrl))errors.push('找不到題目錄音');
    const exact=typeof word==='string' ? dict(word) : [];
    const reviewed=Object.hasOwn(reviewedWords,word);
    if(!errors.length&&!reviewed){
      const refs=distinct(exact.map(row=>checkIndices.map(i=>row[i])));
      if(refs.size&&!refs.has(checkIndices.map(i=>known[i]).join(' ')))notes.push('與整詞索引不同，核對詞義與教學讀法');
      else if(refs.size>1)notes.push('整詞有多種讀法，需依語意核對');
      else if(!refs.size && !checkIndices.every(i=>reviewedAt(word,i)))notes.push('缺整詞依據，需核對完整語境');
      else if(chars.length===1 && dict(word).length>1)notes.push('單字有多個讀音，補詞例');
    }
    const state=errors.length?'errors':notes.length?'review':'confirmed';
    total[state]++;
    if(state!=='confirmed')issues.push({source,id:id||n,word,reading:known.map(v=>v||'□').join(' '),state,reason:[...new Set([...errors,...notes])].join('、')});
    if(q.hint||q.hintReadings)check({word:q.hint,readings:q.hintReadings},String(id||n)+'-提示');
  }
  if(Array.isArray(data?.items)){
    for(const item of data.items){
      if(!item.examples?.length){check({},item.id);continue;}
      item.examples.forEach((ex,i)=>check({...ex,character:item.character,reviewRequired:item.reviewRequired||ex.reviewRequired,requireClip:true},item.id+':'+i));
    }
  }else{
    const rows=Array.isArray(data)?data:data?.questions??[data];
    for(const q of rows)check(q,q?.id);
  }
  if(!total.checked&&!total.skipped)throw Error('沒有可核對的題目');
  return {total,issues};
}

export function checkProject(){
  const tones=load('tone-questions.json').questions.filter(q=>q.enabled!==false);
  const weekly=cards.flatMap(c=>c.words.map((word,i)=>({id:c.char+'-'+i,word,zhuyin:weeklyReadings[word],requireClip:true,audioUrl:weeklyAudio[word]})));
  const challenge=load('data/word-challenge-bank.json').map(row=>{
    const [word,zhuyin,id]=classroomWord(row);
    return {word,zhuyin,audioUrl:id?'audio/tone-teacher-20261011/'+id+'.mp3':undefined};
  });
  const byAudio=new Map(tones.map(q=>[q.audioUrl,q]));
  for(const q of [...weekly,...challenge])if(q.audioUrl){
    const match=byAudio.get(q.audioUrl);
    if(match?.text!==q.word||phones(match.zhuyin).join(' ')!==phones(q.zhuyin).join(' '))throw Error(q.word+' 的整詞錄音與標音不一致');
  }
  const results=[
    audit(load('data/hanzi-curriculum.json'),'國字例詞及提示'),
    audit(tones,'聲調'),audit(ACTIONS,'年度活動'),audit(weekly,'每週認字'),audit(challenge,'森林抽詞'),
    audit(READING_WORDS.map(q=>({...q,zhuyin:lessonZhuyin(q)})),'朗讀題面')
  ];
  const helper=load('data/hanzi-helper/index.json');
  let classifier=0;
  for(let i=0;i<64;i++){
    const shard=load('data/hanzi-helper/'+String(i).padStart(2,'0')+'.json');
    for(const [ch,entries] of Object.entries(shard))for(const [,raw,words] of entries){
      function checkCounters(chars,readings){
        for(const [i,c] of chars.entries()){
          const expected=classifierReading(chars,i);
          if(!expected)continue;
          if(c==='個')classifier++;
          if(key(readings[i])!==expected)throw Error('國字小幫手「'+ch+'」的「'+c+'」應為 '+expected);
        }
      }
      for(const line of [raw,...words.map(w=>w[3]||'')]){
        if(!line.includes('個'))continue;
        const tokens=line.split('&&').map(s=>s.trim().match(/^(\p{Script=Han})([ㄅ-ㄩ一ˊˇˋ˙]+)$/u));
        checkCounters(tokens.map(m=>m?.[1]||' '),tokens.map(m=>m?.[2]));
      }
      for(const [word,reading] of words)if(word.includes('個'))checkCounters(Array.from(word),phones(reading));
    }
  }
  if(!classifier)throw Error('字典格式變更，請更新檢查程式');
  return {summary:results.map(r=>r.total),dictionary:{headwords:helper.length,classifier},issues:results.flatMap(r=>r.issues)};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),files=args.filter(s=>!s.startsWith('--'));
  const incoming=files.map(f=>audit(JSON.parse(fs.readFileSync(f,'utf8'))));
  const report=files.length?{summary:incoming.map(r=>r.total),issues:incoming.flatMap(r=>r.issues)}:checkProject();
  if(args.includes('--json'))console.log(JSON.stringify(report,null,2));
  else{
    console.table(report.summary);
    if(report.dictionary)console.log('國字小幫手',report.dictionary);
    const list=report.issues.filter(row=>files.length||args.includes('--all')||row.state==='errors');
    if(list.length)console.table(list);
    if(report.issues.some(r=>r.state==='review'))console.log('待核項目須看詞義，缺整詞索引不代表讀錯。用 --all 查看。');
  }
  if(report.issues.some(r=>r.state==='errors'))process.exitCode=1;
  else if((files.length||args.includes('--strict'))&&report.issues.length)process.exitCode=2;
}
