import {reviewedAt,recordingKey} from './pronunciation-context.js?v=20261217-polyphone2';

// For material whose recording cannot be changed by changing the answer key.
// Filter out just the conflicting item when drawing a new deck, never on submission.
export function questionPronunciationOK(q){
  if(q?.reviewRequired || q?.pendingReading || !q?.text || typeof q.zhuyin!=='string')return false;
  const chars=Array.from(q.text), phones=q.zhuyin.trim().split(/\s+/u).map(recordingKey);
  if(phones.length!==chars.length || (q.lexicalTones && q.lexicalTones.length!==chars.length))return false;
  return phones.every((s,i)=>{
    if(!/^[ㄅ-ㄩ]{1,3}[ˊˇˋ˙]?$/u.test(s))return false;
    const tone='ˊˇˋ˙'.indexOf(s.at(-1))+2;
    const expected=reviewedAt(q.text,i);
    if(expected && recordingKey(expected)!==s)return false;
    if(q.lexicalTones && q.lexicalTones[i]!==tone)return false;
    // Only the lexical tone is graded. Preserve surface changes like 你好.
    return !(expected && chars[i]==='個' && q.surfaceTones && q.surfaceTones[i]!==tone);
  });
}
