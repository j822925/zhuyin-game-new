// Same answer pad for practice, exams and a teacher's trial. No answer is passed in.
const initials=[...'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ',''];
const finals=[...'ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩ','ㄧㄚ','ㄧㄛ','ㄧㄝ','ㄧㄞ','ㄧㄠ','ㄧㄡ','ㄧㄢ','ㄧㄣ','ㄧㄤ','ㄧㄥ','ㄨㄚ','ㄨㄛ','ㄨㄞ','ㄨㄟ','ㄨㄢ','ㄨㄣ','ㄨㄤ','ㄨㄥ','ㄩㄝ','ㄩㄢ','ㄩㄣ','ㄩㄥ',''];
const marks=['','ˊ','ˇ','ˋ','˙'];
const labels=['一聲','二聲','三聲','四聲','輕聲'];
export function spell(s){
 const {initial,final,tone}=s;
 if(initial==null||final==null||!(initial||final)||tone==null)return '';
 return tone==='˙'?tone+initial+final:initial+final+tone;
}
import {createWordPad} from './zhuyin-word-pad.js?v=words2';
export {wordResult} from './zhuyin-word-model.js?v=words2';
export function createPad(after,change){
 const legacy=createSyllablePad(after,change);
 const word=createWordPad(after,change);
 let isWord=false;
 return {
  root:legacy.root, get index(){return word.index},
  reset(visible,text){
   isWord=!!(visible&&text);
   word.reset(isWord?text:'');
   legacy.reset(visible&&!isWord);
  },
  lock(enabled){if(isWord)word.lock(enabled);else legacy.lock(enabled)},
  retry(q){if(isWord)word.retry(q);else legacy.retry(q)},
  refresh:word.refresh, reveal:word.reveal
 };
}
// Keep the original pad for unfinished single-syllable exam papers.
function createSyllablePad(after,change){
 const root=document.createElement('div');
 root.className='za-pad';root.hidden=true;after.after(root);
 let picks={},enabled=false;
 const make=(tag,cls,text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
 const keys=[],cells={},groups={initial:initials,final:finals,tone:marks};
 const top=make('div','za-top'),preview=make('div','za-answer');
 preview.setAttribute('aria-live','polite');
 top.append(preview);root.append(top);
 for(const [kind,title] of [['initial','聲符'],['final','韻符'],['tone','聲調']]){
  const cell=cells[kind]=make('button','za-cell');
  cell.type='button';cell.dataset.hint=title;cell.dataset.kind=kind;
  cell.onclick=()=>{if(enabled){delete picks[kind];update()}};
  preview.append(cell);
  const row=make('div','za-keys za-'+kind);
  row.setAttribute('role','group');row.setAttribute('aria-label',title);
  for(const [i,value] of groups[kind].entries()){
   const key=make('button','za-key',kind==='tone'?(value||'—'):value||'空白');
   if(kind==='tone')key.append(make('small','',labels[i]));
   if(!value&&kind!=='tone')key.classList.add('za-blank');
   key.type='button';key.dataset.kind=kind;key.dataset.value=value;
   key.setAttribute('aria-label',kind==='tone'?labels[i]:title+(value||'空白'));
   key.onclick=()=>{if(enabled){picks[kind]=value;update()}};
   keys.push(key);row.append(key);
  }
  (kind==='tone'?top:root).append(row);
 }
 function update(){
  for(const [k,c] of Object.entries(cells)){
   const t=picks[k];
   c.textContent=t==null?c.dataset.hint:k==='tone'?t||'一聲':t||'空白';
   c.classList.toggle('za-empty',t==null);
   c.classList.toggle('za-wide',!t);
   c.setAttribute('aria-label',c.dataset.hint+(t==null?'未選':c.textContent));
  }
  preview.classList.toggle('za-neutral',picks.tone==='˙');
  for(const b of keys)b.setAttribute('aria-pressed',String(picks[b.dataset.kind]===b.dataset.value));
  change(spell(picks));
 }
 function lock(on){
  enabled=on;
  for(const el of [...keys,...Object.values(cells)])el.disabled=!enabled;
 }
 return {root,lock,reset(visible){
  root.hidden=!visible;picks={};lock(false);if(visible)update();
 },retry(q){
  for(const [k,v] of Object.entries({initial:q.initial,final:q.final,tone:q.toneMark}))if(picks[k]!==v)delete picks[k];
  update();
 }};
}
