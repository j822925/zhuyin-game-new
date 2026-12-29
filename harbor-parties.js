import {activityPanel} from './harbor-party-ui.js';
import {playground} from './harbor-party-art.js';
import {post,touched,respawnAt,slotX,padY,courseTitles,canPlay} from './harbor-party-rules.js';
import {voiceForTable} from './harbor-party-audio.js';

export function enterParty(kit,wire,kind){
 const {body,go,toast}=kit,reading=kind==='rescue';
 const state={kind,peers:[],ready:false,pending:false,skew:0,held:null,help:'',suggestion:-1};
 const quick=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let nextTick,tryWind=0;
 let crew,ui,view,voice,live=true,lastBreeze=-1,misses=0,bell,showAgain,guard,slow,doneTimer,returnHome;
 const now=()=>Date.now()+state.skew;
 const blocked=()=>!live||!state.ready||!state.me||state.pending||state.done||body.inert||document.hidden;
 const back=()=>go('range');
 const timers=()=>{for(const id of [bell,showAgain,guard,slow,doneTimer,returnHome,nextTick])clearTimeout(id);};
 const last=t=>state.turn===t&&live&&state.ready&&!state.done;
 kit.page(courseTitles[kind],back,'crew');
 function message(text='',mood='',ms=1550){
  clearTimeout(bell);state.message=text;state.mood=mood;
  ui.update();
  if(text)bell=setTimeout(()=>{state.message=state.mood='';ui.update();},ms);
 }
 function send(data){
  if(!live||!state.ready||state.done)return false;
  if(!crew?.send({...data,match:state.match})){
   if(state.ready)crew?.restart();return false;
  }
  return true;
 }
 function listen(part=false){
  clearTimeout(showAgain);
  if(!live||!state.ready||state.done||body.inert||!reading||document.hidden)return;
  voice.play(part?state.card.read:state.card.audio);
 }
 function later(part,delay=270){
  clearTimeout(showAgain);const t=state.turn;
  showAgain=setTimeout(()=>{if(last(t))listen(part);},delay);
 }
 function dash(x,y){
  clearTimeout(returnHome);
  if(!send({kind:'dash',x,y,quick}))return;
  view.run(state.me,x,y);
 }
 function trapped(){return state.me?.flowerUntil>now();}
 function take(slot){
  if(blocked()||trapped())return;
  ui.clearWrong();state.suggestion=-1;
  const c=state.card;
  if(!Number.isInteger(slot)||slot<0||slot>=c.options.length)return;
  state.held=slot;
  const peer=state.peers.find(p=>p.id===state.help&&p.flowerUntil>now());
  if(peer){
   view.run(state.me,peer.x,peer.y);
   submit(peer.id);
   return;
  }
  state.help='';message();dash(slotX(slot,c.options.length),padY-.115);ui.select();ui.update();
 }
 function submit(help=''){
  if(blocked()||state.held===null||trapped())return;
  const t=state.turn;
  if(!send({kind:'deliver',turn:t,slot:state.held,help}))return;
  clearTimeout(returnHome);
  state.pending=true;state.slow=false;state.suggestion=-1;
  if(!help)view.run(state.me,post[0],post[1]+.065,330);
  ui.select();ui.update();
  slow=setTimeout(()=>{if(last(t)&&state.pending){state.slow=true;ui.update();}},850);
  guard=setTimeout(()=>{if(last(t)&&state.pending)crew.restart();},5500);
 }
 function unfreezePending(){
  state.pending=state.slow=false;clearTimeout(guard);clearTimeout(slow);
 }
 function rescue(id){
  if(blocked()||trapped())return;
  const who=state.peers.find(p=>p.id===id&&p.flowerUntil>now()&&p.team===state.me.team);
  if(!who)return;
  state.held=null;state.help=id;dash(Math.max(.05,who.x-.05),who.y);
  listen(state.card.sub>0);ui.select();ui.update();
 }
 function suggest(){
  if(!blocked())send({kind:'hint',turn:state.turn});
 }
 function wind(w,visible){
  if(!reading||blocked()||trapped()||lastBreeze===w.cycle||now()<tryWind)return;
  if(visible&&touched(w,visible)){
   tryWind=now()+320;send({kind:'wind',cycle:w.cycle});
  }
 }
 function wake(delay){
  clearTimeout(nextTick);
  if(Number.isFinite(delay))nextTick=setTimeout(tick,Math.max(32,delay+12));
 }
 function tick(){
  if(!live||!state.ready||state.done||document.hidden)return;
  if(state.help&&!state.peers.some(p=>p.id===state.help&&p.flowerUntil>now())){
   state.help='';message('花開了，繼續送信！');
  }
  ui.update();
 }
 function round(m){
  Object.assign(state,{ready:true,done:false,me:m.me,peers:m.peers,match:m.match,start:m.start,skew:m.now-Date.now(),
   config:m.festival,points:m.points,goal:m.goal,card:m.card,turn:m.turn,mode:m.mode,lead:m.lead,until:m.until,held:null,
   suggestion:-1,help:'',pending:false,slow:false,mood:'',message:''});
  lastBreeze=-1;tryWind=0;misses=0;view.reset();ui.ready();
  if(m.changing)ui.scheduleSwap();
  if(reading&&m.requested!=='single'&&m.mode==='single')toast('先練習已教的單音。');
  if(reading)later(false,340);
 }
 function correct(m){
  const ownGroup=m.team===state.me.team,own=m.by===state.me.id;
  const before=state.card;
  state.points=m.points;state.goal=m.goal;state.done=m.done;
  if(m.freed){
   const who=[state.me,...state.peers].find(p=>p.id===m.freed);if(who)who.flowerUntil=0;
   state.help='';
  }
  if(ownGroup){
   unfreezePending();state.held=null;state.suggestion=-1;state.help='';misses=0;
   const by=own?state.me:state.peers.find(p=>p.id===m.by);
   if(by){
    const buddy=m.freed&&[state.me,...state.peers].find(p=>p.id===m.freed);
    if(buddy)view.run(by,buddy.x,buddy.y,220);
    if(!own){if(!buddy)view.run(by,post[0],post[1]+.065,300);}
    else{
     const t=m.turn;
     clearTimeout(returnHome);returnHome=setTimeout(()=>{if(last(t)&&!state.pending&&!state.help&&state.held===null)dash(respawnAt(state.me.seatNo),.56);},510);
    }
   }
   if(!m.done){
    Object.assign(state,{card:m.card,turn:m.turn,lead:m.lead,until:m.until});
    ui.prompt();
    if(reading){
     voice.stop();
     if(m.delivered||before.at!==m.card.at)later(!m.delivered,430);
    }
    message(m.freed?'花開了！':m.delivered?(reading?'信送到了！':'開船囉！'):reading?'✓ '+m.answer:'已裝 '+m.answer+' 顆','yes',850);
   }
   view.burst(m.delivered);
  }
  ui.progress(m.done);
  if(m.done){
   timers();voice?.stop();crew.close();ui.stop();view.burst(true);
   doneTimer=setTimeout(()=>{if(live)ui.finish(m);},870);
  }
 }
 function again(m){
  if(m.turn<state.turn||!state.pending)return;
  unfreezePending();
  if(m.reason==='changed'&&m.turn!==state.turn){
   state.card=m.card;state.turn=m.turn;state.held=null;state.help='';state.lead=m.lead;state.until=m.until;ui.prompt();
   if(reading)later(false);
  }
  if(['replay','more','less'].includes(m.reason)){
   ui.wrong(state.held);state.held=null;misses++;
   if(reading)later(m.card.sub>0,170);
   if(misses>=2)suggest();
  }
  if(m.reason==='safe')state.help='';
  const messages={replay:'再聽聽看！',changed:'夥伴送到了！',more:'換多一點的！',less:'換少一點的！',busy:'再點一次。',relay:'輪到夥伴了！',safe:'夥伴已經回來了！',flower:'等花開就回來了。'};
  message(messages[m.reason]||'再試一次。','try');ui.select();
  if(!trapped())dash(respawnAt(state.me.seatNo),.56);view.redraw();
 }
 function receive(m){
  if(!live||state.done)return;
  if(['closed','joining','interrupted','away'].includes(m.kind)){
   timers();voice?.stop();state.pending=state.ready=false;ui.stop();
   if(body.inert)kit.hideSheet();
   if(m.kind==='closed'){
    if(['scope_small','activity_closed'].includes(m.reason)){
     ui.waiting(m.reason==='scope_small'?'還沒有足夠的已教注音。':'這款活動暫時休息。');return;
    }
    return wire.revoked(m.reason);
   }
   ui.waiting(m.kind==='interrupted'?'連線中斷，請再試一次。':m.reconnecting?'回到小隊中…':'集合中…',m.kind==='interrupted');return;
  }
  if(m.kind==='island'){round(m);return;}
  if(!state.ready||m.match&&m.match!==state.match)return;
  if(m.now)state.skew=m.now-Date.now();
  if(m.kind==='season'){
   const before=state.config;
   state.config=m.festival;
   if(!canPlay(state.config,kind)||before.sound!==m.festival.sound&&reading||!reading&&before.limit!==m.festival.limit)ui.scheduleSwap();
  }
  if(m.kind==='came'){
   if(!state.peers.some(p=>p.id===m.player.id))state.peers.push(m.player);
   state.goal=m.goal;ui.statsView();view.redraw();
  }
  if(m.kind==='left'){
   state.peers=state.peers.filter(p=>p.id!==m.id);
   if(state.help===m.id)state.help='';
   ui.statsView();ui.update();view.redraw();
  }
  if(m.kind==='dash'&&m.team===state.me.team)view.run(state.peers.find(p=>p.id===m.id),m.x,m.y);
  if(m.kind==='petal'&&m.team===state.me.team){
   const who=[state.me,...state.peers].find(p=>p.id===m.id);
   if(who){
    who.flowerUntil=m.until;lastBreeze=m.cycle;
    if(Number.isFinite(m.x)&&Number.isFinite(m.y))view.stopAt(who,m.x,m.y);
    if(who===state.me){state.help='';ui.select();}
    else message('點花苞，幫助夥伴！');
    ui.update();view.redraw();
   }
  }
  if(m.kind==='help_card'&&m.turn===state.turn&&m.slot>=0){
   state.suggestion=m.slot;ui.select();message('看看發亮的那一張。','',1180);
  }
  if(m.kind==='sent')correct(m);
  if(m.kind==='again')again(m);
  if(m.kind==='round_over')back();
 }
 ui=activityPanel(kit,state,{take,send:()=>submit(),listen,rescue,suggest,wake,pause:()=>voice?.stop(),restart:()=>crew.restart(),
  back,more:()=>enterParty(kit,wire,kind)});
 ui.waiting('集合中…');
 if(reading)voice=voiceForTable(ui.speak);
 view=playground(ui.stage,state,wire.cast,{wind});
 let down=null;
 ui.stage.onpointerdown=e=>{
  down=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
 };
 ui.stage.onpointercancel=()=>down=null;
 ui.stage.onpointerup=e=>{
  const tap=down;down=null;
  if(!tap||tap.id!==e.pointerId||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>22||blocked()||trapped())return;
  const b=ui.stage.getBoundingClientRect();
  const x=Math.min(.95,Math.max(.05,(e.clientX-b.left)/b.width)),y=Math.min(.73,Math.max(.34,(e.clientY-b.top)/b.height));
  dash(x,y);
 };
 kit.leave(()=>{live=false;timers();voice?.dispose();view.dispose();crew?.close();});
 crew=wire.enter(receive,kind);
}
