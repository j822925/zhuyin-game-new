// The silent short loads only after a play gesture. Story progress is already saved.
export function empressArrival(host,onSpeak){
 const world=host.querySelector('.bs-world');
 const section=document.createElement('section');section.className='bs-arrival';
 section.dataset.beat='landing';section.dataset.phase='ready';section.setAttribute('aria-label','星翼女帝・霧散之時');
 const el=(name,style,txt)=>{const e=document.createElement(name);e.style.cssText=style;if(txt)e.textContent=txt;section.append(e);return e};
 section.style.cssText='background:#10212f;display:grid;place-items:center;isolation:isolate;overflow:hidden;position:absolute;inset:0;z-index:6';
 const full='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
 const bg=el('div',full+'background:radial-gradient(ellipse at 74% 72%,#b6cbdf73,#496085b0 56%,#11234dbd),linear-gradient(168deg,#1a336b6b 8%,#d9e4f5ec 51%,#617e9b77 68%,#0d2b5166),url("assets/baisha-battles-v1/fog.webp") center / cover;');
 const film=el('video',full+'object-fit:contain;background:#071221;opacity:0;');
 film.muted=true;film.defaultMuted=true;film.preload='none';film.playsInline=true;film.setAttribute('playsinline','');film.disablePictureInPicture=true;
 film.setAttribute('aria-label','鹿王倒下，星燈亮起，霧散後女帝飛到大家面前。');
 const hint=el('div','position:absolute;left:50%;top:calc(50% - 76px);transform:translateX(-50%);font:700 clamp(18px,3.4vw,30px)/1.5 system-ui;color:#fffbed;text-shadow:0 2px 8px #061426,0 0 24px #0c244c;white-space:nowrap;','星翼女帝・霧散之時');hint.setAttribute('role','status');
 hint.setAttribute('role','status');
 const control='position:absolute;inset:auto;min-height:44px;min-width:44px;cursor:pointer;touch-action:manipulation;color:#fff5df;background:#112b39df;border:1px solid #ecd299ac;border-radius:100px;font:600 16px/1.25 system-ui;padding:8px 15px;';
 const extra='top:max(12px,env(safe-area-inset-top));';
 const btn=(name,css)=>{const b=el('button',control+css,name);b.type='button';return b};
 const start=btn('▶　看動畫','left:50%;top:53%;transform:translate(-50%,-50%);white-space:nowrap;background:#fff4d6;color:#1d4150;border:2px solid #c5a665;min-height:58px;font-size:clamp(20px,3vw,26px);padding:10px 30px;box-shadow:0 4px 20px #1028345e;');
 const pause=btn('暫停',extra+'left:12px;'),again=btn('重看',extra+'left:92px;'),skip=btn('略過動畫',extra+'right:12px;');
 const show=(n,b)=>{n.hidden=!b;n.style.display=b?'':'none'};
 show(pause,false);show(again,false);
 let lastPosition=-1;
 let done=false,dead=false,timer=0,pending=false,clicked=false;
 const locked=world?.inert;if(world)world.inert=true;host.append(section);
 start.focus({preventScroll:true});
 const unwire=()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);film.onended=film.onpause=film.onplaying=film.onerror=film.onwaiting=film.ontimeupdate=null;};
 const unload=()=>{film.pause();if(film.hasAttribute('src')){film.removeAttribute('src');film.load()}};
 function finish(){
  if(done||dead)return;done=true;unwire();section.dataset.phase='revealed';
  for(const node of [hint,start,pause,again,skip])show(node,false);
  // Hold the last frame under the dialogue. Drop the decoder immediately even when paused.
  if(film.readyState>=2&&film.currentTime>33){
   const last=el('canvas',full+'object-fit:contain;background:#071221;');
   last.width=960;last.height=432;
   try{last.getContext('2d').drawImage(film,0,0,960,432)}catch{last.remove()}
  }else{
   bg.style.background='linear-gradient(#001a2900,#001a2933),url("assets/baisha-battles-v1/bud.webp") center / cover';
   const portrait=el('img',full+'object-fit:contain;object-position:50% 45%;height:95%;top:5%;width:100%;');
   portrait.alt='星翼女帝';portrait.src='assets/expedition/card-starwing-13a40496ca05.webp';
  }
  unload();film.remove();onSpeak();
 }
 function waiting(){
  if(dead||done||document.hidden||(!pending&&film.paused)||timer)return;
  timer=setTimeout(()=>{timer=0;if(!dead&&!done&&!document.hidden)finish()},10500);
 }
 function visibility(){
  if(!document.hidden||dead||done||(!pending&&film.paused))return;
  clearTimeout(timer);timer=0;film.pause();paused()
 }
 function paused(){
  if(dead||done||film.ended)return;
  pending=false;clearTimeout(timer);timer=0;section.dataset.phase='paused';
  show(pause,false);show(hint,false);start.textContent='▶　繼續看';show(start,true);show(again,clicked);
 }
 function play(restart=false){
  if(dead||done||pending)return;
  lastPosition=-1;pending=true;show(hint,true);hint.textContent='正在準備動畫……';show(start,false);show(again,false);
  section.dataset.phase='loading';
  if(!film.hasAttribute('src'))film.src='assets/baisha-films/starwing-mobile.mp4';
  else if(restart)film.currentTime=0;
  waiting();
  const failed=e=>{if(done||dead||document.hidden||!pending)return;
    if(e?.name==='NotAllowedError'){paused();return}finish();
  };
  try{film.play().catch(failed)}catch(e){failed(e)}
 }
 film.onplaying=()=>{
  if(document.hidden){visibility();return}
  if(done||dead)return;
  clearTimeout(timer);timer=0;pending=false;clicked=true;section.dataset.phase='playing';
  show(hint,false);show(start,false);show(again,false);film.style.opacity='1';show(pause,true);waiting();
 };
 film.onpause=paused;film.onended=finish;film.onerror=finish;film.onwaiting=waiting;
 film.ontimeupdate=()=>{if(!film.paused&&film.readyState>=3&&film.currentTime>lastPosition){lastPosition=film.currentTime;clearTimeout(timer);timer=0;waiting()}};
 document.addEventListener('visibilitychange',visibility);
 start.onclick=()=>play();again.onclick=()=>play(true);pause.onclick=()=>film.pause();skip.onclick=finish;
 return {finish,dispose(){if(dead)return;dead=true;unwire();unload();section.remove();if(world)world.inert=locked}};
}
