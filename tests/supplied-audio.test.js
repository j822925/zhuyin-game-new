import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {audioSource} from '../audio-source.js';
import {SUPPLIED_SYLLABLE_AUDIO,SUPPLIED_TUTOR_AUDIO,SUPPLIED_LISTENING_AUDIO} from '../data/supplied-audio.js';
import {createCatalog,BASE,COMPOUNDS} from '../core.js';
import {tutorClips} from '../little-teacher.js';
import {TEACHER_SYMBOLS,TEACHER_TONES} from '../data/teacher-recordings.js';
import {TUTOR_TONES} from '../data/tutor-tones.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const report=JSON.parse(read('data/supplied-audio-report.json'));
const catalog=createCatalog(JSON.parse(read('data/syllables.json')));
test('1450 processed recordings match release hashes and preserve 89 reused source references',()=>{
 assert.equal(report.sourceCount,1450);assert.equal(report.previousIdentical,164);assert.deepEqual(report.previousDifferent,[]);
 assert.equal(report.files.length,1450);assert.equal(report.files.filter(r=>r.reused).length,89);
 for(const row of report.files){assert.equal(createHash('sha256').update(read(row.path)).digest('hex'),row.sha256,row.file);assert.ok(row.seconds>0&&row.seconds<5);}
});
test('358 exact question replacements preserve tone IDs and 1 legacy fallback',()=>{
 assert.equal(Object.keys(SUPPLIED_SYLLABLE_AUDIO).length,358);
 assert.equal(report.syllables.filter(r=>!r.available).length,1);
 assert.equal(report.syllables.filter(r=>!r.available&&r.enabled).length,0);
 assert.equal(catalog.filter(q=>q.enabled).length,1390);
 assert.deepEqual(catalog.filter(q=>!q.enabled).map(q=>q.id),['s275','s956']);
 for(const q of catalog){
  const row=report.syllables.find(r=>r.id===q.id);
  assert.equal(q.displayLabel,q.id==='s441'?'ㄏㄜˊ':row.label);
  assert.equal(q.enabled,q.id!=='s956'&&(row.enabled||['s90','s137','s139','s150','s167','s257'].includes(q.id)));
  if(row.available){
   assert.equal(report.files.find(a=>a.path===row.path).label,row.label);
   assert.equal(audioSource(row.sourcePath),audioSource(row.path));
   assert.equal(audioSource(row.oldPath),audioSource(row.path));
   const current=q.id==='s441'?'audio/teacher-20261018/s420.mp3':audioSource(row.path);
   if(q.enabled)assert.match(current,/^audio\/teacher-\d+\/[a-zA-Z]+\d+\.mp3$/,q.id);
   assert.equal(audioSource(q.audio),current,q.id);
   assert.equal(audioSource(q.audio+'?x=1#part'),current+'?x=1#part');
   assert.equal(audioSource(current),current);
  }else{assert.equal(q.id,'s275');assert.equal(audioSource(q.audio),q.audio);}
 }
 assert.equal(audioSource('https://other.invalid/audio/syllable-clear/s53.wav'),'https://other.invalid/audio/syllable-clear/s53.wav');
});
test('tutor uses all 37 base plus 22 compound recordings',()=>{
 assert.equal(Object.keys(SUPPLIED_TUTOR_AUDIO).length,59);
 assert.deepEqual(report.units.filter(r=>!r.available),[]);
 for(const q of catalog){
  const clips=tutorClips(q);
  const alone=!q.final&&[...BASE.slice(21),...COMPOUNDS].includes(q.initial);
  const initial=alone?'':q.initial,final=alone?q.initial:q.final;
  const raw=[],played=[];
  if(initial){raw.push(SUPPLIED_TUTOR_AUDIO[initial]);played.push(TEACHER_SYMBOLS[initial]);}
  if(final){
   raw.push(q.tone===1?SUPPLIED_TUTOR_AUDIO[final]:TUTOR_TONES[final+q.tone]);
   played.push(q.tone===1?TEACHER_SYMBOLS[final]:TEACHER_TONES[final+q.tone]);
  }
  assert.deepEqual(clips,[...raw,q.audio],q.id);
  if(q.enabled)assert.deepEqual(clips.map(audioSource),[...played,audioSource(q.audio)],q.id);
  for(const clip of [...clips,...clips.map(audioSource)])assert.ok(existsSync(new URL('../'+clip,import.meta.url)),clip);
 }
});
test('listening uses 37 base plus 22 compounds by symbol, not source numbering',()=>{
 assert.equal(Object.keys(SUPPLIED_LISTENING_AUDIO).length,59);
 for(const [i,symbol] of [...BASE,...COMPOUNDS].entries()){
  const p=i<37?'audio/audio_F'+(i+1)+'.WAV':'audio/compound/c'+String(i-36).padStart(2,'0')+'.mp3';
  const expected=TEACHER_SYMBOLS[symbol];
  assert.ok(expected,symbol);
  assert.equal(audioSource(SUPPLIED_TUTOR_AUDIO[symbol]),expected);
  assert.equal(audioSource(p),expected);assert.equal(audioSource(p+'?v=old#clip'),expected+'?v=old#clip');assert.equal(audioSource(expected),expected);
 }
 assert.equal(SUPPLIED_TUTOR_AUDIO['ㄚ'],'audio/processed-20260925/s_25.mp3');
 assert.equal(SUPPLIED_TUTOR_AUDIO['ㄧ'],'audio/processed-20260925/s_22.mp3');
 assert.equal(audioSource('audio/audio_F22.WAV'),'audio/teacher-20261102/L022.mp3');
 assert.equal(audioSource('audio/audio_F35.WAV'),'audio/teacher-20261018/L035.mp3');
 assert.doesNotMatch(read('teacher-audio.js').toString(),/saveScore|authenticate|submit|workers.dev/);
 assert.equal(report.extraSyllables.length,0);
});
test('game, exam, review, online and family players all load the new resolver',()=>{
 for(const file of ['app.js','exam.js','exam-review.js','online.js','little-teacher.js','teacher-audio.js'])assert.match(read(file).toString(),/audio-source.js\?v=20261212-retakes1/,file);
 for(const [page,file] of [['index','game-boot'],['grade2','game-boot'],['exam','exam'],['online','online'],['parents','parents']]){
  const version=file==='game-boot'?'20261229-plaza1':file==='exam'?'20261229-classfix3':'20261220-health1';
  assert(read(page+'.html').toString().includes(file+'.js?v='+version),file);
 }
 assert.match(read('teacher.html').toString(),/teacher\.js\?v=20261220-health1/);
 for(const file of ['app.js','adventure-encounters.js','adventure-mixed-questions.js','zhuyin-helper.js','teacher-audio.js'])assert(read(file).toString().includes('data/syllables.json?v=20261212-retakes1'),file);
 assert(read('new-player-stage.js').toString().includes('hanzi.js?v=20261221-entry1'));
 for(const file of ['tone','reading','arithmetic','hanzi-copy'])assert(read('new-player-stage.js').toString().includes(file+'.js?v=20261220-health1'),file);
});
