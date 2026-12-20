import {journeyProgress} from './new-player-route.js?v=20261220-guidepath3';
import {rabbitSpeaker,connectVoice} from './new-player-voice.js?v=20261220-guidepath3';

// The plaza buttons are real. Practising what happens next never creates a
// room or connects to other players. An actual match is a separate choice.
export function duelPractice(trial,{valid,pause,refresh,media,stopHelp}){
 const dialog=document.createElement('dialog');
 dialog.id='np-duel';
 dialog.setAttribute('aria-labelledby','np-duel-title');
 dialog.innerHTML='<header><b>一起挑戰　10 / 10</b><button type="button" aria-label="暫停教學">×</button></header>'+
  '<section><div><h2 id="np-duel-title"></h2><p aria-live="polite"></p></div></section>'+
  '<div class="np-room"></div><small>練習用房間　·　不會連線或計分</small>';
 document.body.append(dialog);
 const speaker=rabbitSpeaker(),title=dialog.querySelector('h2'),copy=dialog.querySelector('p'),room=dialog.querySelector('.np-room');
 dialog.querySelector('section').prepend(speaker);
 const voice=connectVoice(speaker,{valid:()=>dialog.open&&valid(),media,stopHelp});
 let mode='',player='',path=null;
 const code='2358';
 function end(paused){
  voice.clear();room.replaceChildren();player='';
  if(!paused&&valid())path.mark('done');
  dialog.close();
  if(paused||path?.has('done'))pause();
  refresh();
 }
 dialog.querySelector('header button').onclick=()=>end(true);
 dialog.oncancel=e=>{e.preventDefault();end(true);};
 function say(id,heading,line){
  title.textContent=heading;copy.textContent=line;
  voice.show(id,heading+'。'+line);
 }
 function add(label,act,glow=false){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.classList.toggle('np-go',glow);
  b.onclick=()=>{if(valid()&&dialog.open)act();};room.append(b);
  return b;
 }
 function open(kind){
  path=journeyProgress(trial.disk);if(!path.arena||!valid())return;
  mode=kind==='race'?'搶答對戰':'輪流答題';
  if(!dialog.open)dialog.showModal();
  refresh();
  say('pick',mode,(kind==='race'?'兩個人一起搶答。':'你一題，我一題。')+'點「聽音辨識」試試，也可以選「拼音工坊」。');
  room.replaceChildren();
  for(const name of ['聽音辨識','拼音工坊'])add(name,()=>{
   say('host',name,'一人開房間，一人找同學。試試看，先點「開房間」。');
   room.replaceChildren();add('🏠 開房間',host,true);
  },name==='聽音辨識');
 }
 function host(){
  say('join','房號是二、三、五、八','把這四個數字告訴一起玩的同學。現在換你當同學，點「找同學」。');
  room.replaceChildren();const n=document.createElement('strong');n.textContent=code;room.append(n);
  add('🔎 找同學',join,true);
 }
 function join(){
  player='';room.replaceChildren();
  const display=document.createElement('strong');display.textContent='○ ○ ○ ○';room.append(display);
  const keys=document.createElement('div');keys.className='np-digits';
  function paint(){
   display.textContent=(player+'○'.repeat(4-player.length)).split('').join(' ');
   for(const b of keys.children)b.classList.toggle('np-go',b.textContent===code[player.length]);
  }
  for(const d of '1234567890')keys.append(add(d,()=>{
   if(player.length===4)return;
   if(d!==code[player.length]){
    say('again'+player.length,'再試一次','看亮框，輸入二、三、五、八。');return;
   }
   player+=d;paint();
   if(player===code){
    say('enter','房號對了！','點「加入」，看看對手。');keys.remove();add('加入',ready,true);
   }
  }));
  room.append(keys);paint();
  say('number','輸入房號','別按密碼喔！請按二、三、五、八。');
 }
 function ready(){
  say('ready','對手是棉花兔','先確認對手。兩個人都按「準備」，就可以一起玩了！');
  room.replaceChildren();add('我準備好了',finish,true);
 }
 function finish(){
  say('finished','你學會了！','點「完成教學」，回到正式遊戲。去學習廣場練習，賺更多星幣喔！');
  room.replaceChildren();add('完成教學',()=>end(false),true);
 }
 return {get open(){return dialog.open;},start:open,dispose(){voice.dispose();dialog.remove();}};
}
