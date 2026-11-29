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
  word.className = 'study-writing-word study-stacked-word';
  word.dir = 'ltr';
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
      for (const symbol of part.replace(/[ˉˊˇˋ˙]/gu, '')) {
        const glyph = document.createElement('span');
        glyph.textContent = symbol;
        symbols.append(glyph);
      }
      symbols.className = 'study-reading-symbols';
      unit.append(symbols);
      if (mark) {
        const tone = document.createElement('span');
        tone.className = mark === '˙' ? 'study-neutral-mark' : 'study-tone-mark';
        tone.textContent = mark;
        unit.append(tone);
      }
    } else {
      unit.className = 'study-word-character';
      unit.textContent = part;
    }
    word.append(unit);
  }
  return word;
}
