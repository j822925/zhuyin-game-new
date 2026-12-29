// The class works on one shared goal. Each table has up to four children,
// its own puzzle, and a short lead for the next helper. No one has to wait
// for someone who closed the game, and there's no score for answering fast.
export const groupSize=4;
export const teams=['小太陽','小海浪','小櫻花','小嫩芽','小星星','小葡萄','小南瓜','小雪花'];
export const colors=['#ef9a20','#2b8db8','#dc6682','#429862','#826dd0','#c977bb','#de7031','#367889'];
export const courseTitles={rescue:'拼音救援隊',ferry:'算算渡船隊'};
export const levels={single:'聽單音',pair:'拼聲韻',tone:'拼聲韻和聲調'};
export const tones=['','一聲','ˊ','ˇ','ˋ','˙'];
export const parts=['聲符','韻符','聲調'];
export const zeroSettings=Object.freeze({open:'both',sound:'single',limit:10});
export const isGame=s=>s==='rescue'||s==='ferry';
export const canPlay=(cfg,s)=>isGame(s)&&(cfg?.open==='both'||cfg?.open===s);
export const validGameSettings=f=>!!f&&['both','none','rescue','ferry'].includes(f.open)&&Object.hasOwn(levels,f.sound)&&typeof f.sound==='string'&&(f.limit===10||f.limit===20);
export function settings(f){
 if(!validGameSettings(f))return {...zeroSettings};
 const {open,sound,limit}=f;return {open,sound,limit};
}
export const respawnAt=n=>[.23,.41,.59,.77][n%4];
export const windEvery=24000,windDuration=5600;
// A bell-shaped breeze sweeps across the flower field. Time comes from the
// classroom's clock, so every screen shows the same path even after sleep.
export function windAt(start,now,team){
 const ms=now-start+6000,cycle=Math.floor(ms/windEvery),phase=ms%windEvery;
 if(cycle<1||phase>windDuration)return null;
 const v=phase/windDuration,t=(cycle+team)%2?v:1-v;
 return {cycle,x:t*1.16-.08,y:.59+Math.sin(t*Math.PI*2+team*2+cycle)*.135};
}
export const touched=(wind,p)=>!!wind&&Math.hypot(wind.x-p.x,.67*(wind.y-p.y))<.085;
// Use the same easing for drawing and for contact checks. A fast second
// tap starts at the point in the field the character has actually reached.
export const dashTime=(from,x,y)=>Math.max(140,Math.min(565,Math.hypot(x-from.x,y-from.y)*750));
export function dashPosition(p,time){
 const m=p.motion;
 if(!m||time>=m.from+m.ms)return {x:p.x,y:p.y};
 const t=Math.max(0,(time-m.from)/m.ms),u=t*(1.35-.35*t);
 return {x:m.ax+(p.x-m.ax)*u,y:m.ay+(p.y-m.ay)*u};
}
export const openPoint=(x,y)=>Number.isFinite(x)&&x>=.04&&x<=.96&&Number.isFinite(y)&&y>=.30&&y<=.84;
export const slotX=(slot,count)=>.5+(slot-(count-1)/2)*(count===2?.30:.275);
export const padY=.806;
export const post=[.5,.38];
export function countTarget(kind,mode){
 return kind==='ferry'?3:mode==='single'?5:2;
}
export function chooseLane(users,who,known){
 const busy=new Map();
 for(const m of users){
  if(m.id===who||!Number.isInteger(m.team))continue;
  const seats=busy.get(m.team)||new Set();
  seats.add(m.seatNo);busy.set(m.team,seats);
 }
 const slot=n=>[0,1,2,3].find(seat=>!busy.get(n)?.has(seat));
 if(Number.isSafeInteger(known)&&known>=0&&slot(known)!==undefined)return {team:known,seatNo:slot(known)};
 for(let n=0;n<=users.length;n++){
  const seatNo=slot(n);if(seatNo!==undefined)return {team:n,seatNo};
 }
}
export function baton(team,counts,last){
 return team.filter(x=>x.id!==last).sort((a,b)=>(counts[a.id]||0)-(counts[b.id]||0)||a.seatNo-b.seatNo)[0]?.id||null;
}
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
function mix(items,rng){
 const a=items.slice();
 for(let n=a.length-1;n>0;n--){const j=Math.floor(rng()*(n+1));[a[n],a[j]]=[a[j],a[n]];}
 return a;
}
function options(pool,target,rng){
 const others=mix([...new Set(pool)].filter(k=>k!==target),rng);
 return mix([target,...others.slice(0,2)],rng);
}
function nextId(pool,used,rng){
 const rest=pool.filter(n=>!used.includes(n));
 return pick(rest.length?rest:pool.filter(n=>n!==used[0]).length?pool.filter(n=>n!==used[0]):pool,rng);
}
// Split the actual approved whole-word reading, never a dictionary guess.
// These helpers run in the room. Peers only see their own current card.
export function makeCourse(config,symbols,approved,bank){
 const keys=new Set(symbols),allowed=bank.letters.flatMap(([s],i)=>keys.has(s)?[i]:[]);
 const words=approved?bank.postcards.flatMap((row,i)=>row.slice(2).every(([s,v])=>keys.has(s)&&keys.has(v))?[i]:[]):[];
 const mode=config.sound==='single'||!words.length?'single':config.sound;
 return {mode,allowed,words:mode==='single'?[]:words,requested:config.sound};
}
export function letterTask(deck,bank,prev,rng=Math.random){
 const {mode,allowed,words}=deck,single=mode==='single',perChar=mode==='tone'?3:2;
 const size=single?1:perChar*2,sub=prev?(prev.sub+1)%size:0,done=sub===0;
 const index=done?nextId(single?allowed:words,prev?.used||[],rng):prev.index;
 const used=done?[index,...(prev?.used||[]).slice(0,8)]:prev.used;
 const solved=done?[]:[...prev.solved,prev.answer];
 let answer,text='',audio,read,part='找注音',pool,at=0;
 const labels=allowed.map(n=>bank.letters[n][0]);
 if(single){
  [answer,audio]=bank.letters[index];read=audio;pool=labels;
 }else{
  at=Math.floor(sub/perChar);
  const row=bank.postcards[index],n=sub%perChar,entry=row[2+at];
  text=row[0];audio=row[1];read=entry[3];part=parts[n];
  answer=n===2?tones[entry[2]]:entry[n];
  pool=n===2?tones.slice(1):labels.filter(key=>n===0?isInitial(key):!isInitial(key));
 }
 return {kind:'rescue',mode,index,used,sub,size,solved,answer,text,audio,read,at,part,options:options(pool,answer,rng)};
}
function isInitial(k){return k.length===1&&k>='ㄅ'&&k<='ㄙ';}
export function ferryTask(max,number,last,rng=Math.random){
 const min=max===20?11:4,values=Array.from({length:max-min+1},(_,i)=>min+i);
 const cap=nextId(values,[last],rng),minus=number%3===2;
 const loaded=minus?cap:0,target=minus?1+Math.floor(rng()*(cap-1)):cap;
 const answer=minus?cap-target:null,first=Array.from({length:cap-1},(_,i)=>i+1);
 return {kind:'ferry',sub:0,size:minus?1:2,cap,target,loaded,minus,answer,options:minus?options(first,answer,rng):mix(first,rng).slice(0,3)};
}
export function give(task,slot,rng=Math.random){
 if(!Number.isInteger(slot)||slot<0||slot>=task.options.length)return {ok:false,reason:'invalid'};
 const choice=task.options[slot];
 if(task.kind==='rescue'){
  const ok=choice===task.answer;
  return ok?{ok,done:task.sub===task.size-1}:{ok,reason:'replay'};
 }
 if(task.minus){
  if(task.loaded-choice!==task.target)return {ok:false,reason:task.loaded-choice>task.target?'more':'less'};
  return {ok:true,done:true};
 }
 if(task.sub===0){
  const answer=task.target-choice,pool=Array.from({length:task.target-1},(_,i)=>i+1);
  return {ok:true,done:false,task:{...task,sub:1,loaded:choice,options:options(pool,answer,rng),answer}};
 }
 if(task.loaded+choice!==task.target)return {ok:false,reason:task.loaded+choice<task.target?'more':'less'};
 return {ok:true,done:true};
}
export function shareTask(t){
 const {used,index,answer,...card}=t;return card;
}
