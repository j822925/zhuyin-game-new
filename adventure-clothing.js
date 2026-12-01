import {walkOutfit} from './data/walk-outfits.js';
import {loadOutfitArt,drawOutfit} from './adventure-outfits-art.js';
import {loadWalker,drawWalker} from './adventure-characters.js';

import {islandRole} from './data/island-wardrobe.js';
import {loadIslandSheet,drawIslandSheet} from './adventure-island-walk-sheet.js';
const ready=new Map(),pending=new Map();
export function clothingCharacter(id){if(id==='daisy')return 'rabbit';
  return walkOutfit(id)?.character||(id?.endsWith('-original')?islandRole(id.slice(0,-9))?.id:undefined);}
export function ensureClothingArt(id){
  if(!clothingCharacter(id))return Promise.resolve(null);
  if(ready.has(id))return Promise.resolve(ready.get(id));
  if(pending.has(id))return pending.get(id);
  const item=walkOutfit(id);
  const job=(item?.kind==='island-sheet'?loadIslandSheet(item.image):item?loadOutfitArt(id):loadWalker(clothingCharacter(id))).then(value=>{ready.set(id,value);if(ready.size>8)ready.delete(ready.keys().next().value);return value;}).finally(()=>pending.delete(id));
  pending.set(id,job);return job;
}
export function drawClothing(c,art,options){
  const value=ready.get(options.outfit);if(!value)return false;
  const item=walkOutfit(options.outfit);
  if(item?.kind==='island-sheet')drawIslandSheet(c,value,options);
  else if(item)drawOutfit(c,value,options);
  else drawWalker(c,art,value,options);
  return true;
}
