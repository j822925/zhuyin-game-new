import {furnitureFor} from './data/home-furniture.js';

// Keep the five original keys and slot counts for children's saved collections.
export const cabinets=[
 {id:'main',name:'中央大玻璃櫃',art:'display-moon-console',x:510,y:411,w:182,size:4,rows:1,tall:3},
 {id:'left',name:'左側玻璃櫃',art:'display-daisy-console',x:179,y:528,w:128,size:3,rows:1,tall:2},
 {id:'right',name:'右側玻璃櫃',art:'display-daisy-console',x:845,y:528,w:128,size:3,rows:1,tall:2},
 {id:'rack',name:'胡桃木展示架',art:'display-honey-shelves',x:243,y:409,w:174,size:5,rows:2,tall:2},
 {id:'window',name:'海景大櫥窗',art:'display-ocean-shelves',x:781,y:409,w:188,size:7,rows:2,tall:3},
 {id:'acorn',name:'橡果珍藏架',art:'display-fox-shelves',x:333,y:610,w:149,size:4,rows:2,tall:2},
 {id:'berry',name:'莓果玩偶架',art:'display-berry-shelves',x:691,y:610,w:149,size:4,rows:2,tall:2},
 {id:'wall-left',name:'白花壁掛收藏櫃',art:'display-daisy-wall',x:243,y:206,w:144,size:3,rows:3,tall:2,approach:{x:365,y:438}},
 {id:'wall-right',name:'星月壁掛收藏櫃',art:'display-moon-wall',x:781,y:206,w:144,size:3,rows:3,tall:2,approach:{x:653,y:438}}
];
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
  if(!f||!(f.small||/^(plush-|gift-|class-gift-|class-reward-)/.test(id)))continue;
  items.push({id,name:f.name,size:Math.max(1,Math.min(3,Math.ceil(f.fw/45))),f,placed:rooms.some(k=>state[k]?.some(p=>p.id===id))});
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
