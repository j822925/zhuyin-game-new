// New teaching materials only. Never rewrite a name, a saved attempt or a learner's answer.
import {COMMON_WORD_READINGS} from './helper-common-readings.js?v=20261217-polyphone2';

// Only apply stable word senses to a new answer key. The helper also has
// suggestions (e.g. 好吃) which should never overwrite another valid meaning.
const stable = '銀行 行走 學校 長大 長高 長短 校長 音樂 快樂 樂器 重新 重複 重要 重量 還書 還錢 還給 還有 還要 還沒 還是 教書 教室 教師 數學 數量 數星星 數數字 天空 空地 空位 有空 種子 種類 種花 種菜 種樹 著火 睡著 覺得 睡覺 感覺 背後 少年 請假 假日 真假 一杯 一千 一起 不是 不要'.split(' ');
export const reviewedWords = Object.freeze({
  ...Object.fromEntries(stable.map(w => [w, COMMON_WORD_READINGS[w]])),
  '這個':'ㄓㄜˋ ㄍㄜ˙', '那個':'ㄋㄚˋ ㄍㄜ˙', '哪個':'ㄋㄚˇ ㄍㄜ˙', '每個':'ㄇㄟˇ ㄍㄜ˙',
  '一個':'ㄧˊ ㄍㄜ˙', '兩個':'ㄌㄧㄤˇ ㄍㄜ˙', '三個':'ㄙㄢ ㄍㄜ˙', '十個':'ㄕˊ ㄍㄜ˙', '幾個':'ㄐㄧˇ ㄍㄜ˙',
  '一個人':'ㄧˊ ㄍㄜ˙ ㄖㄣˊ', '兩個人':'ㄌㄧㄤˇ ㄍㄜ˙ ㄖㄣˊ', '第一個':'ㄉㄧˋ ㄧ ㄍㄜ˙',
  '十二個月':'ㄕˊ ㄦˋ ㄍㄜ˙ ㄩㄝˋ', '伸個懶腰':'ㄕㄣ ㄍㄜ˙ ㄌㄢˇ ㄧㄠ', '畫一個愛心':'ㄏㄨㄚˋ ㄧˊ ㄍㄜ˙ ㄞˋ ㄒㄧㄣ',
  '個人':'ㄍㄜˋ ㄖㄣˊ', '個性':'ㄍㄜˋ ㄒㄧㄥˋ', '個子':'ㄍㄜˋ ㄗ˙', '大個子':'ㄉㄚˋ ㄍㄜˋ ㄗ˙',
  '寶寶':'ㄅㄠˇ ㄅㄠ˙', '耳朵':'ㄦˇ ㄉㄨㄛ˙', '嘴巴':'ㄗㄨㄟˇ ㄅㄚ˙', '底下':'ㄉㄧˇ ㄒㄧㄚˋ',
  '一些':'ㄧˋ ㄒㄧㄝ', '一共':'ㄧˊ ㄍㄨㄥˋ', '等一下':'ㄉㄥˇ ㄧˊ ㄒㄧㄚˋ'
});

export function recordingKey(value) {
  const s=String(value ?? '').trim().replaceAll('一','ㄧ').replace(/ˉ$/u,'').replace(/^([ㄅ-ㄩ]{1,3})5$/u,'$1˙');
  return s.startsWith('˙') ? s.slice(1)+'˙' : s;
}

// Use the original characters, before splitting 一個人 into 一 + 個人.
// This function is also embedded in the teacher editor and worker.
export function classifierReading(chars,i) {
  if (chars[i]==='一' && chars[i+1]==='個') {
    // The class writes the spoken tone in 一個 but keeps the ordinal in 第一個.
    return /第[零〇一二兩三四五六七八九十百千萬]*$/u.test(chars.slice(0,i).join('')) ? 'ㄧ' : 'ㄧˊ';
  }
  if (chars[i] !== '個' || i < 1) return;
  const prev=chars[i-1];
  if (/^[這那哪每某幾各整半單零〇一二兩三四五六七八九十百千萬億兆數多來好些上下0-9０-９]$/u.test(prev))return 'ㄍㄜ˙';
  // Preserve lexical uses such as 有個性、找個人資料 and 小個子.
  const tail=chars.slice(i+1,i+4).join('');
  if (/^(性|子|別|體|位|中|人(?:資料|意見|用品|隱私|檔案))/u.test(tail))return;
  if (prev==='個' && /^[這那哪每幾一二兩三四五六七八九十]$/u.test(chars[i-2]))return 'ㄍㄜ˙';
  if (/^[伸畫做吃找拿買送打說寫問換叫睡看種戴帶借選挑唱讀開放捏裝有沒是像當]$/u.test(prev) && /^\p{Script=Han}/u.test(tail))return 'ㄍㄜ˙';
}

export function reviewedAt(word, index) {
  const chars=Array.from(word || '');
  return classifierReading(chars,index) ?? reviewedWords[word]?.split(' ')[index];
}

export function reviewedSequence(word, readings) {
  const chars=Array.from(word || '');
  if (chars.length !== readings.length) return readings.slice();
  const exact=reviewedWords[word]?.split(' ');
  return readings.map((s,i)=>classifierReading(chars,i) ?? exact?.[i] ?? s);
}

// Use the actual occurrence selected by the teacher, including repeated characters.
export function targetOf(q) {
  if (!q?.character || q.source==='personal-name' || Array.from(q.character).length!==1) return;
  const context=Array.from(q.context || ''), blank=context.indexOf('□');
  if (blank>=0) {
    if (context.lastIndexOf('□')!==blank) return;
    context[blank]=q.character;
    const word=context.join('');
    if (q.word && q.word!==word) return;
    return {word,index:blank};
  }
  const chars=Array.from(q.word || ''), index=q.targetIndex ?? chars.indexOf(q.character);
  if (!Number.isInteger(index) || chars[index]!==q.character ||
      (q.targetIndex==null && chars.lastIndexOf(q.character)!==index)) return;
  return {word:q.word,index};
}

export function questionReading(q) {
  const target=targetOf(q);
  return (target && reviewedAt(target.word,target.index)) ?? q.reading;
}

// Presentation only. The original reading target remains the ID used by the server and ASR.
export function lessonZhuyin(q) {
  if (!q?.word || !q.zhuyin || q.source==='personal-name') return q?.zhuyin;
  return reviewedSequence(q.word,q.zhuyin.trim().split(/\s+/u)).join(' ');
}
