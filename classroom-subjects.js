const $=id=>document.getElementById(id);
const el=(name,text='')=>{const e=document.createElement(name);e.textContent=text;return e;};
const names={read:'看國字答注音',write:'看注音寫國字',math:'加減算'};
export function subjectSetup({api,error}){
 let revision,bookClass='',generation=0;
 const mode=$('mode'),scope=$('scope').closest('fieldset');
 const fields=el('fieldset'),lessons=el('div'),math=el('fieldset');
 lessons.className='lesson-grid';
 fields.append(el('legend','一上出題範圍'),lessons);
 math.innerHTML='<legend>加減算範圍</legend><label>運算<select id="operation"><option value="mix">加減混合</option><option value="add">加法</option><option value="sub">減法</option></select></label><label>數字範圍<select id="math-max"><option value="10">10 以內</option><option value="18">18 以內</option><option value="99">99 以內</option></select></label>';
 scope.after(fields,math);
 for(const [id,title]of Object.entries(names))mode.add(new Option((id==='math'?'':'一上・')+title,id));
 const detail=el('p');scope.parentElement.insertBefore(detail,$('create'));
 const base=detail.previousElementSibling;
 async function load(){
  const gen=++generation,cid=$('class-id').value;
  $('create').disabled=true;lessons.textContent='正在核對本班教材…';
  try{
   const data=await api('/lessons',{classId:cid},true);
   if(gen!==generation)return;
   lessons.replaceChildren();bookClass=cid;revision=data.revision;
   for(const row of data.lessons){
    const label=el('label'),box=el('input');box.type='checkbox';box.checked=true;box.value=row.id;
    label.append(box,el('span',(row.id==='0'?'':'第 '+row.id+' 課　')+row.title));lessons.append(label);
   }
   if(!data.lessons.length)lessons.textContent='沒有核對完成的一上例詞。';
   $('create').disabled=!data.lessons.length;
  }catch(e){
   if(gen!==generation)return;
   error(e);const retry=el('button','重新讀取一上教材');retry.type='button';retry.onclick=load;lessons.replaceChildren(retry);
  }
 }
 function update(){
  generation++;
  const m=mode.value,visual=!!names[m];
  const peer=$('transport').value==='peer';
  if(visual&&peer){$('transport').value='cloud';$('transport').onchange();}
  $('transport').disabled=visual;
  if(visual)$('audio-mode').value='teacher';
  $('audio-mode').disabled=visual||$('transport').value==='peer';
  $('audio-mode').closest('label').hidden=visual;
  scope.hidden=visual;fields.hidden=!['read','write'].includes(m);math.hidden=m!=='math';
  base.hidden=visual;detail.hidden=!visual;
  detail.textContent='這個題型使用雲端連線。開始後直接顯示題目並計時。'+(m==='write'?'孩子用手指寫在田字格，依字形和筆順判讀。建議每題 60 秒。':m==='read'?'孩子看完整詞語，拼出框內字的注音並選聲調。':'孩子直接按數字作答，減法不會出負數。');
  if($('title').value==='全班注音挑戰'||Object.values(names).includes($('title').value))$('title').value=names[m]||'全班注音挑戰';
  if(m==='write')$('seconds').value='60';
  $('create').disabled=false;
  if(!fields.hidden&&(bookClass!==$('class-id').value||!lessons.querySelector('input')))void load();
 }
 mode.addEventListener('change',update);$('class-id').addEventListener('change',update);update();
 return ()=>{
  if(mode.value==='math')return {operation:$('operation').value,max:Number($('math-max').value)};
  if(fields.hidden)return {};
  const selected=[...lessons.querySelectorAll('input:checked')].map(e=>e.value);
  if(!selected.length||bookClass!==$('class-id').value)throw Error('choose_lesson');
  return {lessons:selected,revision};
 };
}
export function subjectBoard(){
 const root=el('div');root.id='subject';root.hidden=true;$('audio-area').after(root);
 let key='',pad,locked=true,update,send,notify;
 const stop=()=>{key='';pad?.destroy();pad=null;root.replaceChildren();root.hidden=true;update=null;};
 const lock=value=>{locked=value;pad?.setDisabled(value);update?.();};
 function render({id,mode,q,teacher=false,disabled=false,submit,feedback}){
  if(!q?.prompt){stop();return;}
  send=submit;notify=feedback;
  if(key===id){lock(disabled);return;}
  stop();key=id;root.hidden=false;
  const prompt=el('div');prompt.className='subject-prompt';root.append(prompt);
  if(mode==='math')prompt.textContent=q.prompt;
  else Array.from(q.prompt).forEach((ch,i)=>{
   const cell=el(i===q.focus?'mark':'span',ch);
   if(i===q.focus&&mode==='write')cell.append(el('small',q.sound));
   prompt.append(cell);
  });
  if(teacher)return;
  const desk=el('div'),actions=el('div'),draft=el('output');
  desk.className='desk '+mode;actions.className='subject-actions';
  const button=(title,fn)=>{const b=el('button',title);b.type='button';b.onclick=()=>{if(!locked){fn();update?.();}};return b;};
  let raw='',tone='',ink,working=false;
  const value=()=>mode==='math'?raw:tone==='˙'?'˙'+raw:raw+(tone==='一聲'?'':tone);
  function deliver(){
   if(working||locked)return;
   let v=value();
   if(mode==='write'){
    if(!ink?.strokeCount||ink.inputInterrupted||ink.inputTooComplex||ink.isDrawing){notify('請清除後，完整寫一次。');return;}
    v=JSON.stringify(pad.getStrokes().map(stroke=>{
     const n=Math.min(80,stroke.length);
     return Array.from({length:n},(_,i)=>{
      const p=stroke[Math.round(i*(stroke.length-1)/Math.max(n-1,1))];
      return [Math.round(1000*p.x),Math.round(1000*p.y)];
     });
    }));
   }
   working=true;update();
   Promise.resolve().then(()=>send(v,pad)).catch(e=>notify('無法確認，請檢查連線。')).finally(()=>{if(key===id){working=false;update();}});
  }
  const submitBtn=button('送出答案',deliver);submitBtn.className='primary';submitBtn.id='subject-submit';
  actions.append(button('退一步',()=>{if(pad)pad.undo();else if(tone)tone='';else raw=raw.slice(0,-1);}),
    button('清除',()=>{raw=tone='';pad?.clear();}),submitBtn);
  if(mode!=='write'){
   const symbols=mode==='math'?'1234567890':'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
   for(const ch of symbols)desk.append(button(ch,()=>{if(raw.length<(mode==='math'?2:3))raw+=ch;}));
   root.append(draft,desk);
   if(mode==='read'){
    const tones=el('div');tones.className='tones';
    for(const t of ['一聲','ˊ','ˇ','ˋ','˙'])tones.append(button(t,()=>{tone=t;}));
    root.append(tones);
   }
  }else{
   root.append(desk);desk.textContent='正在準備田字格…';
   import('./hanzi-handwriting.js?v=20261221-class3').then(({createHandwriting})=>{
    if(key!==id)return;desk.replaceChildren();
    pad=createHandwriting(desk,{disabled:locked,onChange:s=>{ink=s;update?.();}});
   }).catch(()=>{if(key===id)desk.textContent='無法開啟田字格，請重新整理。';});
  }
  root.append(actions);
  update=()=>{
   draft.textContent=value()||(mode==='read'?'拼注音，再選聲調':'按數字');
   for(const b of root.querySelectorAll('button'))b.disabled=locked||working;
   for(const b of root.querySelectorAll('.tones button'))b.setAttribute('aria-pressed',String(b.textContent===tone));
   submitBtn.disabled=locked||working||(mode==='write'?!ink?.strokeCount||ink.isDrawing:!raw||mode==='read'&&!tone);
  };
  lock(disabled);
 }
 return {render,stop,lock};
}
export function subjectName(mode){return names[mode]||'';}
