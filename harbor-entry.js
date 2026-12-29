// No local query, wallet or save field can opt a student into the pilot.
const version='20261229-studio2';
let boot;
function loadStyle(){
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=new URL('./harbor.css?v='+version,import.meta.url).href;
 return new Promise((ok,bad)=>{
  link.onload=ok;
  link.onerror=()=>{link.remove();bad(Error('style'));};
  document.head.append(link);
 });
}
function launchButton(label){
 const b=document.createElement('button');b.type='button';b.className='port-launch';b.setAttribute('aria-label',label);
 b.innerHTML='<svg width="42" height="35" viewBox="0 0 48 40" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round" stroke-width="2" stroke="#764732"><path fill="#f2ad41" d="M4 25Q23 29 45 23L38 33Q24 37 11 34Z"/><path d="M24 3V27"/><path d="M20 6Q8 12 7 22L20 21Z" fill="#f7fcf3"/><path fill="#ff7964" d="M27 8Q36 13 39 20L27 21Z"/><path fill="#ff655e" d="M24 3L32 4L24 7Z"/><path d="M5 35Q9 39 14 35T24 35T34 35T44 35" fill="none" stroke="#49c1c0" stroke-width="4"/></g></svg>';
 const name=document.createElement('span');name.textContent='碼頭';b.append(name);return b;
}
export function installHarbor(bridge){
 if(globalThis.IslandHarbor||!bridge?.access||(!bridge.access.play&&!bridge.access.studio))return;
 const stage=document.getElementById('map-stage');
 if(!stage)return;
 const button=launchButton('星砂碼頭'),label=button.lastElementChild;
 let modal,busy=false,opening=false,retry=false;
 let style=loadStyle().catch(()=>null);
 const reset=()=>{busy=false;opening=false;button.disabled=false;label.textContent='碼頭';};
 async function open(view='port',zone){
  if(busy||opening||document.body.classList.contains('in-battle'))return;
  opening=true;button.disabled=true;label.textContent='等一下';
  let timer;
  try{
   const src=new URL('./harbor-play.bundle.js?v='+version,import.meta.url);
   if(retry)src.searchParams.set('retry',Date.now());
   if(!boot)boot=import(src.href);
   const [module,css]=await Promise.race([Promise.all([boot,style]),new Promise((_,bad)=>{timer=setTimeout(()=>bad(Error('timeout')),15000);})]);
   if(!css)throw Error('style');
   if(!stage.isConnected||document.body.classList.contains('in-battle')){reset();return;}
   busy=true;
   if(!modal)modal=module.createPort(bridge,reset);
   document.dispatchEvent(new Event('harbor-open'));
   modal.open(view,zone);opening=false;
  }catch{
   retry=true;boot=null;reset();label.textContent='重試';
   style=loadStyle().catch(()=>null);
   const tip=document.createElement('button');tip.type='button';tip.textContent='碼頭還沒準備好，點我再試';
   Object.assign(tip.style,{position:'fixed',zIndex:'990',left:'50%',bottom:'18%',transform:'translateX(-50%)',padding:'12px 20px',borderRadius:'20px',background:'#fff6d9',color:'#33495c'});
   tip.onclick=()=>{tip.remove();open(view,zone);};(document.querySelector('dialog[open]')||document.body).append(tip);
   setTimeout(()=>tip.remove(),5200);
  }finally{clearTimeout(timer);}
 }
 const zones=new Set(['bud','stone','sand','sail','shell','whale','watch','port','bridge','deep']);
 globalThis.IslandHarbor=Object.freeze({open,canVisit:id=>bridge.access.studio&&zones.has(id),get active(){return busy;}});
 button.onclick=()=>open();
 button.onpointerdown=e=>e.stopPropagation();
 button.style.visibility='hidden';stage.append(button);
 style.then(loaded=>{
  if(!loaded)Object.assign(button.style,{position:'absolute',bottom:'25%',right:'1%',zIndex:'5',background:'#fff8e0',borderRadius:'20px'});
  button.style.visibility='';
 });
}
