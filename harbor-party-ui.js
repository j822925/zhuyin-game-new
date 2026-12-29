import {courseTitles,colors,canPlay,teams,levels,slotX,padY,tones} from './harbor-party-rules.js';
import {iconArt} from './harbor-party-art.js';

function toneIcon(label){
 const ns='http://www.w3.org/2000/svg',el=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 el.setAttribute('viewBox','0 0 72 46');el.setAttribute('aria-hidden','true');
 const n=tones.indexOf(label);
 path.setAttribute('d',['','M12 23H60','M18 39 54 7','M14 8 36 38 58 8','M18 7 54 39','M36 23h.01'][n]);
 path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
 path.setAttribute('stroke-width',n===5?'14':'6.5');
 path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');el.append(path);
 return el;
}
// A crate is also a countable representation of its numeral. Keep
// groups of five together for children who are just learning to add.
function fruitTray(count){
 const ns='http://www.w3.org/2000/svg',tray=document.createElementNS(ns,'svg');
 const cols=Math.min(count,5),rows=Math.ceil(count/5);
 tray.setAttribute('class','ft-fruit');tray.setAttribute('aria-hidden','true');
 tray.setAttribute('viewBox','0 0 '+Math.max(72,cols*24)+' '+Math.max(48,rows*24));
 const path=(d,fill,stroke)=>{
  const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill',fill);
  if(stroke){p.setAttribute('stroke',stroke);p.setAttribute('stroke-width','1.6');}
  tray.append(p);
 };
 let fruit='',leaf='',gloss='';
 for(let i=0;i<count;i++){
  const x=(i%5)*24+12+Math.max(0,(3-cols)*12),y=Math.floor(i/5)*24+14+(rows===1?12:0);
  const m='M'+x+' '+y;
  fruit+=m+'m0 -7c-9 -4 -13 5 -7 12q3 5 7 3q5 2 8 -4c4 -7 0 -15 -8 -11z';
  leaf+=m+'m0 -7q0 -6 7 -6q-1 5 -7 6z';
  gloss+=m+'m-6 -2a2.8 1.8 -50 1 0 4 -2a2.8 1.8 -50 1 0 -4 2z';
 }
 path(fruit,'var(--color)','var(--shade)');path(leaf,'#227344');path(gloss,'#fff8cc');
 return tray;
}

export function festival(kit,config,medals,enter){
 const {button,tag,sheet,hideSheet,icon}=kit;
 const list=tag('div','ft-entry-list');
 for(const name of ['rescue','ferry']){
  if(!canPlay(config,name))continue;
  const sound=name==='rescue';
  const b=button(courseTitles[name],null,()=>{hideSheet();enter(name);},'ft-entry');
  b.dataset.game=name;
  const text=tag('div','ft-entry-words'),caption=tag('span','',sound?'聽一聽，送信去':'搬水果，湊數字');
  const pill=tag('small','',sound?levels[config.sound]:config.limit+' 以內');
  const medal=tag('span','ft-stamp');medal.append(icon('prize',21),tag('b','',String(medals?.[name]||0)));
  text.append(tag('strong','',courseTitles[name]),caption);
  b.replaceChildren(iconArt(name),text,pill,medal);list.append(b);
 }
 if(!list.childElementCount)list.append(tag('p','','活動休息中。'));
 const node=sheet('一起玩',[list,tag('p','ft-entry-note','自己玩，或和同學一起集章')]);
 node.classList.add('ft-picker');
}

export function activityPanel(kit,state,tap){
 const {body,tag,button,icon,sheet,hideSheet,toast}=kit;
 const ferry=state.kind==='ferry',btn=(name,art,fn,cl='',compact=false)=>button(name,art,fn,cl,compact);
 body.dataset.game=state.kind;
 const row=tag('div','ft-ribbon'),meter=tag('div','ft-meter'),team=tag('strong','ft-team');
 const screen=tag('div','ft-panel'),hint=tag('div','ft-hint'),ground=tag('section','ft-field');
 ground.setAttribute('aria-label',ferry?'水果碼頭':'花田郵局');
 const stage=tag('canvas','ft-ground'),stand=btn(ferry?'搬到船邊':'送到郵箱',null,()=>tap.send(),'ft-target');
 const ask=btn('玩法','info',help,'ft-help',true);
 const controls=tag('div','ft-controls'),shadow=tag('div','ft-cardrow'),helpArea=tag('div','ft-buds');
 const listen=btn('再聽一次','hear',()=>tap.listen(false),'ft-listen');
 const char=btn('聽這個字','hear',()=>tap.listen(true),'ft-character');
 const preview=btn('數一數','info',()=>{dots=!dots;calculation();},'ft-count');
 const question=tag('div','ft-prompt'),instructions=tag('span','ft-instructions'),places=tag('div','ft-places');
 const level=tag('div','ft-goal'),caption=tag('div','ft-count-caption');
 const mask=tag('div','fr-cover'),notice=tag('div','ft-notice'),tip=btn('幫幫我','info',()=>tap.suggest(),'ft-tip');
 const captionRow=tag('div','ft-captionrow'),stats=tag('div','ft-stats');
 meter.append(icon(ferry?'ferry':'letter',26),level);stats.append(team,meter);
 if(!ferry){
  controls.append(listen,char);row.append(stats,screen,controls,ask);
  screen.append(question,places,instructions);
 }else{
  row.append(stats,screen,preview,ask);screen.append(question,caption);
 }
 ground.append(stage,stand,shadow,helpArea,notice);
 captionRow.append(hint,tip);hint.setAttribute('role','status');mask.setAttribute('role','status');
 notice.hidden=true;stand.hidden=true;char.hidden=true;
 body.append(row,ground,captionRow,mask);
 let dots=false,lastChoice=-1;
 const tick=()=>Date.now()+state.skew;
 function help(){
  tap.pause();
  const sentences=ferry?[
   ['ferry','看船上的數字。'],
   ['blocks','點一箱水果，再點船。'],
   ['plus','看到＋，兩箱合起來要剛剛好。'],
   ['minus','看到－，選一箱要搬下船的水果。']
  ]:[
   ['hear','聽老師念，找出注音。'],
   ['letter','點信封，再點紅郵箱。'],
   ['people','風會把人變成花。點花苞再選對卡片，幫同學回來。'],
   ['heart','自己玩時等一下，花就會開。']
  ];
  const tips=sentences.map(([k,v])=>{const p=tag('p','fr-tip');p.append(icon(k,29),tag('span','',v));return p;});
  sheet('一起集章',[...tips,btn('知道了','check',hideSheet,'hb-primary')]).classList.add('fr-manual');
 }
 function speak(stateName,url){
  const clip=state.card;
  listen.dataset.play=String(stateName==='playing'&&url===clip?.audio);
  char.dataset.play=String(stateName==='playing'&&url!==clip?.audio);
  if(stateName==='tap')toast('點喇叭聽題目。');
  if(stateName==='failed')toast('點喇叭再聽，或點「幫幫我」。');
 }
 function statsView(){
  const count=1+state.peers.length;
  level.textContent=state.points+' / '+state.goal;
  team.style.setProperty('--team-color',colors[state.me.team%colors.length]);
  team.textContent=teams[state.me.team%teams.length]+' · '+count+'人';
  team.title='全班共 '+count+' 人';
  meter.title='全班已完成 '+level.textContent;
 }
 function calculation(){
  const t=state.card;if(!t)return;
  const moving=state.held!==null,value=moving?t.options[state.held]:null;
  const x=t.loaded||'□',y=moving?value:'□';
  question.replaceChildren();
  const make=(text,cls='')=>tag('b',cls,String(text));
  const first=!t.loaded&&moving?value:x,second=t.loaded?y:'□';
  question.append(make(first,t.loaded?'ft-set':'ft-pick'),make(t.minus?'−':'+','ft-sign'),make(second,t.loaded?'ft-pick':'ft-pale'),make('=','ft-sign'),make(t.target,'ft-dest'));
  caption.replaceChildren();caption.hidden=!dots;
  preview.setAttribute('aria-pressed',String(dots));
  if(dots){
   const number=t.minus?t.loaded:t.target,kept=t.minus?t.target:first==='□'?0:Number(first);
   const tokens=tag('span','ft-dots');
   for(let i=0;i<number;i++)tokens.append(tag('i',i<kept?'kept':'free'));
   caption.append(tokens);
  }
 }
 function clue(){
  const t=state.card;
  if(ferry){calculation();return;}
  listen.classList.toggle('ft-single',!t.text);
  char.hidden=!t.text;
  question.replaceChildren();places.replaceChildren();instructions.textContent=t.part;
  if(!t.text){
   question.append(tag('b','ft-ear','？'));places.hidden=true;return;
  }
  places.hidden=false;
  const n=t.mode==='pair'?2:3;
  for(const [i,ch] of [...t.text].entries()){
   const word=tag('b',i===t.at?'ft-current':i<t.at?'ft-finished':'',ch);
   const syllable=tag('span',i===t.at?'ft-here':'');
   for(let j=0;j<n;j++){
    const k=n*i+j;
    syllable.append(tag('span',k===t.sub?'ft-empty':'',t.solved[k]||(k===t.sub?'？':'＿')));
   }
   question.append(word);places.append(syllable);
  }
 }
 function prompt(){
  const t=state.card;
  ground.dataset.count=String(t.options.length);lastChoice=-1;
  shadow.replaceChildren();
  for(let i=0;i<t.options.length;i++){
   const option=t.options[i],b=btn(String(option),null,()=>tap.take(i),'ft-choice');
   b.style.left=slotX(i,t.options.length)*100+'%';b.style.top=padY*100+'%';
   b.dataset.slot=String(i);
   if(ferry){
    b.append(fruitTray(option));
   }else{
    if(t.part==='聲調'){
     b.classList.add('ft-tone');
     const toneName=['','一聲','二聲','三聲','四聲','輕聲'][tones.indexOf(option)];
     b.replaceChildren(toneIcon(option),tag('span','',toneName));
     b.title=toneName;b.setAttribute('aria-label',toneName);
    }
    b.append(tag('i','ft-wax'));
   }
   shadow.append(b);
  }
  stand.replaceChildren(tag('span','',ferry?(t.minus?'卸下':'裝船'):'投信'));
  stand.setAttribute('aria-label',ferry?(t.minus?'卸下':'裝船'):'投信');
  clue();select();statsView();
 }
 const passing=t=>!!state.lead&&t<state.until&&state.peers.some(p=>p.id===state.lead&&p.flowerUntil<=t);
 function select(){
  const carried=state.held!==null;
  if(ferry)calculation();
  for(const [i,b] of [...shadow.children].entries()){
   b.setAttribute('aria-pressed',String(i===state.held));
   b.classList.toggle('ft-show',i===state.suggestion);
   b.classList.toggle('ft-wrong',i===lastChoice);
   b.disabled=!state.ready||state.pending||state.me.flowerUntil>tick();
  }
  stand.hidden=!state.ready;stand.disabled=!carried||state.pending||state.me.flowerUntil>tick();
  stand.classList.toggle('ft-hot',!stand.disabled);
  if(passing(tick()))stand.disabled=true;
  tip.disabled=state.pending||!state.ready;
 }
 function update(){
  if(!state.ready||state.done||!state.me)return;
  const t=tick(),lead=passing(t);
  const own=state.me.flowerUntil>t;
  let line='';
  if(own)line='變成花了，'+Math.max(1,Math.ceil((state.me.flowerUntil-t)/1000))+' 秒後回來！';
  else if(state.pending)line=state.slow?'正在連線…':ferry?'搬運中…':'送信中…';
  else if(state.help)line='選對一張卡，救回夥伴！';
  else if(state.message)line=state.message;
  else if(lead)line=ferry?'夥伴接力，先挑一箱吧！':'夥伴接力，先挑一張吧！';
  else if(state.held!==null)line=ferry?'點船，送出答案！':'點紅郵箱，把信送出去！';
  else if(state.lead===state.me.id&&t<state.until)line=ferry?'輪到你了，挑一箱！':'輪到你了，找信封！';
  else line=ferry?(state.card.minus?'要搬下幾顆？':state.card.loaded?'還差幾顆？':'先點一箱水果'):'聽一聽，點信封';
  if(hint.textContent!==line)hint.textContent=line;
  const kind=own?'wind':state.mood||'';
  if(hint.dataset.kind!==kind)hint.dataset.kind=kind;
  const flowers=state.peers.filter(p=>p.team===state.me.team&&p.flowerUntil>t);
  if(collect()!==flowers.map(a=>a.id).join()){
    helpArea.replaceChildren();
    for(const a of flowers){
     const b=btn('救夥伴','heart',()=>tap.rescue(a.id),'ft-raise');
     b.dataset.id=a.id;b.style.left='clamp(56px,'+(a.x*100)+'%,calc(100% - 56px))';b.style.top=Math.min(.64,a.y)*100+'%';helpArea.append(b);
    }
    select();
  }
  if(shadow.firstChild?.disabled!==(!state.ready||state.pending||own))select();
  if(stand.classList.contains('ft-hot')&&stand.disabled!==lead)stand.disabled=lead;
  // No idle interval. Only wake for a hand-off, a changing countdown or a bloom.
  const second=(state.me.flowerUntil-t-1)%1000+1;
  tap.wake(Math.min(state.until>t?state.until-t:Infinity,own?second:Infinity,...flowers.map(p=>p.flowerUntil-t)));
 }
 function collect(){return [...helpArea.children].map(x=>x.dataset.id).join();}
 function progress(done){
  statsView();
  if(done){tip.disabled=true;hint.textContent='大家完成了！';}
 }
 function waiting(text,retry=false){
  mask.replaceChildren(tag('strong','',text));mask.hidden=false;
  if(retry)mask.append(btn('重新連線','retry',tap.restart,'hb-primary'),btn('回島上','back',tap.back));
 }
 function finish(m){
  mask.hidden=true;
  const el=tag('div','ft-finish'),medal=tag('div','ft-medal');
  medal.append(icon('prize',74));
  const b=tag('strong','',ferry?'大家一起開船了！':'大家把信送到了！');
  const progress=tag('p','',m.goal+(ferry?' 艘船':' 封信')+(m.earned?'　集章 ＋1':'　合作完成'));
  const bar=tag('div','ft-actions');bar.append(btn('回島上','back',tap.back));
  if(canPlay(state.config,state.kind))bar.append(btn('再玩一次','retry',tap.more,'hb-primary'));
  el.append(medal,b,progress,bar);
  const panel=sheet('合作完成',[el],false);panel.classList.add('ft-reward');
 }
 return {ground,stage,hint,stand,speak,select,update,prompt,statsView,waiting,progress,finish,
  wrong(n){lastChoice=n;select();},clearWrong(){lastChoice=-1;},
  ready(){mask.hidden=true;notice.hidden=true;prompt();update();},
  scheduleSwap(){notice.textContent='這局結束後換活動';notice.hidden=false;},
  stop(){shadow.replaceChildren();helpArea.replaceChildren();stand.hidden=true;notice.hidden=true;}
 };
}
