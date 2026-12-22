// Phrase-specific readings for the hunger prompt. Keep Chinese text intact
// for speech, accessible names and existing button selectors.
export const hungerReadings=new Map([
 ['我好餓喔','ㄨㄛˇ ㄏㄠˇ ㄜˋ ㄛ'],
 ['先吃點東西吧','ㄒㄧㄢ ㄔ ㄉㄧㄢˇ ㄉㄨㄥ ˙ㄒㄧ ˙ㄅㄚ'],
 ['咕嚕','ㄍㄨ ㄌㄨ'],
 ['吃東西','ㄔ ㄉㄨㄥ ˙ㄒㄧ'],
 ['吃一份','ㄔ ㄧˊ ㄈㄣˋ'],
 ['體力','ㄊㄧˇ ㄌㄧˋ'],
 ['挑戰需要','ㄊㄧㄠˇ ㄓㄢˋ ㄒㄩ ㄧㄠˋ'],
 ['點','ㄉㄧㄢˇ'],
 ['沒有食物了','ㄇㄟˊ ㄧㄡˇ ㄕˊ ㄨˋ ˙ㄌㄜ'],
 ['去農場種田','ㄑㄩˋ ㄋㄨㄥˊ ㄔㄤˇ ㄓㄨㄥˋ ㄊㄧㄢˊ'],
 ['體力夠了','ㄊㄧˇ ㄌㄧˋ ㄍㄡˋ ˙ㄌㄜ'],
 ['繼續冒險吧','ㄐㄧˋ ㄒㄩˋ ㄇㄠˋ ㄒㄧㄢˇ ˙ㄅㄚ']
]);

// Stack horizontal glyphs one by one. This keeps ㄧ horizontal even when
// Safari applies vertical text substitutions. Tones have their own lane.
export function guideText(phrase){
 const sounds=hungerReadings.get(phrase)?.split(' ');
 if(!sounds||sounds.length!==phrase.length)return document.createTextNode(phrase);
 const word=document.createElement('span');word.className='snack-word';
 for(const [i,glyph] of [...phrase].entries()){
  const syllable=sounds[i],tone=syllable.match(/[ˊˇˋ˙]/)?.[0]||'';
  const character=document.createElement('span'),reading=document.createElement('span');
  character.className='snack-char';reading.className='snack-reading';
  reading.setAttribute('aria-hidden','true');
  reading.dataset.symbols=[...syllable.replace(tone,'')].join('\n');
  reading.dataset.tone=tone;
  character.append(glyph,reading);word.append(character);
 }
 return word;
}

export function foodAction(button,farm){
 button.dataset.foodAction=farm?'farm':'eat';
 button.replaceChildren(farm?'🌱 ':'🍙 ',guideText(farm?'去農場種田':'吃東西'));
}
