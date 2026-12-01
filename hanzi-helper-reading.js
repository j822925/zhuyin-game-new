export function normalized(value){
  return value.trim().replace(/一/g,'ㄧ').replace(/ˉ/g,'').replace(/˙/g,'')+(value.includes('˙')?'˙':'');
}
export function annotated(character,reading){
  const unit=document.createElement('span');unit.className='ruby-unit';
  unit.append(character);
  const phones=[...new Set(reading.split(/[;；]/))];
  for(const raw of phones){
    const value=normalized(raw),tone=value.match(/[ˊˇˋ˙]/)?.[0]||'ˉ';
    const vertical=document.createElement('span');vertical.className='ruby-phone';vertical.setAttribute('aria-hidden','true');
    for(const symbol of value.replace(/[ˊˇˋ˙]/g,'')){
      const glyph=document.createElement('span');glyph.textContent=symbol;vertical.append(glyph);
    }
    const mark=document.createElement('span');mark.className=tone==='˙'?'light':'tone';mark.textContent=tone;vertical.append(mark);unit.append(vertical);
  }
  unit.setAttribute('aria-label',character+' '+phones.join('、'));
  return unit;
}
export function definitionParagraph(raw,entries){
  const line=document.createElement('p');
  for(const token of raw.split('&&')){
    const m=token.trim().match(/^(\p{Script=Han})\s*(?:([ㄅ-ㄩ一ˊˇˋ˙]+)|\(([ㄅ-ㄩ一ˊˇˋ˙;]+)\))$/u);
    if(m)line.append(annotated(m[1],m[2]||m[3]));
    else if(entries.has(token.trim())&&!entries.get(token.trim())[1].includes(' '))line.append(annotated(token.trim(),entries.get(token.trim())[1]));
    else line.append(token);
  }
  return line;
}
export function matches(index,query){
  const q=query.trim().normalize('NFC');
  if(!q)return [];
  if(/^[ㄅ-ㄩˊˇˋ˙ˉ\s]+$/.test(q)){
    const key=normalized(q.replace(/\s/g,'')),exact=/[ˊˇˋ˙ˉ]/.test(q);
    return [...index.values()].filter(([,readings])=>readings.split(' ').some(s=>{
      const phon=normalized(s);return exact?phon===key:phon.replace(/[ˊˇˋ˙]/g,'')===key;
    })).map(row=>row[0]);
  }
  return [...new Set([...q].filter(ch=>index.has(ch)))];
}
