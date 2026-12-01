import { DESTINATIONS } from './adventure-exploration-model.js';
import { visitedPlaces, rememberPlace, travelPlace } from './adventure-visited-places.js';

const element=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});

export function createVisitedMap(api){
  const css=element('link');
  css.rel='stylesheet';css.href=new URL('./adventure-visited-map.css?v=20261201-hud1',import.meta.url).href;document.head.append(css);
  const dialog=element('dialog');dialog.id='visited-map';dialog.setAttribute('aria-labelledby','visited-map-title');
  const head=element('header'),title=element('h2','去過的地方'),close=element('button','✕');
  title.id='visited-map-title';close.type='button';close.ariaLabel='收起地圖';close.onclick=()=>dialog.close();
  const list=element('div');list.className='visited-map-places';
  const notice=element('p');notice.className='visited-map-note';notice.setAttribute('role','status');
  head.append(title,close);dialog.append(head,list,notice);document.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  let current='',journey=false,version=0,persistTimer;
  const known=()=>visitedPlaces(api.state(),globalThis.ForestStudent?.currentState?.gallery);
  function arrived(id,host=null){
    const p=travelPlace(id);
    if(!p)return;
    if(rememberPlace(api.state(),id)){
      clearTimeout(persistTimer);
      // A simultaneous wallet transaction can briefly hold the save lock.
      const save=()=>{if(!api.save()&&globalThis.ForestStudent?.busy)persistTimer=setTimeout(save,700);};
      save();
    }
    if(current===id)return;
    current=id;
    document.dispatchEvent(new CustomEvent('island-place-arrived',{detail:{id,name:p.name,host}}));
  }
  // The gallery loads separately from the adventure bundle.
  document.addEventListener('gallery-travel-place',e=>arrived(e.detail.id,e.detail.host));
  document.addEventListener('gallery-open-map',()=>open());
  function canUse(){
    if(!api.scene()||journey)return false;
    if(api.shop()?.busy)return api.shop().canTravel;
    if(api.expedition()?.busy)return api.expedition().canTravel;
    if(api.visits()?.busy)return api.visits().canTravel;
    const gallery=document.querySelector('dialog.gallery-room[open]');
    if(gallery)return !!gallery.querySelector('.gallery-panel[hidden]');
    if(api.life()?.atPond)return true;
    return !api.blocked();
  }
  function render(places){
    list.replaceChildren();
    const groups=new Map();
    for(const p of places){
      if(!groups.has(p.group)){
        const group=element('section'),label=element('h3',p.group),grid=element('div');
        group.append(label,grid);list.append(group);groups.set(p.group,grid);
      }
      const b=element('button');b.type='button';b.dataset.place=p.id;
      const icon=element('span',p.icon);icon.ariaHidden='true';b.append(icon,element('span',p.name));
      if(p.id===current){b.disabled=true;b.append(element('small','目前位置'));}
      b.onclick=()=>void travel(p.id);groups.get(p.group).append(b);
    }
  }
  async function open(){
    if(dialog.open||!canUse())return;
    api.stop();api.expedition()?.pauseTravel?.();api.shop()?.pauseTravel?.();api.visits()?.pauseTravel?.();
    const call=++version,all=known();
    const peers=all.filter(p=>p.peer);
    notice.textContent='';render(all.filter(p=>!p.peer));dialog.showModal();
    if(!peers.length)return;
    try{
      const allowed=await api.visits().openPeers();
      if(dialog.open&&version===call)render(all.filter(p=>!p.peer||allowed.includes(p.peer)));
    }catch{if(dialog.open&&version===call)notice.textContent='暫時無法確認同學的小島是否開放。';}
  }
  function land(gate){
    const scene=api.scene();Object.assign(scene.player,gate.entry,{moving:false});Object.assign(scene.camera,gate.entry);
    api.land?.();
  }
  async function travel(id){
    const p=known().find(p=>p.id===id);
    if(!p||journey||!dialog.open||id===current)return;
    journey=true;dialog.close();++version;api.stop();
    try{
      if(api.visits()?.busy&&!api.visits().leaveForMap())return;
      const gallery=document.querySelector('dialog.gallery-room[open]');if(gallery)gallery.close();
      if(api.life()?.atPond)api.life().close();
      if(api.shop()?.busy){if(!api.shop().canTravel)return;api.shop().close();}
      if(api.expedition()?.busy){
        if(p.zone&&api.expedition().currentZone===p.zone){await api.expedition().goWithin(p);return;}
        if(!await api.expedition().leaveForMap()){api.toast('進度還沒存好，請稍後再試。');return;}
      }
      const base=p.zone||p.shop||p.id==='harbor'||p.peer?'island':p.id==='pond'?'forest':p.id==='gallery'?'kitchen':p.id;
      if(api.scene().area!==base&&!await api.switchArea(base,null,{mapTravel:true}))return;
      if(p.id==='pond'){api.life().visit('pond');return;}
      if(p.id==='gallery'){document.dispatchEvent(new Event('gallery-map-entry'));return;}
      if(p.zone){land(DESTINATIONS.find(d=>d.zone===p.zone));await api.expedition().open(p.zone,{approved:true,place:p});return;}
      if(p.shop){land(DESTINATIONS.find(d=>d.id===p.shop));await api.shop().open(p.shop);return;}
      if(p.id==='harbor'||p.peer){land(DESTINATIONS.find(d=>d.kind==='visits'));await api.visits().open(p.peer,p.room);return;}
      arrived(p.id);
    }catch{api.toast('暫時無法前往，請再試一次。');}
    finally{journey=false;}
  }
  return {arrived,open,get busy(){return dialog.open;},get current(){return current;}};
}
