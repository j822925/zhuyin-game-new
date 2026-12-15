import {drawFurnitureThumb} from './adventure-room.js';
import {ensureWallpaperThumbs} from './adventure-wallpaper.js';
import {CROPS,FISH} from './adventure-life-model.js';
import {RECIPES} from './adventure-food-model.js';
import {lifeStamp} from './adventure-life-art.js';
import {drawDoll} from './adventure-art.js';
import {ensureHomeArt,ensureFurnitureThumbArt} from './adventure-home-art.js';

// Inventory and gift cards use the same 200 × 170 illustration.
export async function drawItemPicture(canvas,art,item){
 const {kind,id}=item;
 if(kind==='furniture'){
  await ensureFurnitureThumbArt(art,id);
  return drawFurnitureThumb(canvas,art,id,item.area,item.roomStyle);
 }
 if(kind==='clothes')return drawDoll(canvas,art,{outfit:id,wand:false});
 if(kind==='wallpaper'){
  await ensureWallpaperThumbs(art,[id]);
  canvas.getContext('2d').drawImage(art.wallpaperThumbs[id],0,22,200,125);
  return;
 }
 const definition=kind==='fish'?FISH[id]:kind==='meal'?RECIPES[id]:CROPS[id];
 const key=definition.atlas||(kind==='meal'?'cooking':kind==='fish'?'fish':'life');
 if(!art[key])await ensureHomeArt(art,[key]);
 if(!art[key]?.cells?.[definition.art])throw Error('missing picture');
 lifeStamp(canvas.getContext('2d'),art[key],definition.art,100,161,150,188);
}
