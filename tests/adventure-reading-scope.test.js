import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {battleModes} from '../adventure-mixed-questions.js';
import {questionsFor,taughtReading} from '../adventure-learning-access.js';
import {HANZI_AUDIO} from '../data/hanzi-teacher-audio.js';
test('island reading requires both the taught lesson and taught sound, with a playable recording for 飯',()=>{
 const config={symbols:['ㄈ','ㄢ'],compounds:[]};
 const data={scope:{lessonIds:['one'],termId:'t'},catalog:{lessons:[{id:'one',termId:'t'}],items:[{id:'rice',lessonId:'one',enabled:true,character:'飯',examples:[{word:'吃飯',readings:['ㄔ','ㄈㄢˋ'],targetIndex:1}]}]}};
 assert(taughtReading('ㄈㄢˋ',config));
 assert.equal(questionsFor('reading',data,config)[0].character,'飯');
 assert.equal(questionsFor('reading',data,{...config,symbols:['ㄈ']}).length,0);
 assert.equal(questionsFor('reading',{...data,scope:{lessonIds:[]}},config).length,0);
 assert(existsSync(new URL('../'+HANZI_AUDIO['ㄈㄢˋ'],import.meta.url)));
 assert(!battleModes.includes('copy'));assert(!battleModes.includes('name-copy'));
});
