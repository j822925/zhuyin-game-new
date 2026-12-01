import { ZONES } from './data/adventure-zones.js';
import { neighborhoods } from './data/island-neighborhoods.js';
import { communityStreets } from './data/community-streets.js';
import { zoneShop } from './data/zone-shops.js';

const places = [];
function add(id, name, icon, group, where = {}) { places.push({id, name, icon, group, ...where}); }

for (const [id,name,icon] of [
  ['forest','暖陽村','🌿'],['room','我的客廳','🏠'],['kitchen','我的小廚房','🍲'],
  ['bedroom','我的臥室','🛏️'],['bathroom','我的衛浴','🛁'],['gallery','展示室','🏺'],
  ['farm','向日葵農場','🌻'],['pond','微光池塘','🎣'],['grove','星光林地','🌲']
]) add(id,name,icon,'暖陽村周邊');
add('island','西嶼大地圖','🏝️','西嶼全島');
for(const [id,name,icon] of [['furniture','家具行','🪑'],['clothes','服飾店','👗'],['seeds','種子店','🌱']])
  add('shop:'+id,name,icon,'西嶼全島',{shop:id});
add('harbor','拜訪碼頭','⛵','西嶼全島');
for(const z of ZONES){
  const region={zone:z.id};
  add('field:'+z.id,z.name,z.icon,z.name,region);
  add('community:'+z.id,neighborhoods[z.id].name,'🏘️',z.name,region);
  for(const [i,house] of communityStreets[z.id].homes.entries())add('home:'+z.id+':'+i,house.name,'🏡',z.name,{...region,house:i});
  const shop=zoneShop(z.id);
  add('shop:'+shop.id,shop.name,shop.icon,z.name,{...region,shop:shop.id});
}
export const travelPlaces = new Map(places.map(p=>[p.id,p]));
const peerRoomNames={forest:'庭院',room:'客廳',kitchen:'廚房',bedroom:'臥室',bathroom:'衛浴'};
export function travelPlace(id) {
  if(travelPlaces.has(id))return travelPlaces.get(id);
  if(typeof id!=='string')return null;
  const match=/^peer:(\d{1,6}):(forest|room|kitchen|bedroom|bathroom)$/.exec(id);
  if(!match)return null;
  const [,peer,room]=match;
  return {id,peer,room,icon:'🏡',name:peer+' 的'+peerRoomNames[room],group:'拜訪過的同學'};
}

export function cleanPlaceIds(raw){
  return [...new Set(Array.isArray(raw)?raw.filter(id=>travelPlace(id)):[])].slice(0,1064);
}

export function visitedPlaces(state,gallery=state.gallery){
  const ids = new Set(cleanPlaceIds(state.world?.places));
  ids.add('forest');
  // Old saves kept actual island arrival, expedition runs, crops, catches and gallery exhibits.
  // A paid gate alone does not tell us whether the child went through it.
  if(state.world?.visited)ids.add('island');
  for(const z of ZONES)if(state.expedition?.runs?.[z.id]||state.expedition?.cards?.[z.id]){
    ids.add('island');ids.add('grove');ids.add('field:'+z.id);
  }
  if(state.expedition?.runs?.['local-grove']||state.world?.visited)ids.add('grove');
  if(state.life?.plots?.some(Boolean))ids.add('farm');
  if(state.life?.fishing||Object.values(state.life?.fishFound??{}).some(n=>n>0))ids.add('pond');
  if(gallery?.items?.length){ids.add('gallery');ids.add('kitchen');ids.add('room');}
  if(state.homeRest?.bath||state.homeRest?.toilet?.count>0){ids.add('room');ids.add('bedroom');ids.add('bathroom');}
  return [...travelPlaces.values(),...[...ids].filter(id=>id.startsWith('peer:')).map(travelPlace)].filter(p=>ids.has(p.id)&&placeUnlocked(state,p));
}
export function placeUnlocked(state,p){
  if(p.id==='gallery')return true;
  if(p.id==='farm'||p.id==='pond')return Boolean(state.life?.[p.id+'Unlocked']);
  if(p.id==='grove')return Boolean(state.groveUnlocked);
  if(p.shop==='furniture'||p.shop==='clothes')return Boolean(state.world?.shops?.includes(p.shop));
  return true;
}
export function rememberPlace(state,id){
  if(!travelPlace(id))return false;
  state.world.places??=[];
  if(state.world.places.includes(id))return false;
  state.world.places.push(id);
  return true;
}
export function addTravelButton(host,travel) {
  if(!travel||!host||host.querySelector('.visited-map-open'))return;
  const button=document.createElement('button');
  button.type='button';button.className='visited-map-open';button.textContent='🗺️ 地圖';
  button.setAttribute('aria-label','開啟到訪地圖');button.onclick=()=>travel.open();
  host.append(button);
}
