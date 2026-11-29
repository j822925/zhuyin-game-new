export function showNameWritingPrompt(element, reading) {
  const hint = document.createElement('small');
  hint.textContent = '請寫出你的姓名中的';
  hint.style.cssText = 'font-size:clamp(16px,.75em,21px);line-height:1.3;letter-spacing:normal';
  const syllable = document.createElement('span');
  syllable.textContent = reading;
  syllable.style.whiteSpace = 'nowrap';
  element.replaceChildren(hint, ' ', syllable);
}
