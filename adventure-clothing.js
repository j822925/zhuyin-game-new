import {warmOutfitSteps} from './adventure-outfit-steps.js';
import {walkOutfit} from './data/walk-outfits.js';
import {loadOutfitArt,drawOutfit} from './adventure-outfits-art.js';
import {loadWalker,drawWalker} from './adventure-characters.js';

import {islandRole,outfitAsset} from './data/island-wardrobe.js';
import {findIslandSheet,loadIslandSheet,drawIslandSheet,setPlayerSheet} from './adventure-island-walk-sheet.js';
const ready=new Map(),pending=new Map();
const appearances=new Map(),previouslyLoaded=new Set(),rewarming=new Map();
function sheetAppearance(id){
  if(!appearances.has(id)){
    const item=walkOutfit(id),role=id==='daisy'?islandRole('rabbit'):id?.endsWith('-original')?islandRole(id.slice(0,-9)):null;
    appearances.set(id,item?.kind==='island-sheet'?{url:item.image}:role?{role,url:outfitAsset(role.id,'base')}:null);
  }
  return appearances.get(id);
}
export function clothingCharacter(id){if(id==='daisy')return 'rabbit';
  return walkOutfit(id)?.character||(id?.endsWith('-original')?islandRole(id.slice(0,-9))?.id:undefined);}
let playerOutfit;
export function setPlayerOutfit(id){
  if(playerOutfit===id)return;
  playerOutfit=id;
  void warmOutfitSteps(id);
  setPlayerSheet(sheetAppearance(id)?.url??null);
}
export function ensureClothingArt(id){
  if(!clothingCharacter(id))return Promise.resolve(null);
  const sheet=sheetAppearance(id);
  if(sheet)return (sheet.role?loadWalker(sheet.role.id):loadIslandSheet(sheet.url)).then(value=>{
    previouslyLoaded.add(sheet.url);return value;
  });
  if(ready.has(id))return Promise.resolve(ready.get(id));
  if(pending.has(id))return pending.get(id);
  const item=walkOutfit(id);
  const job=(item?loadOutfitArt(id):loadWalker(clothingCharacter(id))).then(value=>{
    ready.set(id,value);
    if(ready.size>8){
      const entries=ready.keys();
      const first=entries.next().value;
      ready.delete(first===playerOutfit?entries.next().value:first);
    }
    return value;
  }).finally(()=>pending.delete(id));
  pending.set(id,job);return job;
}
export function drawClothing(c,art,options){
  const sheet=sheetAppearance(options.outfit);
  if(sheet){
    const image=findIslandSheet(sheet.url);
    if(!image){
      // An active outfit may have been evicted while visiting or browsing.
      if(previouslyLoaded.has(sheet.url)&&(!rewarming.has(sheet.url)||rewarming.get(sheet.url)<Date.now())){
        rewarming.set(sheet.url,Infinity);
        void loadIslandSheet(sheet.url).then(()=>rewarming.delete(sheet.url)).catch(()=>rewarming.set(sheet.url,Date.now()+30000));
      }
      return false;
    }
    if(sheet.role)drawWalker(c,art,{role:sheet.role,sheet:image},options);
    else drawIslandSheet(c,image,options);
    return true;
  }
  const value=ready.get(options.outfit);if(!value)return false;
  const item=walkOutfit(options.outfit);
  if(item)drawOutfit(c,value,options);
  else drawWalker(c,art,value,options);
  return true;
}
