import {missionBook,accuracy,duration,practiceCSV,scoreSummary} from './adventure-baisha-logbook.js';

const element=(tag,host,cls='',text='')=>{
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text)el.textContent=text;
 host.append(el);
 return el;
};
function button(host,cls,text,run){
 const b=element('button',host,cls,text);
 b.type='button';b.onclick=run;return b;
}
export function bookButton(header,open){
 const b=button(header,'bs-book-open','',open);
 b.setAttribute('aria-label','任務手冊');b.setAttribute('aria-haspopup','dialog');b.title='任務手冊';
 b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4Q17 2 12 6v15"/><path d="m16.8 6 1 2.5 2 1-2 1-1 2.5-1-2.5-2-1 2-1Z" fill="currentColor" stroke="none"/></svg><span>任務手冊</span>';
 return b;
}

function download(pages,rows){
 const url=URL.createObjectURL(new Blob([practiceCSV(pages,rows)],{type:'text/csv;charset=utf-8'}));
 const a=element('a',document.body);a.href=url;a.download='白沙挑戰紀錄.csv';a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function showScores(host,book,log){
 const {rows,local}=log.snapshot(),total=scoreSummary(rows);
 const section=element('section',host,'bs-scores');
 const summary=element('div',section,'bs-totals');
 for(const [label,value] of [['作答時間',duration(total.ms)],['挑戰',total.tries+' 次'],['作答',total.answers+' 次'],['答對率',accuracy(total)]]){
  const cell=element('div',summary);
  element('span',cell,'',label);element('strong',cell,'',value);
 }
 const note=element('div',section,'bs-score-note');
 const text=element('div',note);
 element('strong',text,'',local?'只記錄這個帳號在此瀏覽器的挑戰。':'目前只能保留這次開啟遊戲後的紀錄。');
 element('p',text,'','每次送出都算一次。只計作答時間，切到背景、看背包和播放戰鬥動畫時暫停。');
 if(total.tries)button(note,'bs-ink','下載 CSV',()=>download(book.pages,rows));
 const table=element('table',section);table.setAttribute('aria-label','各地點作答統計');
 const tr=element('tr',element('thead',table));
 for(const label of ['地點','挑戰','答對／作答','答對率','作答時間'])element('th',tr,'',label).scope='col';
 const body=element('tbody',table);
 for(const p of book.pages){
  const r=rows[p.id],row=element('tr',body);
  const heading=element('th',row,'',p.place);heading.scope='row';
  if(r){
   const level=r.level?'Lv.'+r.level+'　':'';
   element('small',heading,'',level+(p.stage==='paused'?'暫停中':r.wins+' 勝 '+r.losses+' 敗'));
   for(const value of [r.tries+' 次',r.correct+' / '+r.answers,accuracy(r),duration(r.ms)])element('td',row,'',value);
  }else{
   const cell=element('td',row,'bs-untracked',p.stage==='done'||p.stage==='item'?'已封印，這裡沒有作答紀錄':'尚無紀錄');
   cell.colSpan=4;
  }
 }
}

export function openBook({chapter,area,roads,enemyName,portrait,log,enter,resume,home,speak,onClose}){
 const book=missionBook(chapter,enemyName,area);
 let current=book.first;
 const modal=element('dialog',document.body,'bs-logbook');
 modal.setAttribute('aria-label','白沙任務手冊');
 function close(){
  if(!modal.isConnected)return;
  globalThis.speechSynthesis?.cancel();modal.close();modal.remove();onClose();
 }
 modal.addEventListener('cancel',e=>{e.preventDefault();close();});
 modal.addEventListener('keydown',e=>e.stopPropagation());
 const top=element('div',modal,'bs-book-top');
 const pages=button(top,'','任務手冊',()=>tab(false)),scores=button(top,'','挑戰紀錄',()=>tab(true));
 const exit=button(top,'bs-book-close','✕',close);exit.setAttribute('aria-label','合上手冊');
 const inside=element('div',modal,'bs-book-inside');
 function tab(stats){
  globalThis.speechSynthesis?.cancel();
  pages.setAttribute('aria-pressed',String(!stats));scores.setAttribute('aria-pressed',String(stats));
  inside.replaceChildren();inside.scrollTop=0;
  if(stats){showScores(inside,book,log);return;}
  const summary=element('div',inside,'bs-book-progress');
  element('strong',summary,'',book.done===10?'白沙的霧散了！':'驅霧任務　'+book.done+' / 10');
  const meter=element('progress',summary);meter.max=10;meter.value=book.done;meter.setAttribute('aria-label','完成任務');
  element('span',summary,'','已封印 '+book.sealed+' 隻');
  const spread=element('div',inside,'bs-spread');
  const list=element('nav',spread,'bs-book-list');list.setAttribute('aria-label','白沙的十個地點');
  const select=element('select',spread);select.setAttribute('aria-label','選擇任務地點');
  const detail=element('article',spread,'bs-book-detail');detail.setAttribute('aria-live','polite');
  const links=book.pages.map(p=>{
   const b=button(list,'','',()=>pick(p));
   element('span',b,'bs-page-no',String(p.number));element('span',b,'',p.place);
   element('small',b,'',p.status);b.dataset.stage=p.stage;
   element('option',select,'',p.number+'　'+p.place+' ・ '+p.status).value=p.id;
   return b;
  });
  select.onchange=()=>pick(book.pages.find(p=>p.id===select.value));
  const aim=()=>{
   const node=links[current.number-1];
   if(node?.isConnected)list.scrollTop=node.offsetTop-list.clientHeight/2+node.offsetHeight/2;
  };
  function pick(p){
   globalThis.speechSynthesis?.cancel();
   current=p;select.value=p.id;
   links.forEach((b,i)=>b.setAttribute('aria-current',String(p.number===i+1)));
   detail.replaceChildren();detail.scrollTop=0;
   const locked=['locked','full','offer','stars'].includes(p.stage);
   const scene=element('div',detail,'bs-book-scene');
   const land=element('img',scene,'bs-land');land.alt='';
   land.src='assets/baisha-battles-v1/'+p.id+'.webp';
   const face=element('img',scene,'bs-face');
   face.src=locked?p.guardian.human:portrait(p.id);face.alt=locked?p.guardian.boss:p.enemy;
   const caption=element('div',scene,'bs-caption');
   element('small',caption,'',p.place+' ・ '+p.status);
   element('strong',caption,'',face.alt);
   const copy=element('div',detail,'bs-copy');
   element('h3',copy,'',p.title);element('p',copy,'',p.hint);
   const actions=element('div',copy,'bs-book-actions');
   button(actions,'','聽提示',()=>speak(p.place+'。'+p.hint));
   const go=(label,fn)=>button(actions,'bs-ink',label,()=>{close();fn?.();});
   if(p.stage==='offer')go('回西嶼接任務',()=>home(p.guardian));
   else if(p.stage==='paused'||p.stage==='active'&&chapter.battle)go('繼續挑戰',resume);
   else if(p.stage==='stars')go('找引路星',area==='shore'?null:()=>enter('shore'));
   else if(p.id===area)go('繼續探索');
   else if(!locked&&roads.includes(p.id))go('去'+p.place,()=>enter(p.id));
   else if(!locked&&area!=='shore')go('回白沙看路口',()=>enter('shore'));
  }
  pick(current);requestAnimationFrame(aim);
 }
 tab(false);modal.showModal();
 return {close};
}
