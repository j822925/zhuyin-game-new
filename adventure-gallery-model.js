import {furnitureFor} from './data/home-furniture.js';
import {classPrize} from './class-prize-display.js';

// Shelf zero always holds the original collection. Physical alignment is
// defined per illustration in adventure-gallery-art.js.
export const cabinets=[
 ['main','中央玻璃櫃',4,1,3],
 ['left','左側玻璃櫃',3,2,2],
 ['right','右側玻璃櫃',3,2,2],
 ['rack','後排左櫃',5,2,2],
 ['window','後排右櫃',7,2,3],
 ['acorn','前排左櫃',4,2,2],
 ['berry','前排右櫃',4,2,2],
 ['wall-left','左側壁櫃',3,3,2],
 ['wall-right','右側壁櫃',3,3,2]
].map(([id,name,size,rows,tall])=>({id,name,size,rows,tall}));
export const relics={
 fog:['星芒引路燈',2],bud:['琥珀榕心',1],sand:['月潮琉璃舟',2],stone:['玄晶回音磬',2],
 sail:['鎏金風向羽',1],shell:['虹光珍珠鈴',1],whale:['星海鯨夢瓶',2],
 watch:['藍焰守岸晶盾',3],port:['暮金船燈',2],deep:['幻潮星盤',3]
};
const rooms=['layout','kitchenLayout','bedroomLayout','bathroomLayout'];
export function galleryCollection(state){
 const items=[];
 for(const id of new Set(state.furnitureOwned||[])){
  const f=furnitureFor(id);
  // Resolve the owned copy first. Classroom prizes include full-size wall
  // decorations, rugs and furniture as well as tabletop pieces.
  const prize=classPrize(f);
  if(!f||!(prize||f.small||/^(plush-|gift-|class-gift-|class-reward-)/.test(id)))continue;
  // Display larger prizes in miniature. Existing one/two-slot pieces keep
  // their original footprint, so neighbouring exhibits never shift.
  items.push({id,name:f.name,size:Math.max(1,Math.min(prize?2:3,Math.ceil(f.fw/45))),f,placed:rooms.some(k=>state[k]?.some(p=>p.id===id))});
 }
 for(const [key,[name,size]] of Object.entries(relics)){
  if(state.chapter?.seals?.[key]===true)items.push({id:'relic-'+key,name,size,relic:key});
 }
 return items;
}
export function fits(cabinet,slot,row,size,existing){
 return Number.isInteger(slot)&&Number.isInteger(row)&&row>=0&&row<cabinet.rows&&slot>=0&&slot+size<=cabinet.size&&size<=cabinet.tall&&
  existing.every(p=>p.caseId!==cabinet.id||p.row!==row||slot+size<=p.slot||slot>=p.slot+p.size);
}
export function galleryLayout(state){
 const owned=new Map(galleryCollection(state).map(item=>[item.id,item])),out=[];
 for(const p of (Array.isArray(state.gallery?.items)?state.gallery.items:[])){
  if(!p)continue;
  const item=owned.get(p.id),cabinet=cabinets.find(v=>v.id===p.caseId);
  if(!item||item.placed||!cabinet||!fits(cabinet,p.slot,p.row,item.size,out))continue;
  out.push({id:p.id,caseId:p.caseId,slot:p.slot,row:p.row,size:item.size});owned.delete(p.id);
 }
 return out;
}
export function moveExhibit(state,id,caseId,row,slot){
 const item=galleryCollection(state).find(i=>i.id===id);
 if(!item||item.placed)return null;
 const rest=galleryLayout(state).filter(p=>p.id!==id);
 if(caseId!==null){
  const c=cabinets.find(v=>v.id===caseId);
  if(!c||!fits(c,slot,row,item.size,rest))return null;
  rest.push({id,caseId,row,slot,size:item.size});
 }
 return {v:1,items:rest.map(({size,...p})=>p)};
}
