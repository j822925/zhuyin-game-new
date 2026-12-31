// Availability comes from the signed-in student's server response, never a URL or save.
const version='20261231-pier1';
const zones=new Set(['bud','stone','sand','sail','shell','whale','watch','port','bridge','deep']);
function loadStyle(){
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=new URL('./harbor.css?v='+version,import.meta.url).href;
 return new Promise((ok,bad)=>{
  link.onload=ok;
  link.onerror=()=>{link.remove();bad(Error('style'));};
  document.head.append(link);
 });
}
export function installHarbor(bridge){
 if(globalThis.IslandHarbor||!bridge?.access)return;
 const {play,studio}=bridge.access;
 if(!play&&!studio)return;
 const canVisit=id=>studio&&zones.has(id);
 let modal,busy=false,opening=false,boot,style,retry=false;
 async function open(button,stillHere,view,errand){
  // A child can walk away or continue the conversation while the bundle is loading.
  const current=()=>button.isConnected&&!button.closest('[hidden]')&&
   !document.body.classList.contains('in-battle')&&stillHere();
  if(busy||opening||!current())return;
  opening=true;
  const label=button.dataset.originalLabel||button.textContent;
  button.dataset.originalLabel=label;
  button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='準備中…';
  let timer;
  try{
   if(!modal){
    const src=new URL('./harbor-play.bundle.js?v='+version,import.meta.url);
    if(retry)src.searchParams.set('retry',Date.now());
    boot??=import(src.href);
    style??=loadStyle().catch(e=>{style=null;throw e;});
    const [module]=await Promise.race([Promise.all([boot,style]),new Promise((_,bad)=>{timer=setTimeout(()=>bad(Error('timeout')),15000);})]);
    modal=module.createPort(bridge,()=>{busy=false;});
   }
   if(!current())return;
   busy=true;
   document.dispatchEvent(new Event('harbor-open'));
   modal.open(view,errand);
  }catch{
   retry=true;boot=null;busy=false;
   if(current())button.textContent='再試一次';
  }finally{
   clearTimeout(timer);opening=false;
   button.disabled=false;button.removeAttribute('aria-busy');
   if(button.textContent==='準備中…'){
    button.textContent=label;delete button.dataset.originalLabel;
   }
  }
 }
 globalThis.IslandHarbor=Object.freeze({
  play,studio,canVisit,
  board(button,atPier,workshop=false){
   if(workshop?!studio:!play)return;
   return open(button,atPier,workshop?'house':'sea');
  },
  request(zone,button,speaker){
   if(!canVisit(zone))return;
   return open(button,()=>!!button.closest('.scene-speech'),'quest',{...speaker,zone});
  },
  get active(){return busy;}
 });
}
