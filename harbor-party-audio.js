// Reuse one media element. Each sample owns one music hold. A stale end,
// error, rejected gesture or backgrounded iPad can never end the next hold.
export function voiceForTable(changed,make=()=>new Audio()){
 const node=make();node.preload='auto';node.playsInline=true;
 let active=null,dead=false;
 function stop(notify=true){
  const now=active;if(!now)return;
  active=null;clearTimeout(now.timer);
  node.onended=node.onerror=node.onabort=null;
  node.pause();now.controller.abort();
  if(notify&&!dead)changed('idle');
 }
 function play(src){
  if(dead||!src||document.hidden)return;
  if(!/^audio\/(?:tone-)?teacher-\d{8}\/[TsL]\d{2,4}\.mp3$/.test(src)){stop();changed('failed');return;}
  const controller=new AbortController();
  document.dispatchEvent(new CustomEvent('island-listen-to-letter',{detail:{stop:controller.signal}}));
  stop(false);
  const job=active={controller};
  const finish=state=>{
   if(job!==active)return;
   stop(false);changed(state);
  };
  try{
   node.src=src;
   node.onended=()=>finish('idle');
   node.onerror=()=>finish('failed');
   job.timer=setTimeout(()=>finish('failed'),9500);
   changed('playing',src);
   const playback=node.play();
   playback?.catch(e=>finish(e?.name==='NotAllowedError'?'tap':'failed'));
  }catch{finish('failed');}
 }
 const pause=()=>{if(document.hidden)stop();};
 document.addEventListener('visibilitychange',pause);window.addEventListener('pagehide',pause);
 return {play,stop,dispose(){
  dead=true;stop(false);document.removeEventListener('visibilitychange',pause);window.removeEventListener('pagehide',pause);
  node.removeAttribute('src');node.load?.();
 }};
}
