import {normalizeBopomofo, questionPool, splitBopomofo} from './hanzi-bank.js';
import {reviewedAt,reviewedSequence,recordingKey as teacherKey} from './pronunciation-context.js?v=20261217-polyphone2';

// Keep the classroom spelling for grading. The recording index puts the dot last.
export function canonicalReading(value) {
  return normalizeBopomofo(typeof value === 'string' ? value.trim().replace(/5$/u, '˙') : value);
}
export function recordingKey(reading) {
  return teacherKey(canonicalReading(reading));
}
export function markTarget(text, index) {
  return [...text].map((c, i) => i === index ? '【' + c + '】' : c).join('');
}

function checkedReadings(text, readings) {
  const chars = typeof text === 'string' ? [...text] : [];
  if (!chars.length || !Array.isArray(readings) || readings.length !== chars.length) {
    throw Error('字數和注音數不符');
  }
  return reviewedSequence(text, Array.from(readings, canonicalReading)).map(canonicalReading);
}

// Prepare a copy before the shared pool reads it. Sparse example slots preserve
// the original question IDs when a single damaged example is held for review.
export function battleWordPool(data, mode, review) {
  const {catalog, scope} = data;
  if (!Array.isArray(catalog?.items) || !Array.isArray(scope?.lessonIds)) return [];
  if (!Array.isArray(catalog.lessons)) return [];
  const selected = new Set(scope.lessonIds.map(String));
  const lessons = new Set(catalog.lessons.filter(l => !scope.termId || l.termId === scope.termId).map(l => l.id));
  const pending = (id, reason) => review?.({status:'待核', id, reason});
  const items = [];
  for (const item of catalog.items) {
    if (!item?.enabled || !selected.has(item.lessonId) || !lessons.has(item.lessonId)) continue;
    if (item.reviewRequired) { pending(item.id, '教材標為待核'); continue; }
    if (!Array.isArray(item.examples)) { pending(item.id, '缺少例詞'); continue; }
    const examples = [];
    item.examples.forEach((e, index) => {
      const id = item.id + ':' + index;
      if (e?.reviewRequired) { pending(id, '例詞標為待核'); return; }
      const chars = typeof e?.word === 'string' ? [...e.word] : [];
      if (!item.character || chars.length < 2 || !Number.isInteger(e.targetIndex) || chars[e.targetIndex] !== item.character) {
        pending(id, '詞語或目標字位不符');
        return;
      }
      try {
        const checked = {...e, readings:checkedReadings(e.word, e.readings)};
        if (e.hint !== undefined || e.hintReadings !== undefined) {
          if (typeof e.hint !== 'string' || e.hint.includes(item.character)) throw Error('提示包含目標字或格式錯誤');
          checked.hintReadings = checkedReadings(e.hint, e.hintReadings);
        }
        examples[index] = checked;
      } catch (err) { pending(id, err.message); }
    });
    if (examples.length) items.push({...item, examples});
  }
  const pool = questionPool({...catalog, items}, scope.lessonIds, mode, {termId:scope.termId});
  // The same displayed word must not grade differently across lessons.
  const key = q => q.word + '/' + q.targetIndex;
  const expected = new Map();
  for (const q of pool) {
    const k = key(q);
    expected.set(k, !expected.has(k) || expected.get(k) === q.bopomofo ? q.bopomofo : null);
  }
  return pool.filter(q => {
    if (expected.get(key(q))) return true;
    pending(q.id, '同詞同字位有多種答案');
    return false;
  });
}

// A weekly card has no aligned readings. Only reuse a complete, taught
// example for that card. Never borrow the first reading for a bare character.
export function weeklyExample(card, taught, review) {
  if (card?.reviewRequired) { review?.({status:'待核', reason:'週卡標為待核'}); return; }
  let reading;
  try { reading = canonicalReading(card?.reading); }
  catch { review?.({status:'待核', reason:'週卡讀音有誤'}); return; }
  const words = card.word ? [card.word] : card.words;
  const related = taught.filter(q => q.character === card.char);
  const same = related.filter(q => q.bopomofo === reading);
  const match = same.find(q => (!words?.length || (Array.isArray(words) && words.includes(q.word)))
    && (card.targetIndex === undefined || card.targetIndex === q.targetIndex));
  if (match) return {...match, prompt:markTarget(match.word, match.targetIndex)};
  if (related.length) review?.({status:'待核', reason:'週卡缺少同詞同音的已教例詞'});
}

// A whole-word recording cannot be corrected by changing just its answer.
// Preserve deliberate surface sandhi; compare written tones to lexical tones.
export function toneContextOK(q, review) {
  try {
    if (q.reviewRequired) throw Error('聲調題標為待核');
    const chars = [...q.text];
    if (typeof q.zhuyin !== 'string' || !q.audioUrl) throw Error('聲調題缺少注音或錄音');
    const readings = q.zhuyin.trim().split(/\s+/u).map(canonicalReading);
    if (readings.length !== chars.length) throw Error('聲調題字數不符');
    const expected = reviewedSequence(q.text, readings).map(canonicalReading);
    for (const [i, ch] of chars.entries()) {
      if (readings[i] !== expected[i] || (ch === '個' && reviewedAt(q.text,i) && q.surfaceTones[i] !== q.lexicalTones[i])) {
        throw Error('整詞錄音與指定讀音需複核');
      }
      if (Number(splitBopomofo(readings[i]).tone) !== q.lexicalTones[i]) {
        throw Error('題面注音與答案不符');
      }
    }
    return true;
  } catch (err) {
    review?.({status:'待核', id:q.id, reason:err.message});
    return false;
  }
}
