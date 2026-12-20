import {createBattlePlayer} from './game-requests.js?v=20261220-health1';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {showRoundOutcome} from './round-outcome.js?v=20261127-defeat1';
import {optimizedImage} from './data/portrait-thumbnails.js?v=20261123-starenvoys1';
import './asset-cache.js?v=20261220-health1';
import {dailyAwardMessage} from './learning-rewards.js?v=20261007-ipad1';
import {classStorageKey,classUrl} from './class-context.js?v=20261023-exam1';
import {CHARACTER_CATALOG} from './data/character-catalog.js?v=20261123-starenvoys1';
import {STAR_SPRITES} from './data/star-sprites.js?v=20261123-starenvoys1';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {STAR_CARDS} from './data/star-cards.js?v=20261123-starenvoys1';
import {mountCharacter,reactCharacter,clearCharacters} from './character-motion.js?v=20261127-defeat1';
import {createOpponent,createBattle,updateOpponent} from './character-battle.js?v=20261127-defeat1';
import {MONSTERS} from './data/monsters.js?v=20261004-villains1';
import {showMonsterReward} from './monster-cards-ui.js?v=20261123-starenvoys1';
const $=id=>document.getElementById(id),SESSION=classStorageKey('zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live');
const ENDPOINT=location.hostname==='127.0.0.1'?location.origin:'https://zhuyin-api.j822925.workers.dev';

const avatars=Object.fromEntries(CHARACTER_CATALOG.map(c=>[c.id,c.image]));Object.assign(avatars,STAR_SPRITES,Object.fromEntries(MONSTERS.map(c=>[c.id,c.image])));
const avatar=id=>optimizedImage(avatars[id]||CHARACTER_CATALOG.find(c=>c.starter)?.image);
const messages={client_update_required:'這間房使用新題型，請先重新整理遊戲再加入。',invalid_pin:'密碼不正確，再試一次。',locked:'密碼試了太多次，請等五分鐘。',login_required:'登入到期了，請重新選座號、輸入密碼。',room_missing:'找不到這個房間，請問同學新的四位房號。',room_full:'這個房間已經有兩位同學了。',room_closed:'這個房間已結束，回首頁再開一間吧！',already_in_room:'你已經在另一個房間，先回去或離開那間房。',capacity:'現在房間比較多，等同學玩完再試。',disabled:'連線對戰暫時休息，晚一點再來。',slow_down:'按得太快了，請稍等一下再試。',device_active:'這個座號正在另一台平板玩。確定要換到這台嗎？',wrong_phase:'正在等同學，請稍等畫面更新。',answer_closed:'本題已收到作答或已結束，請等結果。',stale_command:'畫面已更新，請依目前題目繼續。',temporarily_unavailable:'網路還沒回覆，請稍後按重新連線。',ticket_invalid:'連線驗證過期，請按重新連線。',player_left:'同學先離開了，這場不發獎勵。',teacher_closed:'老師結束了這個房間。',room_expired:'等待時間到了，回首頁重新開房間。',disconnect_timeout:'等候連線逾時，這場未完成，可以重新找同學。',too_many_interruptions:'這場連線不穩，先檢查網路再開新房間。',audio_timeout:'聲音還沒播完，確認音量後一起繼續。'};
let identityReady=false;
let session=null,people=[],state=null,roomId='',ws=null,socketGeneration=0,reconnectTimer=null,attempts=0,stopped=false,offset=0,working=false,pinSeat='',pin='',pinBusy=false,audioKey='',playedKey='',lastPong=0,slowPings=0,audioBusy=false,audioGeneration=0;
Object.assign(messages,{cross_class_disabled:'這兩個班級尚未同時開放跨班對戰，請問老師。',common_scope_small:'兩班共同學過的範圍還不夠，請老師確認已教注音。',scope_small:'可出題範圍不足，請老師先設定已教注音。',spelling_unavailable:'班級還沒開放拼音工坊，請問老師。',class_unavailable:'找不到班級，請使用老師提供的網址。'});
messages.not_your_turn='現在是同學的回合，等畫面顯示你的名字再答題。';messages.inactivity='休息一下，兩人按繼續就可以再答題。';
let joinTimer=null,pingTimer=null,clockTimer=null;
function stopAudio(){audioGeneration++;player.stop();audioBusy=false;playedKey='';}
try{const s=JSON.parse(sessionStorage.getItem(SESSION)||'null');if(s?.token&&s.expires>Date.now())session=s;}catch{}
let device;try{device=sessionStorage.getItem('zhuyin.online-device');if(!device){device=crypto.randomUUID();sessionStorage.setItem('zhuyin.online-device',device);}}catch{device=crypto.randomUUID();}
const audio=new Audio();audio.preload='auto';
const player=createBattlePlayer(audio);
function message(code,target='message'){$(target).textContent=messages[code]||code;}
function store(){try{if(session)sessionStorage.setItem(SESSION,JSON.stringify(session));else sessionStorage.removeItem(SESSION);}catch{}}
async function api(path,data={}){const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);try{const r=await fetch(classUrl(ENDPOINT+'/online/api/'+path),{method:'POST',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.token}:{})},body:JSON.stringify({...data,catalogVersion:3}),signal:controller.signal});const out=await r.json();if(out.error)throw Error(out.error);return out;}catch(e){if(e.message==='login_required'){session=null;identityReady=false;store();disconnect();showLobby();}throw e;}finally{clearTimeout(timeout);}}
function showLobby(){$('create').disabled=!identityReady;$('join-show').disabled=!identityReady;state=null;roomId='';stopAudio();audioKey='';playedKey='';$('recover-room').hidden=true;$('room').hidden=true;$('lobby').hidden=!session;$('login').hidden=!!session;$('logout').hidden=!session;$('identity').textContent=session?session.seat+' 號・'+(session.name||'正在讀取角色…'):'先選自己的座號';if(session)$('my-character').src=avatar(session.avatar);}
async function home(){if(roomId&&state&&!['closed','finished'].includes(state.phase)&&!confirm('離開會結束這一場，要回首頁嗎？'))return;try{if(roomId&&state?.phase!=='closed')await api('leave');disconnect();showLobby();message('');location.href=classUrl('./');}catch(e){message(e.message);}}
$('home').onclick=home;$('leave').onclick=home;
$('logout').onclick=async()=>{if(roomId&&!confirm('換人會離開這場對戰，確定嗎？'))return;try{if(roomId)await api('leave');}catch{message('請先確認已離開房間，再換人登入。');return;}session=null;store();disconnect();location.href=classUrl('./');};
function keypad(root,change){for(const key of ['1','2','3','4','5','6','7','8','9','clear','0','back']){const b=document.createElement('button');b.type='button';b.dataset.key=key;b.textContent=key==='clear'?'重填':key==='back'?'⌫':key;b.onclick=()=>change(key);root.append(b);}}
async function load(){if(!session){showLobby();return;}try{await restoreRoom();$('load-retry').hidden=true;}catch(e){message(messages[e.message]||'尚未連線，請按重新讀取。');$('load-retry').hidden=false;}}
$('load-retry').onclick=load;
async function restoreRoom(){const out=await api('me');identityReady=true;session={...session,...out.person};showLobby();$('recover-room').hidden=!out.current.room;if(out.current.room){$('recover-room').onclick=()=>enter(out.current.room);message('你還有一間房，可以按「回到剛剛的房間」。');}else $('recover-room').onclick=null;}
async function run(fn){if(working)return;working=true;try{await fn();}catch(e){message(messages[e.message]||'網路尚未確認，請稍後再試。');}finally{working=false;}}
$('create').onclick=()=>run(async()=>{const out=await api('create',{mode:document.querySelector('input[name="mode"]:checked').value,lesson:document.querySelector('input[name="lesson"]:checked').value});await enter(out.room);});
$('join-show').onclick=()=>{$('join-code').value='';message('','join-error');$('join-dialog').showModal();};$('join-close').onclick=()=>$('join-dialog').close();
keypad($('join-pad'),key=>{const input=$('join-code');input.value=key==='clear'?'':key==='back'?input.value.slice(0,-1):(input.value+key).slice(0,4);});$('join-code').oninput=()=>$('join-code').value=$('join-code').value.replace(/\D/g,'').slice(0,4);
$('join').onclick=async()=>{if(working)return;const code=$('join-code').value;if(!/^\d{4}$/.test(code)){message('請輸入同學的四位房號。','join-error');return;}working=true;$('join').disabled=true;try{const out=await api('join',{code});$('join-dialog').close();await enter(out.room);}catch(e){message(messages[e.message]||'連線還沒回覆，稍後再試。','join-error');}finally{working=false;$('join').disabled=false;}};
async function enter(id){disconnect();roomId=id;state=null;stopped=false;attempts=0;$('login').hidden=true;$('lobby').hidden=true;$('room').hidden=false;$('people').replaceChildren();$('phase-title').textContent='正在找同學…';$('question').hidden=true;$('action').hidden=true;$('result-answer').textContent='';$('summary').textContent='';message('');await connect();}
function releaseSocket(){
 socketGeneration++;
 clearTimeout(joinTimer);clearTimeout(reconnectTimer);clearInterval(pingTimer);pingTimer=null;clearTimeout(clockTimer);
 const socket=ws;ws=null;
 if(socket){
  socket.onclose=socket.onopen=socket.onmessage=socket.onerror=null;
  try{socket.close();}catch{}
 }
 stopAudio();audioKey='';lastPong=0;slowPings=0;
 disableAnswers();$('listen').disabled=true;$('action').disabled=true;
}
function disconnect(){stopped=true;releaseSocket();}
function connectionLost(){
 releaseSocket();
 $('connection').textContent='🟠 連線中斷';
 retry();
}
function ping(){
 if(document.hidden||stopped||!ws)return;
 if(ws.readyState!==1||Date.now()-lastPong>15000){connectionLost();return;}
 try{ws.send(JSON.stringify({type:'ping',sent:Date.now()}));}catch{connectionLost();}
}
async function connect(takeover=false){
 if(!roomId||!session||document.hidden)return;
 releaseSocket();const gen=socketGeneration;stopped=false;
 $('connection').textContent='📶 正在連線…';$('reconnect').hidden=true;$('takeover').hidden=true;
 try{
  const out=await api('ticket',{room:roomId,device});
  if(gen!==socketGeneration||document.hidden||!session)return;
  const socket=new WebSocket(classUrl(ENDPOINT.replace(/^http/,'ws')+'/online/socket?room='+encodeURIComponent(roomId)));
  ws=socket;
  // A TCP connection or a welcome is not enough: wait for the room state.
  joinTimer=setTimeout(()=>{if(gen===socketGeneration)connectionLost();},12000);
  socket.onopen=()=>{
   if(gen!==socketGeneration||document.hidden)return;
   try{socket.send(JSON.stringify({type:'auth',ticket:out.ticket,takeover}));}catch{connectionLost();}
  };
  socket.onmessage=event=>{
   if(gen!==socketGeneration)return;
   let d;try{d=JSON.parse(event.data);}catch{return;}
   if(d?.type==='welcome'){lastPong=Date.now();return;}
   if(d?.type==='state'){
    const next=d.state;
    if(!next||!Array.isArray(next.players)||!Array.isArray(next.scores)||!next.players[next.me])return;
    if(state?.matchId===next.matchId&&state.seq>next.seq)return;
    clearTimeout(joinTimer);
    if(!pingTimer){pingTimer=setInterval(ping,5000);lastPong=Date.now();}
    attempts=0;$('connection').textContent='🟢 已連線';$('reconnect').hidden=true;
    const key=questionKey(next);
    if(playedKey&&playedKey!==key)stopAudio();
    state=next;offset=state.serverNow-Date.now();render();updateClock();return;
   }
   if(d?.type==='pong'){
    lastPong=Date.now();const rtt=lastPong-d.sent;slowPings=rtt>1500?slowPings+1:0;
    if(slowPings>=2&&state&&['audio','answer','countdown'].includes(state.phase)){
     send('pause');message('網路比較慢，先暫停，確認連線後再一起繼續。');slowPings=0;
    }
    return;
   }
   if(d?.type==='replaced'){
    disconnect();message('這個座號已換到另一台平板，本台停止作答。');$('reconnect').hidden=false;return;
   }
   if(d?.type==='error'){
    message(messages[d.code]||'畫面正在更新，請稍後再試。');
    if(d.code==='device_active'){disconnect();$('takeover').hidden=false;return;}
    if(d.code==='login_required'){session=null;identityReady=false;store();disconnect();showLobby();return;}
    if(['room_missing','room_closed'].includes(d.code)){disconnect();showLobby();return;}
    if(state)render();else connectionLost();
   }
  };
  socket.onclose=()=>{if(gen===socketGeneration&&!stopped)connectionLost();};
  socket.onerror=()=>{if(gen===socketGeneration&&!stopped)connectionLost();};
 }catch(e){
  if(gen!==socketGeneration)return;
  message(messages[e.message]||'網路還沒連上。');
  if(['room_missing','room_closed'].includes(e.message)){disconnect();showLobby();return;}
  connectionLost();
 }
}
function retry(){
 clearTimeout(reconnectTimer);
 if(stopped||!roomId||!session)return;
 $('reconnect').hidden=false;
 if(++attempts>6||document.hidden)return;
 reconnectTimer=setTimeout(()=>connect(),Math.min(500*2**(attempts-1),5000));
}
$('reconnect').onclick=()=>{for(const [key,value] of onlineEncounters)if(value.failed)onlineEncounters.delete(key);attempts=0;connect();};$('takeover').onclick=()=>connect(true);
function send(kind,value){if(!state||ws?.readyState!==1){message('請先按重新連線。');return;}const d={protocolVersion:1,id:crypto.randomUUID(),kind,matchId:state.matchId,version:state.version,questionId:state.question?.id,...(value!==undefined?{value}:{})};try{ws.send(JSON.stringify(d));return d.id;}catch{connectionLost();}}
function disableAnswers(){$('choices').querySelectorAll('button').forEach(b=>b.disabled=true);}
function showAction(label,kind,disabled=false){
 const button=$('action');
 button.hidden=false;button.textContent=label;button.disabled=disabled||stopped||ws?.readyState!==1;
 button.onclick=()=>{
  if(button.disabled)return;
  button.disabled=true;
  if(['ready','resume','turn_start'].includes(kind)){stopAudio();player.prime();}
  if(!send(kind)&&ws?.readyState===1)button.disabled=false;
 };
}
const onlineOpponent=createOpponent(),onlineHero=document.createElement('aside'),battlePanel=document.querySelector('.battle-panel'),battleLayout=document.createElement('div');onlineHero.className='battle-hero';onlineHero.setAttribute('aria-label','作答角色');battleLayout.className='online-battle-layout battle-layout';battlePanel.before(battleLayout);battleLayout.append(onlineOpponent,battlePanel,onlineHero);const onlineBattle=createBattle(onlineOpponent,()=>onlineHero);let motionQuestion='',motionPerson='',motionEvent='';const onlineEncounters=new Map();
function renderMotion(s){
 const j=s.me,p=s.players[j];
 const encounterKey=s.matchId+':'+j;let encounter=onlineEncounters.get(encounterKey);
 if(p&&!encounter){if(onlineEncounters.size>=12)onlineEncounters.delete(onlineEncounters.keys().next().value);
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  onlineEncounters.set(encounterKey,{loading:true});fetch(classUrl(ENDPOINT+'/api'),{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'monster-start',monsterCatalog:'20261004-villains1',mode:s.lesson,seat:session.seat,token:session.token,encounter:encounterKey})}).then(r=>r.json()).then(out=>{if(out.error||!out.monsterId)throw Error(out.error||'encounter');onlineEncounters.set(encounterKey,out);if(state?.matchId===s.matchId)render();}).catch(()=>{onlineEncounters.set(encounterKey,{failed:true});if(state?.matchId===s.matchId){$('reconnect').hidden=false;message('怪物挑戰連線未完成，請重新連線後再試。');}}).finally(()=>clearTimeout(timeout));}
 if(s.phase==='ready'&&!encounter?.monsterId){$('action').disabled=true;if(encounter?.failed)$('reconnect').hidden=false;}
 const visible=!!p&&!['waiting','ready','closed'].includes(s.phase);onlineOpponent.hidden=onlineHero.hidden=!visible;if(!visible)return;
 const question=s.matchId+':'+s.index,person=j+':'+p.avatar;
 if(person!==motionPerson){motionPerson=person;const c=[...CHARACTER_CATALOG,...STAR_CARDS,...MONSTERS].find(c=>c.id===p.avatar)||CHARACTER_CATALOG[0];mountCharacter(onlineHero,{...c,image:avatar(p.avatar)});}
 if(question!==motionQuestion){onlineBattle.reset();reactCharacter(onlineHero,'idle');motionQuestion=question;motionEvent='';}
 const completed=s.mode==='turn'?Math.min(10,Math.floor(s.index/2)+(s.index%2>j||s.phase==='result'&&s.activePlayer===j?1:0)):s.scores[j];
 updateOpponent(onlineOpponent,MONSTERS.find(c=>c.id===encounter?.monsterId)||MONSTERS[0],10,completed,{wins:encounter?.monsterWins||0,levels:encounter?.monsterLevels,requiredLevels:encounter?.monsterRequiredLevels,collected:encounter?.monsterCollected,perfect:s.mode==='turn'?s.scores[j]>=completed:s.scores[j]===s.index});
 if(s.phase==='answer'&&s.mode==='turn'&&s.activePlayer===j&&s.turnErrors>0){const key=question+':wrong:'+s.turnErrors;if(key!==motionEvent){motionEvent=key;onlineBattle.answer(false);}}
 if(s.phase==='result'){const a=s.result.attempts[j],key=question+':result';if(a&&motionEvent!==key){motionEvent=key;onlineBattle.answer(a.correct===true);}}
 if(s.phase==='finished'&&s.settled){const key=s.matchId+':award:'+j;if(motionEvent!==key){motionEvent=key;if(s.awards?.[j]?.stars>0)reactCharacter(onlineHero,'star');}if(s.awards?.[j])showMonsterReward($('summary'),s.awards[j]);}
}
let lastPeople='';
function render(){if(!state)return;$('action').removeAttribute('data-child-home-button');$('action').classList.remove('child-nav');const s=state,i=s.me,turn=s.mode==='turn',mine=!turn||i===s.activePlayer,total=s.total||10,active=s.players[s.activePlayer],questionPhase=['turn_ready','audio','countdown','answer'].includes(s.phase);$('room-code').textContent=s.code;$('room-mode').textContent= (s.lesson==='spelling'?'拼音工坊 · ':'聽音辨識 · ')+(turn?'🤝 輪流答題':'⚡ 搶答對戰');const people=$('people');
 const peopleKey=JSON.stringify([s.players,s.scores,i,turn&&questionPhase?s.activePlayer:null]);
 if(lastPeople!==peopleKey||!people.childElementCount){lastPeople=peopleKey;people.replaceChildren();
 for(let j=0;j<2;j++){const p=s.players[j],box=document.createElement('div');box.className='person'+(turn&&questionPhase&&j===s.activePlayer?' active-turn':'');const img=document.createElement('img');img.src=avatar(p?.avatar);img.alt='';const text=document.createElement('div'),name=document.createElement('h3'),status=document.createElement('p');name.textContent=p?(j===i?'我：':'同學：')+(p.className?p.className+'・':'')+p.seat+' 號・'+p.name:'等同學加入';status.textContent=p?(p.online?(turn&&questionPhase?(j===s.activePlayer?'👉 現在輪到這位':'👀 等一下，幫同學加油'):'🟢 已連線'):'🟠 等待連線'):'';text.append(name,status);const score=document.createElement('strong');score.className='score';score.textContent='★ '+s.scores[j];box.append(img,text,score);$('people').append(box);}}
 $('action').hidden=true;$('summary').textContent='';$('result-answer').textContent='';$('question').hidden=!['audio','countdown','answer'].includes(s.phase);$('progress').textContent=s.index<total&&!['waiting','ready'].includes(s.phase)?(turn?'每人第 '+(Math.floor(s.index/2)+1)+' / 10 題':'第 '+(s.index+1)+' / 10 題'):'';
 const titles={waiting:'🏠 告訴同學這個房號',ready:'👋 是這位同學嗎？',audio:'👂 兩個人一起聽',countdown:'準備搶答！',answer:'⚡ 選出聽到的注音',result:'✨ 這一題的結果',paused:'⏸ 等同學，一起繼續',finished:'🎉 一起完成了！',closed:'🏡 這個房間已結束'};
 $('phase-title').textContent=titles[s.phase]||'';$('phase-detail').textContent=s.phase==='waiting'?'請同學按「找同學」，輸入上方四位房號。':s.phase==='ready'?'看清楚名字和角色，兩個人都按準備才會開始。':s.phase==='paused'?(messages[s.reason]||'有人暫停或斷線了。連回來後，兩個人都按繼續。'):s.phase==='closed'?(messages[s.reason]||'回首頁再找同學。'):'';
 if(turn&&questionPhase){$('phase-title').textContent=mine?'👉 輪到你了！':'👀 輪到 '+active.seat+' 號・'+active.name;$('phase-detail').textContent=mine?'不用搶快，可以按喇叭再聽一次。':'這題由同學作答，你可以聽題目、幫同學加油。';}
 if(s.phase==='turn_ready'){stopAudio();showAction(mine?'🙋 換我了，開始答題':'👀 等同學按「換我了」','turn_start',!mine||s.players.some(p=>!p?.online));}
 if(s.phase==='ready')showAction(s.ready[i]?'✅ 我準備好了，等同學':'就是這位同學！我準備好了','ready',s.ready[i]||s.players.some(p=>!p?.online));
 if(s.phase==='paused'){stopAudio();audioKey='';showAction(s.resume[i]?'✅ 等同學一起繼續':'🔊 連好了，一起繼續','resume',s.resume[i]||s.players.some(p=>!p?.online));}
 if(s.question&&['audio','countdown','answer'].includes(s.phase)){
  const key=s.matchId+':'+s.version+':'+s.question.id;
  if($('choices').dataset.key!==key){$('choices').classList.toggle('spelling-choices',!!s.question.tiles);$('choices').dataset.key=key;$('choices').replaceChildren();for(const value of s.question.choices||[]){const b=document.createElement('button');b.textContent=value;b.dataset.value=value;b.onclick=()=>{disableAnswers();b.classList.add('selected');send('answer',value);};$('choices').append(b);}}
  $('listen').disabled=audioBusy||ws?.readyState!==1;$('audio-status').textContent=audioBusy?'👂 仔細聽…':s.phase==='audio'?(s.heard[i]?'✅ 聽完了，等同學一起開始。':'聽完題目，才能開始作答。'):turn?(s.turnErrors&&mine?'再聽、再試一次，答對就可以換人。':'需要的話，可以再聽一次。'):'可以重播；只在自己的裝置播放，搶答倒數照常。';
  if(s.phase==='audio'&&audioKey!==key&&!s.heard[i]&&mine&&ws?.readyState===1&&!document.hidden){audioKey=key;playQuestion();}
  if(s.question.tiles)renderSpelling(s,key,mine);
  const allow=s.phase==='answer'&&!s.submitted&&ws?.readyState===1&&mine;for(const b of $('choices').querySelectorAll('button[data-value]')){const wrong=turn&&(s.wrongChoices||[]).includes(b.dataset.value);b.disabled=!allow||wrong;b.classList.toggle('wrong',wrong);}
 }
 if(s.phase==='result'){stopAudio();$('result-answer').textContent='正確答案：'+s.result.target;const points=s.result.points;$('phase-detail').textContent=points.every(Boolean)?'🤝 幾乎同時答對，兩人各得 1 分！':points.some(Boolean)?s.players[points.indexOf(1)].name+' 第一次就答對，得 1 分！':turn?'再試後答對了！這題不加分，繼續加油。':'一起記住這個聲音，下題再試！';showAction(s.next[i]?'✅ 等同學':turn?'換下一位 ➜':'下一題 ➜','next',s.next[i]);}
 if(s.phase==='finished'){stopAudio();const mine=s.scores[i],other=s.scores[1-i];$('summary').textContent=(mine===other?'🤝 平手，一起完成！':mine>other?'🏆 你贏得這一場！':'🌟 很棒的練習，下次再挑戰！')+' '+mine+'：'+other+'。'+(s.settled?'已保存，獲得 '+(s.awards?.[i]?.stars??0)+' 顆星星。'+dailyAwardMessage(s.awards?.[i]):'正在保存結果，請稍候…');if(s.settled)celebrateReward('star',s.awards?.[i]?.stars,s.matchId+':'+i,{anchor:$('summary')});showRoundOutcome($('summary'),mine,10,s.matchId,session?.avatar,onlineOpponent.dataset.monster);showAction(s.rematch[i]?'✅ 等同學同意再來一場':'再來一場！','rematch',!s.settled||s.rematch[i]);}
 renderMotion(s);
 if(s.phase==='closed'){disconnect();$('action').hidden=false;$('action').textContent='回首頁';$('action').setAttribute('data-child-home-button','');$('action').disabled=false;$('action').onclick=home;}
}
function questionKey(s){return s?.question?s.matchId+':'+s.version+':'+s.question.id:'';}
async function playQuestion(){
 if(!state?.question||!['audio','countdown','answer'].includes(state.phase)||audioBusy||document.hidden||ws?.readyState!==1)return;
 const key=questionKey(state),gen=++audioGeneration;playedKey=key;audioBusy=true;
 $('listen').disabled=true;$('audio-status').textContent='👂 仔細聽…';
 audio.src=audioSource(state.question.audio);
 const heard=await player.play();
 if(gen!==audioGeneration||key!==questionKey(state))return;
 audioBusy=false;
 if(heard&&state.phase==='audio'&&!state.heard[state.me]&&(state.mode!=='turn'||state.me===state.activePlayer))send('heard');
 render();
 if(!heard)$('audio-status').textContent='聲音還沒播完，請再按一次喇叭。';
}
$('listen').onclick=playQuestion;
function updateClock(){
 clearTimeout(clockTimer);
 if(document.hidden||stopped||!state)return;
 const countdown=state.phase==='countdown';
 if(!countdown&&(state.phase!=='answer'||state.mode==='turn'))return;
 const target=countdown?state.openAt:state.deadline;
 if(!Number.isFinite(target))return;
 const left=Math.max(0,target-Date.now()-offset),seconds=Math.ceil(left/1000);
 const label=countdown?'準備… '+seconds:'第 '+(state.index+1)+' / '+(state.total||10)+' 題・剩 '+seconds+' 秒';
 const el=$(countdown?'phase-title':'progress');
 if(el.textContent!==label)el.textContent=label;
 if(left>0)clockTimer=setTimeout(updateClock,Math.max(20,left-(seconds-1)*1000+5));
}
function suspend(){
 if(!roomId||stopped)return;
 if(ws?.readyState===1&&state&&['turn_ready','audio','answer','countdown','result'].includes(state.phase))send('pause');
 releaseSocket();
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)suspend();else if(!stopped&&roomId){attempts=0;connect();}
});
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
for(const key of ['mode','lesson']){const value=new URLSearchParams(location.search).get(key);const radio=[...document.querySelectorAll('input[name="'+key+'"]')].find(r=>r.value===value);if(radio)radio.checked=true;}
showLobby();load();
messages.scope_small='這個關卡至少要有兩種已教聲音，請老師確認範圍。';
messages.spelling_unavailable='拼音工坊還沒開放，請先選聽音辨識。';
let spellingSelection={},spellingKey='';
function renderSpelling(s,key,mine){
 if(spellingKey!==key){spellingKey=key;spellingSelection={};}
 const root=$('choices');root.replaceChildren();root.classList.add('spelling-choices');
 const allowed=s.phase==='answer'&&!s.submitted&&ws?.readyState===1&&mine;
 const slots=document.createElement('div');slots.className='spelling-slots';slots.dataset.neutral=String(s.question.toneMark==='˙');
 for(const kind of ['initial','final']){
  const b=document.createElement('button');b.dataset.slot=kind;b.dataset.blank=String(spellingSelection[kind]==='');b.textContent=spellingSelection[kind]===undefined?(kind==='initial'?'聲符':'韻符'):(spellingSelection[kind]||'空白');b.disabled=!allowed;b.onclick=()=>{delete spellingSelection[kind];renderSpelling(s,key,mine);};slots.append(b);
 }
 const tone=document.createElement('span');tone.textContent=s.question.toneMark||'';tone.className='tone';if(s.question.toneMark==='˙'){tone.style.order='-1';tone.setAttribute('aria-label','輕聲');}slots.append(tone);root.append(slots);
 for(const kind of ['initial','final']){
  const row=document.createElement('div');row.className='tile-row';
  for(const value of s.question.tiles[kind]){const b=document.createElement('button');b.textContent=value||'空白';b.dataset.tile=kind;b.dataset.value=value;b.dataset.blank=String(value==='');b.setAttribute('aria-label',value||'空白：這一格不需要注音');b.classList.toggle('selected',spellingSelection[kind]===value);b.disabled=!allowed;b.onclick=()=>{spellingSelection[kind]=value;renderSpelling(s,key,mine);};row.append(b);}root.append(row);
 }
 const check=document.createElement('button'),value=(spellingSelection.initial||'')+(spellingSelection.final||'');check.className='primary';check.textContent='✓ 拼好了！';check.disabled=!allowed||spellingSelection.initial===undefined||spellingSelection.final===undefined||(s.wrongChoices||[]).includes(value);check.onclick=()=>{disableAnswers();send('answer',value);};root.append(check);
}
