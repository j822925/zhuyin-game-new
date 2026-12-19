import {destination,coinLesson,coinMessage} from './new-player-model.js?v=20261220-guidepath3';

import {rabbitSpeaker,connectVoice} from './new-player-voice.js?v=20261220-guidepath3';
const $=s=>document.querySelector(s);
export const ready=node=>!!(node&&!node.disabled&&!node.closest('[hidden]')&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden');
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const point=(el,x,y)=>{el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';};

// Draw around the live target, with separate controls for replay and closing.
export function spotlight(choose,close,voiceOptions){
 const layer=document.createElement('div');layer.id='np-guide';layer.hidden=true;
 layer.innerHTML='<div class="np-ring" aria-hidden="true"></div>'+
 '<aside class="np-hint"><div><b></b><strong role="status"></strong></div><button type="button" class="np-close" aria-label="先自己玩">×</button></aside>'+
 '<div class="np-hand" aria-hidden="true"><svg viewBox="0 0 60 65" fill="none"><path d="M8 20 3 16M20 10 19 3M32 13 37 7" stroke="#ffdc60" stroke-width="4" stroke-linecap="round"/><path d="M25 56c-6-4-12-9-16-15-4-6 1-11 6-8l6 4-5-16c-2-7 8-9 10-2l3 9c1-4 6-5 9-1 2-3 7-3 9 1 3-2 8 0 8 5 1 8 0 13-3 20l-1 4Z" fill="#fffef6" stroke="#70451f" stroke-width="3" stroke-linejoin="round"/><path d="m24 54 26-3q6 0 5 9l-29 4q-5-1-2-10Z" fill="#fbc04e" stroke="#70451f" stroke-width="3"/></svg></div>';
 const ring=layer.querySelector('.np-ring'),hint=layer.querySelector('.np-hint'),hand=layer.querySelector('.np-hand');
 const title=hint.querySelector('b'),line=hint.querySelector('strong');
 const speaker=rabbitSpeaker();hint.prepend(speaker);
 document.body.append(layer);
 const voice=connectVoice(speaker,voiceOptions);
 hint.querySelector('.np-close').onclick=()=>{voice.clear();close();};
 let prize=null;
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
  if(prize&&ready(prize.banner)){
   if(document.hidden||$('dialog[open]')){voice.clear();return;}
   layer.hidden=true;voice.show('prize',prize.message);return;
  }
  if(prize){prize=null;hint.prepend(speaker);}
  const step=!document.hidden&&!$('dialog[open]')&&choose();
  if(!step||!ready(step[0])){voice.clear();layer.hidden=true;previous='';return;}
  const [node,text,header='棉花兔',cueId]=step;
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
  if(rect.bottom<10||rect.top>h-10){voice.clear();layer.hidden=true;return;}
  layer.hidden=false;
  const {width,height,left,top,bottom,right}=rect;
  const pad=width<80?3:6;
  point(ring,left-pad,top-pad);
  ring.style.width=(width+2*pad)+'px';ring.style.height=(height+2*pad)+'px';
  ring.style.borderRadius=Math.min(34,Math.max(15,(parseFloat(getComputedStyle(node).borderTopLeftRadius)||10)+pad))+'px';
  const bw=hint.offsetWidth,bh=hint.offsetHeight,cx=left+width/2,cy=top+height/2;
  const choices=node.closest('#options,#tiles,#symbol-palette,#keypad,#tones,.island-battle-links');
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
  voice.show(cueId||text,text);
  layer.dataset.side=direction;
  layer.dataset.board=String(!node.closest('#home'));
 }
 function queue(){if(!frame&&!disposed)frame=requestAnimationFrame(update);}
 const observer=new MutationObserver(changes=>{if(changes.some(m=>!layer.contains(m.target)))queue();});
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','disabled','aria-pressed','data-plaza-ready']});
 const events=['resize','scroll','pageshow','load'];
 for(const name of events)window.addEventListener(name,queue,true);
 document.addEventListener('visibilitychange',queue);
 queue();
 return {queue,forwarding:()=>forwarding,reward(banner,message){
  voice.clear();prize={banner,message};banner.prepend(speaker);queue();
 },dispose(){
  voice.dispose();speaker.remove();
  disposed=true;cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();
  for(const name of events)window.removeEventListener(name,queue,true);
  document.removeEventListener('visibilitychange',queue);layer.remove();
 }};
}

export function showReward(result,trial,back,light,farm){
 if(!trial.current())return;
 const receipt=trial.settle(result);
 if(!receipt)return;
 const farmMessage=farm?.finish(result);
 const {stars,bonus,total,balance,firstPractice}=receipt;
 const panel=$('#result .result-card')||$('#result');
 if(!panel)return;
 $('#result').setAttribute('data-np-prize','');
 $('#np-earned')?.remove();
 const banner=document.createElement('aside');banner.id='np-earned';banner.setAttribute('role','status');
 const info=document.createElement('div'),a=document.createElement('a');
 const title=document.createElement('strong'),sum=document.createElement('span');
 title.textContent='⭐ 合計 +'+total+'　試玩餘額 '+balance;
 sum.textContent='練習 +'+stars+(bonus?'　新手 +1':'')+'　｜　'+trial.claimed().length+' / 6';
 info.append(title,sum);
 if(bonus||firstPractice){
  const rule=document.createElement('small');rule.textContent=coinLesson(result);info.append(rule);
 }
 if(farmMessage){
  const message=document.createElement('strong');message.textContent=farmMessage;info.append(message);
 }
 a.textContent=farm?'回農場 ›':'回學習廣場 ›';a.href=farm?.back||destination();
 if(back&&!farm)a.onclick=e=>{e.preventDefault();back();};
 banner.append(info);
 if(farm?.retry&&['single','spelling'].includes(result.stage)){
  const again=document.createElement('button');again.type='button';again.className='primary';again.textContent='再練一次';
  again.onclick=()=>{if(farm.current())$('#again').click();};
  banner.append(again);
 }
 banner.append(a);panel.prepend(banner);
 if(bonus||firstPractice||farmMessage)light?.reward(banner,coinMessage(result,receipt)+(farmMessage||''));
 requestAnimationFrame(()=>{if(banner.isConnected&&banner.getBoundingClientRect().top<0)banner.scrollIntoView({block:'start'});});
}

export function mountHints({id},trial,farm){
 let cue={},closed=trial.claimed().includes(id),completed=false,dismissed=false;
 const pick=(selector,message)=>[$(selector),message,undefined,id==='tone'?message+cue.active:message];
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
    return pick('#keyboard-reading input','點這裡，再按鍵盤上的麥克風');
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
 const light=spotlight(choose,()=>{dismissed=true;closed=true;light.queue();},{valid:trial.current});
 document.addEventListener('guide-cue',e=>{cue=e.detail;light.queue();});
 document.addEventListener('guide-ready',light.queue);
 document.addEventListener('input',light.queue);
 document.addEventListener('guide-practice-complete',e=>{
  if(e.detail?.stage!==id||!trial.current())return;
  completed=true;light.queue();showReward(e.detail,trial,null,dismissed?null:light,farm);closed=true;
 });
}
