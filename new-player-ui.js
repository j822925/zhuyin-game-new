import {destination} from './new-player-model.js?v=20261219-inline1';

const $=s=>document.querySelector(s);
export const ready=node=>!!(node&&!node.disabled&&!node.closest('[hidden]')&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden');
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const point=(el,x,y)=>{el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';};

// Draw around the live target. The cut-out and pointer never intercept a tap.
export function spotlight(choose,close){
 const layer=document.createElement('div');layer.id='np-guide';layer.hidden=true;
 layer.innerHTML='<div class="np-ring" aria-hidden="true"></div>'+
 '<aside class="np-hint"><img src="assets/performance-v1/269d92a095f3e923.webp" alt="棉花兔"><div><b></b><strong role="status"></strong></div><button type="button" aria-label="先自己玩">×</button></aside>'+
 '<div class="np-hand" aria-hidden="true"><svg viewBox="0 0 60 65" fill="none"><path d="M8 20 3 16M20 10 19 3M32 13 37 7" stroke="#ffdc60" stroke-width="4" stroke-linecap="round"/><path d="M25 56c-6-4-12-9-16-15-4-6 1-11 6-8l6 4-5-16c-2-7 8-9 10-2l3 9c1-4 6-5 9-1 2-3 7-3 9 1 3-2 8 0 8 5 1 8 0 13-3 20l-1 4Z" fill="#fffef6" stroke="#70451f" stroke-width="3" stroke-linejoin="round"/><path d="m24 54 26-3q6 0 5 9l-29 4q-5-1-2-10Z" fill="#fbc04e" stroke="#70451f" stroke-width="3"/></svg></div>';
 const ring=layer.querySelector('.np-ring'),hint=layer.querySelector('.np-hint'),hand=layer.querySelector('.np-hand');
 const title=hint.querySelector('b'),line=hint.querySelector('strong');
 hint.querySelector('button').onclick=close;
 document.body.append(layer);
 let target=null,frame=0,disposed=false,previous='',geometry='',forwarding=false;
 // Children often tap the glove itself. Route that gesture to the indicated
 // control, never to the adjacent tile or a link under the speech bubble.
 hand.onclick=e=>{
  e.stopPropagation();
  if(disposed||layer.hidden||!ready(target)||choose()?.[0]!==target)return;
  forwarding=true;
  try{if(target.matches('input'))target.focus();else target.click();}finally{forwarding=false;}
 };
 const resize=new ResizeObserver(queue);
 resize.observe(document.body);
 function update(){
  frame=0;
  const step=!document.hidden&&!$('dialog[open]')&&choose();
  if(!step||!ready(step[0])){layer.hidden=true;previous='';return;}
  const [node,text,header='棉花兔']=step;
  if(node!==target){
   if(target)resize.unobserve(target);
   target=node;resize.observe(target);
  }
  if(header!==title.textContent)title.textContent=header;
  if(text!==line.textContent)line.textContent=text;
  if(!document.querySelector('link[href*="new-player.css"]')?.sheet)return;
  const w=window.innerWidth,h=window.innerHeight;
  let rect=node.getBoundingClientRect();
  // Home cards, photos and the island entrance may arrive after the first layout.
  // Recenter when the layout shifts, but allow the child to scroll away freely.
  const layout=[w,h,Math.round(rect.top+scrollY),Math.round(rect.left+scrollX),rect.width,rect.height].join(':');
  const first=previous!==text||geometry!==layout;
  previous=text;geometry=layout;
  if(first&&(rect.top<12||rect.bottom>h-18||rect.left<0||rect.right>w)){
   node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});rect=node.getBoundingClientRect();
  }
  if(rect.bottom<10||rect.top>h-10){layer.hidden=true;return;}
  layer.hidden=false;
  const {width,height,left,top,bottom,right}=rect;
  const pad=width<80?3:6;
  point(ring,left-pad,top-pad);
  ring.style.width=(width+2*pad)+'px';ring.style.height=(height+2*pad)+'px';
  ring.style.borderRadius=Math.min(34,Math.max(15,(parseFloat(getComputedStyle(node).borderTopLeftRadius)||10)+pad))+'px';
  const bw=hint.offsetWidth,bh=hint.offsetHeight,cx=left+width/2,cy=top+height/2;
  const choices=node.closest('#options,#tiles,#symbol-palette,#keypad,#tones');
  const area=choices?.getBoundingClientRect()||rect;
  const side=Math.max(area.left,w-area.right)>bw+64&&height<280&&w>680;
  let direction,x,y,px,py;
  if(side){
   const east=w-area.right>=area.left;
   direction=east?'right':'left';
   x=east?area.right+50:area.left-50-bw;y=cy-bh/2;
   px=east?right:left;py=cy;
  }else{
   const below=h-area.bottom>=bh+62||(area.top<bh+62&&h-area.bottom>area.top);
   direction=below?'below':'above';
   x=cx-bw/2;y=below?area.bottom+44:area.top-44-bh;
   px=cx;py=below?bottom:top;
  }
  point(hint,clamp(x,10,w-bw-10),clamp(y,14,h-bh-10));
  point(hand,px,py);
  layer.dataset.side=direction;
  layer.dataset.board=String(!node.closest('#home'));
 }
 function queue(){if(!frame&&!disposed)frame=requestAnimationFrame(update);}
 const observer=new MutationObserver(changes=>{if(changes.some(m=>!layer.contains(m.target)))queue();});
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','disabled','aria-pressed']});
 const events=['resize','scroll','pageshow','load'];
 for(const name of events)window.addEventListener(name,queue,true);
 document.addEventListener('visibilitychange',queue);
 queue();
 return {queue,forwarding:()=>forwarding,dispose(){
  disposed=true;cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();
  for(const name of events)window.removeEventListener(name,queue,true);
  document.removeEventListener('visibilitychange',queue);layer.remove();
 }};
}

export function showReward(result,trial,back){
 if(!trial.current())return;
 const stars=trial.credit(result),first=trial.earn(result.stage);
 const panel=$('#result .result-card')||$('#result');
 if(!panel)return;
 const award=panel.querySelector('.round-awards p');
 if(award)award.textContent='練習獲得 '+stars+' 枚試玩星幣';
 if(result.stage==='tone')queueMicrotask(()=>{const el=$('#award');if(el)el.textContent='練習獲得 '+stars+' 枚試玩星幣';});
 $('#np-earned')?.remove();
 const banner=document.createElement('aside');banner.id='np-earned';banner.setAttribute('role','status');
 const msg=document.createElement('span'),a=document.createElement('a'),count=trial.claimed().length;
 msg.textContent=(first?'⭐ 教學星幣 +1':'✓ 已完成')+'　'+count+' / 6';
 if(back&&stars)msg.textContent+='　練習 +'+stars;
 a.textContent='回學習廣場 ›';a.href=destination();
 if(back)a.onclick=e=>{e.preventDefault();back();};
 banner.append(msg,a);panel.prepend(banner);
 requestAnimationFrame(()=>{if(banner.isConnected&&banner.getBoundingClientRect().top<0)banner.scrollIntoView({block:'start'});});
}

export function mountHints({id},trial){
 let cue={},closed=trial.claimed().includes(id),completed=false;
 const pick=(selector,message)=>[$(selector),message];
 function choose(){
  if(closed||!trial.current()||ready($('#result')))return;
  if(ready($('#intro-go')))return pick('#intro-go','點這裡，一起來！');
  if(id==='hanzi'&&ready($('[data-mode="reading"]')))return pick('[data-mode="reading"]','先來看國字，拼注音');
  if(ready($('#start')))return pick('#start',id==='reading'?'點開始，試試朗讀':'選好了，點開始！');
  const later=id==='reading'?!/^第\s*1\s*\//.test($('#progress')?.textContent):
   id==='hanzi'?Number($('#progress')?.value)>0:cue.index!==0;
  if(later||completed)return;
  if(ready($('#next')))return pick('#next','換你試試下一題！');
  if(id==='reading'){
   if(ready($('#keyboard-reading input'))){
    if($('#keyboard-reading input').value.trim())return pick('[data-keyboard-submit]','說好了，點這裡');
    return pick('#keyboard-reading input','點這裡，用鍵盤聽寫');
   }
   if($('#tap-record')?.dataset.state==='idle')return pick('#tap-record','點麥克風，讀出來');
  }
  if(id==='tone'){
   if(!cue.heard)return pick('#listen','先聽一聽');
   if(cue.wrong!==-1){
    if(cue.active!==cue.wrong)return pick('#characters .char:nth-child('+(cue.wrong+1)+')','先選這個字');
    return pick('#tones button:nth-child('+cue.mark+')','幫紅框裡的字選聲調');
   }
  }
  if(id==='arithmetic'&&cue.key)return pick('[data-key="'+cue.key+'"]',cue.key==='clear'?'清掉，再試一次':'點數字「'+cue.key+'」');
  if(id==='hanzi'){
   if(ready($('#handwriting')))return pick('#handwriting','跟著筆順寫一寫');
   if(cue.slot>=0){
    if(cue.change)return pick('#answer-slots button:nth-child('+(cue.slot+1)+')','換到這一格');
    return pick('#symbol-palette button:nth-child('+(cue.choice+1)+')',cue.blank?'這格不用填，點這裡':'點這個'+cue.part);
   }
  }
  if(ready($('#submit')))return pick('#submit','好了，送出答案！');
 }
 const light=spotlight(choose,()=>{closed=true;light.queue();});
 document.addEventListener('guide-cue',e=>{cue=e.detail;light.queue();});
 document.addEventListener('guide-ready',light.queue);
 document.addEventListener('input',light.queue);
 document.addEventListener('guide-practice-complete',e=>{
  if(e.detail?.stage!==id||!trial.current())return;
  completed=true;closed=true;light.queue();showReward(e.detail,trial);
 });
}
