import {createTrial,entrances,nextLesson,lessons,firstMove,destination,guideAccess,guideRequested} from './new-player-model.js?v=20261221-entry1';
import {spotlight,showReward,ready} from './new-player-ui.js?v=20261221-entry1';
import {guideFarm} from './new-player-farm.js?v=20261221-entry1';
import {duelPractice} from './new-player-duel.js?v=20261221-entry1';
import {journeyProgress} from './new-player-route.js?v=20261220-guidepath3';

// A normal lesson stays live unless the learner enters the guided experience.
export function offerGuide(sameOwner,media,stopHelp,profile,classId){
 const $=selector=>document.querySelector(selector);
 const plaza=$('#home'),url=new URL(location.href);
 const access=guideAccess(profile,$('#seat').value,classId,url.searchParams);
 if(!plaza||!sameOwner()||!access)return;
 const trial=createTrial(localStorage,sessionStorage,sameOwner,access.space);
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='./new-player.css?v=20261221-entry1';
 const controls=document.createElement('div');controls.id='new-player-home';controls.hidden=true;
 controls.innerHTML='<button type="button" id="np-toggle"></button>';
 const toggle=controls.firstElementChild;
 const parents=$('.top-actions a[href*="parents.html"]');
 const gear=document.createElement('button');
 gear.type='button';gear.id='np-gear';gear.className='icon-button';gear.textContent='⚙';
 gear.title='設定';gear.setAttribute('aria-label','設定');gear.setAttribute('aria-haspopup','dialog');
 const menu=document.createElement('dialog');menu.id='np-settings';
 menu.setAttribute('aria-labelledby','np-settings-title');
 menu.innerHTML='<header><h2 id="np-settings-title">設定</h2><button type="button" aria-label="關閉設定">×</button></header>'+
  '<button type="button" id="np-menu-start"></button><button type="button" id="np-reset">從頭開始新手教學</button>';
 const start=menu.querySelector('#np-menu-start'),reset=menu.querySelector('#np-reset');
 const family=document.createElement('a');family.textContent='親子專區　›';
 if(parents){family.href=parents.href;menu.append(family);}
 const balance=document.createElement('span');balance.id='np-balance';balance.hidden=true;
 $('#open-collection')?.before(balance);
 function refreshBalance(){
  const on=active();
  document.documentElement.toggleAttribute('data-np-trial',on);
  balance.hidden=!on;
  if(on)balance.textContent='⭐ '+trial.balance()+' 試玩';
 }
 const prompt=document.createElement('dialog');prompt.id='np-confirm';
 prompt.innerHTML='<h2>從聽音辨識重新開始？</h2><p>會清除這台裝置的教學進度、試玩星幣和試玩小屋。正式遊戲的紀錄都會保留。</p><form method="dialog"><button id="np-cancel">取消</button><button id="np-yes" value="reset">重新開始</button></form>';
 const focus=url.searchParams.get('guideFocus');
 const farm=guideFarm(trial,focus,url);
 const originalBack=$('#back-home')?.textContent;
 let gate;
 let preferred=lessons.some(x=>x.id===focus)?focus:null;
 const finished=()=>journeyProgress(trial.disk).has('done');
 const requested=guideRequested(trial,url.searchParams,farm);
 if(requested||preferred||url.searchParams.has('resumeGuide')||url.searchParams.has('startGuide')){
  if(requested&&!finished())trial.disk.removeItem('paused');
  url.searchParams.delete('startGuide');
  url.searchParams.delete('resumeGuide');
  if(!farm){url.searchParams.delete('guideFocus');url.searchParams.delete('guideFarm');}
  history.replaceState(null,'',url);
 }
 const started=()=>trial.disk.getItem('started')==='1'||trial.claimed().length>0;
 let paused=finished()||!requested;
 function rememberActivity(){
  if(paused)trial.session.removeItem('guiding');
  else{trial.session.setItem('guiding','1');trial.disk.setItem('started','1');}
 }
 rememberActivity();
 let round=null,ended=false,disposed=false,quiet=false,dismissed=false;
 const valid=()=>!disposed&&trial.current();
 const active=()=>valid()&&!paused;
 const wantDuel=()=>!farm&&journeyProgress(trial.disk).arena;
 const get=id=>$(entrances[id]);
 const available=id=>ready(get(id));
 function choose(){
  if(!active()||quiet||ended)return;
  if(round){
   if(!ready($('#game')))return;
   const ctx=round(),move=firstMove(ctx);
   if(move==='next')return [$('#next'),'答對了！點下一題'];
   if(move==='replay')return [$('#listen'),'點這裡，再聽一次'];
   if(move==='option'){
    const b=[...document.querySelectorAll('#options .option')].find(b=>b.textContent===ctx.label);
    return [b,'聽一聽，點「'+ctx.label+'」'];
   }
   if(move==='initial'||move==='final'){
    const cell=[...document.querySelectorAll('#tiles .tile')].find(b=>b.dataset.kind===move&&b.dataset.value===ctx[move]);
    const part=move==='initial'?'聲符':'韻符';
    return [cell,ctx[move]?(move==='initial'?'先選':'再選')+part+'「'+ctx[move]+'」':'不用'+part+'，點空白'];
   }
   if(move==='check-spelling')return [$('#check-spelling'),'拼好了，點這裡！'];
   return;
  }
  if(!ready(plaza)||!plaza.hasAttribute('data-plaza-ready'))return;
  if(wantDuel()&&ready($('#duo')))return [$('#duo'),'點「輪流答題」，練習跟同學開房間！','一起挑戰 · 10 / 10'];
  const done=trial.claimed();
  const id=preferred&&available(preferred)?preferred:nextLesson(done,available);
  if(!available(id))return;
  if(id==='island'&&(done.length<6||finished()||trial.disk.getItem('islandIntro')==='yes'))return;
  const name=get(id).querySelector('.home-level-title')?.textContent.trim()||lessons.find(x=>x.id===id)?.name;
  return [get(id),id==='island'?'一起去島上布置小屋！':(done.length?'再點':'先點')+'「'+name+'」',id==='island'?'六關完成！':'棉花兔帶你玩'];
 }
 function paint(){
  refreshBalance();
  // Outside an active lesson the plaza has no guide launch target, even
  // on a different tablet that has never seen this learner's progress.
  controls.hidden=!active();
  toggle.textContent='暫停教學　'+trial.claimed().length+' / 6';
  toggle.setAttribute('aria-label','暫停教學');
  start.textContent=finished()?'重新開啟新手教學':!started()?'開啟新手教學':paused?'繼續新手教學':'暫停新手教學';
  reset.hidden=!started()||finished();
 }
 function setPaused(value){
  paused=value;
  if(paused)trial.disk.setItem('paused','1');
  else trial.disk.removeItem('paused');
  rememberActivity();
  paint();light.queue();
 }
 const light=spotlight(choose,()=>{if(round){dismissed=true;quiet=true;light.queue();}else setPaused(true);},{valid:active,media,stopHelp});
 let duel;
 function home(){
  if(farm&&active()){location.replace(farm.back);return;}
  round=null;ended=false;quiet=false;$('#np-earned')?.remove();paint();light.queue();
 }
 function begin(id,context){
  preferred=null;round=context;ended=false;dismissed=false;quiet=trial.claimed().includes(id);
  $('#np-earned')?.remove();light.queue();
 }
 function finish(result,back){
  ended=true;round=null;light.queue();
  if(valid()){showReward(result,trial,back,dismissed?null:light,farm);refreshBalance();}
 }
 function readyForFarm(){
  // A tap here starts the usual board and unlocks audio in iPad Safari.
  // Only offer it after the profile and this tab's farm ticket both match.
  if(!farm||!active()||gate)return;
  const card=get(farm.mode);
  gate=document.createElement('dialog');gate.id='np-farm-gate';
  gate.setAttribute('aria-labelledby','np-farm-name');
  gate.innerHTML='<h1 id="np-farm-name"></h1><button id="np-farm-start" class="primary">▶ 開始</button><p role="status"></p><a>‹ 回農場</a>';
  gate.querySelector('h1').textContent=farm.lesson.icon+' '+farm.lesson.name;
  gate.querySelector('a').href=farm.back;
  const go=gate.querySelector('button'),note=gate.querySelector('p');
  go.disabled=!card||card.disabled;
  if(go.disabled)note.textContent='這一關還沒開放。';
  go.onclick=async()=>{
   if(!active()||!farm.current()){location.replace(destination());return;}
   if(card.disabled)return;
   go.disabled=true;
   try{
    $('#solo').click();
    if(active()&&farm.current())await card.onclick();
    if(!$('#game').hidden){gate.close();return;}
    note.textContent='這一關還沒準備好。';
   }catch{note.textContent='請再按一次開始。';}
   finally{go.disabled=false;}
  };
  gate.oncancel=e=>{e.preventDefault();home();};
  document.body.append(gate);gate.showModal();
  $('#back-home').textContent='回農場';
 }
 function intercept(e){
  if(!valid()){dispose();return;}
  if(paused||!ready(plaza)||!plaza.contains(e.target))return;
  const team=e.target.closest('#duo,#race');
  if(team&&wantDuel()){
   e.preventDefault();e.stopImmediatePropagation();
   duel??=duelPractice(trial,{valid:active,pause:()=>setPaused(true),refresh:light.queue,media,stopHelp});
   duel.start(team.id);return;
  }
  const id=Object.keys(entrances).find(k=>e.target.closest(entrances[k]));
  if(!id)return;
  // Login may automatically re-click the original destination. Let the
  // child see the first step and tap it in their own time.
  if(!e.isTrusted&&!light.forwarding()){e.preventDefault();e.stopImmediatePropagation();return;}
  if(!available(id)||id==='single'||id==='spelling')return;
  e.preventDefault();e.stopImmediatePropagation();
  location.assign(destination(id));
 }
 function check(){
  if(!valid()){dispose();return;}
  if(finished()||trial.disk.getItem('paused')==='1'||trial.session.getItem('guiding')!=='1'){
   paused=true;
   trial.session.removeItem('guiding');
  }
  paint();light.queue();
 }
 function dispose(){
  if(disposed)return;
  menu.remove();
  if(parents)gear.replaceWith(parents);else gear.remove();
  trial.session.removeItem('guiding');
  duel?.dispose();
  gate?.remove();
  if(gate)$('#back-home').textContent=originalBack;
  disposed=true;document.documentElement.removeAttribute('data-np-trial');balance.remove();light.dispose();controls.remove();css.remove();prompt.remove();$('#np-earned')?.remove();
  window.removeEventListener('click',intercept,true);window.removeEventListener('pageshow',check);
  window.removeEventListener('storage',check);
 }
 gear.onclick=()=>{
  if(!valid()){dispose();return;}
  paint();
  start.hidden=!ready(plaza);
  if(start.hidden)reset.hidden=true;
  menu.showModal();light.queue();
 };
 menu.querySelector('header button').onclick=()=>menu.close();
 menu.onclose=light.queue;
 reset.onclick=()=>{
  menu.close();
  if(!valid()||!ready(plaza))return;
  prompt.returnValue='';prompt.showModal();
 };
 toggle.onclick=()=>setPaused(true);
 start.onclick=()=>{
  if(!valid()||!ready(plaza)){menu.close();return;}
  if(finished()){reset.onclick();return;}
  menu.close();setPaused(!paused);
 };
 prompt.onclose=()=>{
  if(prompt.returnValue!=='reset'||!valid()||!trial.reset())return;
  const url=new URL(destination());url.searchParams.set('startGuide','1');location.replace(url);
 };
 (plaza.querySelector('.setup')||plaza.firstElementChild).after(controls);
 document.body.append(menu,prompt);
 if(parents)parents.replaceWith(gear);else $('.top-actions').append(gear);
 css.onload=()=>{if(valid()){paint();light.queue();}};
 document.head.append(css);
 window.addEventListener('click',intercept,true);window.addEventListener('pageshow',check);
 window.addEventListener('storage',check);
 readyForFarm();
 return {active,begin,finish,home,dispose};
}
