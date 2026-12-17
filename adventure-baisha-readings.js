// POLYPHONE-20261217. Only adapt copies at the Baisha question boundary.
import {normalizeBopomofo, splitBopomofo} from './hanzi-bank.js';
import {HANZI_AUDIO} from './data/hanzi-teacher-audio.js';
import {writingWordParts} from './adventure-writing-prompt.js';
import {reviewedAt} from './pronunciation-context.js?v=20261217-polyphone2';

function pending() {
  throw Object.assign(new Error('這題的讀音待核，請重新讀題。'), {code:'baisha_reading_review'});
}
// hanzi-bank normalizes the light dot to the front. The teacher audio
// index uses a final dot. Use one spelling for display, grading and playback.
function audioKey(reading) {
  if (typeof reading !== 'string') pending();
  try {
    const value = normalizeBopomofo(reading.replace(/5$/u,'˙'));
    return value.startsWith('˙') ? value.slice(1)+'˙' : value;
  } catch { pending(); }
}
function approvedReading(text,index) {
  const chars=Array.from(text);
  const reviewed=reviewedAt(text,index);
  if (reviewed) return audioKey(reviewed);
  if (chars[index] !== '個') return;
  // Do not match a counter in 一個人、兩個人、這個人 as the word 個人.
  if (chars[index+1] === '人') {
    const before=chars.slice(0,index).join('');
    const after=chars.slice(index+2).join('');
    if ((!before || /[「『（，。！？\s]$/u.test(before)) &&
        (!after || /^(資料|意見|隱私|用品|[」』），。！？\s])/u.test(after))) return 'ㄍㄜˋ';
  }
}
function aligned(text,readings) {
  if (!Array.isArray(readings) || readings.length!==Array.from(text).length) pending();
  return readings.map((reading,index)=>approvedReading(text,index) ?? audioKey(reading));
}
const tones=['一聲','ˊ','ˇ','ˋ','˙'];
export function checkTone(q) {
  const chars=Array.from(q.label), i=q.targetIndex;
  if (!Number.isInteger(i) || !chars[i] || (q.targetCharacter && q.targetCharacter!==chars[i])) pending();
  const tone=Number(q.tone ?? (tones.indexOf(q.answer)+1));
  const expected=approvedReading(q.label,i);
  // A conflicting whole-word recording must be reviewed together with its key.
  if (!q.audio || !Number.isInteger(tone) || tone<1 || tone>5 ||
      (expected && Number(splitBopomofo(expected).tone)!==tone)) pending();
  return q;
}
export function reviewQuestion(q) {
  if (q.mode==='tone') return checkTone(q);
  if (!['reading','writing','weekly'].includes(q.mode)) return q;
  if (q.reviewRequired) pending();
  const {character,word,targetIndex:i}=q;
  if (!word) {
    // Single-character weekly cards cannot disambiguate these attested readings.
    if (q.mode!=='weekly' || !character || '個一不好子長樂掃行曲少興朵巴頭'.includes(character)) pending();
    return {...q,bopomofo:audioKey(q.bopomofo)};
  }
  const chars=Array.from(word);
  if (!Number.isInteger(i) || !character || chars[i]!==character) pending();
  if (character==='個' && !approvedReading(word,i) &&
      (chars.length===1 || chars[i+1]==='人')) pending();
  const result={...q};
  if (q.readings) result.readings=aligned(word,q.readings);
  if (q.hintReadings) {
    if (!q.hint) pending();
    result.hintReadings=aligned(q.hint,q.hintReadings);
  }
  const expected=approvedReading(word,i);
  const key=expected ?? audioKey(q.bopomofo);
  if (!expected && result.readings && result.readings[i]!==key) pending();
  result.bopomofo=key;
  result.prompt=q.mode==='writing' ? writingWordParts(result).join('') :
    chars.map((ch,j)=>j===i?'【'+ch+'】':ch).join('');
  return result;
}
export function chapterSource(factory) {
  return ()=>{
    const source=factory();
    return {current:()=>source.current(),async next(signal){
      return reviewQuestion(await source.next(signal));
    }};
  };
}
export function teacherRecording(reading) {
  return HANZI_AUDIO[audioKey(reading)];
}
// Legacy saves keep the word and prompt, but no independent targetIndex.
export function reviewSavedQuestion(q) {
  if (!q.keys) {
    const old=/^聽「([^」]+)」，(?:第(\d+)字)?「([^」]+)」是第幾聲？$/u.exec(q.prompt);
    if (old) {
      const chars=Array.from(old[1]);
      if (!old[2] && chars.filter(ch=>ch===old[3]).length!==1) pending();
      checkTone({label:old[1],targetIndex:old[2]?Number(old[2])-1:chars.indexOf(old[3]),
        targetCharacter:old[3],tone:q.answer,audio:q.audio});
    }
    return q;
  }
  const match=/^替「([^」]+)」裡的「([^」]+)」拼出讀音。$/u.exec(q.prompt);
  if (!match || match[1]!==q.word) pending();
  const chars=Array.from(q.word), character=match[2];
  if (chars.filter(ch=>ch===character).length!==1) pending();
  const {bopomofo:answer}=reviewQuestion({mode:'reading',word:q.word,character,
    targetIndex:chars.indexOf(character),bopomofo:q.answer});
  return {...q,answer,choices:[...new Set(q.choices.map(c=>c===q.answer?answer:c))]};
}
