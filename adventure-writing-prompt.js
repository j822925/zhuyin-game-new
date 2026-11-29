export function writingWordParts(question) {
  return Array.from(question.word, (character, index) => {
    if (index === question.targetIndex) return question.bopomofo;
    // Some older word examples repeat the answer elsewhere in the word.
    return character === question.character ? '□' : character;
  });
}

export function writingWordElement(question) {
  const parts = writingWordParts(question);
  const word = document.createElement('div');
  word.className = 'study-writing-word';
  word.lang = 'zh-Hant-TW';
  word.setAttribute('role', 'group');
  word.setAttribute('aria-label', '看注音寫國字，' + parts.join(''));
  for (const [index, part] of parts.entries()) {
    const unit = document.createElement('span');
    unit.setAttribute('aria-hidden', 'true');
    if (index === question.targetIndex) {
      unit.className = 'study-target-reading';
      const symbols = document.createElement('span');
      const mark = part.match(/[ˊˇˋ˙]/u)?.[0];
      symbols.textContent = mark ? part.replace(mark, '') : part;
      symbols.className = 'study-reading-symbols';
      unit.append(symbols);
      if (mark) {
        const tone = document.createElement('span');
        tone.className = mark === '˙' ? 'study-neutral-mark' : 'study-tone-mark';
        tone.textContent = mark;
        unit.append(tone);
      }
    } else {
      unit.textContent = part;
    }
    word.append(unit);
  }
  return word;
}
