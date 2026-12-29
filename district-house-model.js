// Single source of truth for the village lots, their prices and placed-item schema.
// The server builds its own price list. No balance or ownership comes from the map.
export const AREAS=Object.freeze('bud stone sand sail shell whale watch port bridge deep'.split(' '));
export function housePrice(zone){
 const i=AREAS.indexOf(zone);
 return i<0?null:500+100*i;
}
export const LOT_COUNT=2, LOOK_COUNT=3, MAX_ITEMS=64;
export const blankStreet=()=>({revision:0,lots:[null,null]});
export function saleInZone(f,zone){
 if(!f||!AREAS.includes(zone)||!Number.isSafeInteger(f.price)||f.price<=0||f.wall||f.starter||f.style==='classroom'||f.areas&&!f.areas.includes('room'))return false;
 // Rare shop, event and reward items cannot be obtained ahead of their normal route.
 if(f.id.startsWith('album-')||f.workshop||f.craft||f.prize)return false;
 if(f.zoneShop)return f.shopZone===zone||zone==='stone'&&f.id.startsWith('plush-');
 return true;
}
const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function cleanLayout(raw,items){
 if(!Array.isArray(raw)||!Array.isArray(items)||raw.length>items.length||items.length>MAX_ITEMS)return null;
 const taken=new Set(),ids=new Set(items),out=[];
 for(const p of raw){
  if(!p||!ids.has(p.id)||taken.has(p.id)||!number(p.x,0,1280)||!number(p.y,0,800))return null;
  const v={id:p.id,x:p.x,y:p.y};
  if(p.turn!==undefined){if(!integer(p.turn,0,7))return null;v.turn=p.turn;}
  if(p.facing!==undefined){if(!['front','left','right','back'].includes(p.facing))return null;v.facing=p.facing;}
  if(p.mount!==undefined){if(!['back','left','right','corner-left','corner-right'].includes(p.mount))return null;v.mount=p.mount;}
  if(p.layer!==undefined){if(!number(p.layer,0,800))return null;v.layer=p.layer;}
  if(p.on!==undefined){
   if(!ids.has(p.on)||p.on===p.id||!integer(p.surface,0,12)||!number(p.offsetX,-490,490))return null;
   Object.assign(v,{on:p.on,surface:p.surface,offsetX:p.offsetX});
  }else if(p.y<375||p.y>745)return null;
  taken.add(v.id);out.push(v);
 }
 if(out.some(p=>p.on&&!out.some(h=>h.id===p.on&&!h.on)))return null;
 return out;
}
export function validStreet(record){
 if(!record||!integer(record.revision,0,Number.MAX_SAFE_INTEGER)||record.lots?.length!==LOT_COUNT||!Array.isArray(record.lots))return false;
 return record.lots.every(h=>h===null||h&&integer(h.look,0,LOOK_COUNT-1)&&Array.isArray(h.items)&&
  h.items.every(k=>typeof k==='string'&&/^[a-z0-9][a-z0-9_-]{1,74}$/.test(k))&&new Set(h.items).size===h.items.length&&!!cleanLayout(h.layout,h.items));
}
export const validLot=lot=>integer(lot,0,LOT_COUNT-1);
export const validLook=n=>integer(n,0,LOOK_COUNT-1);
