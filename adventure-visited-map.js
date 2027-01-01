import { DESTINATIONS } from './adventure-exploration-model.js';
import { visitedPlaces, rememberPlace, travelPlace } from './adventure-visited-places.js';
import { ATLAS_IMAGE, atlasPoints, atlasPointId } from './adventure-visited-map-points.js';
import { createVisitedMapZoom } from './adventure-visited-map-zoom.js';

const element=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});

export function createVisitedMap(api){
  const css=element('link');
  css.rel='stylesheet';css.href=new URL('./adventure-visited-map.css?v=20261210-visitedatlas2',import.meta.url).href;document.head.append(css);
  const dialog=element('dialog');dialog.id='visited-map';dialog.setAttribute('aria-labelledby','visited-map-title');
  const head=element('header'),title=element('h2','西嶼地圖'),close=element('button','✕');
  title.id='visited-map-title';close.type='button';close.ariaLabel='收起地圖';close.onclick=()=>dialog.close();
  const viewport=element('div'),surface=element('div'),art=element('img'),pins=element('div');
  viewport.className='atlas-viewport';viewport.tabIndex=0;viewport.setAttribute('aria-label','西嶼全島地圖');
  surface.className='atlas-surface';art.alt='西嶼全島';art.draggable=false;
  surface.append(art,pins);viewport.append(surface);
  const controls=element('div');controls.className='atlas-controls';
  const [minus,reset,plus]=[['−','縮小地圖'],['全島','顯示全島'],['＋','放大地圖']].map(([text,label])=>{
    const b=element('button',text);b.type='button';b.setAttribute('aria-label',label);controls.append(b);return b;
  });
  const zoom=createVisitedMapZoom(viewport,surface,{minus,reset,plus});
  const panel=element('section'),where=element('h3'),list=element('div');
  panel.className='atlas-destinations';where.id='atlas-selected';panel.setAttribute('aria-labelledby',where.id);
  list.className='visited-map-places';panel.append(where,list);
  const body=element('div');body.className='atlas-body';body.append(viewport,panel);
  const notice=element('p');notice.className='visited-map-note';notice.setAttribute('role','status');
  head.append(title,controls,close);dialog.append(head,body,notice);document.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  let current='',journey=false,version=0,persistTimer,selected='';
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
  function showGroup(id,places){
    selected=id;
    for(const pin of pins.children)pin.setAttribute('aria-pressed',String(pin.dataset.atlasPoint===id));
    where.textContent=travelPlace(id).name;
    list.replaceChildren();
    for(const p of places){
      const b=element('button');b.type='button';b.dataset.place=p.id;
      const icon=element('span',p.icon);icon.ariaHidden='true';b.append(icon,element('span',p.name));
      if(p.id===current){b.disabled=true;b.append(element('small','目前位置'));}
      if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&api.walkingStory?.()){
       const label=element('div');label.dataset.place=p.id;
       label.textContent=p.icon+' '+p.name+(p.id===current?'（目前位置）':'');list.append(label);
      }else{b.onclick=()=>void travel(p.id);list.append(b);}
    }
  }
  function render(places,checkingPeers=false){
    const groups=new Map();
    for(const p of places){
      const id=atlasPointId(p);
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(p);
    }
    const here=places.find(p=>p.id===current);
    const currentPin=here&&atlasPointId(here);
    if(!groups.has(selected))selected=currentPin||groups.keys().next().value;
    pins.replaceChildren();
    for(const {id,x,y} of atlasPoints){
      const destinations=groups.get(id);
      if(!destinations)continue;
      const place=travelPlace(id),pin=element('button',place.icon);
      pin.type='button';pin.className='atlas-pin';pin.dataset.atlasPoint=id;
      pin.style.left=x+'%';pin.style.top=y+'%';
      pin.dataset.here=String(id===currentPin);
      pin.dataset.label=place.name;
      pin.setAttribute('aria-label',place.name+(id===currentPin?'，目前所在區域':''));
      pin.title=place.name;
      pin.onclick=()=>{
        if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&api.walkingStory?.()){
         showGroup(id,destinations);return;
        }
        if(destinations.length===1&&destinations[0].id!==current&&!(id==='harbor'&&checkingPeers)){void travel(destinations[0].id);return;}
        showGroup(id,destinations);
      };
      pins.append(pin);
    }
    if(selected)showGroup(selected,groups.get(selected));
  }
  async function open(){
    if(dialog.open||!canUse())return;
    api.stop();api.expedition()?.pauseTravel?.();api.shop()?.pauseTravel?.();api.visits()?.pauseTravel?.();
    const call=++version,all=known();
    const peers=all.filter(p=>p.peer);
    selected='';notice.textContent='';if(!art.hasAttribute('src'))art.src=ATLAS_IMAGE;
    const localPlaces=all.filter(p=>!p.peer);
    render(localPlaces,peers.length>0);dialog.showModal();zoom.reset();
    if(!peers.length)return;
    try{
      const allowed=await api.visits().openPeers();
      if(dialog.open&&version===call)render(all.filter(p=>!p.peer||allowed.includes(p.peer)));
    }catch{if(dialog.open&&version===call){render(localPlaces);notice.textContent='暫時無法確認同學的小島是否開放。';}}
  }
  function land(gate){
    const scene=api.scene();Object.assign(scene.player,gate.entry,{moving:false});Object.assign(scene.camera,gate.entry);
    api.land?.();
  }
  async function travel(id){
    if((typeof __BAISHA_BUILD__==='undefined'||__BAISHA_BUILD__)&&api.walkingStory?.())return;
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
      if(p.id==='harbor'||p.peer){
        const pier=DESTINATIONS.find(d=>d.kind==='visits');
        land(pier);
        if(!p.peer&&globalThis.IslandHarbor)api.exploration().selectDestination(pier.id);
        else await api.visits().open(p.peer,p.room);
        return;
      }
      arrived(p.id);
    }catch{api.toast('暫時無法前往，請再試一次。');}
    finally{journey=false;}
  }
  return {arrived,open,get busy(){return dialog.open;},get current(){return current;}};
}
