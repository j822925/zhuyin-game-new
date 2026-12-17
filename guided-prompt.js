import {setVerticalSymbols} from './spelling-layout.js';
import {questionReading,targetOf} from './pronunciation-context.js?v=20261217-polyphone2';

export function syllable(reading) {
  const unit=document.createElement('span');
  unit.className='syllable';
  unit.setAttribute('role','img');
  unit.setAttribute('aria-label',reading);
  const symbols=reading.replace(/[ˉˊˇˋ˙]/gu,'');
  if(symbols)setVerticalSymbols(unit,symbols);
  const tone=reading.match(/[ˉˊˇˋ˙]/u)?.[0];
  if(tone){
    const mark=document.createElement('span');
    mark.className=tone==='˙'?'neutral':'tone';
    mark.setAttribute('aria-hidden','true');
    mark.textContent=tone;
    unit.append(mark);
  }
  return unit;
}

export function readingPrompt(q){
  const target=targetOf(q);
  if(!target || target.word===q.character)return q.character;
  const word=document.createElement('span');
  word.className='read-word';
  const chars=Array.from(target.word);
  word.setAttribute('aria-label',target.word+'，請拼第'+(target.index+1)+'個字');
  const focus=document.createElement('mark');
  focus.textContent=q.character;
  word.append(chars.slice(0,target.index).join(''),focus,chars.slice(target.index+1).join(''));
  return word;
}

export function writingPrompt(q){
  const word=document.createElement('span');
  word.className='word-column';
  // The blank in the saved question identifies the selected occurrence, including repeated characters.
  const target=targetOf(q);
  const context=target ? Array.from(target.word).map((ch,i)=>i===target.index?'□':ch) : '□';
  for(const ch of context){
    if(ch==='□'){word.append(syllable(questionReading(q)));continue;}
    const han=document.createElement('span');
    han.className='word-character';
    han.textContent=ch;
    word.append(han);
  }
  return word;
}

export function phoneticFeedback(text){
  const content=document.createDocumentFragment();
  for(const part of text.split(/(˙?[ㄅ-ㄩ]+[ˉˊˇˋ˙]?)/u)){
    content.append(/[ㄅ-ㄩ]/u.test(part)?syllable(part):part);
  }
  return content;
}
