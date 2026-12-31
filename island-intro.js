import {meadow} from './island-lobby-scene.js?v=20261231-paths1';
import {el,wordmark,css} from './island-lobby-icons.js?v=20261231-lobby1';

// The invitation can show public artwork and the standard login only.
// It neither signs a player in nor grants the lobby or any other pilot feature.
export async function arrive({signed,login,replay=false}){
  const root=document.documentElement;
  if(!replay&&!root.hasAttribute('data-arrival'))return;
  if(replay&&root.hasAttribute('data-arrival'))return;
  const skin=css('island-intro');
  await skin.ready;
  if(replay){
    if(!signed()||root.hasAttribute('data-arrival')||document.querySelector('dialog[open]')){
      skin.link.remove();return;
    }
  }else if(!root.hasAttribute('data-arrival')){skin.link.remove();return;}
  const cover=el('section','ci-intro'),canvas=el('canvas','ci-stage'),logo=wordmark();
  const go=el('button','ci-start','略過 ›'),exit=el('button','ci-exit','回首頁');
  const guide=document.getElementById('student-login-guide'),pin=document.getElementById('pin-dialog');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage=meadow(canvas,{intro:true});
  const app=document.getElementById('app');
  const before=document.activeElement;
  let done=false,ended=false,timer,grace;
  function isOpen(){return pin.open||guide.open;}
  function leave(){
    if(done)return;
    done=true;clearTimeout(timer);clearTimeout(grace);stage.dispose();cover.remove();
    app.inert=false;root.removeAttribute('data-arrival');root.removeAttribute('data-boarding');
    window.removeEventListener('student-session-change',sync);
    window.removeEventListener('island-lobby-ready',ready);
    window.removeEventListener('pagehide',leave);
    for(const d of [pin,guide])d.removeEventListener('close',sync);
    skin.link.remove();
    if(replay&&before?.isConnected)before.focus({preventScroll:true});
  }
  function ready(){if(ended&&signed())leave();}
  function sync(){
    if(done)return;
    if(replay){if(!signed())leave();return;}
    if(ended&&signed()){
      if(document.body.classList.contains('ci-home'))return leave();
      clearTimeout(grace);grace=setTimeout(leave,2100);
      go.textContent='進入首頁 ›';go.hidden=false;return;
    }
    if(ended){
      clearTimeout(grace);
      go.textContent='選擇座號';go.hidden=isOpen();
      stage.run(false);
      if(!isOpen())go.focus({preventScroll:true});
    }
  }
  function next(){
    if(done)return;
    if(replay||(ended&&signed()))return leave();
    ended=true;clearTimeout(timer);cover.classList.add('ci-landed');
    if(!signed()&&!isOpen())login();
    sync();
  }
  go.onclick=next;exit.onclick=leave;
  for(const d of [pin,guide])d.addEventListener('close',sync);
  window.addEventListener('student-session-change',sync);
  window.addEventListener('island-lobby-ready',ready);
  window.addEventListener('pagehide',leave);
  canvas.setAttribute('aria-hidden','true');
  exit.hidden=replay||signed();
  cover.append(canvas,logo,go,exit);document.body.append(cover);app.inert=true;
  if(replay)root.setAttribute('data-arrival','');
  root.setAttribute('data-boarding','');
  stage.run(true);
  // Give the crowd time to arrive on a cold cache. Never wait indefinitely
  // for the art, and never reopen a login that was already skipped.
  const deadline=performance.now()+7350;
  timer=setTimeout(next,reduced?650:7350);
  if(!reduced)stage.openingReady.then(loaded=>{
    if(done||ended)return;
    clearTimeout(timer);
    timer=setTimeout(next,Math.min(loaded?5650:850,deadline-performance.now()));
  });
  go.focus({preventScroll:true});
}
