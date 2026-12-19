import {lessons,destination} from './new-player-model.js?v=20261219-guide1';

export function mountHints({id,name},trial){
 const $=selector=>document.querySelector(selector);
 const hint=document.createElement('aside');
 hint.className='np-hint';
 hint.innerHTML='<img src="assets/performance-v1/269d92a095f3e923.webp" alt=""><strong aria-live="polite"></strong><button aria-label="先自己玩">×</button>';
 hint.hidden=true;
 const ring=document.createElement('div');ring.className='np-ring';ring.hidden=true;
 document.body.append(hint,ring);
 let target=null,scheduled=false,finished=false,closed=false,heard=false;
 const visible=el=>el&&!el.closest('[hidden]')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
 const active=el=>visible(el)&&!el.disabled;
 const get=s=>Array.from(document.querySelectorAll(s)).find(active);
 function choose(){
  if(closed||finished||document.hidden||$('dialog[open]')||visible($('#result')))return;
  const launch=get('[data-mode="'+id+'"]');
  if(launch)return [launch,'點一下，開始'+name];
  if(id==='hanzi'&&visible($('.mode-grid')))return [$('.mode-grid'),'選一種想玩的練習'];
  if(get('#intro-go'))return [$('#intro-go'),'準備好，就開始！'];
  if(get('#start'))return [$('#start'),id==='arithmetic'?'選好難度，點開始':id==='tone'?'選好挑戰，點開始':'按開始，試試朗讀'];
  if(get('#next'))return [$('#next'),'看完答案，點下一題'];
  if(get('#check-spelling,#submit'))return [get('#check-spelling,#submit'),'好了就送出！'];
  if(id==='reading'){
   if(visible($('#keyboard-reading')))return [$('#keyboard-reading'),'點輸入框，用鍵盤聽寫'];
   if(get('#tap-record'))return [$('#tap-record'),'看注音，點麥克風讀出來'];
  }
  if(id==='hanzi'){
   if(visible($('#handwriting')))return [$('#handwriting'),'跟著筆順寫一寫'];
   if(visible($('#symbol-palette')))return [$('#symbol-palette'),'照順序拼出這個字'];
  }
  if(id==='arithmetic'&&visible($('#keypad')))return [$('#keypad'),'算一算，點數字'];
  if(!heard&&get('#listen'))return [$('#listen'),'點這裡再聽一次'];
  if(id==='tone'&&visible($('#tones')))return [$('#tones'),'看紅框，選這個字的聲調'];
  if(id==='single'&&visible($('#options')))return [$('#options'),'找出一樣的注音'];
  if(id==='spelling'&&visible($('#tiles')))return [$('#tiles'),'選聲符，再選韻符'];
 }
 function update(){
  scheduled=false;
  const label=$('#player-turn > strong');
  if(label&&label.textContent!=='棉花兔')label.textContent='棉花兔';
  const step=choose();
  if(!step){hint.hidden=ring.hidden=true;return;}
  const [node,caption]=step;
  const first=target!==node;
  target=node;
  let r=node.getBoundingClientRect();
  if(first&&r.height<innerHeight-60&&(r.bottom>innerHeight-2||r.top<2)){
    node.scrollIntoView({block:'center',behavior:'instant'});r=node.getBoundingClientRect();
  }
  hint.hidden=ring.hidden=false;
  if(hint.querySelector('strong').textContent!==caption)hint.querySelector('strong').textContent=caption;
  const gap=5;
  ring.style.cssText='left:'+(r.left-gap)+'px;top:'+(r.top-gap)+'px;width:'+(r.width+2*gap)+'px;height:'+(r.height+2*gap)+'px';
  const above=r.top>innerHeight-r.bottom;
  hint.style.top=(above?10:Math.max(5,innerHeight-hint.offsetHeight-10))+'px';
  hint.style.left=(r.left+r.width/2>innerWidth/2?10:Math.max(8,innerWidth-hint.offsetWidth-10))+'px';
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 hint.querySelector('button').onclick=()=>{closed=true;queue();};
 document.addEventListener('click',e=>{
  const el=e.target;
  if(el.closest('#listen,#options,#tiles,#tones,#characters'))heard=true;
  if(el.closest('#next')&&active($('#next')))finished=true;
  if(el.closest('#again,#back-entry,#entry-back')){heard=false;finished=false;target=null;}
  queue();
 },true);
 document.addEventListener('pointerup',e=>{if(e.target.closest('#tiles'))heard=true;queue();},true);
 const observer=new MutationObserver(entries=>{
  if(entries.some(e=>e.target!==ring&&!hint.contains(e.target)))queue();
 });
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled','open']});
 for(const event of ['resize','scroll','pageshow'])window.addEventListener(event,queue,{passive:true});
 document.addEventListener('guide-ready',queue);
 document.addEventListener('guide-practice-complete',e=>{
  if(e.detail?.stage!==id||!trial.current())return;
  finished=true;queue();
  const stars=trial.credit(e.detail);
  const first=trial.earn(id),done=trial.claimed(),next=lessons.find(l=>!done.includes(l.id));
  const panel=$('#result .result-card')||$('#result');
  if(!panel)return;
  const header=panel.querySelector('#result-details h2');
  if(header)header.textContent=header.textContent.replace(/^01 號/,'棉花兔');
  const reward=panel.querySelector('.round-awards p');
  if(reward)reward.textContent='⭐ 練習獲得 '+stars+' 枚試玩星幣';
  if(id==='tone')queueMicrotask(()=>{const label=$('#award');if(label)label.textContent='練習獲得 '+stars+' 枚試玩星幣';});
  $('#np-earned')?.remove();
  const banner=document.createElement('aside');banner.id='np-earned';
  const msg=document.createElement('span'),a=document.createElement('a');
  msg.textContent=(first?'⭐ 教學星幣 +1':'✓ 這關已完成')+'　'+done.length+' / 6';
  a.textContent=next?'下一關　'+next.name+' ›':'去探險島　›';
  a.href=destination(next?.id||'island');
  banner.append(msg,a);panel.prepend(banner);
 });
 queue();
}
