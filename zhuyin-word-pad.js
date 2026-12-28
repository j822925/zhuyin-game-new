import {wordPart,wordMarks,wordSound,wordResult} from './zhuyin-word-model.js?v=words2';
const names=['一聲','二聲','三聲','四聲','輕聲'];
function make(tag,cls,text=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;
 if(tag==='button')el.type='button';
 return el;
}

// Keep the two actors and question together inside the area above a docked keyboard.
// Never scroll the document or refocus an input from a resize event.
function trackKeyboard(root){
 const area=root.closest('#game,#question-area,#exam-trial,#exercise'),vv=window.visualViewport;
 let frame=0;
 function render(){
  frame=0;
  const editing=root.contains(document.activeElement)&&document.activeElement.tagName==='INPUT';
  const h=Math.floor(vv?.height||innerHeight);
  const covered=!!vv&&Math.abs(vv.scale-1)<.02&&innerHeight-h>100;
  const compact=editing?(h<600||covered):covered&&area.classList.contains('za-typing');
  area.classList.toggle('za-typing',!!compact);
  area.classList.toggle('za-short',!!compact&&h<288);
  if(compact){
   area.style.setProperty('--word-y',(vv?.offsetTop||0)+'px');
   area.style.setProperty('--word-height',h+'px');
  }
 }
 function update(){if(!frame)frame=requestAnimationFrame(render)}
 root.addEventListener('focusin',update);root.addEventListener('focusout',update);
 vv?.addEventListener('resize',update);vv?.addEventListener('scroll',update);
 window.addEventListener('resize',update);
 return ()=>{
  cancelAnimationFrame(frame);
  root.removeEventListener('focusin',update);root.removeEventListener('focusout',update);
  vv?.removeEventListener('resize',update);vv?.removeEventListener('scroll',update);
  window.removeEventListener('resize',update);
  area.classList.remove('za-typing','za-short');
  area.style.removeProperty('--word-y');area.style.removeProperty('--word-height');
 };
}

export function createWordPad(after,change){
 const root=make('div','za-words'),cards=make('div','za-cards');
 const tones=make('div','za-marks'),hint=make('div','za-hint'),board=make('div','za-board');
 const tools=make('div','za-tools'),toggle=make('button','za-switch','注音鍵盤');
 root.hidden=true;after.after(root);
 tools.append(hint,toggle);hint.setAttribute('role','status');
 root.append(cards,tones,tools,board);
 const area=root.closest('#game,#question-area,#exam-trial,#exercise');
 let rows=[],active=0,enabled=false,virtual=false,untrack;
 const marks=wordMarks.map((mark,i)=>{
  const b=make('button','za-mark');b.append(make('span','',i===0?'—':mark),make('small','',names[i]));
  b.setAttribute('aria-label',names[i]);tones.append(b);
  // iPad may commit a candidate on blur. Keep unfinished composition intact.
  b.onpointerdown=e=>e.preventDefault();
  b.onclick=()=>{
   if(!enabled)return;
   const row=rows[active];
   if(row.composing)row.input.blur();
   const {base}=wordPart(row.input.value);
   row.tone=base?mark:'';
   if(!row.composing&&/^[ㄅ-ㄩ]{1,3}$/u.test(base))row.input.value=wordSound(base,mark)||base;
   row.lastValue=row.input.value;
   row.error=false;paint();
  };
  return b;
 });
 function readRow(row){
  const {base,mark}=wordPart(row.input.value);
  if(row.composing||mark&&(!/^[ㄅ-ㄩ]/u.test(base)||mark!==row.tone))return '';
  return wordSound(base,row.tone);
 }
 function paint(){
  const current=rows[active];
  if(!current)return;
  const values=rows.map(readRow);
  rows.forEach((r,i)=>{
   r.card.classList.toggle('is-active',i===active);
   r.card.classList.toggle('is-error',!!r.error);
   r.card.classList.toggle('is-complete',!!values[i]);
   r.badge.textContent=r.tone?names[wordMarks.indexOf(r.tone)]:'';
   r.input.setAttribute('aria-invalid',String(!!r.error));
  });
  marks.forEach((b,i)=>b.setAttribute('aria-pressed',String(current.tone===wordMarks[i])));
  const part=wordPart(current.input.value);
  hint.textContent=current.error?'再試試「'+current.char+'」':current.composing?'拼完再選聲調':
    !part.base?'點國字，打注音':!wordSound(part.base,'ˉ')?'一次拼一個完整的音':
    !current.tone?'選聲調':values.every(Boolean)?'準備好了！':'點下一個字';
  change(values.every(Boolean)?values.join(' '):'');
 }
 function select(i){
  if(!enabled||!rows[i])return;
  active=i;paint();
 }
 function newCard(char,i){
  const card=make('label','za-char'),title=make('span','za-glyph',char);
  const input=make('input','za-input'),badge=make('span','za-badge');
  const row={char,card,input,badge,tone:'',composing:false};
  input.type='text';input.lang='zh-Hant-TW';input.inputMode='text';input.autocomplete='off';
  input.autocapitalize='off';input.spellcheck=false;input.setAttribute('autocorrect','off');
  input.enterKeyHint='done';input.placeholder='？';
  input.setAttribute('aria-label','第'+(i+1)+'字「'+char+'」的注音');
  card.append(title,input,badge);cards.append(card);
  input.onfocus=()=>{if(virtual){input.blur();select(i);return}select(i);if(input.value&&!row.composing)input.select()};
  card.onclick=()=>select(i);
  // Never rewrite a composing field or try to infer the intended answer from the prompt.
  function edited(){
   if(!enabled||rows[i]!==row)return;
   row.error=false;
   const typed=wordPart(input.value);
   if(typed.mark&&wordSound(typed.base,typed.mark)&&/^[ㄅ-ㄩ]/u.test(typed.base)){
    row.tone=typed.mark;
    // Keep the exact marked spelling visible while the native input is active.
   }else if(input.value!==row.lastValue)row.tone='';
   row.lastValue=input.value;
   paint();
  }
  input.oncompositionstart=()=>{row.composing=true;paint()};
  input.oncompositionend=()=>{row.composing=false;edited()};
  input.oninput=e=>{if(!row.composing&&!e.isComposing)edited()};
  input.onblur=()=>{if(row.composing){row.composing=false;edited()}};
  input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();input.blur()}};
  return row;
 }
 function useBoard(){
  board.hidden=!virtual;
  toggle.textContent=virtual?'使用裝置鍵盤':'畫面注音鍵盤';
  toggle.setAttribute('aria-pressed',String(virtual));
  for(const r of rows){r.input.readOnly=virtual;r.input.inputMode=virtual?'none':'text'}
  area.classList.toggle('za-board-open',virtual);
 }
 toggle.onclick=()=>{
  if(!enabled)return;
  rows[active].input.blur();virtual=!virtual;useBoard();paint();
  if(!virtual)rows[active].input.focus({preventScroll:true});
 };
 for(const c of [...'ㄅㄉㄍㄐㄓㄗㄧㄚㄞㄢㄦㄆㄊㄎㄑㄔㄘㄨㄛㄟㄣㄇㄋㄏㄒㄕㄙㄩㄜㄠㄤㄈㄌㄖㄝㄡㄥ','⌫']){
  const b=make('button','za-letter',c);
  b.setAttribute('aria-label',c==='⌫'?'退一格':c);
  b.onclick=()=>{
   if(!enabled||!virtual)return;
   const r=rows[active],v=wordPart(r.input.value).base;
   r.input.value=c==='⌫'?v.slice(0,-1):(/^[ㄅ-ㄩ]{0,2}$/u.test(v)?v+c:c);
   r.lastValue=r.input.value;r.error=false;r.tone='';paint();
  };
  board.append(b);
 }
 function lock(on){
  enabled=on;
  for(const el of root.querySelectorAll('button,input'))if(el.disabled===on)el.disabled=!on;
 }
 function reset(text){
  untrack?.();untrack=null;enabled=false;
  rows=[];cards.replaceChildren();active=0;
  area.classList.remove('za-board-open','za-revealed');
  area.classList.toggle('za-word-mode',!!text);
  root.hidden=!text;
  if(!text)return;
  rows=Array.from(text,newCard);
  useBoard();lock(false);untrack=trackKeyboard(root);paint();
 }
 function retry(q,feedback){
  const result=feedback||wordResult(q,rows.map(readRow).join(' '));
  if(!result)return;
  active=result.details.findIndex(d=>!d.ok);
  if(active<0)active=0;
  result.details.forEach((d,i)=>{
   const r=rows[i];r.error=!d.ok;
   if(!d.soundOK)r.input.value='';
   if(!d.toneOK){r.input.value=wordPart(r.input.value).base;r.tone=''}
   r.lastValue=r.input.value;
  });
  paint();
 }
 function reveal(q){
  area.classList.add('za-revealed');
  q.label.split(' ').forEach((p,i)=>{
   rows[i].input.value=p;rows[i].badge.textContent='';
   rows[i].card.classList.remove('is-active','is-error');
  });
  hint.textContent='';untrack?.();untrack=null;
 }
 return {root,reset,lock,retry,reveal,get index(){return active},refresh:paint};
}
